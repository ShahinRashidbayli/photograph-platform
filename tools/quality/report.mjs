#!/usr/bin/env node
// Turns this run's metrics.json, and the base branch's when there is one,
// into the Markdown the pull request comment and the job summary show.
//
//   node tools/quality/report.mjs --head metrics.json [--base base.json] \
//     [--base-name release/1.1.0] --out report.md
//
// --base-name is the branch the pull request lands on: the current release
// branch, or main for a release or hotfix PR. It only names that branch in
// the text.
//
// Report only. Nothing here exits non-zero on a worse number: the plan is to
// watch the numbers for a while before deciding which of them should gate.
// The one gate on these numbers is osv-gate.mjs, its own CI check: a high or
// critical dependency advisory the pull request adds (ADR 007).

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const { values: args } = parseArgs({
  options: {
    head: { type: 'string' },
    base: { type: 'string' },
    'base-name': { type: 'string', default: 'main' },
    out: { type: 'string' },
  },
});
const BASE = args['base-name'];

// The comment job finds its earlier comment by this first line, and edits it
// instead of adding a new one on every push.
const MARKER = '<!-- code-quality-report -->';

const ROWS = [
  ['Security', 'security.codeql', 'Open code scanning alerts (CodeQL)'],
  ['Security', 'security.depsHigh', 'Dependency advisories, high or critical'],
  ['Security', 'security.depsOther', 'Dependency advisories, medium, low or unrated'],
  ['Duplication', 'duplication.java', 'Duplicated lines, Java'],
  ['Duplication', 'duplication.ts', 'Duplicated lines, TypeScript'],
  ['Dead code', 'deadCode.java', 'Unused private members and locals, Java'],
  ['Dead code', 'deadCode.tsFiles', 'Unused files, TypeScript'],
  ['Dead code', 'deadCode.tsExports', 'Unused exports and types, TypeScript'],
  ['Dead code', 'deadCode.npmDependencies', 'Unused or unlisted npm dependencies'],
  ['Static state', 'staticState.java', 'Static fields that are not final, Java'],
  ['Complexity', 'complexity.java', 'Methods at cognitive complexity 15 or more, Java'],
  ['Coverage', 'coverage.apiLines', 'Line coverage, API'],
  ['Coverage', 'coverage.apiBranches', 'Branch coverage, API'],
  ['Coverage', 'coverage.webLines', 'Line coverage, web (components, lib)'],
  ['Coverage', 'coverage.webBranches', 'Branch coverage, web (components, lib)'],
];

const head = JSON.parse(readFileSync(args.head, 'utf8'));
const stored =
  args.base && existsSync(args.base) ? JSON.parse(readFileSync(args.base, 'utf8')) : null;
// The base branch as this same run read it (collect.mjs: security rows only) wins over the
// stored baseline, which can be days old.
const sameRun = head.sameRunBase ?? null;
const baseFor = (key) => sameRun?.metrics[key] ?? stored?.metrics[key];
const base = stored || sameRun;

const out = [MARKER, '### Code quality', ''];
out.push(
  stored
    ? `Compared with \`${BASE}\` at ${shortSha(stored.commit)}. Report only: nothing here fails the build.`
    : `No baseline from \`${BASE}\` yet, so there is nothing to compare with; the first run on \`${BASE}\` after this report lands records one. Report only: nothing here fails the build.`
);
out.push('');
out.push(base ? `| | Metric | ${BASE} | this PR | Δ |` : '| | Metric | this PR |');
out.push(base ? '|---|---|---:|---:|---:|' : '|---|---|---:|');

let lastGroup = '';
for (const [group, key, label] of ROWS) {
  const h = head.metrics[key];
  const b = baseFor(key);
  const groupCell = group === lastGroup ? '' : `**${group}**`;
  lastGroup = group;
  if (base) {
    out.push(`| ${groupCell} | ${label} | ${fmt(b)} | ${fmt(h)} | ${delta(b, h)} |`);
  } else {
    out.push(`| ${groupCell} | ${label} | ${fmt(h)} |`);
  }
}

// What this pull request added, by name. A count that stayed level can still
// hide one finding fixed and another introduced.
if (base) {
  const added = [];
  let resolved = 0;
  for (const [, key, label] of ROWS) {
    const h = head.metrics[key];
    const b = baseFor(key);
    if (!h?.items || !b?.items) continue;
    const before = new Set(b.items.map((i) => i.key));
    const after = new Set(h.items.map((i) => i.key));
    const fresh = h.items.filter((i) => !before.has(i.key));
    resolved += b.items.filter((i) => !after.has(i.key)).length;
    if (fresh.length) added.push({ label, fresh });
  }
  const count = added.reduce((n, a) => n + a.fresh.length, 0);
  out.push('');
  if (count) {
    out.push(`<details><summary>New findings in this pull request: ${count}</summary>`, '');
    for (const { label, fresh } of added) {
      out.push(`**${label}**`, '');
      for (const item of fresh.slice(0, 20)) out.push(`- ${codeSpan(item.text)}`);
      if (fresh.length > 20) out.push(`- … and ${fresh.length - 20} more`);
      out.push('');
    }
    out.push('</details>');
  } else {
    out.push('No new findings in this pull request.');
  }
  if (resolved) out.push('', `Resolved in this pull request: ${resolved}.`);
}

if (sameRun) {
  out.push(
    '',
    `Security rows compare with \`${BASE}\` at ${shortSha(sameRun.commit)} as this run read it, ` +
      `so an advisory published since the last run on \`${BASE}\` counts on both sides.`
  );
}

out.push(
  '',
  `<sub>Security: CodeQL analyses only the code a pull request changes, so its column is the alerts open on \`${BASE}\` plus the ones it adds; a fix counts once it is on \`${BASE}\`. ` +
    `Alerts already on \`${BASE}\` are counted and never described, because the repository is public. ` +
    'Dependency advisories: OSV-Scanner; a high or critical one this pull request adds fails the Dependency scan check. ' +
    'Duplication: jscpd, imports left out. Dead code: knip (TypeScript), PMD (Java). ' +
    'Coverage: JaCoCo, Jest. Rules: `tools/quality/`, `apps/api/pmd-ruleset.xml`.</sub>'
);

writeFileSync(args.out, out.join('\n') + '\n');
console.log(`report: written to ${args.out}`);

// ── helpers ─────────────────────────────────────────────────
function fmt(m) {
  if (m === undefined) return '—';
  return m.unit === '%' ? `${m.value} %` : String(m.value);
}

function delta(b, h) {
  if (b === undefined || h === undefined) return '';
  const d = Math.round((h.value - b.value) * 100) / 100;
  if (d === 0) return '=';
  const better = h.better === 'higher' ? d > 0 : d < 0;
  const sign = d > 0 ? '+' : '−';
  return `${sign}${Math.abs(d)} ${better ? '✅' : '⚠️'}`;
}

function shortSha(sha) {
  return sha ? `\`${sha.slice(0, 7)}\`` : 'the last recorded run';
}

// A finding's text comes from source code and may hold backticks; a fence
// longer than its longest run keeps it from closing the span early and
// turning the rest into Markdown.
function codeSpan(text) {
  const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length));
  const fence = '`'.repeat(longest + 1);
  const pad = longest ? ' ' : '';
  return `${fence}${pad}${text}${pad}${fence}`;
}
