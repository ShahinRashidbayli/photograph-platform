# Does each plan deliver what the landing page sells it?

Research for issue #250 (Wayfinder map #249, axis 1: product features).
Researched 2026-12-18.

**Question.** For every line the landing page and `docs/PRICING.md` sell the
Starter plan, the Pro plan and the Studio plan: is it built, does it work end
to end, and is it gated to exactly that plan (not less, not more)? The same
for trial → subscription → read-only lock. And does the landing page claim
anything that isn't built?

**Commit audited.** `082318914a85941e66322f7d576f1cbccf04d1ea`
(`origin/release/1.0.0`, "Merge pull request #245"). Every `path:line` below
refers to that commit.

**Sources.** Primary only: the code, its config (`application.yml`,
`infra/.env.example`), its tests, and the in-repo docs that the repo map
(`.claude/CLAUDE.md`) marks authoritative (`docs/PRICING.md`, `docs/adr/`).
Nothing was run against a live Stripe or Meta account.

---

## Answer

**Verdict: weak.** The gating machinery is sound: one `EntitlementService`
maps plan to capabilities, seats, retention and commission from config, the
API enforces every gate server-side, and the web mirrors it. Every line sold
without a "soon" badge has code behind it. But the point of sale is broken on
every plan: a Studio cannot subscribe to the plan it is trialling, and picking
another plan while subscribed opens a second Stripe subscription. The Studio
plan's "Your logo on client pages" is only half built: no client-facing page
shows the logo or the colour. Fix those four high gaps (G1–G4) before launch.

---

## What is sold

The pricing cards render `PLAN_TIERS` (`apps/web/src/lib/plans.ts:54-105`)
through `apps/web/src/app/_landing/Pricing.tsx:114-157`. The labels are in
`apps/web/src/lib/i18n/locales/en/landing.ts:210-228` (German:
`locales/de/landing.ts:195-210`). The only row with a "soon" badge is the Pro
plan's Instagram line (`plans.ts:85`). Outside the cards, the page also claims the
facts band (`en/landing.ts:70-77`), the product tabs (`:84-93`), the gallery
band (`:137-158`), the five-step workflow (`:161-178`), the "Built for the
German market" band (`:179-187`) and the FAQ (`:235-250`).

`docs/PRICING.md` §3 adds two Studio plan lines the landing page does not
sell: "Own domain / white-label" and "Priority support" (`docs/PRICING.md:136-138`).
See G20.

The tiers as the API resolves them (`apps/api/src/main/resources/application.yml`):

| | Starter plan | Pro plan | Studio plan | Source |
|---|---|---|---|---|
| Capabilities | none | `INSTAGRAM_AUTOMATION`, `CONTRACTS` | + `ANALYTICS`, `WHITE_LABEL_BRANDING` | `application.yml:260-280` |
| Seats | 1 | 1 | 3 | `application.yml:262,267,274` |
| Gallery retention | 60 days | 365 days | 730 days | `application.yml:261,266,273` |
| Commission | 200 bps | 0 | 0 | `application.yml:363-366` |
| Fair-use storage (unadvertised) | 50 GB | 250 GB | 1024 GB | `application.yml:263,268,275` |

The web keeps a presentation-only copy of "which plan unlocks what"
(`apps/web/src/lib/plan-gate.ts:33-41`). It matches the config.

---

## Plan × line

✅ yes · ⚠️ partly (see the gap) · ❌ no. "Gated" means: refused below the
plan, allowed at the plan and above, on both the API and the web.

### Starter plan (and everything above it)

