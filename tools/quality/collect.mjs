#!/usr/bin/env node
// Reads the raw tool reports and writes one metrics.json for report.mjs.
//
//   node tools/quality/collect.mjs --out metrics.json \
//     --jscpd jscpd-report.json --knip knip.json --pmd pmd.xml \
//     --jacoco jacoco.csv --jest coverage-summary.json \
//     --osv osv-head.json --osv-base osv-base.json --base-commit <sha> \
//     --codeql-main alerts-main.json [--codeql-pr alerts-pr.json]
//
// Every input is optional. A missing or unreadable report leaves its metrics
// out, and the report shows "—" for them: a test job that failed should not
// also take the rest of the report down with it.
//
// Each metric carries the direction that counts as better, and the item-based
// ones carry a stable key per finding, so report.mjs can name what a pull
// request added rather than only how the count moved.

import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { advisories, isHigh } from './osv.mjs';

const { values: args } = parseArgs({
  options: {
    out: { type: 'string' },
    commit: { type: 'string' },
    jscpd: { type: 'string' },
    knip: { type: 'string' },
    pmd: { type: 'string' },
    jacoco: { type: 'string' },
    jest: { type: 'string' },
    osv: { type: 'string' },
    'osv-base': { type: 'string' },
    'codeql-main': { type: 'string' },
    'codeql-pr': { type: 'string' },
    'base-commit': { type: 'string' },
  },
});

function read(path) {
  if (!path) return null;
  try {
    return readFileSync(path, 'utf8');
  } catch {
    console.warn(`collect: ${path} not found, its metrics are left out`);
    return null;
  }
}

// A tool that crashed half way can leave a truncated file behind, which is
// the same as no file to the report.
function readJson(path) {
  const raw = read(path);
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    console.warn(`collect: ${path} is not valid JSON, its metrics are left out`);
    return null;
  }
}

const metrics = {};

// ── Duplication (jscpd) ─────────────────────────────────────
// jscpd's own percentage is the sum of each clone's lines over all lines.
// The same definition is kept, with one correction: in Java, two files that
// open with the same imports count as a clone, and every new entity would
// raise the number. Leading import, package and blank lines are taken off each
// clone before it is counted.
const NOISE = /^\s*(import\s|package\s|$)/;

function effectiveLines(clone) {
  const lines = clone.fragment.split('\n');
  let lead = 0;
  while (lead < lines.length && NOISE.test(lines[lead])) lead++;
  return lead >= lines.length ? 0 : Math.max(0, clone.lines - lead);
}

const report = readJson(args.jscpd);
if (report) {
  const formats = report.statistics.formats;
  const groups = { 'duplication.java': ['java'], 'duplication.ts': ['typescript', 'tsx'] };
  for (const [key, names] of Object.entries(groups)) {
    const total = names.reduce((sum, f) => sum + (formats[f]?.lines ?? 0), 0);
    const duplicated = report.duplicates
      .filter((clone) => names.includes(clone.format))
      .reduce((sum, clone) => sum + effectiveLines(clone), 0);
    if (total > 0) {
      metrics[key] = { value: round((100 * duplicated) / total, 2), unit: '%', better: 'lower' };
    }
  }
}

// ── Dead code, TypeScript (knip) ────────────────────────────
const knip = readJson(args.knip);
if (knip) {
  const issues = knip.issues ?? [];
  const files = [];
  const exports = [];
  const deps = [];
  for (const issue of issues) {
    for (const f of issue.files) files.push(f.name);
    for (const x of [...(issue.exports ?? []), ...(issue.types ?? [])])
      exports.push(`${issue.file}: ${x.name}`);
    for (const kind of ['dependencies', 'devDependencies', 'unlisted', 'binaries']) {
      for (const x of issue[kind] ?? []) deps.push(`${issue.file}: ${x.name} (${kind})`);
    }
  }
  metrics['deadCode.tsFiles'] = itemMetric(files);
  metrics['deadCode.tsExports'] = itemMetric(exports);
  metrics['deadCode.npmDependencies'] = itemMetric(deps);
}

