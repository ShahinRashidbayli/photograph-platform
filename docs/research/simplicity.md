# Where is Fotolio more complex than its job needs?

Research for issue #254, the simplicity axis of the launch-readiness audit (map #249).
Researched 2026-12-18.

**Commit audited:** `release/1.0.0` at `082318914a85941e66322f7d576f1cbccf04d1ea`.
Every `path:line` below refers to that commit.

**Path shorthand.** `api/` = `apps/api/src/main/java/com/photographplatform/api/`,
`web/` = `apps/web/src/`, `en/` and `de/` = `apps/web/src/lib/i18n/locales/{en,de}/`,
`(dashboard)/` = `apps/web/src/app/(dashboard)/`. Other paths are from the repository root.

## Question

Where is Fotolio more complex than its job needs?

- **Product**: concepts and screens a Studio or a Customer has to understand without
  needing them, and two names for one thing in the UI.
- **Code**: one thing done two ways, dead code and endpoints nothing calls, docs that
  mislead.

The yardstick is launch readiness on the Starter plan, the Pro plan and the Studio plan
(map #249, Notes). The long-term vision (`docs/VISION_AND_EXTENSIBILITY.md`,
`docs/adr/002-modular-monolith-and-scaling.md`) is the second yardstick. Code style is
out of scope. Only complexity that costs a Studio, a Customer or the next developer
something real counts.

## Answer

**Verdict: weak.** Nothing here blocks launch on any plan, and the core is lean: every
API endpoint has a caller, plan gates live in one server-side place, the web data layer
follows one pattern, and the Customer portal has four rows. The extra complexity sits
around that core. Seven of the fifteen sidebar rows a Studio sees open pages for
features that do not exist, on every plan. One Enquiry goes by four names and waits in
two reply queues. "Studio" means four things, and plan codes reach the screen raw. The
docs the repo calls authoritative contradict the code on facts they exist to state. In
the code, compatibility layers for a production that never existed are still there, and
there are two module shapes, which the boundary tests check unevenly.