| Line sold | Built | Works end to end | Gated | References |
|---|---|---|---|---|
| Your own booking website | ✅ | ✅ | ✅ every plan, by design | Public portfolio `apps/web/src/app/p/[subdomain]/`, request form `apps/web/src/app/r/[subdomain]/RequestForm.tsx`, `POST /api/public/leads/{subdomain}` `lead/controller/LeadController.java:65` |
| Enquiry inbox & scoring | ✅ | ✅ (inbox gaps in #117) | ✅ every plan | `lead/service/LeadScoringService.java:52-60`, `LeadService.java:296-302` |
| Online booking & calendar | ⚠️ | ⚠️ | ✅ every plan | The Customer proposes a date (`RequestForm.tsx:283-289`, `inquiry/dto/CreateInquiryRequest.java:46`). The Studio converts it into a booking (`LeadController.java:102`) and sees it in a calendar (`(dashboard)/bookings/BookingsCalendarView.tsx`). Nobody picks a slot. G8 |
| Client history & notes | ✅ | ✅ | ✅ every plan | `client/controller/ClientController.java:30-46`, `(dashboard)/clients/ClientRecords.tsx` |
| Card & SEPA payments (2%) | ✅ | ✅ once Stripe Connect is onboarded | ✅ fee from the plan, server-side | `payment/service/PaymentService.java:207,221-227`, `payment/config/PaymentProperties.java:148-170`. Disclosure in the AGB: G5 |
| Galleries online 60 days | ✅ | ✅ (purge off by default: G21) | ⚠️ window per plan, but extensions have no cap (G10) | `gallery/service/GalleryService.java:151-158`, `GalleryRetentionJob.java:50-82`, `Gallery.java:253-272` |

### Pro plan

| Line sold | Built | Works end to end | Gated | References |
|---|---|---|---|---|
| Everything in Starter | ✅ | ✅ | ✅ | Tiers are cumulative in `application.yml:258-280` |
| Auto-reply to Instagram DMs (badged "soon") | ⚠️ API only | ❌ | ✅ on the API (Pro plan and Studio plan) | API: `instagram/application/InstagramConnectionService.java:248-249`, `InstagramWebhookService.java:215-216`, `AutomatedReplyHandler.java:134-135`. Web: placeholder page `(dashboard)/instagram/page.tsx:14-21`, nav row `soon: true` `lib/nav.ts:131-136`. Meta app unset `application.yml:337-343`. G7 |
| No transaction fee | ✅ | ✅ | ✅ Starter plan pays 2% | `pro-bps: 0` `application.yml:365`. Fee left off the intent `PaymentService.java:221-227` |
| Contracts with e-signature | ✅ | ✅ | ✅ | API gate on create/update/send/resend/cancel: `contract/service/ContractService.java:100,153,178,226,274`. Customer signing stays open on purpose (`CustomerContractController.java:51`). Web: `(dashboard)/contracts/page.tsx:34-35,68-73`, `bookings/BookingContracts.tsx:47-48`, `clients/ClientRecords.tsx:33` |
| Galleries online 1 year | ✅ | ✅ | ⚠️ as the Starter plan row (G10) | `application.yml:266` |

### Studio plan

| Line sold | Built | Works end to end | Gated | References |
|---|---|---|---|---|
| Everything in Pro | ✅ | ✅ | ✅ | `application.yml:272-280` |
| Up to 3 photographers | ✅ | ✅ | ⚠️ enforced at invite and accept, not after a downgrade (G9) | `auth/service/StaffInvitationService.java:161-164` (invite → 402), `:261-264` (accept → 409); web `settings/TeamSettings.tsx:46,381-387` |
| Revenue & booking reports | ✅ | ✅ (counting gaps in #111) | ✅ | `analytics/service/AnalyticsService.java:111`; web locks on the 402 `hooks/useAnalytics.ts:148-171`, `analytics.shell.tsx:88-93`. The dashboard's year tiles stay on every plan on purpose (`AnalyticsController.java:46-53`, ADR-004) |
| Your logo on client pages | ⚠️ | ❌ on client pages | ✅ writing is gated | Writes gated: `branding/service/BrandingService.java:112`, `tenant/controller/TenantSettingsController.java:115`. Pages only hide the platform footer: `g/[subdomain]/[token]/GalleryView.tsx:160`, `p/[subdomain]/PublicPortfolioView.tsx:109`. Logo and colour reach Customer messages only: `messaging/application/StudioIdentityResolver.java:37-44`, `messaging/domain/CustomerMessageLayout.java:121-147`. G3 |
| Galleries online 2 years | ✅ | ✅ | ✅ (extensions: G10) | `application.yml:273` |

### Trial → subscription → read-only lock (every plan)

| Step | Built | Works end to end | References |
|---|---|---|---|
| 14-day trial, no credit card, on the plan picked | ✅ | ✅ | `auth/service/AuthService.java:171-175`, `billing/config/BillingProperties.java:34`, `application.yml:284`; plan carried by `Pricing.tsx:134-135` → `(auth)/register/page.tsx:85,207` |
| Read-only lock when the trial lapses | ✅ | ✅ | `entitlement/service/EntitlementService.java:116-143`, `common/security/WriteAccessInterceptor.java:71-109`; billing, auth, privacy exempt (`BillingController.java:32`, `AuthController.java:46`, `CustomerAuthController.java:37`, `PrivacyController.java:27`); banner `components/AccountLockNotice.tsx` |
| Subscribe (Stripe Checkout) | ✅ | ❌ | `billing/service/BillingService.java:153-212`; screen `settings/BillingSettings.tsx:787-801`. G1, G2, G4 |
| Subscription → plan (webhook) | ✅ | ⚠️ | `billing/service/BillingWebhookService.java:90-170`; own secret `application.yml:294`. G2, G11, G17 |
| Manage and cancel (hosted portal) | ✅ | ✅, if the portal is configured in Stripe | `BillingService.java:224-251`, owner-only `BillingController.java:85-89`. FAQ path: G15 |
| Development plan switch | ✅ | off by default | `application.yml:290`, `BillingService.java:108-124` |

### Other claims on the landing page

| Claim | Built | Notes |
|---|---|---|
| "The client picks a slot in your calendar" (`en/landing.ts:166`, `de/landing.ts:160`) | ❌ | G8 |
| Gallery: one link, no account; one by one or as a ZIP | ✅ | `gallery/controller/GalleryController.java:150,171` |
| Expiry: email reminder first; offline, not deleted straight away, can be restored | ✅ | Reminders 15/5/1 days `application.yml:323`; grace 30 days `:320`; extend works on an expired gallery `Gallery.java:253-272` |
| GoBD-compliant invoices, also under § 19 UStG | ✅ with known legal gaps | G6 (#106, #107) |
| DSGVO: retention limits and deletion built in | ✅, deletion off by default | G21 |
| German and English, switchable for you and your clients | ✅ with English left on Customer pages | G12 (#119) |
| "Prices exclude VAT" | ❌ in checkout | G4 |
| "Cancel yourself under Settings → Billing" | ⚠️ the page is "Plan" | G15 |

---

## Gaps

Priority follows the map's rule: `priority-high` blocks launch on at least one
plan, `priority-medium` is a risk at launch, `priority-low` can wait until
after launch. "Covered by" lists an open issue or PR that already covers the
gap.

### priority-high

**G1. A Studio cannot subscribe to the plan it is trialling.** Every plan.
The trial runs on the plan picked at sign-up (`AuthService.java:171-172`), so
`status.plan` is that plan. The Plan page passes it as `currentPlan`
(`BillingSettings.tsx:788,795`), and `PlanActionButton` disables the current
plan's button and labels it "{plan} (current)"
(`settings/PlanComparison.tsx:160-170`, `en/settings.ts:53`). The trialled
plan cannot be bought. That also holds after the trial lapses, because the
plan column is never reset. "Manage billing" is no way out either: it shows
only once a Stripe customer exists (`BillingSettings.tsx:751`,
`BillingService.java:235-237`), and the first checkout creates that customer.
A Studio on a Pro plan trial can buy the Starter plan or the Studio plan, but
not the Pro plan. The tests only ever click a plan other than the fixture's
(`billing-settings.msw.test.tsx:54-60,201`).
*Covered by:* none.

**G2. Changing plan while subscribed opens a second subscription.** Every
plan. The "Choose {plan}" buttons stay live whatever the subscription status
(`BillingSettings.tsx:790-801`). `startCheckout` never checks for an existing
subscription and always opens a new `mode=subscription` session
(`BillingService.java:153-178,199-212`). The webhook then writes whichever
subscription its event names as the tenant's one subscription, with no check
against the stored id (`BillingWebhookService.java:139-158`,
`tenant/domain/Tenant.java:420-425`). The result: the Studio pays twice. When
either subscription is later cancelled, its `customer.subscription.deleted`
sets the tenant to `CANCELED`, and the account locks although the other
subscription is still paid. A Studio that subscribed mid-trial makes this
likelier: Stripe reports `trialing`, so the screen still reads "Free trial"
(`BillingSettings.tsx:683-694`) with every Choose button live. The upgrade
prompts all lead to this page (`lib/plan-gate.ts:66`).
*Covered by:* none.

**G3. The Studio plan's "Your logo on client pages" is half built.** Studio
plan. The logo and the colour are uploaded, stored and gated
(`BrandingService.java:110-128`), but no client page renders either:
`logoUrl` and `brandColor` are read only by the settings screen
(`settings/BrandingSettings.tsx:40,125-154`). The portfolio and the gallery
use the `whiteLabel` flag only to drop "Powered by / Delivered with Fotolio"
(`PublicPortfolioView.tsx:109`, `GalleryView.tsx:160`). The request form and
the Customer portal do nothing with it. What does work: Customer messages
carry the logo and colour (`CustomerMessageLayout.java:121-147`). The settings
copy promises more than that: "Your logo and colour on the pages your clients
see — the portfolio, the booking form and every gallery", and "Used for
buttons and highlights" (`en/settings.ts:184-185,196,200-201`).
`docs/PRICING.md:66` says the same. The commit that shipped the feature
touched only the API DTOs, the settings screen and the footer (`833edd99`).
*Covered by:* none. Open PR #236 restyles the gallery but adds no branding.

**G4. Subscription checkout adds no VAT, but the page says "Prices exclude
VAT".** Every plan. The Checkout session sets a price and quantity only
(`BillingService.java:199-212`). It sets no `automatic_tax`, no
`subscription_data.default_tax_rates`, no `tax_id_collection` and no billing
address collection. All of these exist in the pinned SDK (`stripe-java`
33.3.0, `apps/api/pom.xml:259-260`: `SessionCreateParams$AutomaticTax`,
`$TaxIdCollection`, `$SubscriptionData`). So whether VAT is charged depends
on how the six Stripe prices are set up, and no code, config or doc says how
(`infra/.env.example:239-251`). There are two possible outcomes. Net prices
mean German VAT is neither charged nor shown on Fotolio's own invoices.
Gross prices mean the landing page's "Prices exclude VAT" (`en/landing.ts:207`)
and the in-app prices are wrong. Neither handles EU B2B reverse charge. A
decision plus one session parameter may close it.
*Covered by:* none. #7 covers the AGB, whose §4 "Preise & Zahlung" is still a
placeholder (`apps/web/src/lib/legal-content.ts:346`).

**G5. The Starter plan's 2% commission is not in the AGB.** Starter plan.
`docs/PRICING.md:196-198` calls the AGB disclosure "a launch blocker for
charging a commission". AGB Teil A §4 still reads "[Abrechnung/Stripe
ergänzen, sobald Zahlungen aktiv sind.]" (`legal-content.ts:346`).
*Covered by:* #7 (priority-high).

**G6. The GoBD / § 14 UStG invoice claims have open legal gaps.** Every plan:
invoices are not gated, and the facts band, product tabs and German-market
band all sell them (`en/landing.ts:76-77,92-93,182-185`).
*Covered by:* #106 (invoice PDF misses § 14 UStG content), #107 (DATEV export
rates and header). Both are priority-high.

### priority-medium

**G7. The Pro plan's anchor, "Auto-reply to Instagram DMs", cannot be used.**
Pro plan and Studio plan. It is badged "soon", which is honest
(`plans.ts:85`, pinned by `landing.claims.test.tsx:79-81`). Meanwhile
`docs/PRICING.md:116-121,338-340` makes it the reason to buy the Pro plan:
"the feature is now *sold*, so it has to ship". The API half exists and is
gated: connection, webhook, automated reply, outbox. There is no web UI: the
page is a `PlannedArea` placeholder (`(dashboard)/instagram/page.tsx:14-21`),
and the OAuth callback page the API redirects to,
`/settings/instagram/callback` (`application.yml:340-342`), does not exist
under `apps/web/src/app/(dashboard)/settings/`. The Meta app id is blank by
default (`application.yml:338`). Without it, the Pro plan sells "No transaction
fee", contracts and a year of retention over the Starter plan.
*Covered by:* map #173, #198 (Instagram settings page, `agent:blocked`), PRs
#213 and #215.

**G8. The landing page says the Customer picks a slot; nothing offers
slots.** Every plan. Workflow step 2 says "The client picks a slot in your
calendar" / "Der Kunde wählt einen Termin in Ihrem Kalender"
(`en/landing.ts:166`, `de/landing.ts:160`). The public form and the portal
both take a free "event date" / "preferred date" (`RequestForm.tsx:283-289`,
`CreateInquiryRequest.java:46`), and the Studio turns the Enquiry into a
booking by hand (`LeadController.java:102`). No availability or slot model
exists in the API. Read together with the Starter plan's "Online booking &
calendar", the page implies self-booking. Rewording the step closes it.
*Covered by:* #10 is a stale umbrella for "landing honesty" whose table
predates the features. Nothing specific.

**G9. Seats above the plan survive a downgrade.** Studio plan line, leaking
into the Pro plan and the Starter plan. The seat limit binds only at invite
and at accept (`StaffInvitationService.java:161-164,261-264`). A Studio that
trials the Studio plan (`AuthService.java:171-172`), invites two
photographers and then subscribes to the Pro plan keeps all three. The screen
shows a warning and nothing more (`TeamSettings.tsx:381-387`,
`en/settings.ts:249-250`). This makes the Pro plan the cheapest way to get
the Studio plan's headline line.
*Covered by:* #124, architecture candidate 4 "Plan-transition rules" (F-16).
Not filed as an issue.

**G10. Gallery retention has no cap on extensions.** Starter plan and Pro
plan: the value metric that separates the tiers. Extend grants a fresh full
plan window from now, works on an expired gallery, and can be repeated
without limit (`GalleryService.java:216-233`, `Gallery.java:253-272`,
ADR-001 §4.2). The web offers it as soon as it would move the date by a day
(`(dashboard)/galleries/page.tsx:525-531`). A Studio on the Starter plan can
keep every gallery online indefinitely by clicking Extend once every 60 days.
`docs/PRICING.md:231-232` calls this the window that "makes Pro's year worth
€20/month". Whether recovery-only extension is the intent is a product
decision. The AGB currently promise unlimited extension (`legal-content.ts:349`).
*Covered by:* none. #239 is related: it decides where the expiry rule lives,
not whether extensions are capped.

**G11. The plan follows whichever webhook event arrives last.** Every plan.
Events are de-duplicated by id only (`BillingWebhookService.java:106`). A
stale `customer.subscription.created` or `.updated` delivered after a newer
one overwrites the newer status and plan (`:139-158`). Nothing compares
`event.created`, and nothing re-reads the subscription from Stripe.
`INCOMPLETE` locks the account once the trial is over (`SubscriptionStatus.java:56-58`).
*Covered by:* none.

**G12. "German and English, switchable for you and your clients" is
incomplete on Customer pages.** Every plan (`en/landing.ts:186-187`).
*Covered by:* #119 (priority-medium).

### priority-low

**G13. A lapsed or cancelled account keeps its last plan's capabilities for
anything that is not a write.** Mostly the Pro plan and the Studio plan. Keeping
reads is deliberate (`EntitlementServiceTest.java:290-298`, `docs/PRICING.md:350-354`).
It also keeps the white-label footer off and the logo in Customer messages
(`StudioIdentityResolver.java:37`), the 0% fee on invoices issued before the
lapse (`PaymentService.java:207` reads the plan, not the paid state), and the
Studio plan's reports. A Studio that never paid after a Studio plan trial
keeps these indefinitely.
*Covered by:* none.

**G14. The retention window starts when the gallery is created, not when it
is delivered.** Every plan. `GalleryService.create` passes `now` as
`deliveredAt` (`GalleryService.java:151-158`, `Gallery.java:86-92`). The AGB
promise the window "ab dem Zeitpunkt der Bereitstellung"
(`legal-content.ts:349`), and `infra/.env.example:213-215` says "at delivery
time". Days spent uploading come off the Customer's window.
*Covered by:* none.

**G15. The FAQ points to a page that does not exist.** Every plan. "Settings
→ Billing" / "Einstellungen → Abrechnung" (`en/landing.ts:240-241`,
`de/landing.ts:217-219`). The tab is "Plan" / "Tarif" (`en/settings.ts:310`,
`de/settings.ts:308`) and the button is "Manage billing" / "Abo verwalten"
(`en/settings.ts:51`).
*Covered by:* none.

**G16. The billing period picked on the landing page is lost at sign-up.**
Every plan. The card link carries `period=` (`Pricing.tsx:135`), and the Plan
page would honour it (`BillingSettings.tsx:602-605`), but the register page
reads only `plan` (`(auth)/register/page.tsx:85,207`). Checkout opens on
monthly although the landing page opens on yearly.
*Covered by:* none.

**G17. A Studio that subscribes mid-trial can be locked briefly when the
trial turns paid.** Every plan. The Stripe trial is set to end at the local
trial deadline (`BillingService.java:195-196`). `TRIALING` does not grant
access (`SubscriptionStatus.java:56-58`). So between the deadline and the
`active` webhook, writes are refused (`EntitlementService.java:132`).
*Covered by:* none.

**G18. A reused payment intent keeps the fee of the plan it was created on.**
Starter plan → Pro plan. A pending intent is handed back while amount,
account and method match (`PaymentService.java:155-176`). After an upgrade,
an intent minted on the Starter plan still carries the 2% fee.
*Covered by:* none.

**G19. Two plan transitions behave badly on screen.** After a downgrade,
signed contracts vanish behind the upgrade card (`contracts/page.tsx:68-73`;
the API still serves them). Opening Reports on the Starter plan or the Pro
plan raises the upgrade dialog unasked (`useAnalytics.ts:150-163` plus the
global 402 handler `lib/api.ts:74-89`).
*Covered by:* #124, architecture candidate 4 (F-17, F-41).

**G20. `docs/PRICING.md`, the declared spec, contradicts the code and the
landing page.** It still says "Nothing here is implemented" (`:13`), that the
frontend "never" gates (`:32`), that none of the retention safeguards exist
(`:248`, `:256-258`), and it lists "Own domain" and "Priority support" for the
Studio plan (`:136-138`), which the landing page does not sell. The second of
those has no counterpart in the product. `plans.ts:11-12` says the array
"must not drift" from this document.
*Covered by:* none.

**G21. Gallery deletion is off by default.** Every plan.
`RETENTION_PURGE_ENABLED` defaults to `false` and must stay off until the
AGB say "delivery platform, not archive" (`application.yml:314-319`). The AGB
§6a now say it (`legal-content.ts:349`), but the AGB as a whole are still
placeholders (#7). Until production turns the flag on, "deletion built in"
and the AGB's "endgültig gelöscht" do not hold.
*Covered by:* #7 for the AGB. The production setting belongs to the
infrastructure research (#252).

**G22. The fair-use storage cap is not enforced.** Every plan. It is not
advertised on the landing page, so in product terms this is low.
`R2Properties.java:33-37` says so itself.
*Covered by:* #8, filed priority-high for its cost side.

---

## What is sound

- **One source of truth for plans.** `EntitlementService` resolves capabilities,
  seats, retention and commission from config once, and refuses to boot on a
  missing tier or an ungranted capability (`EntitlementServiceTest.java:303-366`).
  The web reads the same object from `GET /api/entitlements`
  (`hooks/useEntitlements.ts:38-58`).
- **Gates throw, server-side.** `requireCapability` throws a 402 that names the
  cheapest plan (`EntitlementService.java:155-193`), and the web turns it into
  one dialog (`lib/api.ts:74-89`, `components/PlanUpgradeDialog.tsx`). Every
  built capability is refused below its plan and granted at and above it: the
  config is cumulative and the tests cover both directions
  (`EntitlementServiceTest.java:101-157`).
- **The commission is computed on the server from the plan** and left off the
  intent when it is zero (`PaymentService.java:207,221-227`).
- **The read-only lock is one interceptor over every mutating request.** It has
  explicit exemptions for billing, auth and privacy, and leaves Customers and
  public forms alone (`WriteAccessInterceptor.java:26-38`).
- **Webhook hygiene.** The billing webhook has its own signing secret, claims
  each event idempotently, maps unknown prices to "no change", and an
  incomplete price table fails at boot (`BillingWebhookService.java:90-125`,
  `application.yml:295-308`).
- **Retention.** The window is captured on the row, so a plan change cannot
  shorten a promised window (`GalleryService.java:145-152`). Extending never
  shortens one either (`Gallery.java:243-252`). The retention job warns,
  expires and purges per tenant (`GalleryRetentionJob.java:50-82`).
- **The landing page's honesty test** pins the "soon" badge on Instagram and
  forbids a set of unbacked claims (`landing.claims.test.tsx:56-112`).

---

## Method and limits

- **Method.** Every line in `PLAN_TIERS`, every other claim in the landing
  strings (en and de), and every plan line in `docs/PRICING.md` was traced
  through web page/hook → controller → service → config/DB at the audited
  commit, and both directions of each gate were checked. Dedupe ran against
  the open issues, the open PRs and the QA index #124 on 2026-12-18.
- **Not run.** Neither the app nor any test was run: no `node_modules` in the
  worktree, and no Stripe or Meta account. G1 and G2 are read from code. The
  user-flow research (#253) runs the app and may confirm them.
- **Outside the code.** Stripe dashboard state (price amounts and tax
  behaviour, hosted-portal settings for cancellation and plan switches,
  Connect settings), the Meta app review, and whether the e-signature or the
  invoices meet German law are not visible from the repo. G4, G5 and G6 need
  the operator and a lawyer, not only code.
- **Scope.** Security findings are out of scope for this public note. The
  security research (#251) covers them.