// ── Dead code, static state, complexity — Java (PMD) ────────
const pmdRaw = read(args.pmd);
if (pmdRaw) {
  const groups = { dead: [], statics: [], complexity: [] };
  const fileRe = /<file name="([^"]*)">([\s\S]*?)<\/file>/g;
  const violationRe = /<violation\b([^>]*)>([\s\S]*?)<\/violation>/g;
  for (const [, rawName, body] of pmdRaw.matchAll(fileRe)) {
    const file = unescapeXml(rawName).replace(/^.*?\/src\/main\/java\//, '');
    for (const [, attrs, text] of body.matchAll(violationRe)) {
      const rule = /rule="([^"]*)"/.exec(attrs)?.[1] ?? '';
      const message = unescapeXml(text).trim();
      // The key leaves standalone numbers out: a method whose complexity moves
      // from 17 to 18 is the same finding, not a resolved one and a new one.
      // Digits inside a name stay, or sha256() and sha512() would share a key.
      const item = {
        key: `${file} ${rule} ${message.replace(/\b\d+\b/g, '#')}`,
        text: `${file}: ${message}`,
      };
      if (rule.startsWith('Unused')) groups.dead.push(item);
      else if (rule === 'NonFinalStaticField') groups.statics.push(item);
      else if (rule === 'CognitiveComplexity') groups.complexity.push(item);
    }
  }
  metrics['deadCode.java'] = itemMetric(groups.dead);
  metrics['staticState.java'] = itemMetric(groups.statics);
  metrics['complexity.java'] = itemMetric(groups.complexity);
}

// ── Coverage ────────────────────────────────────────────────
const jacocoRaw = read(args.jacoco);
if (jacocoRaw) {
  const [header, ...rows] = jacocoRaw.trim().split('\n');
  const col = Object.fromEntries(header.split(',').map((name, i) => [name, i]));
  const sum = (name) => rows.reduce((s, row) => s + Number(row.split(',')[col[name]]), 0);
  // A CSV with no rows (or no branches) has nothing to divide by; leave the
  // metric out rather than report NaN, which JSON writes as null.
  const pct = (missed, covered) => {
    const total = sum(missed) + sum(covered);
    return total > 0 ? round((100 * sum(covered)) / total, 1) : null;
  };
  for (const [key, prefix] of [
    ['coverage.apiLines', 'LINE'],
    ['coverage.apiBranches', 'BRANCH'],
  ]) {
    const value = pct(`${prefix}_MISSED`, `${prefix}_COVERED`);
    if (value !== null) metrics[key] = { value, unit: '%', better: 'higher' };
  }
}

const jest = readJson(args.jest);
if (jest?.total) {
  const { total } = jest;
  metrics['coverage.webLines'] = { value: round(total.lines.pct, 1), unit: '%', better: 'higher' };
  metrics['coverage.webBranches'] = {
    value: round(total.branches.pct, 1),
    unit: '%',
    better: 'higher',
  };
}

// ── Security: dependency advisories (OSV) and code scanning (CodeQL) ──
// A pull request run also reads both for main, in the same run: --osv-base is
// main scanned against today's advisory database, and main's code scanning
// alerts as they stand now. They go into `sameRunBase`, which report.mjs
// prefers to main's stored baseline for these rows. That baseline can be days
// old, and an advisory published since would otherwise read as added by this
// pull request.
const sameRunBase = {};

function dependencyMetrics(path) {
  const report = readJson(path);
  if (!report) return null;
  const found = advisories(report);
  return {
    'security.depsHigh': itemMetric(found.filter(isHigh)),
    'security.depsOther': itemMetric(found.filter((a) => !isHigh(a))),
  };
}
Object.assign(metrics, dependencyMetrics(args.osv));
Object.assign(sameRunBase, dependencyMetrics(args['osv-base']));

function alertList(path) {
  const raw = readJson(path);
  // `gh api --paginate --slurp` writes one array per page.
  return Array.isArray(raw) ? raw.flat() : null;
}

function describeAlert(alert) {
  const rule = alert.rule ?? {};
  const level = rule.security_severity_level ?? rule.severity ?? 'unrated';
  const where = alert.most_recent_instance?.location;
  const place = where ? `${where.path}:${where.start_line}` : 'location unknown';
  const owasp = owaspCategory(rule.tags ?? []);
  return `#${alert.number} ${rule.id} (${level}${owasp ? `, ${owasp}` : ''}) ${place}`;
}