15 findings: **0** `priority-high`, **5** `priority-medium`, **10** `priority-low`.
Seven more items are already covered by open issues and are only linked (see
[Already covered](#already-covered-by-open-issues)).

| # | Finding | Hits | Suggested priority | Covered by |
|---|---|---|---|---|
| P1 | Seven of fifteen sidebar rows open pages for unbuilt features | Studio, all plans | medium | none |
| P2 | One Enquiry, four names in the UI, two reply queues | Studio, all plans | medium | #178 (records); naming: none |
| P3 | "Studio" means four things; plan codes reach the screen raw | Studio, all plans | low | none |
| P4 | Studio and Customer share one route group, sorted by a hand-written list | Customer, all plans | medium | #124 (candidate 7, not filed) |
| C1 | Compatibility code for a production that never existed | next developer | low | none |
| C2 | Two backend module shapes; boundary tests check one | next developer | low | none |
| C3 | The plan matrix is written down in six places | next developer, #255 | low | none |
| C4 | Two ways to turn an API failure into words, both showing English | Studio, Customer, all plans | medium | #124 (candidate 6, not filed) |
| C5 | Three email transports for one sender | operator | low | decision for #257 |
| C6 | Dead TypeScript: an unused workspace package and a 310-line file | next developer | low | none |
| D1 | The "authoritative" docs contradict the code | next developer, agent factory | medium | none |
| D2 | Twelve known-stale docs (about 6,000 lines) are still in the public repo | next developer, visitors | low | none |
| D3 | Root `README.md` and `docs/README.md` describe an older product | visitors, next developer | low | none |
| D4 | `GLOSSARY.md` defines four terms twice and has no Plan | everyone naming things | low | none |
| D5 | `.claude/CLAUDE.md`'s map is wrong in three places | agents, next developer | low | none |

## Findings: Product

### P1. Seven of fifteen sidebar rows open pages for unbuilt features (all plans)

**What.** A Studio's sidebar has 15 rows (`web/lib/nav.ts:116-205`). Seven carry
`soon: true` and open a `PlannedArea` page that describes the feature and asks whether
the Studio wants it: Instagram (`nav.ts:131-137`), My space and My offerings
(`nav.ts:157-158`), and all four rows of the Community half (`nav.ts:184-193`). The
Community half has a Workspace/Community switch of its own at the top of the sidebar
(`(dashboard)/layout.tsx:140-146`, `nav.ts:229-239`), and nothing behind it is built
(`nav.ts:173-178`). Each planned page links to a vote list at `/roadmap`
(`web/components/PlannedArea.tsx:166-168`), backed by its own API module
(`api/roadmap/`, five classes) and table.

What a Studio sees, by plan (row counts from `nav.ts` and
`apps/api/src/main/resources/application.yml:258-280`):

| | Starter plan | Pro plan | Studio plan |
|---|---:|---:|---:|
| Rows that open a working screen | 6 | 7 | 8 |
| Rows locked behind a plan badge | 2 (Contracts, Reports) | 1 (Reports) | 0 |
| Rows marked "Soon" | 7 | 7 | 7 |

On the Pro plan and the Studio plan, Instagram is one of the "Soon" rows, although
Instagram DM automation is what the Pro plan sells (`docs/PRICING.md:59`,
`web/lib/plans.ts:85`). Whether that line is sold honestly is the product-features
axis' question (#250); here it counts only as one more unbuilt row.

**Cost.** A Studio in its 14-day trial meets almost as many unbuilt rows as working ones,
and a second navigation mode, before its first booking. The design is deliberate and
argued (`nav.ts:87-102`, `nav.ts:161-178`, `docs/adr/003-community-cross-tenant-data.md`
§5). The cost is that the product reads as half-built on every plan, and a mode switch
is learned for nothing.

**Simpler shape.** Keep in the sidebar what a Studio can use, plus the rows its plan
sells (Instagram on the Pro plan). Move the unbuilt ideas to the one `/roadmap` page,
reached from a single entry such as a "What's next" link. Bring back the
Workspace/Community switch on the day the first community feature ships. The `nav.ts`
model already supports it (`modesIn` hides a switch with one mode, `nav.ts:229-239`).

**Suggested priority:** `priority-medium` (a risk at launch on all three plans).
**Covered by:** none.

### P2. One Enquiry, four names in the UI, two reply queues (all plans)

**What.** `GLOSSARY.md:161-166` names the concept **Enquiry** (*Anfrage*) and lists
Lead, inquiry and request under _Avoid_. The UI copy uses all of them:

- **Lead**: the sidebar row (`en/chrome.ts:20`, `de/chrome.ts:18`), the page title
  (`en/leads.ts:29`), the dashboard KPIs (`en/dashboard.ts:26-33`), and the bell
  notifications (`en/chrome.ts:64`, `en/chrome.ts:76-77`). About 33 English and 27
  German strings.
- **Enquiry / Anfrage**: Bookings, Reports and settings (`en/bookings.ts:27`,
  `en/bookings.ts:94`, `en/analytics.ts:43`, `en/settings.ts:172-177`) and the landing
  page that sells it, "Enquiry inbox & scoring" / *Anfragen-Eingang & Bewertung*
  (`en/landing.ts:211`, `de/landing.ts:196`).
- **Inquiry**: `en/chrome.ts:68`, `en/privacy.ts:36`.
- **German privacy screen**: *Anfragen (Leads)* and *Buchungsanfragen* for the two
  tables an Enquiry can live in (`de/privacy.ts:37-38`).

Underneath, an Enquiry passes through two "reply" queues with three status machines.
The Leads inbox puts a `NEW` lead or a `PENDING` inquiry under "reply"
(`(dashboard)/leads/leads.inbox.ts:37-41`). Converting it creates a booking that
starts in `ENQUIRY` (`api/booking/service/BookingConversionService.java:137`). The
Bookings list then flags that booking "New enquiry · reply" again
(`(dashboard)/bookings/bookings.insights.ts:79`, `en/bookings.ts:94`). The sidebar
badge counts only the first queue (`web/hooks/useAttention.ts:9-12`,
`(dashboard)/layout.tsx:196-197`). The machines: `LeadStatus` (`NEW`, `REPLIED`,
`BOOKED`, `REJECTED`; `api/lead/domain/LeadStatus.java:27-31`), `InquiryStatus`
(`PENDING`, `BOOKING_CREATED`, `REJECTED`; `api/inquiry/domain/InquiryStatus.java:25-33`)
and `BookingStatus` (`ENQUIRY` …; `api/booking/domain/BookingStatus.java:40-55`). The
Customer sees the split too: the portal's "Your requests" (`en/portal.ts:48`) lists
only portal requests, not an Enquiry sent through the public form.

**Cost.** The first thing every Studio does with Fotolio, on every plan, is answer an
Enquiry. The landing promises "Anfragen", the sidebar says "Leads", and the same Enquiry
asks for a reply twice, under two badges that disagree.

**Simpler shape.** One word in the UI, the glossary's (*Enquiries* / *Anfragen*), on
the sidebar, the page, the dashboard, the notifications and the privacy screen. One
reply queue, wherever #178 decides the record lives.

**Suggested priority:** `priority-medium`. **Covered by:** #178 (one record, one
vocabulary, one scorer; part of the Instagram map #173). The UI naming has no open issue.

### P3. "Studio" means four things, and plan codes reach the screen raw (all plans)

**What.** The UI uses "Studio" for:

1. **The Studio** (the business): the Settings tab "Studio" (`en/settings.ts:307`),
   "Account & Studio" (`en/settings.ts:14`), "Studio name / subdomain"
   (`en/settings.ts:20`).
2. **The Studio plan**: "Reports are part of Studio", a bare plan name
   (`en/analytics.ts:19`); "Studio plan" (`en/settings.ts:201`); *Studio-Tarif*
   (`de/analytics.ts:13`).
3. **Someone else's rentable space**: the Community row "Studios" (`en/chrome.ts:32`,
   `(dashboard)/community/studios/page.tsx:5-6`).
4. **A room**: the placeholder "Studio A" (`en/settings.ts:214`), stored as
   `StudioResource` (`api/resource/domain/StudioResource.java`). The vision adds a
   fifth, a future `STUDIO` role (`docs/VISION_AND_EXTENSIBILITY.md:99`).

Plan names also reach the screen as raw API codes. The sidebar renders `nav.plan`
(`'{plan} plan'`, `en/chrome.ts:41`) with `user.tenant.plan`
(`(dashboard)/layout.tsx:385`), so it reads "STUDIO plan" / *Tarif STUDIO*. The
dashboard badge says "STUDIO Plan", with a capital P (`en/dashboard.ts:10`,
`(dashboard)/dashboard/page.tsx:235`). Locked rows say "Included from STUDIO"
(`en/common.ts:59`, `web/components/layout/SidebarLink.tsx:43`,
`(dashboard)/settings/layout.tsx:85`), and the upgrade dialog prints the code
(`web/components/PlanUpgradeDialog.tsx:50-72`). Meanwhile the Plan panel says "Studio"
(`web/lib/plans.ts:93`, `(dashboard)/settings/PlanComparison.tsx:52-53`). The team
already met the collision once and avoided "Studio" for the sidebar mode
(`en/chrome.ts:10-13`).

**Cost.** A Studio on the Studio plan reads "STUDIO plan" next to a "Studio" tab. A
Studio on the Starter or Pro plan reads "Included from STUDIO" on a locked row. The
German UI shows an English upper-case code, against the rule that the API sends codes
and the web translates them.

**Simpler shape.** One translated label per plan ("Studio plan" / *Studio-Tarif*,
following the rule in #249's Notes), used everywhere a plan is named, never the code and
never bare. Give the Community "Studios" row a word that is not the business's name (its
owned half is already "My space", `en/chrome.ts:28`). Record Plan in the glossary (D4).

**Suggested priority:** `priority-low`. **Covered by:** none.

### P4. Studio and Customer share one route group, sorted by a hand-written list (Customer, all plans)

**What.** A Studio's screens and a Customer's portal live in the same `(dashboard)`
route group, under the same layout and partly the same URLs. `/bookings` is the Studio's
bookings or the Customer's portal, depending on role
(`(dashboard)/bookings/page.tsx:906-921`), and `/galleries` works the same way
(`(dashboard)/galleries/page.tsx:1065-1068`). The Customer's "Overview" row points at
`/bookings` (`web/lib/nav.ts:221`). Which pages a Customer may not open is a list of five
paths (`(dashboard)/layout.tsx:68`). `/contracts`, `/instagram`, `/space`, `/offerings`,
`/community/*` and `/roadmap` are not on it. The QA pass found the effects: a Customer
can open Studio screens, a Studio owner opening `/payments` or `/documents` gets errors,
and a Customer who logs out lands on the Studio login (#124, F-38 and F-55).

**Cost.** Every new Studio page is reachable by Customers unless someone remembers the
list. Every shared page carries a role branch. The Customer, on every plan, can land on
screens that are not theirs. The API refuses them, so no data leaks, but the Customer is
left on a broken screen.

**Simpler shape.** A Customer route group with its own layout and nav (the Customer
login already lives apart, at `web/app/customer/auth/login`). Studio pages then need no
role branch and no list.

**Suggested priority:** `priority-medium`. **Covered by:** #124, architecture candidate 7
("Audience declaration for frontend routes and endpoints"), not filed as an issue.

## Findings: Code

### C1. Compatibility code for a production that never existed

**What.** Nothing is deployed anywhere yet (#249, Notes). Still, the code keeps
compatibility layers for old production data:

- **The `clients` table.** No code ever wrote it, and since V41 the client directory is
  derived from bookings
  (`apps/api/src/main/resources/db/migration/V41__client_notes.sql:1-14`). The table
  still has an entity (`api/client/domain/Client.java:14-21`), a repository
  (`api/client/repository/ClientRepository.java:9`) and an eraser branch
  (`api/client/service/ClientEraser.java:17-26`). `CreateBookingRequest` still accepts
  a deprecated `clientId` that the web never sends
  (`api/booking/dto/CreateBookingRequest.java:20`, `:54`), and booking creation still
  validates it against that table
  (`api/booking/service/BookingCommandService.java:46`, `:93-94`, `:103`). This is also
  the cross-module repository import `booking -> client.ClientRepository` (C2). The
  privacy screen lists a "Client directory" category for it (`en/privacy.ts:34`).
- **Two retired email renderers**, kept "for one release" so already-queued rows still
  render: `AutoReplyService` (`api/notification/service/AutoReplyService.java:13-21`) and
  `GalleryExpiryNotificationService`
  (`api/notification/service/GalleryExpiryNotificationService.java:25-28`), with their
  `EmailType` values (`api/notification/dto/EmailType.java:53`, `:71`). No production
  outbox has ever held such a row.

The repo set the precedent itself: V11 replaced the schema model outright because
"No production data exists for this app yet"
(`apps/api/src/main/resources/db/migration/V11__tenant_rls.sql:19-20`).

**Cost.** A developer reads `Client` as the client model. `.claude/CLAUDE.md:69` and
`:72` even name `client/` and `ClientEraser` as the reference implementations to copy.
Each layer adds an erasure path, a test and a validation branch for data that exists
only on developer machines. After the first deploy, the "keep for one release" rule
starts to apply for real, and each removal has to be staged.

**Simpler shape.** Before the first production deploy: one migration drops `clients`
and `bookings.client_id`, and the entity, the repository, the `clientId` parameter, the
two renderers and their `EmailType` values go with it. Point `.claude/CLAUDE.md`'s
classic reference at another module.

**Suggested priority:** `priority-low` (cheapest before the first deploy).
**Covered by:** none.

### C2. Two backend module shapes; the boundary tests check one

**What.** 20 of the 23 modules (`common` aside) use the classic shape `controller/ domain/ dto/ repository/
service/`. Three use the shape from `docs/BACKEND_FOUNDATION.md:61-71`, each in its own
variant: `privacy/` (`api`, `application`), `messaging/` (`application`, `domain`) and
`instagram/` (`api`, `application`, `config`, `domain`, `infrastructure`). The repo
sanctions both (`.claude/rules/api.md:12-14`). `ArchitectureTest` defines its layer
rules by the classic package names only: `..controller..`, `..service..` and
`..repository..` (`apps/api/src/test/java/com/photographplatform/api/ArchitectureTest.java:55-61`,
`:76-78`, `:92-95`). Instagram's repositories sit in `instagram/infrastructure/`
(`api/instagram/infrastructure/InstagramConnectionRepository.java`), so none of the
layer rules sees them. Only the newer shape goes unchecked.

The boundary the docs call machine-enforced, that no module uses another's repository
(`docs/BACKEND_FOUNDATION.md:178-182`, `docs/adr/002-modular-monolith-and-scaling.md:52-55`),
is checked only for `InvoiceRepository` and `PaymentRepository`, plus a frozen rule that
keeps `common` off feature modules (`ArchitectureTest.java:144-160`,
`apps/api/archunit_store/`). Today 29 imports in 13 modules reach into another module's
repository. `TenantRepository` is used by 10 other modules, `UserRepository` by 9, and
`BookingRepository` by 4 (contract, gallery, invoice, payment). Counted by grep over
`import …<module>.repository.…` at the audited commit.

**Cost.** Each new module is a choice between two shapes, and the modern one gets less
protection. ADR-002's promise that a module can be extracted later "mechanically"
depends on a repository boundary that is not enforced (second yardstick).

**Simpler shape.** Pick one shape and say so. Either declare the classic shape the
standard (and rewrite `BACKEND_FOUNDATION.md` to match, D1), or extend the ArchUnit
rules to `api/`, `application/` and `infrastructure/`. Either freeze the
cross-module-repository baseline as a ratchet, or stop calling it enforced.

**Suggested priority:** `priority-low`. **Covered by:** none.

### C3. The plan matrix is written down in six places

**What.** Which plan grants what lives in:

1. `apps/api/src/main/resources/application.yml:258-280`: capabilities, seats,
   retention. Authoritative.
2. `web/lib/plan-gate.ts:33-41`: a hand copy, deliberate and documented
   (`plan-gate.ts:12-17`).
3. `web/lib/plan-gate.test.ts:12-21`: a third copy, written by hand rather than read
   from the YAML, so it pins the TypeScript copy against itself.
4. `web/lib/plans.ts:46-109`: the feature rows and prices for the landing page and the
   Plan panel, with lower-case ids (`plans.ts:47`) that the Plan panel upper-cases into
   the `Plan` type (`(dashboard)/settings/PlanComparison.tsx:53`).
5. `(dashboard)/settings/settings-nav.ts:72`: `requiresPlan: 'STUDIO'`, a plan name
   where the API grants a seat quantity (`plan-gate.ts:40-41`).
6. `docs/PRICING.md:50-67` and `:100-138`.

**Cost.** The product-features grilling (#255) may move or drop a plan line. Each move
touches about six files plus the i18n labels, and no check runs the YAML against the
TypeScript.

**Simpler shape.** The API serves the whole tier matrix (every tier's capabilities,
seats and retention, for example on a public endpoint next to `/api/entitlements`). The
upgrade prompts and the Plan panel render from it. `PRICING.md` links to the YAML
instead of restating it. Prices and marketing labels can stay in `plans.ts`.

**Suggested priority:** `priority-low`. **Covered by:** none.

### C4. Two ways to turn an API failure into words, and both show English

**What.** The web has two helpers for the same job. `extractApiError(err, fallback)`
returns a finished string (`web/lib/helpers.ts:31-34`; 20 files).
`asyncError(err, fallbackKey)` keeps the failure as data and translates it at render
time (`web/lib/async-error.ts:28-52`; 19 files). The second exists because storing
translated strings made "five screens fetch their data twice on mount for every
German-speaking user" (`async-error.ts:3-26`). The first still stores them. Both prefer
the API's `error` sentence (`helpers.ts:32`, `async-error.ts:39`), which the API writes
in English for a person to read (`api/common/exception/ErrorResponse.java:19-21`), while
every response also carries a stable `code`
(`api/common/exception/ErrorCode.java:3-20`).

**Cost.** A German-speaking Studio or Customer, on every plan, sees English sentences
such as "Only the studio owner can do that" (#124, F-32). Each new screen has to pick a
helper.

**Simpler shape.** One helper: the web translates by `ErrorCode`, falls back to its own
key, and never shows the server's sentence.

**Suggested priority:** `priority-medium` (German market). **Covered by:** #124,
architecture candidate 6 ("ErrorCode as the error interface"), not filed; #119 points
there (its body, line 18).

### C5. Three email transports for one sender

**What.** `SmtpEmailSender` (109 lines), `ResendEmailSender` (93) and
`SendGridEmailSender` (84), plus `NoOpEmailSender`
(`api/notification/service/*EmailSender.java`), are picked by `EMAIL_PROVIDER`. The
default is `sendgrid` (`apps/api/src/main/resources/application.yml:192`), the example
env uses `smtp` (`infra/.env.example:91`), and the infra README documents all four
(`infra/README.md:123-161`).

**Cost.** Two provider APIs to keep working, configure and test, where launch needs one.
SMTP is needed anyway for Mailpit locally.

**Simpler shape.** Keep SMTP plus at most the one provider the infrastructure grilling
(#257) chooses. If that provider offers an SMTP relay, SMTP alone is enough.

**Suggested priority:** `priority-low`. **Covered by:** none; the provider choice belongs
to #252 and #257.

### C6. Dead TypeScript: an unused workspace package and a 310-line file

**What.** From the CI code-quality artifact for this exact commit (knip, run
48015531309):

- `packages/shared` holds one type alias and one interface
  (`packages/shared/src/index.ts`). Nothing imports it, but it is a root workspace
  (`package.json` `workspaces`), a dependency of the web app
  (`apps/web/package.json:25`), and a row in `.claude/CLAUDE.md:17`.
- `(dashboard)/portfolio/portfolio.styles.ts` (310 lines) is imported nowhere.
- 37 unused exports. Most are barrel re-exports (`web/components/ui/index.ts`,
  `web/lib/i18n/index.ts`) and test fixtures, which are cheap to keep. Three are
  per-page style objects nobody reads (`bookingStyles`, `clientsStyles`,
  `galleriesStyles`).

The Java side has 0 unused private members (PMD, same artifact).

**Cost.** Small: a package a newcomer will think is the place for shared types, and a
styles file that looks like the portfolio's styling.

**Simpler shape.** Delete `packages/shared` with its workspace and dependency entries,
and delete `portfolio.styles.ts`.

**Suggested priority:** `priority-low`. **Covered by:** none.

## Findings: Docs

### D1. The "authoritative" docs contradict the code

**What.** `.claude/CLAUDE.md:30-35` tells every developer and agent to trust
`ROADMAP.md`, `DEVELOPMENT_PLAN.md`, `BACKEND_FOUNDATION.md`, `PRICING.md` and
`VISION_AND_EXTENSIBILITY.md`. Each states current facts that stopped being true:

- **`docs/ROADMAP.md:10-13`** ("read before any new feature", `.claude/CLAUDE.md:31`):
  "The Starter/Pro/Studio split is still a DRAFT proposal and nothing in the codebase
  enforces it, so do not build a paywall". Plans have been enforced since 2026-08-22
  (`docs/PRICING.md:31`). The body (`ROADMAP.md:30-303`) is in Azerbaijani and still
  describes magic-link Customer sign-in, which sign-in codes replaced
  (`api/auth/domain/LoginCode.java`).
- **`docs/PRICING.md`**: "STATUS: DRAFT" and "Nothing here is implemented" (`:3`, `:13`)
  over a §1 that lists what is built. "Frontend … Never used to gate a feature" (`:32`).
  The `PRICING` array "in `apps/web/src/app/page.tsx`" (`:33`, `:380`) is now
  `web/lib/plans.ts:46`. "Since Stripe is not built *at all* yet" (`:200-201`). "None of
  them exist yet" (`:248`) against "built 2026-08-22" (`:369-373`). The Studio plan
  "Own domain / white-label" (`:136`) against "Custom domain is NOT included" (`:66`).
- **`docs/BACKEND_FOUNDATION.md`**: "tenant strategy = Schema Per Tenant" (`:170`), where
  the code uses Row-Level Security since V11
  (`apps/api/src/main/resources/db/migration/V11__tenant_rls.sql:1`; stated correctly in
  `.claude/rules/api.md:67`). The ArchitectureTest path and the `archunit_store` path
  are wrong (`:190`, `:207`): the files are at
  `apps/api/src/test/java/com/photographplatform/api/ArchitectureTest.java` and
  `apps/api/archunit_store/`. The three rules and the 59/37/0 baseline (`:194-213`) are
  not the rules in the test (C2). The reference event conversion
  (`BookingCreatedEvent` → `BookingConfirmationService`, `:248-251`) no longer exists,
  and its recipe, `@Async @EventListener` (`:260`), is what ADR-005 replaced with a
  before-commit listener and the outbox (`docs/adr/005-durable-outbox-for-background-work.md:9`,
  `:38`). The code has 0 `@EventListener` and 9 `@TransactionalEventListener`. It
  prescribes MapStruct (`:271`), `/api/v1` (`:324`) and an exception hierarchy
  (`:280-282`) that no module, new or old, uses.
- **`docs/DEVELOPMENT_PLAN.md:168-195`**: "the existing 14 modules" (23 plus `common` today). "The
  first module to be built to the full standard is `payment`" (it is classic). It also
  says "Schema-per-tenant ✅", "not yet wired to gate endpoints" and "Stripe unbuilt".
- **`docs/VISION_AND_EXTENSIBILITY.md`**: 13 modules including `photo` and `user`
  (`:21-29`; neither exists). Both "keystones", entitlement and payments, are marked
  "❌ Not built" (`:50-53`, `:65-66`), and both are built. `components/ui/` "empty"
  (`:79`). The sidebar is "in `layout.tsx`" (`:45-46`, `:133`); it is `web/lib/nav.ts`.
- **`docs/adr/002-modular-monolith-and-scaling.md:52-55`**: boundaries
  "machine-enforced … with a frozen baseline that can only shrink" (see C2).

**Cost.** The agent factory and the next developer are told to trust these files and to
copy the sibling. Right now they are building launch fixes against a roadmap that says
not to build a paywall, and against a foundation that prescribes schema-per-tenant,
`@Async` listeners and MapStruct. Every such contradiction becomes either a wrong
implementation or a round of review.

**Simpler shape.** Decision docs keep decisions and drop their "current state"
sections, since the code is the source of truth (`.claude/CLAUDE.md:40-41`). A short
pass fixes the false sentences listed above. `BACKEND_FOUNDATION.md` describes the
standard as it is enforced (C2). `ROADMAP.md`'s header stops speaking for plans.

**Suggested priority:** `priority-medium` (it misdirects launch work now).
**Covered by:** none.

### D2. Twelve known-stale docs (about 6,000 lines) are still in the public repo

**What.** `.claude/CLAUDE.md:37-39` lists twelve docs as stale: five at the root
(`ENDPOINT_MAP.md`, `ENDPOINTS_AND_TESTING.md`, `TESTING_UI_PAGES.md`,
`SPRINT_2_COMPLETION.md`, `REGISTER_DESIGN_IMPROVEMENTS.md`) and seven in `docs/`
(`PLATFORM_DOCUMENTATION.md`, `USER_WORKFLOWS.md`, `DEVELOPER_QUICK_REFERENCE.md`,
`AVAILABLE_APIS.md`, `AUTH_IMPLEMENTATION_SUMMARY.md`, `AUTH_TESTING_GUIDE.md`,
`UI_TESTING_GUIDE.md`). With the `quick-test.sh` script and the
`docs/postman/Sprint1-Auth.postman_collection.json` collection they point to, that is
5,981 lines, last changed between 2026-04-06 and 2026-07-02 (`git log -1` per file).
They link each other (`TESTING_UI_PAGES.md:239`, `:280-282`; `ENDPOINT_MAP.md:394-396`;
`quick-test.sh:108`).

**Cost.** A warning in `.claude/CLAUDE.md` reaches agents and nobody else. A person who
searches the repo, or reads it on GitHub, meets old endpoint maps and test guides first.

**Simpler shape.** Delete them; git history keeps them.

**Suggested priority:** `priority-low`. **Covered by:** none.

### D3. Root `README.md` and `docs/README.md` describe an older product

**What.** `README.md` (the public face of a public repo) says the frontend uses
"Bootstrap 5" (`README.md:11`, `:30`), which is not a dependency
(`apps/web/package.json`). It says tenants are "Schema-per-tenant" (`:26`), with a
section on per-tenant schemas and per-tenant Flyway runs (`:113-131`) that V11 removed.
`docs/README.md:7-12` describes `erd/` and `api/` folders that do not exist and lists one
ADR (`:23-27`), while seven exist (`docs/adr/`).

**Cost.** The first two files anyone opens describe an architecture the code left months
ago.

**Simpler shape.** Correct the stack table and the tenancy section in `README.md`. Make
`docs/README.md` a one-line index of `adr/`, or delete it.

**Suggested priority:** `priority-low`. **Covered by:** none.

### D4. `GLOSSARY.md` defines four terms twice and has no Plan

**What.** The known input, widened:

- **Studio**, **Customer**, **Customer message** and **Notification** are each defined
  twice: `GLOSSARY.md:9-25` and `:134-152`. Two commits on 2026-11-26 added the same
  section (`9189457` through #125, `9755e40` through #142), and the merge kept both. The
  pairs disagree. A Studio is "one account on Fotolio" (`:11`) but lists "account" under
  _Avoid_ (`:137`). It is "run by an owner and their staff" (`:10-11`) and also "one
  photographer's business" (`:135`), while the Studio plan sells up to three
  photographers (`docs/PRICING.md:64`). A Customer message is "a message" with German
  copy *Kundennachricht* (`:18-20`) and also "an email … composed only in the
  `messaging` module" (`:144-146`).
- **No Plan entry.** There is no entry for Starter plan, Pro plan or Studio plan, nor for
  capability, trial, read-only lock, seat, owner or staff, although Billing refers to "its
  plan" (`:115-117`). The one rule that keeps "Studio" from colliding with the Studio
  plan ("Starter plan / Pro plan / Studio plan", never bare) lives only in #249's Notes.
  P3 shows the cost.
- **Customer vs client.** The second Customer entry says the `client` names stay "until
  #57" (`:142`). #57 closed on 2026-11-27 by deriving the directory from bookings (V41),
  and the rename never happened. The English UI says "client" 63 times and "customer"
  once (`en/bookings.ts:184`), and the German UI says *Kunde* throughout.
- **Notification vs `notification`.** The glossary's Notification goes only to a Studio
  (`:149-152`). The `notification` module is the email transport for Customer messages
  too (`ArchitectureTest.java:193-208`, `api/messaging/application/CustomerMessageQueue.java`).

**Cost.** The glossary is what code and copy are named after (`.claude/CLAUDE.md:35`).
With two definitions of the core actors and none for plans, every naming decision in
P2 and P3 starts from contradictory input.

**Simpler shape.** One entry per term. Add Plan and the three plan names with the
"never bare" rule. Record the English UI word for Customer (today "client") the way the
German words are recorded, or decide to change it.

**Suggested priority:** `priority-low` (a precondition for fixing P2 and P3).
**Covered by:** none.

### D5. `.claude/CLAUDE.md`'s map is wrong in three places

**What.**

- **"Same name on both sides"** (`.claude/CLAUDE.md:22-25`) maps each backend module to
  a dashboard folder, a hook and a locale file of the same name. All four exist for 6 of
  the 21 listed modules: booking, client, lead, gallery, portfolio, contract. `pricing`
  is `usePackages` in Settings. `analytics` is the Reports page. `inquiry` is shown
  inside `leads/`. `instagram` and `messaging` are not listed.
- **`packages/shared`** is listed as a "small shared TS package" (`:17`). It is unused
  (C6).
- **`client/`** is the reference "classic" module and `ClientEraser` the reference eraser
  (`:69`, `:72`). Both are now built around a deprecated table (C1).

**Cost.** This file is the first thing every agent reads, and it sends them to the wrong
files.

**Simpler shape.** Replace the naming claim with the real mapping, or drop it. Remove the
`packages/shared` row. Name a reference module that is not deprecated.

**Suggested priority:** `priority-low`. **Covered by:** none.

## Already covered by open issues

These are one thing done two ways, or overlapping concepts, that open issues already
describe with a proposal. They are linked here and not counted above:

- **#178**: Lead, InquiryRequest and a Booking in `ENQUIRY` as three homes for one
  Enquiry, with two vocabularies and two scorers (the record side of P2).
- **#231**: a booking's event type is written three ways by three screens.
- **#241**: four near-copy one-time-secret flows in `auth` (sign-in code, reset,
  verification, invitation).
- **#240** and **#224**: money arithmetic on the web next to the API's Settlement; two
  ways to enter an amount.
- **#239**: the gallery expiry rule decided twice (API and web); a 1,490-line screen.
- **#238**: no list endpoint pages; screens slice locally.
- **#123**: *du* and *Sie* mixed in the German UI.

## What is already simple

- **No dead endpoints.** All 133 request mappings in `*Controller.java` have a caller:
  the web app, an email link (the Studio logo, `api/messaging/application/StudioIdentityResolver.java:57`),
  or a Stripe or Meta webhook. The four Instagram connection endpoints are waiting for
  their screen (#198).
- **Plan enforcement has one owner.** `EntitlementService` maps plan to capabilities,
  gates on the server, and serves the same object at `/api/entitlements`
  (`docs/PRICING.md:31`, `:294-299`). The web reads it through one hook
  (`web/hooks/useEntitlements.ts:38-58`).
- **One web data pattern.** All 21 data hooks in `web/hooks/` export query-key
  factories, as `useInvoices.ts:22-44` does, and no screen calls `useQuery` outside
  `web/hooks/`.
- **Formatting is central.** 84 uses of the i18n `format.*` helpers against 4 direct
  `Intl` calls in screens and components.
- **One API error shape.** `ErrorResponse` replaced three
  (`api/common/exception/ErrorResponse.java:9-20`).
- **Ownership rules are enforced where they matter most.** Settlement through
  `invoice`, payments through `payment`, Customer messages only from `messaging`
  (`ArchitectureTest.java:163-260`).
- **The Customer's own nav is lean.** Four rows and no mode switch (`web/lib/nav.ts:217-227`).
- **The Studio plan's team model is small.** Two roles, owner and member
  (`api/auth/domain/StaffRole.java:26`, `:33`).
- **Progressive disclosure where it was cheap.** The booking form shows rooms and
  equipment only once a Studio has listed some
  (`(dashboard)/bookings/CreateBookingModal.tsx:407`). Settings is split by whose
  question each panel answers (`(dashboard)/settings/settings-nav.ts:17-30`).
- **Low duplication and no Java dead code.** jscpd 2.78% (Java) and 1.96% (TypeScript),
  PMD unused members 0 (CI artifact, run 48015531309).

## Method and limits

- **Sources.** The code, config, migrations and docs at the audited commit, the open
  issues and PRs (`gh issue list`, `gh pr list` on 2026-12-18), and the CI
  `quality-metrics` artifact of run 48015531309, which is the push run for this exact
  commit (knip, jscpd, PMD). knip was not re-run locally.
- **Endpoint callers.** A script listed every `@…Mapping` in `*Controller.java` and
  searched the web app's non-test sources for each path, with path variables as
  wildcards. Each path without a hit was checked by hand: a template-built URL
  (portfolio publish), an email link (logo), webhooks (Stripe, Meta), and the Instagram
  connection endpoints that are waiting for #198.
- **Copy counts** ("Lead" 33×, "client" 63× …) are regex counts over locale values, so
  they are approximate.
- **The app was not run.** Product findings come from the nav model, the routes, the
  copy and the components, not from screenshots. The user-flow axis (#253) runs the
  app.
- **Not covered:** code style, security (its own axis, #251), whether each plan line is
  built (#250), infrastructure (#252).
- **Priorities are suggestions** under the map's rule. The grilling ticket #259 decides
  which findings are real and files them.
