# 007 — Gate what a pull request introduces; report everything else

**Status:** Accepted (2026-12-06) · **Phase 1** (security) implemented in the
pull request that added this ADR.
**Related:** `.github/workflows/ci.yml` (jobs `osv`, `quality`), `tools/quality/`,
`.claude/CLAUDE.md` › Security findings (public repo)

## Context

The code-quality report (`tools/quality/`) posts duplication, dead code,
complexity and coverage on every pull request, compared with `main`, and
gates nothing. Security, maintainability, test quality, architecture and
performance were not in it, and the agent review did not act on any of it.

`main` is not clean. On 2026-12-06 the resolved Java tree held 64 high or
critical dependency advisories, most through the Spring Boot 3.4.7 parent
(Tomcat, Netty, Spring Framework and Security). OWASP Dependency-Check, the
only scan of that tree, ran weekly and needed an NVD key it no longer had.

## Decision

1. **A gate judges only what the pull request introduces.** It never judges
   the state of `main` and never an absolute threshold. A check that is red
   for something the pull request did not cause gets bypassed, then
   disabled. Three things block:
   - a high or critical dependency advisory the pull request adds (job `osv`);
   - a high or critical code scanning alert the pull request adds (the code
     scanning rule of the `main` ruleset);
   - a secret in a push (GitHub push protection).

   Everything else is report-only, with the Δ against `main` and the findings
   the pull request added listed by name. A metric moves to a ratchet once its
   numbers have been watched for a while. Exception: architecture *rules*
   (Phase 3) block, with a baseline of known violations, as ArchUnit's
   `FreezingArchRule` already does for Java.
   - *Rejected: gating on the whole tree,* as `npm audit` does. The npm tree
     is clean enough for that, with an allowlist for exceptions
     (`scripts/audit-gate.sh`). The Java tree would fail every pull request
     until the Spring Boot upgrade lands.
2. **OSV-Scanner replaces OWASP Dependency-Check.** It resolves `pom.xml` as
   Maven does: checked against `mvn dependency:list`, all 198 artifacts at the
   same versions, parent BOM and transitive dependencies included. It needs no
   NVD key and runs in under a minute, so it runs on every pull request. It
   scans the merge commit and its `main` in one job, against one advisory
   database, so an advisory published overnight lands on both sides and blocks
   nothing. An advisory with no fix, accepted on purpose, goes into
   `osv-scanner.toml` with a reason and an `ignoreUntil`.
   - *Rejected: Dependency-Check per pull request.* Several minutes of NVD
     downloads and a key, which is what kept it weekly.
   - *Rejected: `dependency-review-action` alone.* It reads `pom.xml`
     statically and misses versions set by the parent and every transitive
     dependency. It stays for npm.
3. **No SonarQube or SonarCloud.** The countable metrics they would add come
   from rule sets we can run inside the report: PMD design rules for Java,
   `eslint-plugin-sonarjs` for TypeScript (Phase 3). The composites (technical
   debt ratio, Maintainability Index) never point at a line to change. A
   second dashboard with its own quality gate would compete with this one.
4. **The review agent works from the tool output** (Phase 2). The workflow
   waits for CI and hands the agent the report's data as a primary source.
   Review gains a third axis, Quality. The agent:
   - fixes the findings the pull request introduced, and pre-existing findings
     on lines it changed;
   - asks a person, with a recommended answer, when a fix needs judgement.
     Examples: a behaviour or API contract change, a major dependency bump, an
     advisory with no fix, a security hotspot, changing an architecture rule,
     accepting a regression;
   - never handles a leaked secret. Rotation is a person's job.
5. **Order of work, one pull request per phase:**
   1. Security.
   2. Review.
   3. Maintainability and architecture.
   4. Test quality: mutation testing on changed files, flaky tests, test time.
   5. Performance: bundle size Δ, a query-count helper against N+1.

   Slow methods, memory leaks and performance regressions wait for a
   benchmark environment.

## Consequences

- The disclosure rule shapes the report. CodeQL alerts open on `main` appear
  as numbers only, in the comment and in the artifacts. Only an alert the pull
  request adds is described, with its rule, OWASP Top 10:2025 category and
  location.
- On a pull request, CodeQL analyses only the changed code. The report's
  pull request column is therefore `main`'s open alerts plus the added ones,
  and a fix counts once it is on `main`.
- The advisories already on `main` stay until someone upgrades. No gate forces
  that. The report names them on every pull request, and Dependabot opens the
  upgrades.
- The OSV-Scanner binary is pinned by version and checksum in `ci.yml`.
  Dependabot does not see that pin, so bump it by hand.
