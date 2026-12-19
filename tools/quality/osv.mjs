// Dependency advisories out of an OSV-Scanner JSON report: one finding per
// advisory and package. collect.mjs turns them into report rows and
// osv-gate.mjs fails a pull request that adds a high or critical one; both
// read them through here, so the row and the check cannot disagree about which
// advisories a pull request added.

/** CVSS base score from which an advisory counts as high (critical from 9). */
export const HIGH = 7;

// GitHub's own rating, for the advisories OSV has no CVSS vector for. A
// MODERATE one lands on 4, the bottom of CVSS "medium"; enough to sort it,
// never enough to fail the gate.
const RATED = { CRITICAL: 9, HIGH: 7, MODERATE: 4, LOW: 0.1 };

export function advisories(report) {
  const found = new Map();
  for (const result of report?.results ?? []) {
    for (const pkg of result.packages ?? []) {
      const { name, version, ecosystem } = pkg.package;
      for (const group of pkg.groups ?? []) {
        // A group is one advisory under all its aliases (GHSA, CVE, …).
        const id = group.ids.find((x) => x.startsWith('GHSA-')) ?? group.ids[0];
        // No version in the key: a bump that leaves the package affected by
        // the same advisory is the same finding, not a resolved one and a new
        // one. The same package in two lockfiles is one finding too.
        const key = `${id} ${ecosystem}:${name}`;
        if (found.has(key)) continue;
        const { score, scored } = severity(group, pkg.vulnerabilities ?? []);
        const rating = scored ? `${level(score)} ${score}` : level(score);
        found.set(key, { key, text: `${id} (${rating}) ${name}@${version}`, score });
      }
    }
  }
  return [...found.values()].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
}

export const isHigh = (advisory) => (advisory.score ?? 0) >= HIGH;

function severity(group, vulnerabilities) {
  const score = Number.parseFloat(group.max_severity);
  if (Number.isFinite(score)) return { score, scored: true };
  const rated = vulnerabilities
    .filter((v) => group.ids.includes(v.id))
    .map((v) => RATED[v.database_specific?.severity])
    .filter((s) => s !== undefined);
  return { score: rated.length ? Math.max(...rated) : null, scored: false };
}

function level(score) {
  if (score === null) return 'unrated';
  if (score >= 9) return 'critical';
  if (score >= HIGH) return 'high';
  if (score >= 4) return 'medium';
  return 'low';
}
