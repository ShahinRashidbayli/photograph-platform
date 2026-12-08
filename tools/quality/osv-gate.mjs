#!/usr/bin/env node
// Fails when the pull request adds a high or critical dependency advisory.
//
//   node tools/quality/osv-gate.mjs --head head.json --base base.json [--summary $GITHUB_STEP_SUMMARY]
//
// head.json and base.json are OSV-Scanner reports of the merge commit and of
// the branch it lands on, scanned in the same job against the same advisory
// database. That is the point of scanning both: an advisory published
// overnight affects both sides alike and fails nothing here, so a pull request
// is only ever stopped by what it brings in. What is already there shows in
// the code-quality report, where it is counted and named, and Dependabot opens
// the upgrades for it.
//
// An advisory with no fix, accepted on purpose, goes into osv-scanner.toml
// beside its lockfile ([[IgnoredVulns]] with a reason and an ignoreUntil), so
// the exception is reviewed in the pull request that adds it.

import { appendFileSync, readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { advisories, isHigh } from './osv.mjs';

const { values: args } = parseArgs({
  options: {
    head: { type: 'string' },
    base: { type: 'string' },
    summary: { type: 'string' },
  },
});

// A scan that did not finish cannot clear a pull request, so a missing or
// broken report fails the check rather than passing it.
function load(path, side) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    finish(
      [`Dependency scan: no readable report for ${side} (${path}), so nothing can be compared.`],
      2
    );
  }
}

const head = advisories(load(args.head, 'this pull request'));
const before = new Set(advisories(load(args.base, 'the branch it lands on')).map((a) => a.key));
const added = head.filter((a) => isHigh(a) && !before.has(a.key));

if (added.length === 0) {
  finish(['Dependency scan: this pull request adds no high or critical advisory.'], 0);
}
finish(
  [
    `Dependency scan: this pull request adds ${added.length} high or critical ${added.length === 1 ? 'advisory' : 'advisories'}:`,
    '',
    ...added.map((a) => `- ${a.text}`),
    '',
    'Upgrade to a version the advisory lists as fixed. If none exists and the risk is',
    'accepted, add an [[IgnoredVulns]] entry with a reason to osv-scanner.toml beside the lockfile.',
  ],
  1
);

function finish(lines, code) {
  const text = lines.join('\n') + '\n';
  process.stdout.write(text);
  if (args.summary) appendFileSync(args.summary, text);
  process.exit(code);
}