// OWASP Top 10:2025, each category's "List of Mapped CWEs" as published on
// top10.owasp.org/2025. A CWE in no list gets no category; that is the list's
// answer, not a gap to fill by guessing.
const OWASP_2025 = {
  'A01 Broken Access Control':
    '22 23 36 59 61 65 200 201 219 276 281 282 283 284 285 352 359 377 379 402 424 425 441 497 538 540 548 552 566 601 615 639 668 732 749 862 863 918 922 1275',
  'A02 Security Misconfiguration': '5 11 13 15 16 260 315 489 526 547 611 614 776 942 1004 1174',
  'A03 Software Supply Chain Failures': '447 1035 1104 1329 1357 1395',
  'A04 Cryptographic Failures':
    '261 296 319 320 321 322 323 324 325 326 327 328 329 330 331 332 334 335 336 337 338 340 342 347 523 757 759 760 780 916 1240 1241',
  'A05 Injection':
    '20 74 76 77 78 79 80 83 86 88 89 90 91 93 94 95 96 97 98 99 103 104 112 113 114 115 116 129 159 470 493 500 564 610 643 644 917',
  'A06 Insecure Design':
    '73 183 256 266 269 286 311 312 313 316 362 382 419 434 436 444 451 454 472 501 522 525 539 598 602 628 642 646 653 656 657 676 693 799 807 841 1021 1022 1125',
  'A07 Authentication Failures':
    '258 259 287 288 289 290 291 293 294 295 297 298 299 300 302 303 304 305 306 307 308 309 346 350 384 521 613 620 640 798 940 941 1390 1391 1392 1393',
  'A08 Software or Data Integrity Failures':
    '345 353 426 427 494 502 506 509 565 784 829 830 915 926',
  'A09 Security Logging and Alerting Failures': '117 221 223 532 778',
  'A10 Mishandling of Exceptional Conditions':
    '209 215 234 235 248 252 274 280 369 390 391 394 396 397 460 476 478 484 550 636 703 754 755 756',
};
const CWE_TO_OWASP = new Map(
  Object.entries(OWASP_2025).flatMap(([category, cwes]) =>
    cwes.split(' ').map((cwe) => [Number(cwe), category.replace(' ', ':2025 ')])
  )
);

// CodeQL tags a rule `external/cwe/cwe-079`; the first CWE with a category wins.
function owaspCategory(tags) {
  for (const tag of tags) {
    const cwe = /^external\/cwe\/cwe-0*(\d+)$/.exec(tag)?.[1];
    const category = cwe && CWE_TO_OWASP.get(Number(cwe));
    if (category) return category;
  }
  return null;
}

// --codeql-main is every alert main has had, fixed ones too; --codeql-pr, on a
// pull request only, the alerts CodeQL found in its head commit. That second
// list is not a census: on a pull request CodeQL analyses only the code the
// pull request changes. So the pull request's count is main's open alerts plus
// the ones it adds, and a fix counts once it is on main.
//
// The repository is public, and so are this file (an artifact) and the comment
// made from it. An alert open on main is a vulnerability nobody has fixed yet,
// so it goes in as its number alone: enough to count it, and it says nothing.
// Only an alert main has never had, one this pull request introduces, carries
// its rule and location. "Never": a branch cut before main fixed an alert
// still carries it, and that one is main's history, not this pull request's.
const mainAlerts = alertList(args['codeql-main']);
const prAlerts = alertList(args['codeql-pr']);
const isPullRequest = args['codeql-pr'] !== undefined;
if (mainAlerts) {
  const knownOnMain = new Set(mainAlerts.map((alert) => alert.number));
  const inChangedCode = new Set((prAlerts ?? []).map((alert) => alert.number));
  const openOnMain = mainAlerts
    .filter((alert) => alert.state === 'open')
    .map(({ number }) => ({
      key: `codeql#${number}`,
      // For the review: a finding on a line the pull request changed is its
      // to fix (ADR 007), and still nothing to describe here.
      text: inChangedCode.has(number)
        ? `#${number}, in code this pull request changes`
        : `#${number}`,
    }));
  if (!isPullRequest) {
    metrics['security.codeql'] = itemMetric(openOnMain);
  } else {
    sameRunBase['security.codeql'] = itemMetric(openOnMain);
    if (prAlerts) {
      const added = prAlerts.filter((alert) => !knownOnMain.has(alert.number));
      metrics['security.codeql'] = itemMetric([
        ...openOnMain,
        ...added.map((alert) => ({ key: `codeql#${alert.number}`, text: describeAlert(alert) })),
      ]);
    }
  }
}

const output = { commit: args.commit ?? null, generatedAt: new Date().toISOString(), metrics };
if (Object.keys(sameRunBase).length) {
  output.sameRunBase = { commit: args['base-commit'] ?? null, metrics: sameRunBase };
}
writeFileSync(args.out, JSON.stringify(output, null, 2) + '\n');
console.log(`collect: ${Object.keys(metrics).length} metrics written to ${args.out}`);

// ── helpers ─────────────────────────────────────────────────
function itemMetric(items) {
  const normalised = items.map((item) =>
    typeof item === 'string' ? { key: item, text: item } : item
  );
  return { value: normalised.length, better: 'lower', items: normalised };
}

function round(n, digits) {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

function unescapeXml(s) {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}
