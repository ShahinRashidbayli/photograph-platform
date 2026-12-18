# What running Fotolio in production still needs

Research for [#252 "What does running Fotolio in production still need?"](https://github.com/ShahinRashidbayli/photograph-platform/issues/252),
the infrastructure ticket of the map [#249 "Launch-readiness audit"](https://github.com/ShahinRashidbayli/photograph-platform/issues/249).

- **Commit audited:** `082318914a85941e66322f7d576f1cbccf04d1ea`, the tip of `release/1.0.0` (merge of #245, 2026-12-08).
- **Sources read:** 2026-12-18.
- **Citations:** code and docs as `path:line` at that commit. Outside services as `[KEY]`, listed at the end. Vendor docs change, so re-check a `[KEY]` before acting on it.
- **Short paths:** a Java class name is the unique file of that name under `apps/api/src/main/java/com/photographplatform/api/` (tests under `apps/api/src/test/java/…`). Also:
  - `application.yml` = `apps/api/src/main/resources/application.yml`; `V11__tenant_rls.sql` is in `apps/api/src/main/resources/db/migration/`;
  - `docker-entrypoint.sh` = `apps/api/docker-entrypoint.sh`;
  - `middleware.ts` = `apps/web/src/middleware.ts`; `next.config.mjs` = `apps/web/next.config.mjs`;
  - `legal-content.ts` = `apps/web/src/lib/legal-content.ts`; `de/auth.ts` = `apps/web/src/lib/i18n/locales/de/auth.ts`;
  - `001-…md`, `002-…md`, `005-…md` are in `docs/adr/`; `ci.yml` and `release.yml` are in `.github/workflows/`.
- **Scope:** this report only lists the options for each gap. Choosing between them is the job of the infrastructure grilling, [#257](https://github.com/ShahinRashidbayli/photograph-platform/issues/257).
- **Not covered:** security findings belong to the security axis (#251) and are not covered here.

## Question

What would it take to run `release/1.0.0` as production for paying Studios on the Starter plan, the Pro plan and the Studio plan, and what is missing today?

## Answer

**Verdict: weak.**

The application is ready to be operated:
- one image with two modes, so migrating and serving are separate steps;
- jobs and the outbox are safe with more than one replica;
- logs are JSON, with a written rule and tests that keep personal data out;
- startup refuses half-configured email, storage and Stripe settings.

Almost nothing around the application exists yet:
- no environment;
- no domain pointing at Fotolio;
- no chosen email provider;
- no Stripe live setup;
- no backups of the database or of object storage;
- no alerting and no error tracking.

The repo's one piece of deploy config, `apps/*/railway.json`, is in a Railway format that new services can no longer use. Railway stops reading it on 2027-01-01.

Six gaps block launch on every plan. None of them needs a code rewrite. They need decisions, accounts and a short list of config changes.

## Inventory

Status: **there** = in the repo and fit for production; **partly** = in the repo, with a gap named in the notes; **missing** = not in the repo.

| # | Area | Status | Evidence | Notes |
|---|---|---|---|---|
| 1 | Container images | there | `apps/api/Dockerfile:10-68`, `apps/web/Dockerfile:11-80` | Multi-stage builds. Both run as a non-root user (`apps/api/Dockerfile:44-51`, `apps/web/Dockerfile:59,68`). The API has `ExitOnOutOfMemoryError` and a container-aware heap (`:56`), plus a HEALTHCHECK. The web image fails its build when `API_BASE_URL` is missing (`apps/web/next.config.mjs:16-22`). |
| 2 | Hosting and deploy config | partly | `apps/api/railway.json:1-15`, `apps/web/railway.json:1-14`, `infra/README.md:233-245` | Targets Railway with a Dockerfile build, `preDeployCommand` migrate and health checks. That format (Config as Code) is deprecated: "New services cannot opt into Config as Code", and files "stop being read on 2027-01-01 (hard cutoff)" [RW-IAC]. Nothing is deployed (`docs/BUGS.md:202-206`). |
| 3 | Environments (staging, production) | missing | no Railway environment, no staging config | The code expects a staging environment: the retention purge is off per environment so that "a staging database restored from a production dump" deletes nothing (`application.yml:309-319`). |
| 4 | Config per environment, required variables | partly | `infra/.env.example:1-257`, `infra/README.md:163-184`, `docs/BUGS.md:207-218` | One `application.yml` with environment variables and no profiles. Startup refuses half-configured email, R2, Stripe and billing settings (`infra/README.md:116-119,156-161`; `PaymentProperties.java:76-105`; `BillingProperties.java:143-165`). The required set is spread over three documents. Redis auth/TLS is not documented; Spring's standard variables would set it [SB-EXT]. |
| 5 | Migrations on deploy | there (Railway) | `docker-entrypoint.sh:17-39`, `FlywayMigrateRunner.java:6-27`, `SchemaVersionCheck.java:17-36,85-91`, `apps/api/railway.json:9` | `migrate` runs as the owning role, with no Spring context. The app refuses to boot against a schema that is behind it. On Railway, a failed pre-deploy command stops the deploy and is not retried [RW-PREDEPLOY]. The rule that a migration must keep the previous release working is not written down (gap G14). |
| 6 | Runtime DB role | partly | `V11__tenant_rls.sql:27-33`, `infra/README.md:50-62` | `fotolio_app` is created with no password. Setting one is documented for Supabase and local Docker only. On any other Postgres, the first `serve` cannot log in. |
| 7 | Postgres hosting and pooling | partly | `application.yml:10-27`, `TenantRoutingDataSource.java:39-62`, `infra/.env.example:13-24` | Built for Supabase's Supavisor in transaction mode. The documented URL leaves prepared statements on, which Supabase says that mode does not support (G11). |
| 8 | Postgres backup and restore | missing | no script, runbook or config in the repo | Depends on the host (G5). |
| 9 | Object storage | partly | `R2StorageService.java:119-155`, `R2Config.java:64-85`, `infra/README.md:64-119` | S3 API against R2. Presigned PUTs carry a signed `Content-Length`. A missing configuration fails silently: **#112**. A bucket CORS policy and a token must be set up by hand. |
| 10 | Object storage backup | missing | — | R2 has no bucket versioning and no S3 Object Lock [R2-S3]. The bucket holds delivered photos and issued invoice PDFs (`InvoiceService.java:390-394`) (G6). |
| 11 | Email delivery | partly | `application.yml:182-211`, `infra/README.md:121-161`, ADR-005 | `smtp`, `sendgrid`, `resend` and `none` are implemented, and a durable outbox retries failed sends. No production provider is chosen. The default is `sendgrid` (`application.yml:192`), while the privacy policy names Resend (`legal-content.ts:205`) (G3). |
| 12 | Email domain authentication and bounces | missing | no webhook for email events: the only webhooks are Stripe (`StripeWebhookController.java:26`, `BillingWebhookController.java:30`) and Instagram | SPF, DKIM and DMARC are set in DNS at the provider (G3). Bounces and complaints go unhandled (G17). |
| 13 | Stripe (code) | there | two endpoints, `/api/public/webhooks/stripe` and `/stripe/billing`, each with its own secret (`application.yml:283-308,346-366`) | Startup refuses a key without a webhook secret, or a partial price table. |
| 14 | Stripe (account setup) | missing | — | Live platform account, Connect settings, the six price ids and two webhook endpoints with the right scopes (G4). |
| 15 | Redis | there (code) | `RateLimiter.java:35-42`, `SessionRevocation.java:44-50`, `GateCache.java:49-55` | Holds only temporary data. Each use degrades on its own when Redis is down: the rate limiter fails open, session revocation falls back to the database, the gate cache misses. Needs a host. |
| 16 | Logs | there | `application.yml:132-143`, `apps/api/Dockerfile:58-61`, `.claude/rules/api.md` "Logging" | One JSON line per event (`logstash` format), with a request id and no personal data. Railway keeps logs 30 days on Pro, has no log drain, and drops lines beyond 500 per second per replica [RW-LOGS]. |
| 17 | Metrics | partly | `OutboxMetrics.java:11-41`, `application.yml:122-130` | The outbox gauges exist, but no registry or endpoint exports them: only `health` is exposed. ADR-005's "alert on > 0" (`005-…md:101`) cannot be wired today. |
| 18 | Health checks | partly | `application.yml:122-130`, `apps/api/railway.json:10-11`, `apps/web/railway.json:9-10` | `/actuator/health` includes the database and Redis checks, and the mail check when SMTP is used [SB-ACTUATOR]. Railway keeps probing it after a deploy [RW-HEALTH]. So a Redis outage the code tolerates can still fail the probe (G8). |
| 19 | Alerting | missing | `docs/DEVELOPMENT_PLAN.md:194` | "no alerting, error tracking or tracing yet". |
| 20 | Error tracking (API and web) | missing | `apps/api/pom.xml` and `apps/web/package.json`: no SDK | Same line in `DEVELOPMENT_PLAN.md:194`. |
| 21 | Scheduled jobs on more than one replica | there | `JobLock.java:17-42`, `GalleryRetentionJob.java:50-55`, `OutboxPurgeJob.java:33-35` | A database lease lets one instance run the retention and purge jobs, and a dead instance's lease expires. |
| 22 | Outbox on more than one replica | there | ADR-005 §4 (`005-…md:55-77`), `EmailOutboxPoller.java:29`, `InstagramOutboxPoller.java:28` | Claims use `FOR UPDATE SKIP LOCKED` with a 5-minute lease, retries with backoff and an idempotency key. |
| 23 | In-memory work and shutdown | partly | `docs/BUGS.md:265-273` (FU-14, FU-15) | Image derivatives and audit writes still run on in-memory pools. Railway's default is 0 seconds between SIGTERM and SIGKILL [RW-DEPLOYMENTS] (G10). |
| 24 | Secrets | partly | `infra/README.md:184` | Platform variables. No rotation runbook. One JWT key (`JwtService.java:28`), so rotating it signs everyone out (G16). |
| 25 | Domains and TLS | missing | `de/auth.ts:102,200`, `middleware.ts:54-81` | Sign-up promises `{subdomain}.fotolio.de`. On 2026-12-18 the apex and arbitrary subdomains resolved to a third-party host, and the apex answered with a 301 to an unrelated site [DNS-2026-12-18], as `docs/BUGS.md:205-206` already noted (G2). |
| 26 | CDN for images | missing | `R2StorageService.java:142-155` | Every image is a fresh presigned GET to the R2 S3 endpoint. R2 egress is free [R2-PRICING] (G15). |
| 27 | CI | partly | `.github/workflows/ci.yml` | CI proves a lot (see [What CI proves](#what-ci-proves-and-what-it-does-not)), but it never boots the API image against a database and never runs the E2E suite (G12). |
| 28 | Release to deploy | missing | `release.yml:1-34` | Tags and rotates branches. Nothing builds a deployable artifact or deploys `main`. |
| 29 | GDPR: data location | partly | `R2_ENDPOINT` is configurable (`application.yml:229`), `SENDGRID_BASE_URL` too (`:200`) | The EU choices exist for each provider, but none is made (G13). |
| 30 | GDPR: list of processors and their DPAs (AVV) | partly | `legal-content.ts:35,195-229` | The hosting entry is a placeholder. Each DPA is marked "[bitte prüfen]". Covered by **#7** (G13). |
| 31 | Meta app (Pro plan and Studio plan) | partly | `application.yml:333-345` | Blank until the Meta app exists and passes review. Covered by **#173**. |
| 32 | Readiness for the GCP target (`ROADMAP.md:39-40`) | partly | see [GCP](#is-the-code-ready-for-railway--gcp) | The images are portable. Logs, scheduling and migrations need work (G18). |

### What CI proves, and what it does not

**What it proves** (`ci.yml`):
- format, lint, typecheck and i18n;
- unit tests, plus integration tests on Postgres 16 and MinIO through Testcontainers. The integration tests apply every migration to an empty database and run as the separate runtime role, so RLS is exercised (`IntegrationTestBase.java:51,89-101`);
- coverage floor, SpotBugs and ArchUnit;
- `npm audit`, OSV and dependency review;
- a build of both apps.

On pushes to `main` and `release/*` only (`ci.yml:460-462`), it also:
- builds both images;
- checks that the web image serves `/login`;
- checks that `migrate` **refuses** to run without `FLYWAY_URL` (`ci.yml:498-516`).

**What it does not prove:**
- that the API image boots in `serve` mode against a real database and Redis;
- that `migrate` from the image applies migrations;
- the Playwright flows (`apps/web/e2e/`): no CI job runs them.

Images are built with `push: false` (`ci.yml:473,488`). The platform therefore builds its own artifact from the commit, not the one CI tested.

Two docs disagree with CI:
- `infra/README.md:210` says images are built "on every PR";
- `README.md:172-179` still describes a `develop`/auto-deploy flow that `release.yml` replaced.

### What each plan needs from infrastructure

Most gaps hit every plan alike. The differences:

| Plan | Needs, beyond the shared base | Source |
|---|---|---|
| All | Email (Customer sign-in is by emailed code only, `infra/README.md:130-133`). Stripe subscription prices, without which every Studio is read-only after the 14-day trial (`infra/.env.example:244-245`). `{subdomain}.fotolio.de`. Backups. | — |
| Starter plan | Stripe Connect live (the 2% commission is an `application_fee_amount`, `application.yml:359-364`). First gallery purges about 90 days after launch (60-day window plus 30 days' grace), and the purge stays off until a lawyer signs off the AGB (ADR-001 §4.4, `001-…md:122-128`). | `application.yml:261,317-323` |
| Pro plan | Meta app, App Review and a public HTTPS webhook for Instagram automation (#173). Retention of one year. | `application.yml:265-271` |
| Studio plan | The most storage: two-year retention and a 1 TB fair-use cap, so the largest bucket and the costliest backups. Seat invitations by email. Storage quota is not enforced yet: **#8**. | `application.yml:273-280` |

## Gaps

Priorities follow the map's rule:
- `priority-high` blocks launch on at least one plan;
- `priority-medium` is a risk at launch;
- `priority-low` can wait until after launch.

Count: **18 gaps: 6 high, 7 medium, 5 low**, plus one low side item inside G4.

### G1. No production environment, and the repo's deploy config is in a format Railway is retiring

- **What:**
  - Nothing is deployed.
  - `apps/*/railway.json` is Railway Config as Code, which is deprecated [RW-CAC]:
    - "New services cannot opt into Config as Code" [RW-IAC], and the files are no longer read after 2027-01-01 [RW-IAC].
    - A new Railway project would therefore not pick up `preDeployCommand` (migrations), the health checks or the restart policy from the repo.
  - Nothing connects a merge to `main` with a deploy (`release.yml`).
- **Why it matters:** no plan can launch without somewhere to run.
- **Priority:** high. **Covering:** #257 decides where v1 runs.
- **Options:**
  - **Railway with Infrastructure as Code** (`.railway/railway.ts`, applied with the CLI [RW-IAC]).
    - Pros: keeps the current shape (images, pre-deploy migrate, EU West region in Amsterdam [RW-REGIONS]), and the config stays in the repo.
    - Cons: a new TypeScript file and a CLI step. A service cannot be managed by both systems [RW-IAC].
  - **Railway configured in the dashboard**, with the settings written down in `infra/README.md`.
    - Pros: least work.
    - Cons: the config lives outside the repo, and drift is invisible in review.
  - **GCP Cloud Run + Cloud SQL + Memorystore**, the later target in `ROADMAP.md:40`.
    - Pros: compute, database and Redis at one provider, with automated backups and point-in-time recovery [CSQL-BACKUPS].
    - Cons: the code needs the changes listed under G18; more to operate.
  - **A VM in an EU region** running both images with `docker compose` and a reverse proxy.
    - Pros: cheap and fully under control.
    - Cons: patching, TLS, backups and restarts become Fotolio's own work.
  - **Deploy trigger**, whichever host: autodeploy from `main` with Railway's "Wait for CI", where a failed workflow skips the deploy [RW-AUTODEPLOY]. Or push images from CI to a registry and deploy by digest.

### G2. Domain, wildcard TLS and the host layout

- **What:**
  - Registration tells every Studio it is live at `{subdomain}.fotolio.de` (`de/auth.ts:102,200`), and the middleware turns `<sub>.<APEX_HOST>/` into the public portfolio (`middleware.ts:54-96`).
  - On 2026-12-18 the apex and arbitrary subdomains resolved to a third-party host, and `http://fotolio.de/` answered with a 301 to an unrelated site [DNS-2026-12-18]. Whether the domain can be pointed at Fotolio is not something this audit can see.
  - The docs disagree on the host layout:
    - an `app.` host in the R2 CORS example (`infra/README.md:107`) and in the Railway variables (`:240`);
    - `api.fotolio.de` in `application.yml:221-223`;
    - the apex in `NEXT_PUBLIC_SITE_URL` (`apps/web/src/app/page.tsx:24`);
    - the middleware reserves `www`, `api`, `admin` and `app` (`middleware.ts:62`).
  - HSTS is sent with `includeSubDomains` (`next.config.mjs:59-62`), so every subdomain must serve HTTPS.
- **Why it matters:** blocks every plan. Each Studio's public page, request form and email links depend on it.
- **Priority:** high. **Covering:** none (#257 in part).
- **Options:**
  - **Wildcard custom domain on the host.** Railway issues the certificate after two CNAMEs (the wildcard and `_acme-challenge`) and a TXT record. Behind Cloudflare, the `_acme-challenge` record must not be proxied [RW-DOMAINS]. Railway's Pro plan allows 20 custom domains per service [RW-DOMAINS]; one wildcard covers every Studio.
  - **Cloudflare proxy in front of the host.** Gives a CDN and WAF. `TRUSTED_PROXY_IPS` must then list Cloudflare's ranges, or every request appears to come from the CDN (`application.yml:165-169`).
  - **Launch on the apex only** (`fotolio.de/p/<sub>`, which already works), with a change to the registration copy, and add wildcard subdomains later.
  - Whichever is chosen: decide apex vs `app.`, and whether the API gets a public `api.` host (Stripe webhooks can also reach it through the web's `/api` rewrite, `next.config.mjs:132-139`). Then align `CORS_ALLOWED_ORIGINS`, `COOKIE_DOMAIN`, `APP_WEB_BASE_URL`, `APEX_HOST` and the R2 CORS origins.

### G3. Email: provider, domain authentication, and data location

- **What:**
  - Code and outbox are ready, but no provider is chosen. The default is `sendgrid` (`application.yml:192`), the README prefers "sendgrid # or resend" (`infra/README.md:151`), and the privacy policy names only Resend (`legal-content.ts:205`).
  - The sending domain needs DNS authentication. Google requires SPF or DKIM from every sender, and SPF, DKIM and DMARC above 5,000 messages a day [GMAIL-SENDERS]. Resend recommends DMARC after verifying a domain [RESEND-DOMAINS].
- **Why it matters:** blocks every plan.
  - Customer sign-in is by emailed code only (`infra/README.md:130-133`).
  - The `@RequiresVerifiedEmail` gate (`application.yml:204-211`) needs a delivered email.
  - Gallery-expiry warnings are a precondition of the retention purge (ADR-001 §4.1).
- **Priority:** high. **Covering:** none. The privacy policy wording is covered by #7.
- **Options:**
  - **Resend.**
    - Pros: simple API, already implemented. Sending region selectable per domain, including Ireland (`eu-west-1`) [RESEND-REGIONS].
    - Cons: "All account data, including email metadata, logs, and API records, is stored in the United States" [RESEND-REGIONS], so a third-country transfer basis is needed.
  - **SendGrid with EU data residency.**
    - Pros: recipient and event data stored in the EU [SG-EU]. The EU endpoint is just `SENDGRID_BASE_URL=https://api.eu.sendgrid.com` (`application.yml:200`).
    - Cons: needs a Pro or Premier package, an EU subuser and a dedicated EU IP [SG-EU], which is costly at Fotolio's volume (ADR-005: under one message per second at 1,000 Studios).
  - **An EU-based provider over SMTP** (`EMAIL_PROVIDER=smtp`, already implemented, `infra/README.md:123-144`).
    - Pros: EU data location, no new code.
    - Cons: one more provider to vet. Bounce data stays in that provider's own tools, which Fotolio does not read (G17).

### G4. Stripe live setup

- **What:** the code is complete and refuses half-configuration, but none of the Stripe account exists:
  - the live platform account and its Connect (Express) setup;
  - the six price ids (`infra/.env.example:239-251`);
  - the Connect webhook endpoint, which must have scope **Connected accounts**: direct charges and `account.updated` arrive there [STRIPE-CONNECT-WH];
  - the billing endpoint, scope **Your account**, for `customer.subscription.*` (`BillingWebhookService.java:60-62`, `infra/.env.example:228-237`);
  - each endpoint's own `whsec_` secret [STRIPE-WH].
- **Why it matters:** blocks every plan.
  - With no price ids, "accounts then live on the trial alone and go read-only when it ends" (`infra/.env.example:244-245`), so no Studio can pay for any plan.
  - Without Connect, Customers cannot pay by card or SEPA, and the Starter plan's 2% commission never exists. Manual bank transfer still works (`application.yml:346-351`).
- **Priority:** high. **Covering:** none. #11 is the old feature ticket, not the setup.
- **Options:**
  - **By hand in the Dashboard**, from a checklist in `infra/README.md`.
  - **Scripted** with the Stripe CLI or API (`webhook_endpoints` with `connect=true` [STRIPE-CONNECT-WH]), so the test and live setups match.
- **Low-priority side item:** Stripe says a production Connect endpoint receives both live and test events and recommends checking `livemode` [STRIPE-CONNECT-WH]. Neither handler does: no `livemode` reference in `payment/` or `billing/`.
- **Outage tolerance:** Stripe retries live events for up to three days [STRIPE-WH], so a short outage loses nothing.

### G5. No Postgres backup or restore

- **What:**
  - Nothing in the repo backs up or restores the database, and no restore has been tried.
  - The database holds invoices, which carry a ten-year tax retention (`legal-content.ts:236`), plus contracts, bookings and every Customer record.
- **Why it matters:** a lost database cannot be recovered, and taking money and issuing tax documents with no restore path is a launch blocker for every plan.
- **Priority:** high (suggested; the grilling may call it medium). **Covering:** none.
- **Options:**
  - **Railway volume backups.**
    - Pros: on by default on the Pro plan: daily kept 6 days, weekly kept 27, monthly kept 89 [RW-BACKUPS].
    - Cons: restore only into the same project and environment, no point-in-time recovery, and "wiping a volume deletes all backups" [RW-BACKUPS]. A volume service cannot have replicas and has a short downtime on redeploy [RW-VOLUMES].
  - **Supabase.**
    - Pros: daily backups (7 days on Pro), with point-in-time recovery as an add-on, about $100/month for 7 days [SUPA-BACKUPS].
    - Cons: the project is down during a restore [SUPA-BACKUPS].
  - **Cloud SQL.** 1–365 automated backups, which point-in-time recovery builds on [CSQL-BACKUPS].
  - **For every host:** a scheduled off-provider logical dump (`pg_dump`) into storage at another provider in the EU, plus a restore drill. This covers losing the provider account itself.
- **To write down:** backups keep erased personal data until they age out. The privacy policy's retention section (`legal-content.ts:236`) should say how long. This is our reading of Art. 17, not legal advice.

### G6. No backup of object storage

- **What:**
  - One bucket holds the only copy of every delivered photo, portfolio image and issued invoice PDF (`InvoiceService.java:390-394`).
  - R2 has no bucket versioning and no S3 Object Lock [R2-S3].
  - The app's token has read and write access to all of it (`infra/README.md:85-86`).
- **Why it matters:** a bad bulk delete, a bug in the purge, or a lost account destroys Customers' photos while their galleries are still live. The AGB make the photographer keep their own originals (ADR-001 §4.4, `001-…md:122-125`), which limits the damage. The invoice PDFs are a different matter if the stored PDF is the tax record.
- **Priority:** medium. High if the issued PDF, rather than the database row, is the GoBD record. **Covering:** none. Related: #112 (storage misconfiguration).
- **Options:**
  - **Accept it**, leaning on the "delivery platform, not archive" AGB (ADR-001 §3).
  - **A scheduled copy** to a second bucket in another account or provider in the EU. It has to carry over the retention purge and GDPR erasures, or the copy becomes the archive Fotolio said it is not.
  - **R2 bucket locks** on a short age, against mass deletion [R2-LOCKS]. A locked object cannot be deleted inside the window, which collides with erasure and the purge.
  - **Separate credentials**: the app keeps upload and read rights, and deletion goes through a narrower path.

### G7. No alerting, error tracking or exported metrics

- **What:**
  - `DEVELOPMENT_PLAN.md:194`: "no alerting, error tracking or tracing yet".
  - Outbox gauges exist (`OutboxMetrics.java:35-41`), but only `health` is exposed (`application.yml:122-126`), so ADR-005's dead-job alert (`005-…md:101`) has nothing to read.
  - Railway monitors cover CPU, memory, disk and egress, and its webhooks report failed deploys and crashes [RW-MONITOR]. None of that sees an ERROR line or a dead email.
  - Railway has no log drain [RW-LOGS].
- **Why it matters:** a dead sign-in email, a failed webhook or a purge error is discovered by a Studio, not by Fotolio. The level rules already assume that "alerting will hang off" ERROR (`.claude/rules/api.md`, Logging).
- **Priority:** medium. **Covering:** none. Deferred after #163.
- **Options:**
  - **Error tracking** in both apps through an SDK. A new processor, so it must go on the list in G13.
  - **Ship logs** with Vector, Fluent Bit or OpenTelemetry, as Railway suggests [RW-LOGS], to a store that can alert on `level=error`.
  - **Export metrics**: a Micrometer registry (OTLP push, or Prometheus scraped over the private network only).
  - **An external uptime check** on the public pages and on `/actuator/health`.

### G8. One health endpoint serves as both liveness and readiness

- **What:**
  - `/actuator/health` aggregates the database and Redis checks (and mail when SMTP is used) into one status, and DOWN maps to HTTP 503 [SB-ACTUATOR].
  - Railway keeps running the health check after a deploy, and "unresponsive replicas may be restarted, depending on your restart policy" [RW-HEALTH].
  - Spring warns that liveness should not depend on external systems, or a failing dependency restarts every instance [SB-ACTUATOR].
  - The code treats Redis as optional (inventory row 15), but the probe does not.
- **Why it matters:** a Redis or SMTP hiccup can fail the probe on every replica at once, which may lead to restarts. A degradation becomes an outage.
- **Priority:** medium. **Covering:** none.
- **Options:**
  - **Probe `/actuator/health/liveness`** instead. The groups are automatic [SB-ACTUATOR], but `SecurityConfig.java:233` permits only the exact `/actuator/health`, so the sub-path needs adding.
  - **Leave Redis and mail out of the aggregate health**, so only the database counts.
  - **Keep it as is** and accept restarts on Redis loss.

### G9. No staging environment and no first-deploy runbook

- **What:**
  - No environment exists between `make e2e-stack` on a laptop and production.
  - The first deploy needs steps that no single document lists:
    - a password for `fotolio_app` on a host other than Supabase (`V11__tenant_rls.sql:27-33`, `infra/README.md:56-62`);
    - the R2 CORS policy;
    - both Stripe endpoints;
    - DNS;
    - `API_BASE_URL` as both build argument and runtime variable (`apps/web/Dockerfile:29-40`, `infra/README.md:197-208`);
    - Redis credentials.
  - `docs/BUGS.md:202-218` (FU-9) asked for exactly this list before the first deploy.
- **Why it matters:** the first contact with production would be with real Studios' data. Several misconfigurations show up only there, as FU-9 warns (`docs/BUGS.md:217-218`).
- **Priority:** medium. **Covering:** FU-9 in `docs/BUGS.md`; no issue.
- **Options:**
  - **A Railway `staging` environment**: same images, Stripe test mode, its own bucket, and `RETENTION_PURGE_ENABLED` off (the default, `application.yml:319`).
  - **PR environments**, more costly.
  - **A checked list of variables**: one table, plus a startup check that names everything missing at once.

### G10. Deploys kill in-flight work

- **What:**
  - Railway's default is "0 seconds to gracefully shutdown before being forcefully stopped with a SIGKILL" [RW-DEPLOYMENTS]. Neither `railway.json` sets a draining period.
  - Spring Boot 3.4 shuts down gracefully by default [SB-SHUTDOWN], but gets no time to do so.
  - What a deploy then loses:
    - image derivatives queued in memory (FU-15, `docs/BUGS.md:270-273`). On a watermarked gallery the photo stays hidden until it is processed again (`GalleryService.java:675-677`);
    - audit rows written after commit (FU-14, `:265-269`);
    - running gallery ZIP downloads.
  - Outbox emails survive, but may be sent twice (ADR-005 §4).
- **Why it matters:** every deploy during working hours drops some of each.
- **Priority:** medium. **Covering:** FU-14 and FU-15 in `docs/BUGS.md`; no issue.
- **Options:**
  - **Set `RAILWAY_DEPLOYMENT_DRAINING_SECONDS`** (or `drainingSeconds` [RW-CAC]) to at least Spring's shutdown phase.
  - **Do FU-15**: move derivatives into the outbox.
  - **Do FU-14**: write audit rows in the business transaction.
  - **Deploy at quiet hours**, a policy rather than a fix.

### G11. The Supabase URL in the docs would break under load (only if Supabase is chosen)

- **What:**
  - `infra/.env.example:20` gives `jdbc:postgresql://<supabase-host>:6543/<db-name>`.
  - Supabase: "The shared pooler doesn't support prepared statements in transaction mode" [SUPA-CONN]. For JDBC: "Set prepareThreshold to 0" [SUPA-PREP].
  - pgjdbc switches to server-side prepared statements "on the fifth execution" by default [PGJDBC].
  - Supabase's direct connection, the one `FLYWAY_URL` uses (`infra/.env.example:23`), is IPv6 unless the IPv4 add-on is bought [SUPA-CONN].
- **Why it matters:** queries would start failing once statements repeat. That is after the first requests, so not in a smoke test.
- **Priority:** medium. **Covering:** none.
- **Options:**
  - **Add `?prepareThreshold=0`** to the documented URL.
  - **Use Supabase's session-mode pooler** for the migrate step.
  - **Drop Supabase** for the host's own Postgres, and retire the Supavisor comments (`application.yml:11-16`, `TenantRoutingDataSource.java:45-52`).

### G12. CI does not test the deployable artifact

- **What:** see [What CI proves](#what-ci-proves-and-what-it-does-not).
  - Images are not pushed, `serve` never boots against a database, and `migrate` never runs from the image.
  - The Playwright suite is not in CI.
  - No smoke test follows a deploy.
  - Two docs are stale: `README.md:172-179` and `infra/README.md:210`.
- **Why it matters:** a broken image or an entrypoint regression is found by the deploy, not before it. The release branch is the only gate.
- **Priority:** medium. **Covering:** none.
- **Options:**
  - **A CI job** that starts Postgres and Redis, runs `fotolio-api migrate` and then `serve` from the built image, and curls `/actuator/health`.
  - **Push images** to a registry (GHCR) and deploy that digest.
  - **Run `e2e-stack` and Playwright** on release branches.
  - **Railway "Wait for CI"** [RW-AUTODEPLOY].

### G13. Location and processors for GDPR

- **What:** each provider offers an EU option, but none is chosen and the privacy policy does not match the code:
  - Railway has an EU West region in Amsterdam [RW-REGIONS] and a self-service DPA [RW-COMPLIANCE].
  - R2's EU jurisdiction "guarantee[s] objects in a bucket are stored within" the EU, through the `<account_id>.eu.r2.cloudflarestorage.com` endpoint [R2-LOCATION], which `R2_ENDPOINT` already accepts. Cloudflare publishes a DPA [CF-DPA].
  - Email: see G3.
  - The privacy policy:
    - has a placeholder hosting entry (`legal-content.ts:35,210`);
    - lists "Redis" as a processor, which is software, not a company (`:213`);
    - names only Resend;
    - leaves every DPA as "[bitte prüfen]" (`:199`);
    - does not list Meta for the Instagram features (Pro plan and Studio plan).
- **Why it matters:** blocks every plan. Running a German SaaS on undisclosed processors without DPAs is the Abmahnung risk #7 describes.
- **Priority:** high. **Covering:** **#7** (priority-high, legal pages and DPAs). This report adds the per-provider facts, not a new issue.
- **Options:** fall out of G1, G3 and G7. Each chosen provider adds a row and a DPA, plus a transfer basis where data leaves the EU.

### G14. No rule keeps migrations compatible with the running release

- **What:**
  - Migrations run before the old instances stop, and the app accepts a schema that is ahead of it (`SchemaVersionCheck.java:32-36`).
  - A migration that drops or renames something the previous release reads breaks it during the overlap.
  - `.claude/rules/api.md` "Database" says nothing about this.
- **Why it matters:** mostly after launch, once deploys happen under traffic.
- **Priority:** low. **Covering:** none.
- **Options:**
  - **Write an expand/contract rule** (add in release N, remove in release N+1).
  - **Stop the old release first** for breaking migrations, accepting a short outage.

### G15. No CDN or caching for images

- **What:**
  - Each view gets a fresh presigned GET on the R2 S3 domain (`R2StorageService.java:142-155`), so browsers cannot reuse a cached copy across API calls.
  - R2 presigned URLs "cannot be used with custom domains" [R2-PRESIGN], so Cloudflare's cache cannot simply be put in front.
- **Why it matters:** speed of large galleries. Not money: R2 egress is free [R2-PRICING].
- **Priority:** low. **Covering:** none.
- **Options:**
  - **Keep it.**
  - **Public bucket on a custom domain**, with WAF HMAC token checks on Cloudflare's Pro plan [R2-PRESIGN].
  - **URLs signed by a Worker.**
  - **Reuse a signature** for the length of its validity.

### G16. Secrets without rotation

- **What:**
  - Secrets live in platform variables (`infra/README.md:184`), with no runbook for rotating them.
  - The JWT key is a single value (`JwtService.java:28`), so rotating it signs out every Studio and Customer.
  - Stripe allows up to seven days of overlap when a webhook secret is rolled [STRIPE-WH], which the single-secret configuration handles: change the variable, then expire the old secret.
- **Priority:** low. **Covering:** none.
- **Options:**
  - **Platform variables** plus a written rotation runbook.
  - **A secret manager.**
  - **Accept a previous JWT key** for one token lifetime.

### G17. Bounces and complaints are not handled

- **What:**
  - No email-event webhook exists (inventory row 12).
  - A bounced sign-in code looks the same as a delivered one.
  - Google holds senders to a spam rate below 0.3% [GMAIL-SENDERS].
- **Priority:** low. **Covering:** none.
- **Options:**
  - **Rely on the provider's suppression list.**
  - **Add a bounce webhook** that marks the address and tells the Studio.

### G18. Not yet ready for the GCP target

See the next section. **Priority:** low; the target is "later". **Covering:** none.

## Is the code ready for "Railway → GCP"?

`ROADMAP.md:39-40` names "Railway → GCP" as the hosting path. ADR-002 counts on "statelessness + horizontal replicas" (`002-…md:100-104`).

| Concern | Railway (now) | GCP (later) |
|---|---|---|
| Images | ready | ready: plain Docker images |
| Horizontal replicas | ready: JobLock, SKIP LOCKED outbox, state in Postgres and Redis | ready |
| Background pollers (`@Scheduled` every 1–5 s) | always-on process | Cloud Run gives CPU only during requests unless instance-based billing is chosen [CR-BILLING], and scales in idle instances unless a minimum is set [CR-MIN]. Needs both, or a different trigger. |
| Migrate before serve | `preDeployCommand` (in a format being retired, G1) | Needs a Cloud Run job or a pipeline step. `SchemaVersionCheck` already blocks a stale schema. |
| Log format | `logstash` writes `level`, which Railway reads (`application.yml:132-137`) | Cloud Logging reads `severity`, and `level` stays an ordinary field [GCL-STRUCT]. Needs a custom `StructuredLogFormatter` [SB-LOGGING]. |
| Gallery ZIP streaming | the app sets no async timeout (`application.yml:99-107`); Railway's own limit was not checked | Cloud Run requests last at most 60 minutes [CR-TIMEOUT]. |
| Client IP behind the proxy | RFC1918 default fits Railway (`application.yml:158-169`) | `TRUSTED_PROXY_IPS` must be set for Google's front end. |
| Object storage | R2 | Keep R2. Moving off it needs the hard-coded `Region.of("auto")` (`R2Config.java:66,83`) made configurable. |
| Postgres | any (Supavisor-tuned) | Cloud SQL: the code needs no change; the Supavisor-specific notes (`application.yml:11-16`) would no longer apply. |
| Request id | `X-Railway-Request-Id`, falling back to a UUID (`RequestId.java:27`) | Works through the UUID fallback. |

**Verdict:** a GCP move is configuration and two small code changes (log format, storage region), plus a scheduling decision. No module has to be rewritten.

## What is sound

- **Two roles and two modes.** `fotolio_app` has no DDL rights, so RLS binds to it. Migrating is a separate step that does not boot the app (`FlywayMigrateRunner.java:6-27`). A schema behind the code stops the boot (`SchemaVersionCheck.java:17-36`).
- **Multi-replica safety.**
  - The lease lock survives SIGKILL (`JobLock.java:29-34`).
  - The outbox claims with SKIP LOCKED, holds a lease, backs off on retries, uses an idempotency key and binds the tenant per job (ADR-005).
- **Redis can fail without taking the app down**, with a reasoned failure direction per use (inventory row 15).
- **Startup refuses half-configured email, R2, Stripe and billing settings** instead of booting healthy and failing later.
- **Logs:**
  - JSON in the image;
  - a request id on every line;
  - a written rule against personal data in logs, enforced by tests, e.g. `GalleryLinkLoggingTest` (PR #163).
- **Small attack surface:**
  - `/actuator/health` shows no details, and nothing else is exposed (`application.yml:122-130`);
  - the web sends security headers and HSTS (`next.config.mjs:39-63`);
  - the image optimiser is turned off (`next.config.mjs:102-122`).
- **Destructive work is opt-in per environment.** `RETENTION_PURGE_ENABLED` is off by default (`application.yml:309-319`), and so is the dev plan switch (`:285-290`).
- **CI breadth:** integration tests on real Postgres with RLS, ArchUnit, SpotBugs, dependency scans, and an image build on the release branch.

## Method and limits

- **Read:** the commit above (code, config, Dockerfiles, workflows, ADRs, `infra/`, `docs/BUGS.md`, `docs/DEVELOPMENT_PLAN.md`), open issues and PRs (for the "Covering" lines), and closed PR #163.
- **Outside services:** official docs only, fetched on 2026-12-18. Forum posts were read but are not cited as evidence.
- **Not done:**
  - nothing was deployed;
  - no image was run;
  - no cost was estimated.
- **Not verified, check on the first staging deploy:**
  - whether `APEX_HOST`, which only the middleware reads (`middleware.ts:58`), reaches it at runtime in the standalone image. The Dockerfile declares only `API_BASE_URL` as a build argument; on Railway, service variables are set at build and at runtime, per `infra/README.md:206-207`;
  - that a wildcard certificate is issued;
  - that the host can reach Supabase's IPv6-only direct connection, if Supabase is chosen.
- **Out of scope:**
  - security (#251);
  - the software factory workflows (`agent-*.yml`);
  - whether each plan's features work (#250).

## Gap summary

| Gap | Priority (suggested) | Covering |
|---|---|---|
| G1 No environment; Railway config format retiring | high | #257 |
| G2 Domain, wildcard TLS, host layout | high | — |
| G3 Email provider, domain authentication, data location | high | (#7 for the privacy wording) |
| G4 Stripe live setup (prices, Connect, two endpoints) | high | — |
| G5 Postgres backup and restore | high | — |
| G13 GDPR location and processors, DPAs | high | #7 |
| G6 Object storage backup | medium | — (#112 related) |
| G7 Alerting, error tracking, metrics export | medium | — |
| G8 Health check conflates liveness and dependencies | medium | — |
| G9 No staging, no first-deploy runbook | medium | FU-9 (`docs/BUGS.md`) |
| G10 Deploys kill in-flight work (0 s draining) | medium | FU-14, FU-15 (`docs/BUGS.md`) |
| G11 Supabase URL without `prepareThreshold=0` | medium | — |
| G12 CI does not test the deployable artifact | medium | — |
| G14 No rule for compatible migrations | low | — |
| G15 No CDN or caching for images | low | — |
| G16 Secrets without rotation | low | — |
| G17 Bounces and complaints not handled | low | — |
| G18 GCP readiness | low | — |
| Stripe `livemode` not checked (inside G4) | low | — |

## Sources

Fetched 2026-12-18.

- [RW-IAC] Railway, Infrastructure as Code — https://docs.railway.com/infrastructure-as-code
- [RW-CAC] Railway, Config as Code reference — https://docs.railway.com/reference/config-as-code
- [RW-PREDEPLOY] Railway, Pre-deploy command — https://docs.railway.com/guides/pre-deploy-command
- [RW-BACKUPS] Railway, Backups — https://docs.railway.com/reference/backups
- [RW-VOLUMES] Railway, Volumes — https://docs.railway.com/reference/volumes
- [RW-REGIONS] Railway, Deployment regions — https://docs.railway.com/reference/deployment-regions
- [RW-DOMAINS] Railway, Working with domains — https://docs.railway.com/networking/domains/working-with-domains
- [RW-DEPLOYMENTS] Railway, Deployments reference — https://docs.railway.com/reference/deployments
- [RW-HEALTH] Railway, Healthchecks — https://docs.railway.com/reference/healthchecks
- [RW-LOGS] Railway, Logs — https://docs.railway.com/guides/logs
- [RW-MONITOR] Railway, Monitoring — https://docs.railway.com/guides/monitoring
- [RW-AUTODEPLOY] Railway, GitHub autodeploys — https://docs.railway.com/deployments/github-autodeploys
- [RW-COMPLIANCE] Railway, Compliance — https://docs.railway.com/enterprise/compliance
- [SUPA-CONN] Supabase, Connecting to Postgres — https://supabase.com/docs/guides/database/connecting-to-postgres
- [SUPA-PREP] Supabase, Disabling prepared statements — https://supabase.com/kb/troubleshooting/disabling-prepared-statements-qL8lEL
- [SUPA-BACKUPS] Supabase, Backups — https://supabase.com/docs/guides/platform/backups
- [PGJDBC] PostgreSQL JDBC, Connection parameters — https://jdbc.postgresql.org/documentation/use/
- [CSQL-BACKUPS] Google Cloud SQL for PostgreSQL, Backups — https://docs.cloud.google.com/sql/docs/postgres/backup-recovery/backups
- [R2-S3] Cloudflare R2, S3 API compatibility — https://developers.cloudflare.com/r2/api/s3/api/
- [R2-LOCKS] Cloudflare R2, Bucket locks — https://developers.cloudflare.com/r2/buckets/bucket-locks/
- [R2-LOCATION] Cloudflare R2, Data location — https://developers.cloudflare.com/r2/reference/data-location/
- [R2-PRESIGN] Cloudflare R2, Presigned URLs — https://developers.cloudflare.com/r2/api/s3/presigned-urls/
- [R2-PRICING] Cloudflare R2, Pricing — https://developers.cloudflare.com/r2/pricing/
- [CF-DPA] Cloudflare, Data Processing Addendum — https://www.cloudflare.com/dpa
- [STRIPE-WH] Stripe, Webhooks — https://docs.stripe.com/webhooks
- [STRIPE-CONNECT-WH] Stripe, Connect webhooks (Accounts v1) — https://docs.stripe.com/connect/webhooks?accounts-namespace=v1
- [RESEND-REGIONS] Resend, Regions — https://resend.com/docs/dashboard/domains/regions
- [RESEND-DOMAINS] Resend, Domains — https://resend.com/docs/dashboard/domains/introduction
- [SG-EU] Twilio SendGrid, FAQ on Data Residency for EU — https://www.twilio.com/docs/sendgrid/data-residency/faq
- [GMAIL-SENDERS] Google, Email sender guidelines — https://support.google.com/a/answer/81126
- [CR-BILLING] Cloud Run, Billing settings — https://docs.cloud.google.com/run/docs/configuring/billing-settings
- [CR-MIN] Cloud Run, Minimum instances — https://docs.cloud.google.com/run/docs/configuring/min-instances
- [CR-TIMEOUT] Cloud Run, Request timeout — https://docs.cloud.google.com/run/docs/configuring/request-timeout
- [GCL-STRUCT] Cloud Logging, Structured logging — https://docs.cloud.google.com/logging/docs/structured-logging
- [SB-LOGGING] Spring Boot, Logging (structured logging) — https://docs.spring.io/spring-boot/reference/features/logging.html
- [SB-ACTUATOR] Spring Boot, Actuator endpoints (health, probes) — https://docs.spring.io/spring-boot/reference/actuator/endpoints.html
- [SB-SHUTDOWN] Spring Boot 3.4, Graceful shutdown — https://docs.spring.io/spring-boot/3.4/reference/web/graceful-shutdown.html
- [SB-EXT] Spring Boot, Externalized configuration (environment variables) — https://docs.spring.io/spring-boot/reference/features/external-config.html
- [DNS-2026-12-18] Observation: `dig fotolio.de` and `curl http://fotolio.de/` on 2026-12-18 returned an A record for the apex and for arbitrary subdomains, and an HTTP 301 to a site unrelated to Fotolio.
