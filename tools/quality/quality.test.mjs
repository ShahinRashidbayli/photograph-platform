// Tests for collect.mjs and report.mjs, run through their real command lines
// on small hand-written reports. Two bugs the review of #218 found (finding
// keys that merged sha256() and sha512(), backticks breaking the comment)
// would have failed here first.
//
//   node --test tools/quality/quality.test.mjs

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const COLLECT = join(HERE, 'collect.mjs');
const REPORT = join(HERE, 'report.mjs');

// ── fixtures ────────────────────────────────────────────────

const JSCPD = {
  statistics: {
    formats: { java: { lines: 100 }, typescript: { lines: 40 }, tsx: { lines: 60 } },
  },
  duplicates: [
    // Two imports and a blank line, then three lines of code: counts 3.
    { format: 'java', lines: 6, fragment: 'import a.B;\nimport c.D;\n\nclass X {\n  int y;\n}' },
    // Imports and nothing else: counts 0.
    { format: 'java', lines: 2, fragment: 'import a.B;\nimport c.D;' },
    { format: 'tsx', lines: 10, fragment: 'const a = 1;\n'.repeat(10) },
  ],
};

const KNIP = {
  issues: [
    {
      file: 'apps/web/src/a.ts',
      files: [{ name: 'apps/web/src/a.ts' }],
      exports: [{ name: 'foo' }],
      types: [{ name: 'Bar' }],
      dependencies: [],
      devDependencies: [{ name: 'left-pad' }],
      unlisted: [],
      binaries: [],
    },
    // knip leaves out the arrays a file has nothing in.
    { file: 'apps/web/src/b.ts', files: [] },
  ],
};

