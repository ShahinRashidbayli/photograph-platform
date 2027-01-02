// Tests for collect.mjs, report.mjs and osv-gate.mjs, run through their real command lines
// on small hand-written reports. Two bugs the review of #218 found (finding
// keys that merged sha256() and sha512(), backticks breaking the comment)
// would have failed here first.
//
//   node --test tools/quality/quality.test.mjs

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const COLLECT = join(HERE, 'collect.mjs');
const REPORT = join(HERE, 'report.mjs');
const GATE = join(HERE, 'osv-gate.mjs');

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

// OSV-Scanner's JSON, cut down to the fields osv.mjs reads.
function osvPackage(name, version, groups, vulnerabilities = []) {
  return { package: { name, version, ecosystem: 'Maven' }, groups, vulnerabilities };
}
const group = (id, maxSeverity) => ({ ids: [id], aliases: [id], max_severity: maxSeverity });

function osv(tomcatVersion, extra = []) {
  return {
    results: [
      {
        source: { path: '/w/apps/api/pom.xml' },
        packages: [
          osvPackage('org.apache.tomcat:tomcat-core', tomcatVersion, [
            group('GHSA-crit-0000-0001', '9.8'),
            group('GHSA-medi-0000-0002', '5.3'),
          ]),
          // No CVSS vector: GitHub's own rating decides.
          osvPackage(
            'io.netty:netty-codec',
            '4.1.0',
            [group('GHSA-nosc-0000-0003', '')],
            [{ id: 'GHSA-nosc-0000-0003', database_specific: { severity: 'HIGH' } }]
          ),
          ...extra,
        ],
      },
      // The same advisory on the same package in a second lockfile is one finding.
      {
        source: { path: '/w/tools/pom.xml' },
        packages: [
          osvPackage('org.apache.tomcat:tomcat-core', tomcatVersion, [
            group('GHSA-crit-0000-0001', '9.8'),
          ]),
        ],
      },
    ],
  };
}

const alert = (number, ruleId, cwe, path, state = 'open') => ({
  number,
  state,
  rule: { id: ruleId, security_severity_level: 'high', tags: ['security', `external/cwe/${cwe}`] },
  most_recent_instance: { location: { path, start_line: 42 } },
});
// main.json holds every alert main has had (one page per array); #9 is fixed
// there, but a branch cut before the fix still carries it.
const MAIN_ALERTS = [
  [alert(10, 'java/old-finding', 'cwe-352', 'secret/Place.java')],
  [alert(9, 'java/fixed-finding', 'cwe-089', 'secret/Fixed.java', 'fixed')],
];
const PR_ALERTS = [
  [alert(10, 'java/old-finding', 'cwe-352', 'secret/Place.java')],
  [alert(9, 'java/fixed-finding', 'cwe-089', 'secret/Fixed.java')],
  [alert(11, 'js/xss', 'cwe-079', 'apps/web/src/New.tsx')],
];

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

function collectAll(dir, inputs) {
  const out = join(dir, `metrics-${Math.random().toString(36).slice(2)}.json`);
  const args = [COLLECT, '--out', out, '--commit', 'abc1234def', '--base-commit', 'main999888'];
  for (const [name, path] of Object.entries(inputs)) args.push(`--${name}`, path);
  execFileSync(process.execPath, args, { stdio: 'pipe' });
  return JSON.parse(readFileSync(out, 'utf8'));
}

function gate(dir, head, base) {
  const args = [GATE, '--head', head, '--base', base];
  const run = spawnSync(process.execPath, args, { encoding: 'utf8' });
  return { code: run.status, out: run.stdout };
}

