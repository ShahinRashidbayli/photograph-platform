# Where does each actor's journey break, on each plan?

Research for #253, part of the launch-readiness audit #249 (axis 4, user flow).

## Question

Walking the real app (a fresh test Studio per plan), where does a journey
dead-end, lose its thread between modules, or work only on demo data?

- Studio owner: sign-up → trial → setup → first booking → gallery → invoice → paid → subscribe.
- Staff member (Studio plan): invitation → day-to-day work.
- Customer: Enquiry → booking → contract → payment → gallery.

Field-level bugs, the QA pass of 2026-11-25 (#124) and open issues or PRs are
out of scope; where a step runs into one of them, this report links it.

## Commit audited

`release/1.0.0` at `082318914a85941e66322f7d576f1cbccf04d1ea`, walked on
2026-12-18. Line numbers below are at that commit.

## Answer

**Weak.** Every step from sign-up to the delivered gallery works on every plan
when the Studio does each step by hand, and the plan gates match what each plan
sells; none stops a journey midway. The journeys break where they cross from
the Studio to the Customer. After the Enquiry acknowledgement, the Customer
hears nothing about the booking or the invoice. The Pay button dead-ends if the
Studio has not connected Stripe, and Fotolio gives the Customer no bank details
to pay by transfer. A new Studio is also given no path through setup and no
link to the page it is meant to share. 7 breaks: 2 `priority-high`, 3
`priority-medium`, 2 `priority-low`.

## Journeys walked

Three Studios were created through the real sign-up, one per plan, each
through its pricing CTA (`/register?plan=…`): `audit-starter`, `audit-pro`,
`audit-studio`. The Customers were test addresses on the same test domains.
UI = Playwright driving the production build; API = a direct call. Every email
was read in Mailpit.

### Studio owner (all three plans)

| Step | How | Outcome |
|---|---|---|
| Sign-up from the pricing card | UI | Works. The plan chosen on the landing page becomes the trial plan (`auth/service/AuthService.java:161-174`); trial ends in 14 days (shown in Settings → Tarif). Verification email arrives and its link works. |
| First screen | UI | `/dashboard`, "Willkommen zurück", all zeros. No setup guidance → **Break 4**. |
| Setup: legal and billing details | UI | Settings → Firma & Recht holds two forms that ask for the same name and address (invoices vs. Impressum). Both save. Until the first is complete, the invoice dialog explains why it would be refused. |
| Setup: package, branding | UI | Package saved under Settings → Studio. On the Studio plan, logo upload and colour save. Starter and Pro see an upgrade card instead. |
| Setup: online payments | UI | Settings → Zahlungen: "Nicht verfügbar" (Stripe Connect not configured locally). Code path read; see **Break 2**. |
| Portfolio | UI | Upload and publish work; the public page `/p/<subdomain>` shows the photo and the request form. The dashboard never links to it → **Break 3**. |
| First Enquiry arrives | UI (as visitor) | Public form (`/p/…` and `/r/…`) → "Anfrage gesendet"; acknowledgement in the Studio's name to the Customer; Notification to the owner with a link to `/leads`. |
| Enquiry → booking | UI | "In Buchung umwandeln" carries name, email, date and type; the package fills the price. The Customer's message and phone are dropped and the type stays `WEDDING`: F-26 in #124, and #231. |
| Confirm booking | UI | Status changes. Nothing reaches the Customer → **Break 1**. |
| Contract (Pro, Studio) | UI | Draft prefilled from the booking and the business details; send → Customer email. The owner gets a Notification once it is signed. On Starter, the booking shows an upgrade card instead of a contract step. |
| Invoice | UI | Issued (deposit 500 € of 1,800 €), PDF generated. The only action on it is "PDF herunterladen": no send. Nothing reaches the Customer → **Break 1**. |
| Payment recorded | UI | "Überweisung erfassen" works; settlement, the bookings list and the portal update. The progress step then reads "Vollständig bezahlt" for a deposit, field-level (#224, #240). |
| Gallery | UI | Created from `/galleries` (the booking links there, not to a pre-filled form), upload, "An Kunden senden" → Customer email with the link. Expiry set by plan: Starter 60 days, Pro 1 year, Studio 2 years (observed). |
| Trial ends → read-only | SQL (trial date moved to yesterday on `audit-starter`) + UI + API | Lock banner on every page, Settings → Tarif shows "Nur-Lesen"; `POST /api/leads` answers 402 `ACCOUNT_READ_ONLY`. Public Enquiries are still accepted and the Customer portal still reads. The lock text is an English API message in the German UI (#124, candidate 6). |
| Subscribe | code | **Not walkable locally**: no Stripe price ids ("Abonnements sind auf dieser Installation noch nicht aktiviert"). Code path: owner-only `POST /api/billing/checkout` (`billing/controller/BillingController.java:55-60`) → Stripe Checkout with the remaining trial passed as `trial_end` (`billing/service/BillingService.java:193-211`) → plan written by the subscription webhook (`billing/service/BillingWebhookService.java:60-62`). |

### Staff member (Studio plan)

| Step | How | Outcome |
|---|---|---|
| Invitation | UI | Owner invites from Settings → Team ("2 von 3 Plätzen belegt"); email arrives with a 7-day link. |
| Accept | UI | Name and password set; lands on `/login` and must sign in with the password just chosen. Friction, not a break. |
| Day-to-day work | UI | As the staff member: converted an Enquiry, assigned the booking to self, confirmed it, issued an invoice, recorded a transfer, drafted and sent a contract, created, filled and sent a gallery, opened Reports. All worked. Invited staff count as verified (`auth/service/StaffInvitationService.java:279-280`). |
| Being told what happened | code + Mailpit | Enquiry and contract-signed Notifications go to the owner only → **Break 6**. |

Owner-only controls that a member still sees enabled, and the 401 they answer,
are already in #121 (PR #209).

### Customer

| Step | How | Outcome |
|---|---|---|
| Enquiry (public form) | UI | Works on every plan; acknowledgement email in the Studio's name with a portfolio link. |
| Enquiry (portal) | UI | "Neues Shooting anfragen" → request listed under "Ihre Anfragen"; Studio accepts → "Ihre Anfrage wurde angenommen" with a deep link into the portal. The booking starts at 0 € and the inbox shows the Customer as their email address (F-26, #124). The two forms offer different shoot types and budget bands (#178, #231). |
| Booking confirmed | Mailpit | Nothing arrives for form Enquiries → **Break 1**. |
| Portal sign-in | UI | Email-only code sign-in works and shows the booking, invoices and gallery. Only the login page's footer link and the register page point to it; no email does, except the contract and request-decision ones. Before conversion, the address is unknown → **Break 7**. |
| Contract (Pro, Studio) | UI | Email link → code → lands on the contract (the `next` target is kept) → typed name + checkbox → signed. |
| Payment | UI | Portal shows "Bezahlen" for the open invoice; the dialog refuses with an English message → **Break 2**. The portal states the shoot date as the due date (field-level, see below). Online payment itself (Stripe Elements, webhook): **not walkable locally**. |
| Gallery | UI | Email link → public gallery → single and ZIP download work; listed in the portal as well. On the Studio plan the "Delivered with Fotolio" line is gone. The page is headed by the owner's personal name → **Break 5**. |

## Breaks

### 1. The Customer is never told that a booking or an invoice exists

- **Journey and step.** Customer: Enquiry → booking → payment. Studio owner: invoice → paid.
- **Plans.** All. Starter is the worst case: with no contract step, the Customer's next email after the Enquiry acknowledgement is the gallery.
- **What happened.** Converting or confirming a booking and issuing an invoice send the Customer nothing. Only five Customer messages exist:
  - Enquiry received
  - Request decision (portal requests only)
  - Contract to sign
  - Gallery ready
  - Gallery expiring

  Each listens to a lead, inquiry, contract or gallery event (`messaging/application/*Message.java`, the `@TransactionalEventListener` at `EnquiryReceivedMessage.java:69`, `RequestDecisionMessage.java:66`, `ContractToSignMessage.java:62`, `GalleryReadyMessage.java:56`, `GalleryExpiringMessage.java:60`). The `booking`, `invoice` and `payment` modules publish no event. The invoice API has no send action (`invoice/controller/InvoiceController.java:34-65`), and the booking screen offers only "PDF herunterladen". The Customer does not learn the portal exists: no email links it for a form Enquiry until a contract is sent.
- **What the actor needed instead.** A Customer message when the booking is confirmed and when an invoice is issued, linking into the portal, where the invoice can be paid. `docs/ROADMAP.md:113` intends exactly this: on "Booking yarat" the Customer gets a deposit link, the contract and a confirmation email.
- **Suggested priority.** `priority-high`. On Starter the Customer cannot reach the payment step through Fotolio at all, and payments are what that plan sells.
- **Covering issue or PR.** None found.

### 2. "Bezahlen" dead-ends when the Studio has not connected Stripe, and there are no bank details to fall back on

- **Journey and step.** Customer: payment. Studio owner: setup → invoice.
- **Plans.** All.
- **What happened.** The portal offers "Bezahlen" on every Collectable invoice (`apps/web/src/app/(dashboard)/payments/page.tsx:72,135`). The payment intent is refused with a 409 whose English text tells the Customer to "pay by bank transfer, or ask them to connect Stripe in Settings" (`payment/service/PaymentService.java:130-133`), and the dialog shows it as is. For the transfer, the portal gives only a reference ("Verwendungszweck RE-2026-0001"). The invoice PDF shows no bank account and no reference (checked on the issued PDF), and the billing profile has no field for one (`tenant/dto/BillingProfileRequest.java`). On the owner's side, the Stripe connection state is read only on Settings → Zahlungen (`BillingSettings.tsx`, `useBilling.ts`). Nothing on the dashboard, the booking or the invoice dialog says that Customers cannot pay online yet. `docs/PRICING.md:191` asks for exactly that prompt: "Finish payout setup to accept deposits", not discovered at the first failed charge. Here the first failed charge is the Customer's.
- **What the actor needed instead.**
  - The owner: a prompt to finish payout setup before or while invoicing.
  - The Customer: a Pay button only when the Studio can take online payment, and the Studio's bank details on the invoice and in the portal.
- **Suggested priority.** `priority-high`. Every new Studio is in this state until it finishes Stripe's KYC, so its first Customer cannot pay at all.
- **Covering issue or PR.** None. The English API message alone is in #124 (candidate 6).
- **Limits.** The connected-account branch was not walkable here (Stripe Connect not configured). The refusal is the branch every Studio sits in until onboarding is done.

### 3. The owner is never given the address to send Customers to

- **Journey and step.** Studio owner: setup → first Enquiry.
- **Plans.** All.
- **What happened.** The dashboard's "Portfolio ansehen" opens the management page (`apps/web/src/app/(dashboard)/dashboard/page.tsx:241`), not the public page. Checked on Dashboard, Portfolio, Settings, Settings → Studio, Leads and Bookings: no link or copy button points to `/p/<subdomain>` or to the request form `/r/<subdomain>`. The only trace is plain text in Settings → Konto, on a different domain from the one sign-up promised (`fotolio.app` vs `fotolio.de`).
- **What the actor needed instead.** One visible "your page / your request link" with a copy button, on the dashboard or the portfolio page.
- **Suggested priority.** `priority-medium`.
- **Covering issue or PR.** Partly:
  - #121 (PR #209) covers the domain mismatch.
  - #198 covers a copyable bio link, but on the Instagram page, which is Pro's and marked "Bald".

  Neither gives a Starter owner the link.

### 4. No path through setup after sign-up

- **Journey and step.** Studio owner: sign-up → setup.
- **Plans.** All.
- **What happened.** A new Studio lands on a dashboard that says "Willkommen zurück" over a row of zeros. Nothing names the steps the later journey depends on:
  - business details: invoices are refused until they are complete;
  - legal details: the public page warns until they are;
  - packages;
  - Stripe;
  - a published portfolio photo.

  The words "onboarding" and "checklist" appear in the web app only for Stripe Connect (`git grep`).
- **What the actor needed instead.** A short setup checklist on the dashboard until those steps are done.
- **Suggested priority.** `priority-medium`.
- **Covering issue or PR.** None found.

### 5. The Customer meets two different names for the same Studio

- **Journey and step.** Customer: from Enquiry to gallery.
- **Plans.** All; most visible on the Studio plan.
- **What happened.** The public portfolio, the request form and the gallery are headed by the owner's personal name (`tenant/service/PublicTenantResolver.java:45,78`). Every Customer message, invoice and contract uses the business name (`Tenant.customerFacingName()`, `tenant/domain/Tenant.java:548`). In the walk, a Customer who wrote to "Test Owner studio" was answered by "Audit studio Fotografie". On the Studio plan the page also carries the owner's name rather than the Studio's, though the plan sells the Studio's own brand on Customer pages.
- **What the actor needed instead.** One customer-facing Studio name, the same on every page and email.
- **Suggested priority.** `priority-medium`.
- **Covering issue or PR.** None found.

### 6. Notifications reach only the owner, not the staff member doing the work

- **Journey and step.** Staff member: day-to-day work.
- **Plans.** Studio.
- **What happened.** New-Enquiry, portal-request and contract-signed Notifications are addressed to the owner only:
  - new Enquiry: `lead/service/LeadService.java:350,435`
  - portal request: `inquiry/service/InquiryRequestService.java:170`
  - contract signed: `contract/service/ContractService.java:353-363`

  In the walk, the staff member converted the Enquiry and sent the contract for their own booking. They would not be told when the Customer signs it.
- **What the actor needed instead.** The assigned staff member notified about their bookings, and all staff, or a chosen one, about new Enquiries.
- **Suggested priority.** `priority-low`.
- **Covering issue or PR.** None found.

### 7. A Customer who used the public form cannot sign in until the Studio converts the Enquiry

- **Journey and step.** Customer: Enquiry → portal.
- **Plans.** All.
- **What happened.** Portal sign-in recognises an address only through a Customer account or a booking (`auth/service/CustomerAuthService.java:459-481`). An Enquiry from the form is neither, so the Customer is emailed "Wir haben Ihr Fotostudio nicht gefunden … noch kein Fotostudio hat sie gespeichert", while the Studio holds their Enquiry. A portal request, by contrast, shows up under "Ihre Anfragen".
- **What the actor needed instead.** The form Enquiry recognised as theirs, or no portal hint until there is something to see.
- **Suggested priority.** `priority-low`.
- **Covering issue or PR.** The two Enquiry models are the open question of #178.

## What is sound

- **Sign-up to trial.** The plan chosen on the pricing page carries into the trial. Trial end is announced 3 days ahead (`components/AccountLockNotice.tsx`). The lapse locks writes but keeps public Enquiries, the portal and galleries working, as `docs/PRICING.md` §7.7 decided.
- **Enquiry to booking, both kinds.** The form Enquiry is acknowledged in the Studio's name, notified, triaged in one inbox and converted with package pricing. The portal request is accepted with a decision email that deep-links to the booking.
- **Contracts (Pro, Studio).** Draft, send, email, code sign-in straight to the contract, signature, owner Notification: no thread lost.
- **Invoices and manual payments.** Issue, PDF, transfer recording, settlement, and the portal's invoice list all agree.
- **Gallery delivery.** Create, upload, send, email, public gallery, ZIP; retention follows the plan.
- **Staff member on the Studio plan.** Invite, accept, sign in, and the full day-to-day loop all work.
- **Plan gates.** Contracts, seats, branding and reports show as upgrade cards where the plan lacks them, rather than dead ends mid-journey. The downgrade cases are already in #124 (candidate 4).
- **Fresh data.** Nothing needed demo data: every step above ran on an empty database with Studios created through the real sign-up.

## Seen on the way, out of scope here

Field-level, or another axis's question. Listed so they are not lost; not counted as breaks.

- **Field-level:** the portal shows the shoot date as the payment due date ("fällig bis 12. Juni 2027" for an invoice due 1 Jan 2027, `payments/page.tsx:76`).
- **Field-level:** after a paid deposit invoice, the booking's progress reads "Vollständig bezahlt" while 1,300 € of the quote is Uncollected. Near #224 and #240.
- **Field-level:** the new invoice's first line defaults to the raw event type (`WEDDING`) and the full quote, not the booking's deposit (#231).
- **Product features (#250):** on the Studio plan, the uploaded logo and brand colour reach the Customer emails but are not rendered on the portfolio, request form or gallery. The public pages read only `branding.whiteLabel`, to drop the "Powered by" line (`app/p/[subdomain]/PublicPortfolioView.tsx:109`, `app/g/[subdomain]/[token]/GalleryView.tsx:160`). Settings promise logo and colour on all three.
- **Infrastructure (#252):** `scripts/e2e-stack.sh:105` starts `next start` without `API_BASE_URL` at runtime. The server-rendered public pages then fetch `localhost:8080` (`app/p/[subdomain]/page.tsx:45`) and answer 404 on the e2e stack; the web server had to be restarted with the variable set to walk them.
- **Infrastructure (#252):** `make infra` prints "`infra' is up to date" and does nothing, because `infra/` is a directory and the target is not in `.PHONY` (`Makefile:1`).
- **Already filed:** English strings in the German UI: the gallery form in #119; the lock banner and the payment refusal, which are API messages, in #124 (candidate 6). Lead conversion dropping the message and phone: F-26 in #124. Public-page and settings domain mismatch: #121.

## Method and limits

- **Stack.** `scripts/e2e-stack.sh up`: production web build on :3001, API jar on :8081, email to Mailpit. The infra ran as its own Compose project on fresh volumes, migrated V1–V46 with Flyway. No seed data; no existing tenant was read or changed.
- **Driving.** Headless Chrome through Playwright scripts kept outside the repo, locale `de-DE`. API calls were used for read-back checks and for one write, proving the read-only lock. SQL was used only for `make plan` and to move one test Studio's trial end into the past.
- **Not walkable locally.**
  - Stripe Billing (subscribe, portal), Stripe Connect onboarding, online card and SEPA payment and their webhooks: read in code instead.
  - Instagram DM Enquiries: not configured, and sold as "Bald".
  - Subdomain hosts: `APEX_HOST` is unset, so `/p/<subdomain>` was used.
  - Enforced email verification: switched off on the e2e stack.
  - Gallery expiry over time.
- **Not covered.** Mobile layouts, and the English UI.