function pmd(complexity) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<pmd xmlns="http://pmd.sourceforge.net/report/2.0.0" version="7">
<file name="/w/apps/api/src/main/java/com/x/Hash.java">
<violation beginline="3" rule="UnusedPrivateMethod" priority="3">
Avoid unused private methods such as &apos;sha256()&apos;.
</violation>
<violation beginline="4" rule="UnusedPrivateMethod" priority="3">
Avoid unused private methods such as &apos;sha512()&apos;.
</violation>
<violation beginline="9" rule="CognitiveComplexity" priority="3">
The method &apos;run()&apos; has a cognitive complexity of ${complexity}, current threshold is 15
</violation>
<violation beginline="2" rule="NonFinalStaticField" priority="3">
Static field &apos;counter&apos; is not final: state shared by every request and tenant
</violation>
</file>
</pmd>`;
}

const JACOCO = `GROUP,PACKAGE,CLASS,INSTRUCTION_MISSED,INSTRUCTION_COVERED,BRANCH_MISSED,BRANCH_COVERED,LINE_MISSED,LINE_COVERED,COMPLEXITY_MISSED,COMPLEXITY_COVERED,METHOD_MISSED,METHOD_COVERED
api,com.x,A,0,0,1,3,10,30,0,0,0,0
api,com.x,B,0,0,0,0,20,40,0,0,0,0
`;

const JEST = { total: { lines: { pct: 85.88 }, branches: { pct: 75.22 } } };

// ── helpers ─────────────────────────────────────────────────

function workdir() {
  return mkdtempSync(join(tmpdir(), 'quality-test-'));
}

function file(dir, name, content) {
  const path = join(dir, name);
  writeFileSync(path, typeof content === 'string' ? content : JSON.stringify(content));
  return path;
}

function collect(dir, inputs) {
  const out = join(dir, `metrics-${Math.random().toString(36).slice(2)}.json`);
  const args = [COLLECT, '--out', out, '--commit', 'abc1234def'];
  for (const [name, path] of Object.entries(inputs)) args.push(`--${name}`, path);
  execFileSync(process.execPath, args, { stdio: 'pipe' });
  return JSON.parse(readFileSync(out, 'utf8')).metrics;
}

function report(dir, headMetrics, baseMetrics) {
  const head = file(dir, 'head.json', { commit: 'head123', metrics: headMetrics });
  const out = join(dir, 'report.md');
  const args = [REPORT, '--head', head, '--out', out];
  if (baseMetrics) {
    args.push('--base', file(dir, 'base.json', { commit: 'base4567890', metrics: baseMetrics }));
  }
  execFileSync(process.execPath, args, { stdio: 'pipe' });
  return readFileSync(out, 'utf8');
}

const items = (...keys) => ({
  value: keys.length,
  better: 'lower',
  items: keys.map((k) => ({ key: k, text: k })),
});

// ── collect.mjs ─────────────────────────────────────────────

test('duplication leaves leading imports out of each clone', () => {
  const dir = workdir();
  const m = collect(dir, { jscpd: file(dir, 'jscpd.json', JSCPD) });
  assert.equal(m['duplication.java'].value, 3); // 3 of 100 lines
  assert.equal(m['duplication.ts'].value, 10); // 10 of 40 + 60 lines
});

test('knip findings are counted per kind, and missing arrays are empty', () => {
  const dir = workdir();
  const m = collect(dir, { knip: file(dir, 'knip.json', KNIP) });
  assert.equal(m['deadCode.tsFiles'].value, 1);
  assert.equal(m['deadCode.tsExports'].value, 2);
  assert.deepEqual(
    m['deadCode.npmDependencies'].items.map((i) => i.text),
    ['apps/web/src/a.ts: left-pad (devDependencies)']
  );
});

test('PMD findings are grouped, and digits inside a name keep two findings apart', () => {
  const dir = workdir();
  const m = collect(dir, { pmd: file(dir, 'pmd.xml', pmd(17)) });
  const dead = m['deadCode.java'].items;
  assert.equal(dead.length, 2);
  assert.notEqual(dead[0].key, dead[1].key, 'sha256() and sha512() must not share a key');
  assert.equal(dead[0].text, "com/x/Hash.java: Avoid unused private methods such as 'sha256()'.");
  assert.equal(m['staticState.java'].value, 1);
  assert.equal(m['complexity.java'].value, 1);
});

test('a method whose complexity changes is still the same finding', () => {
  const dir = workdir();
  const before = collect(dir, { pmd: file(dir, 'a.xml', pmd(17)) });
  const after = collect(dir, { pmd: file(dir, 'b.xml', pmd(18)) });
  assert.equal(before['complexity.java'].items[0].key, after['complexity.java'].items[0].key);
});

test('coverage is read from the JaCoCo CSV and the Jest summary', () => {
  const dir = workdir();
  const m = collect(dir, {
    jacoco: file(dir, 'jacoco.csv', JACOCO),
    jest: file(dir, 'jest.json', JEST),
  });
  assert.equal(m['coverage.apiLines'].value, 70); // 70 of 100 lines
  assert.equal(m['coverage.apiBranches'].value, 75); // 3 of 4 branches
  assert.equal(m['coverage.webLines'].value, 85.9);
  assert.equal(m['coverage.webBranches'].value, 75.2);
});

test('a missing, truncated or empty input leaves its metrics out instead of failing', () => {
  const dir = workdir();
  const m = collect(dir, {
    jscpd: join(dir, 'does-not-exist.json'),
    knip: file(dir, 'knip.json', '{"issues": ['),
    jacoco: file(dir, 'jacoco.csv', JACOCO.split('\n')[0] + '\n'),
    jest: file(dir, 'jest.json', JEST),
  });
  assert.deepEqual(Object.keys(m).sort(), ['coverage.webBranches', 'coverage.webLines']);
});

// ── report.mjs ──────────────────────────────────────────────

test('the report starts with the marker the comment job looks for', () => {
  const md = report(workdir(), { 'deadCode.java': items() });
  assert.equal(md.split('\n')[0], '<!-- code-quality-report -->');
});

test('without a baseline there is only the pull request column', () => {
  const md = report(workdir(), { 'deadCode.java': items('a') });
  assert.match(md, /\| \| Metric \| this PR \|/);
  assert.doesNotMatch(md, /\| main \|/);
});

test('each delta is judged by the direction that counts as better', () => {
  const md = report(
    workdir(),
    {
      'duplication.java': { value: 2.5, unit: '%', better: 'lower' },
      'coverage.apiLines': { value: 80, unit: '%', better: 'higher' },
      'deadCode.java': items('a'),
    },
    {
      'duplication.java': { value: 2, unit: '%', better: 'lower' },
      'coverage.apiLines': { value: 79, unit: '%', better: 'higher' },
      'deadCode.java': items('a'),
    }
  );
  assert.match(md, /Duplicated lines, Java \| 2 % \| 2\.5 % \| \+0\.5 ⚠️ \|/);
  assert.match(md, /Line coverage, API \| 79 % \| 80 % \| \+1 ✅ \|/);
  assert.match(md, /Unused private members and locals, Java \| 1 \| 1 \| = \|/);
});

test('findings the pull request adds are named, and the ones it removes are counted', () => {
  const md = report(
    workdir(),
    { 'deadCode.java': items('kept', 'added') },
    { 'deadCode.java': items('kept', 'gone') }
  );
  assert.match(md, /New findings in this pull request: 1/);
  assert.match(md, /- `added`/);
  assert.doesNotMatch(md, /- `kept`/);
  assert.match(md, /Resolved in this pull request: 1\./);
});

test('a backtick in a finding cannot end its code span', () => {
  const md = report(workdir(), { 'deadCode.java': items('a`b') }, { 'deadCode.java': items() });
  assert.match(md, /- `` a`b ``/);
});