function report(dir, headMetrics, baseMetrics, sameRunBase, extra = []) {
  const head = file(dir, 'head.json', {
    commit: 'head123',
    metrics: headMetrics,
    ...(sameRunBase && { sameRunBase: { commit: 'same777666', metrics: sameRunBase } }),
  });
  const out = join(dir, 'report.md');
  const args = [REPORT, '--head', head, '--out', out, ...extra];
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

// ── security ────────────────────────────────────────────────

test('one dependency finding per advisory and package, with no version in its key', () => {
  const dir = workdir();
  const m = collect(dir, { osv: file(dir, 'osv.json', osv('10.1.42')) });
  assert.deepEqual(
    m['security.depsHigh'].items.map((i) => i.text),
    [
      'GHSA-crit-0000-0001 (critical 9.8) org.apache.tomcat:tomcat-core@10.1.42',
      'GHSA-nosc-0000-0003 (high) io.netty:netty-codec@4.1.0',
    ]
  );
  assert.equal(
    m['security.depsHigh'].items[0].key,
    'GHSA-crit-0000-0001 Maven:org.apache.tomcat:tomcat-core'
  );
  assert.equal(m['security.depsOther'].value, 1);
});

test('main scanned in the same run is written as sameRunBase, with its commit', () => {
  const dir = workdir();
  const out = collectAll(dir, {
    osv: file(dir, 'head.json', osv('10.1.44')),
    'osv-base': file(dir, 'base.json', osv('10.1.42')),
  });
  assert.equal(out.sameRunBase.commit, 'main999888');
  assert.equal(out.sameRunBase.metrics['security.depsHigh'].value, 2);
  assert.equal(out.metrics['security.depsHigh'].value, 2);
});

test("a PR counts main's open alerts plus its own; only its own are described", () => {
  const dir = workdir();
  const out = collectAll(dir, {
    'codeql-pr': file(dir, 'pr.json', PR_ALERTS),
    'codeql-main': file(dir, 'main.json', MAIN_ALERTS),
  });
  // #9 is fixed on main: not counted, and not described either.
  assert.deepEqual(
    out.metrics['security.codeql'].items.map((i) => i.text),
    [
      '#10, in code this pull request changes',
      '#11 js/xss (high, A05:2025 Injection) apps/web/src/New.tsx:42',
    ]
  );
  assert.deepEqual(
    out.sameRunBase.metrics['security.codeql'].items.map((i) => i.key),
    ['codeql#10']
  );
  assert.doesNotMatch(JSON.stringify(out), /secret\/|old-finding|fixed-finding|cwe-/);
});

test('CodeQL sees only the changed code on a PR, so an alert it did not report is not fixed', () => {
  const dir = workdir();
  const md = report(
    dir,
    collectAll(dir, {
      'codeql-pr': file(dir, 'pr.json', []),
      'codeql-main': file(dir, 'main.json', MAIN_ALERTS),
    }).metrics,
    undefined,
    { 'security.codeql': items('codeql#10') }
  );
  assert.match(md, /Open code scanning alerts \(CodeQL\) \| 1 \| 1 \| = \|/);
  assert.doesNotMatch(md, /Resolved in this pull request/);
});

test('on main, the row is its open alerts, as numbers', () => {
  const dir = workdir();
  const m = collect(dir, { 'codeql-main': file(dir, 'main.json', MAIN_ALERTS) });
  assert.deepEqual(
    m['security.codeql'].items.map((i) => i.text),
    ['#10']
  );
});

test("a PR whose CodeQL run has not finished gets main's column and no count of its own", () => {
  const dir = workdir();
  const out = collectAll(dir, {
    'codeql-pr': join(dir, 'not-written.json'),
    'codeql-main': file(dir, 'main.json', MAIN_ALERTS),
  });
  assert.equal(out.metrics['security.codeql'], undefined);
  assert.equal(out.sameRunBase.metrics['security.codeql'].value, 1);
});

test('CWE-918 is Broken Access Control in the 2025 list, where SSRF moved', () => {
  const dir = workdir();
  const ssrf = [[alert(12, 'java/ssrf', 'cwe-918', 'A.java')]];
  const out = collectAll(dir, {
    'codeql-pr': file(dir, 'pr.json', ssrf),
    'codeql-main': file(dir, 'main.json', []),
  });
  assert.match(out.metrics['security.codeql'].items[0].text, /A01:2025 Broken Access Control/);
});

test('the same-run main wins over the stored baseline for the security rows', () => {
  const advisory = items('GHSA-new-overnight pkg');
  const md = report(
    workdir(),
    { 'security.depsHigh': advisory, 'deadCode.java': items('a') },
    { 'security.depsHigh': items(), 'deadCode.java': items('a') },
    { 'security.depsHigh': advisory }
  );
  assert.match(md, /Dependency advisories, high or critical \| 1 \| 1 \| = \|/);
  assert.match(md, /No new findings in this pull request\./);
  assert.match(md, /Security rows compare with `main` at `same777`/);
});

test('the report names the branch the pull request lands on', () => {
  const md = report(
    workdir(),
    { 'security.depsHigh': items('x'), 'deadCode.java': items('a') },
    { 'security.depsHigh': items(), 'deadCode.java': items('a') },
    { 'security.depsHigh': items() },
    ['--base-name', 'release/1.1.0']
  );
  assert.match(md, /Compared with `release\/1\.1\.0` at `base456`/);
  assert.match(md, /\| \| Metric \| release\/1\.1\.0 \| this PR \| Δ \|/);
  assert.match(md, /Security rows compare with `release\/1\.1\.0` at `same777`/);
  assert.doesNotMatch(md, /`main`|\| main \|/);
});

test('with only the same-run main there is a main column for the security rows', () => {
  const md = report(
    workdir(),
    { 'security.depsHigh': items('x'), 'deadCode.java': items('a') },
    undefined,
    { 'security.depsHigh': items() }
  );
  assert.match(md, /\| \| Metric \| main \| this PR \| Δ \|/);
  assert.match(md, /Dependency advisories, high or critical \| 0 \| 1 \| \+1 ⚠️ \|/);
  assert.match(md, /Unused private members and locals, Java \| — \| 1 \|  \|/);
  assert.match(md, /- `x`/);
});

test('the gate fails on a high advisory the pull request adds, and names it', () => {
  const dir = workdir();
  const added = osvPackage('com.new:lib', '1.0', [group('GHSA-adds-0000-0004', '8.1')]);
  const run = gate(
    dir,
    file(dir, 'h.json', osv('10.1.42', [added])),
    file(dir, 'b.json', osv('10.1.42'))
  );
  assert.equal(run.code, 1);
  assert.match(run.out, /adds 1 high or critical/);
  assert.match(run.out, /GHSA-adds-0000-0004 \(high 8\.1\) com\.new:lib@1\.0/);
  assert.doesNotMatch(run.out, /tomcat/);
});

test('the gate passes a bump that leaves an advisory in place, and a new medium one', () => {
  const dir = workdir();
  const medium = osvPackage('com.new:lib', '1.0', [group('GHSA-medi-0000-0005', '5.0')]);
  const run = gate(
    dir,
    file(dir, 'h.json', osv('10.1.44', [medium])),
    file(dir, 'b.json', osv('10.1.42'))
  );
  assert.equal(run.code, 0, run.out);
});

test('the gate fails when a scan left no readable report', () => {
  const dir = workdir();
  const run = gate(dir, file(dir, 'h.json', osv('10.1.42')), join(dir, 'missing.json'));
  assert.equal(run.code, 2);
  assert.match(run.out, /no readable report for the branch it lands on/);
});
