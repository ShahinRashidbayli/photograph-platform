#!/usr/bin/env node
// Reads the raw tool reports and writes one metrics.json for report.mjs.
//
//   node tools/quality/collect.mjs --out metrics.json \
//     --jscpd jscpd-report.json --knip knip.json --pmd pmd.xml \
//     --jacoco jacoco.csv --jest coverage-summary.json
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

const { values: args } = parseArgs({
  options: {
    out: { type: 'string' },
    commit: { type: 'string' },
    jscpd: { type: 'string' },
    knip: { type: 'string' },
    pmd: { type: 'string' },
    jacoco: { type: 'string' },
    jest: { type: 'string' },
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

writeFileSync(
  args.out,
  JSON.stringify(
    { commit: args.commit ?? null, generatedAt: new Date().toISOString(), metrics },
    null,
    2
  ) + '\n'
);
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
