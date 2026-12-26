# Expense tools photographers already use, and where Fotolio would stop

Researched 2026-12-26 for issue #325 (Wayfinder map #312, Expenses & profit).
The question: which tools does a solo German wedding and portrait photographer
already pay for to handle expenses and receipts, what do photographer CRMs offer
for expenses and profit, and which items on the owner's source list (#312) would
duplicate a tool the persona already has?

## Short answer

- **Everything on the source list except profit per booking and profit per package
  duplicates a tool the persona already pays for.** That covers expense records,
  categories, receipt upload, recurring expenses, totals, net profit, expense
  charts and the DATEV export of expenses. Each German bookkeeping tool below
  does these, with a GoBD archive, EÜR and VAT return on top. Prices run from
  €7.90 a month (Lexware Office S: receipt capture and archive only) to about
  €20–47 a month for a plan that does the bookkeeping. A client whose tax
  advisor books in DATEV pays DATEV through the advisor.
- **The tools draw the line between the business and the tax advisor themselves.**
  Lexware recommends its S and M versions to *Buchungsmandanten*, whose advisor
  does the bookkeeping, and L and XL to *Selbstbucher*, who book themselves
  ([Lexware for advisors](https://steuerberater.lexware.de/loesungen/lexware-office/)).
  Once a receipt becomes a booking on an account, it belongs to the bookkeeping
  tool and the advisor.
- **Profit per booking and per package is the gap.** Lexware Office's own
  feature table has no projects or cost centres
  ([Lexware llms.txt](https://www.lexware.de/llms.txt)). sevDesk (Buchhaltung Pro)
  and BuchhaltungsButler (Smart and above) can tag a document with a cost centre
  or project, but the owner tags each one by hand, and neither tool knows what a
  booking or a package is. US photographer CRMs do have the feature:
  - HoneyBook: project profit
  - Dubsado: project net profit
  - VSCO Workspace (formerly Táve): job profit, product costs and profit
    centres by job type

  These CRMs are priced in USD and built for US sales tax, and HoneyBook is not
  offered in Germany.
- **Fotolio already holds the revenue side of profit per booking:** the
  booking, the package, the invoices, the payments and its own commission. All
  it lacks is the direct costs of each booking (second shooter, album, travel,
  prints). That is a small slice of the Studio's expenses, and it is needed for
  running the business, not for tax.
- **The DATEV tools can talk to Fotolio both ways.** Lexware's and sevDesk's
  APIs accept invoices and bookkeeping vouchers, and they return categorised
  expense vouchers. DATEV accepts invoice data from partner software through the
  Rechnungsdatenservice. Fotolio already writes a DATEV EXTF file for its
  invoices.

## How this was researched, and how far to trust it

- Sources: the vendors' own price, feature and help pages, plus Lexware's own
  machine-readable product summary (`llms.txt`). Its feature table names
  `lexware.de/preise/#jetzt-vergleichen` as the source. Everything was read on
  2026-12-26, unless a page shows its own date.
- **December promotions are everywhere.** Lexware, sevDesk, BuchhaltungsButler,
  Accountable and 17hats all showed discounts on the day. The tables below give
  the **list (non-promotional) price per month**, net of VAT where the page says
  so. Promotions are mentioned only in the details.
- **sevDesk's price page contradicts itself:** its price cards and its
  comparison block show different numbers. Both are given below.
- Some pages could not be read in full:
  - Táve's old help centre returns HTTP 403. VSCO Workspace's current help
    centre was used instead.
  - The DATEV Developer Portal is a JavaScript-only site. Developer-portal
    claims are marked **(index)**: they come from search-engine excerpts of the
    official pages.
  - The DATEV Upload Mail help page was likewise only seen as a search excerpt,
    so it is also marked **(index)**.
- Not researched: tax advisor fees, and which tool German photographers actually
  use. See "Could not confirm".

## At a glance

### German bookkeeping tools (list price per month, net)

| Tool | Plan that books expenses | Receipt photo + OCR | Receipts by email | Bank feed | GoBD archive | EÜR / UStVA | DATEV export / advisor access | Profit per project | API |
|---|---|---|---|---|---|---|---|---|---|
| Lexware Office | L €21.90 (S €7.90 for capture only) | Yes, all versions | XL only | Yes, all versions | Yes, all versions | L and XL | Yes, all versions; advisor access free | No (not in own feature table) | XL only (€32.90) |
| sevDesk | Buchhaltung €25.90 (1-month) / €22.90 (12-month) | Yes | Yes | Yes | Yes (marketing page) | Yes | Yes, from Rechnung plan | Cost centres in Buchhaltung Pro (€34.90 / €30.90) | Buchhaltung Pro only |
| BuchhaltungsButler | Light €39.90; Smart €46.90 for EÜR and UStVA | Yes (AI recognition, scan app) | Not stated | Yes (5,000+ banks) | Postings can be locked ("festgeschrieben") | Smart and above | Advisor access and export in all plans | Project bookkeeping in Smart and above | Yes (plan not stated) |
| Accountable | Buchhaltung €24.90 (monthly) / €19.90 (annual) | Yes (date, amount, supplier) | Not stated | Yes (up to 5 accounts) | Not stated | EÜR in Buchhaltung; UStVA in Steuern (€37.40 / €29.90) | DATEV CSV + receipts ZIP; free advisor access | Not mentioned | Not mentioned |
| Kontist | Start €11, Plus €25 | Receipt management in the app | Not stated | It *is* the bank | Not stated | UStVA in Plus; EÜR not confirmed | "DATEV Format Export mit Belegen" (plan not stated) | Not mentioned | Not mentioned |
| FYRST (Deutsche Bank) | Bookkeeping via a sevDesk discount | via sevDesk | via sevDesk | It *is* the bank | via sevDesk | via sevDesk | DATEV interface: add-on, free in Premium (€24) | Not mentioned | Not stated |
| DATEV Unternehmen online + Belege online | €11.56 + €3.83, through a DATEV member | Upload; OCR "Buchungsassistent online" | DATEV Upload Mail (index) | Yes | "Revisionssichere Ablage" | The advisor's job (inferred) | It *is* DATEV | Advisor's cost accounting ("Kostenrechnung") | Partner data services |
| Candis | from €389 | AI invoice capture | Not stated | Not stated | Document archive | Not stated | DATEV Unternehmen online | Not mentioned | Max plan only |

### Photographer CRMs

| Tool | Price | Offered in Germany / EUR | Expense entry | Bank feed | Recurring expenses | Profit per booking (job/project) | Profit per package / product | Profit & loss | Accounting link |
|---|---|---|---|---|---|---|---|---|---|
| HoneyBook | $36 / $59 / $129 a month ($30 / $38 / $83 billed annually) | No: US, Canada (UK, Australia per one notice) | Manual, preset tax categories | Essentials and Premium | Not mentioned | Yes: project income − assigned expenses | No | Legacy P&L retired 2025-09-18; Cashflow graph | QuickBooks Online (Essentials+) |
| Studio Ninja | $16 / $27 / $40 a month (USD; also GBP, AUD) | Not checked | **None**: "not your expenses" | No | No | No | No | No | Xero, QuickBooks (invoices only) |
| VSCO Workspace (formerly Táve) | $41.67/mo billed annually ($499.99), or $49.99 monthly (VSCO One) | Not checked; USD | Job expenses and general expenses, with categories | Not mentioned | **Yes** | **Yes**: `job.total_profit` | **Yes**: product cost becomes an anticipated expense; profit centres by job type | Yes, filterable by job type | CSV only; "no direct integration" with QuickBooks or Xero |
| Dubsado | $335 / $525 a year (USD) | Not checked; USD | Manual only, custom categories | **No**: "no bank or expense integrations" | Not mentioned | Yes: project net profit | No | Finance reports (index) | Bookkeeping integration in Premier |
| 17hats | $60/mo, $600/yr (USD) | Not checked; USD | Bank import plus manual entries | $5/mo add-on | Not mentioned | No | No | Yes | Not stated |
| **Fotolio today** | Starter €19 / Pro €39 / Studio €79 | Yes | None | No | No | Revenue only | Package known, no costs | Booked / Invoiced / Collected | DATEV EXTF export of issued invoices |

### The source list against the persona's stack

| Source-list item (#312) | Who already does it for the persona | Verdict |
|---|---|---|
| Expense records (create/edit/delete, description, notes, date) | Every bookkeeping plan above; or the advisor, from DATEV Belege online | **Duplicate** |
| Expense categories (§3.2 list) | Lexware posting categories; SKR03/SKR04 accounts in every DATEV export | **Duplicate**, and the 11 categories would need mapping to the advisor's accounts |
| Receipt upload | Lexware S and up (€7.90), sevDesk, BuchhaltungsButler, Accountable, Kontist, DATEV Upload | **Duplicate**, and it brings GoBD storage duties |
| Recurring expenses | Accountable "Wiederkehrend machen"; elsewhere a monthly cost arrives through the bank feed and is matched (Lexware) or handled by rules (BuchhaltungsButler) | **Duplicate** |
| Total revenue, paid vs outstanding | Fotolio's Reports page; Lexware "Offene Posten" | **Fotolio already has it** |
| Total expenses, net profit, monthly/yearly, revenue vs expenses | EÜR / GuV / BWA in Lexware L, sevDesk, BuchhaltungsButler, Accountable, Kontist Plus; the advisor's BWA | **Duplicate**, and a second "profit" figure that will not match the EÜR |
| Profit per booking | No German tool knows bookings; sevDesk Pro and BuchhaltungsButler Smart only by tagging each document by hand. US CRMs do it. | **New** |
| Profit per package | No German tool; only VSCO Workspace (product cost, profit centres by job type) | **New** |
| Dashboard: monthly revenue, outstanding payments, average booking value, revenue over time | Fotolio's own data | **Fotolio's** (extends Reports) |
| Dashboard: monthly expenses, expense distribution, profit over time | BWA in the bookkeeping tools | **Duplicate** |
| Reports: expenses by category, CSV/PDF | All bookkeeping tools | **Duplicate** |
| DATEV export | Invoices: Fotolio already exports them. Expenses: every bookkeeping tool exports them. | **Invoices done; expenses duplicate**, and they would be booked twice |

## 1. German bookkeeping tools

### 1.1 Lexware Office (formerly lexoffice)

Sources:
- Lexware's product summary for AI agents,
  [lexware.de/llms.txt](https://www.lexware.de/llms.txt). It gives list
  prices and a full yes/no feature table per version, and names
  `lexware.de/preise/#jetzt-vergleichen` as its source.
- The price page, [lexware.de/preise](https://www.lexware.de/preise/).

- **Versions, list price per month, plus VAT:**
  - S €7.90: "Belegerfassung und -archiv"
  - M €12.90: quotes, invoices, dunning
  - L €21.90: "Buchhaltung, EÜR und Umsatzsteuer"
  - XL €32.90: EU and down-payment invoices, API

  The price page showed 50% off for the first 3 months on the day. Every
  version is "monatlich kündbar".
- **In every version (S to XL):** GoBD long-term receipt archive, the app
  "inkl. Belegscanner & Belegprüfung", multibanking, automatic payment matching
  for receipts, open items, advisor access and the "elektronische Pendelakte".
- **From L:** UStVA and Zusammenfassende Meldung, GuV and EÜR reports, BWA,
  asset register, cash book, planning and forecast.
- **XL only:** "Automatischer Belegempfang per E-Mail", the Public API, and
  "Umsatzstatistiken & Reports".
- **No projects or cost centres** in the feature table. The only mention of
  projects is a partner extension
  ([llms-full.txt](https://www.lexware.de/llms-full.txt)).
- **EÜR:** only in L and XL. Lexware fills in the official Anlage EÜR fields,
  but the user types the values into ELSTER, or sends them through the partner
  smartsteuer. An advisor can also take the data over DATEV. Lexware "schlägt
  passende Kategorie für jeden Bankumsatz vor."
  ([EÜR page](https://www.lexware.de/funktionen/einnahmenueberschussrechnung/))
- **Where the advisor takes over** (Lexware's page for tax advisors,
  [steuerberater.lexware.de](https://steuerberater.lexware.de/loesungen/lexware-office/)):
  - "Für Buchungsmandanten eignen sich S und M, für Selbstbucher L und XL."
  - "Der Steuerberater-Zugang ist immer kostenlos."
  - Data reaches the advisor in one of three ways:
    - the DATEV Rechnungsdatenservice 1.0, which sends receipt images and data
      to DATEV Unternehmen online (for Buchungsmandanten);
    - the DATEV Buchungsdatenservice, which sends booking batches and images
      into the advisor's DATEV programs (for Selbstbucher);
    - a classic DATEV-format export.
  - Lexware's summary adds "DATEV-Export ist in allen Tarifen enthalten"
    ([llms.txt](https://www.lexware.de/llms.txt)).
- **Size:** "Über 650.000 Kunden" across Lexware's products
  ([llms.txt](https://www.lexware.de/llms.txt)).

### 1.2 sevDesk

Source: [sevdesk.de/preise](https://sevdesk.de/preise/), unless noted.

- **Plans, net:**
  - Free: 3 invoices a month, no bookkeeping.
  - Rechnung: €11.90 on a 1-month term, €9.90 on a 12-month term.
  - Buchhaltung: €25.90 (1-month) / €22.90 (12-month).
  - Buchhaltung Pro: €34.90 (1-month) / €30.90 (12-month).

  These are the struck-through ("statt") prices on the cards. On the day, a
  "Black Cyber Deal" showed €4.45 / €9.95 / €13.95. A separate comparison
  block on the same page gives other 12-month prices: €6.45 / €12.95 / €17.45.
  The page contradicts itself.
- **Buchhaltung adds:**
  - "KI-gestützte Belegerfassung": "Scanne deine Belege mit der mobilen App
    oder lade sie per Drag & Drop am PC hoch"
  - receipts by e-mail: "Leite deine Belege … per E-Mail direkt an dein
    sevdesk Konto weiter"
  - online-banking link and booking categories
  - EÜR and UStVA
- **From Rechnung:** DATEV / ADDISON interface, "Verknüpfung zu deiner
  Steuerberatung", the marketplace integrations. Export formats: "CSV / XML
  (DATEV Format)", "DATEV Rechnungsdatenservice 1.0" and "DATEV
  Buchungsdatenservice".
- **Buchhaltung Pro adds:** BWA, cost centres and the "REST-API Schnittstelle".
- **Cost centres:** a document can be assigned to one cost centre ("max. eine
  pro Dokument"). Income and expenses can then be evaluated per cost centre.
  "Kostenstellen sind im Tarif Buchhaltung Pro enthalten."
  ([help, 2026-09-22](https://hilfe.sevdesk.de/de/articles/9310500-kostenstellen-anlegen))
- **GoBD:** "Buche und schreibe Einträge selbst fest, damit sie unveränderbar
  gespeichert bleiben". Receipts stay readable "für die Aufbewahrungsfrist von
  8 Jahren (und länger)". No plan is named.
  ([sevdesk.de/gobd](https://sevdesk.de/gobd/))
- **API** ([OpenAPI spec](https://api.sevdesk.de/openapi.yaml)) includes:
  - `POST /Invoice/Factory/saveInvoice`
  - `POST /Voucher/Factory/saveVoucher` and `/Voucher/Factory/uploadTempFile`
    (create bookkeeping vouchers with a receipt file)
  - `GET /Voucher`
  - `/Export/datevCSV`

### 1.3 BuchhaltungsButler

Source: [buchhaltungsbutler.de/preise](https://www.buchhaltungsbutler.de/preise/).

- **Plans, per month** (the page does not say whether net or gross):
  - Light €39.90: "Sie buchen vor, Ihre Steuerberatung schließt ab"
  - Smart €46.90: "für EÜR- und bilanzierende Unternehmen"
  - Premium €89.90: 5 users

  The December offer was €29.90 / €34.90 / €59.90 plus cashback.
- **Light:**
  - "Gratis Steuerberater-Zugang & Export"
  - "KI-gestützte Belegerkennung"
  - rules with automatic and batch processing
  - bank accounts, credit cards and PayPal
  - BWA
- **Smart adds:**
  - UStVA and Zusammenfassende Meldung
  - EÜR and balance-sheet reports
  - **"Kostenstellen & Projektbuchhaltung"**: "Führen Sie eine projektbasierte
    Buchhaltung durch, indem Sie einzelnen Buchungen ein Projekt zuweisen. So
    können Sie die Profitabilität einzelner Projekte auswerten."
- **All plans:** "Buchungen können revisionssicher festgeschrieben werden" (GoBD).
  Export of postings and receipts in DATEV format. One user plus one advisor
  login. An API "zur Entwicklung eigener technischer Anbindungen"; the page
  does not say which plan includes it.

### 1.4 Accountable

Source: [accountable.de/preise](https://www.accountable.de/preise), unless noted.

- **Plans, net, monthly billing / annual billing per month:**
  - Rechnungen Free €0: "Buche bis zu 5 Ausgaben pro Monat"
  - Plus €12.40 / €9.90
  - Buchhaltung €24.90 / €19.90: unlimited expenses, up to 5 bank accounts,
    free annual closing including the EÜR for small businesses
  - Steuern €37.40 / €29.90: adds the UStVA
  - Max €74.90 / €59.90: personal tax coach

  New customers get 80% off for two months. The page pitches Steuern "für alle,
  die alles selbst in die Hand nehmen wollen – ohne Steuerberater:in".
- **Capture:** a phone photo; the OCR "liest automatisch wichtige Details wie
  Datum, Betrag und Lieferant aus". Bank transactions are imported and matched
  to expenses. Categories are suggested from earlier expenses. **Recurring
  expenses:** "Wiederkehrend machen", with frequency, start date and optional
  end date.
  ([blog, updated 2026-09-25](https://www.accountable.de/blog/ausgaben-accountable/))
- **DATEV export:** a CSV of all bookings in DATEV format, plus `Belege.zip`
  with the original receipts linked by document ID. It needs SKR03 or SKR04,
  plus the client and advisor numbers that the advisor supplies. The article
  does not say which plan includes it.
  ([help, 2026-11-10](https://www.accountable.de/help-center/datev-export-in-accountable/))

### 1.5 Business accounts with bookkeeping: Kontist, FYRST

- **Kontist** ([kontist.com/preise](https://kontist.com/preise/)):
  - Plans: Free €0, Start €11, Plus €25 a month, plus VAT.
  - Every plan has "Belegverwaltung in der App". The page also lists a
    "DATEV Format Export mit Belegen" without tying it to a plan.
  - "UStVA & BWA" is in Plus only. AI bookkeeping and the UStVA are "nur für
    Einzelunternehmer verfügbar".
  - No plan includes a tax advisor.
  - Kontist's own guide says "Kontist deckt Basic Buchhaltung mit ab". For an
    automated UStVA and EÜR, it recommends sevDesk as "das perfekte Match"
    ([kontist.com/hub](https://kontist.com/hub/buchhaltung-selbststaendige/)).
- **FYRST** ([fyrst.de](https://www.fyrst.de/)):
  - Accounts: BASE €0, COMPLETE €10, PREMIUM €24 a month.
  - Bookkeeping comes through sevDesk, "mit exklusivem FYRST-Vorteil von 60 %".
  - The DATEV interface is "zubuchbar" on BASE and COMPLETE, and free on
    PREMIUM.

### 1.6 DATEV Unternehmen online and Belege online (the advisor's side)

- **DATEV Unternehmen online** (Art.-Nr. 95138):
  - "Monatlich 11,56 €".
  - "Belege und Daten zwischen Steuerberater und Unternehmer einfach digital
    austauschen". Bank transactions over PIN/TAN or EBICS; a "GoBD-konformes
    Kassenbuch"; reports for financial accounting, open items and cost
    accounting.
  - Using DATEV products is tied to "die Zusammenarbeit mit einem
    DATEV-Mitglied", in practice a tax advisor.

  ([product page](https://www.datev.de/web/de/shop/produkt-details/datev-unternehmen-online-95138))
- **Belege online** (Art.-Nr. 95157):
  - "Monatlich 3,83 €".
  - "Revisionssichere Ablage" for receipts and e-invoices. OCR
    ("Buchungsassistent online") pre-fills invoice data.
  - Both the advisor and the client can open the receipts.

  ([product page](https://www.datev.de/web/de/shop/produkt-details/belege-online-95157))
- **DATEV Upload Mail:** receipts sent as e-mail attachments to a generated
  address arrive in DATEV Unternehmen online. Only users with a DATEV
  Unternehmen online contract can use it. (index)
  ([DATEV help 1048780](https://apps.datev.de/help-center/documents/1048780))
- **Market weight:** "Über 40.000 Mitglieder" (tax advisors, lawyers,
  auditors) and "über eine Million Kunden", as of 31.12.2025
  ([DATEV company profile](https://www.datev.de/web/de/berufsgruppenuebergreifend/ueber-datev/das-unternehmen/unternehmensprofil)).

### 1.7 Candis

From €389 a month (Basis) up to €789 (Max). It offers multi-step approval
workflows and "Auslagenerstattung", connects to DATEV Unternehmen online, and
has an open API in Max only. Contracts run 12, 24 or 36 months
([candis.io/preise](https://www.candis.io/preise)). It is built for teams that
approve invoices, not for a solo photographer, so it is out of the persona's
range.

## 2. Photographer CRMs

### 2.1 HoneyBook

- **Not offered in Germany.** The price page says "available for business
  owners in the U.S., Canada, UK and Australia". A second notice on the same
  page says "U.S. and Canada".
  ([honeybook.com/pricing](https://www.honeybook.com/pricing))
- **Prices:** Starter $36, Essentials $59, Premium $129 a month; $30 / $38 / $83
  a month billed annually. The page lists "Expense tracking" and "Profits by
  project" ("See income and expenses organized by project") without saying which
  plans include them. QuickBooks Online comes with Essentials and Premium.
  ([honeybook.com/pricing](https://www.honeybook.com/pricing))
- **Expenses:**
  - Added by hand, or synced from a bank or card through Plaid on Essentials and
    Premium (the last 90 days, then daily).
  - Categories are preset tax categories: "you can't create custom tax
    categories".
  - The article says nothing about receipt photos or recurring expenses.
  - Exported as CSV.

  ([help](https://help.honeybook.com/en/articles/11510208-track-business-expenses-in-honeybook))
- **Profit:**
  - "Project Profit = Project Net Income - Assigned Project Expenses", shown on
    the project's Financials tab.
  - "As of September 18, 2025, the legacy Profit & Loss tool has been sunset."
    The Cashflow graph took its place.

  ([help, 2026-11-16](https://help.honeybook.com/en/articles/12293332-honeybook-cash-flow-project-profit))

### 2.2 Studio Ninja

- **No expenses at all.** "We help you create and manage your invoices
  (income) but not your expenses." Studio Ninja sends invoices to Xero or
  QuickBooks.
  ([help, 2025-01-14](https://help.studioninja.co/en/articles/431406-does-studio-ninja-do-accounting))
- **Prices:** Starter $16, Pro $27, Master $40 a month, also priced in GBP and
  AUD; 2 months off on annual plans.
  ([studioninja.co/pricing](https://www.studioninja.co/pricing/))

### 2.3 VSCO Workspace (formerly Táve)

The closest existing version of "profit per booking and per package".

- **Two kinds of expense:** general expenses (rent, advertising) are logged from
  the Dashboard. Job expenses (cost of goods, processing fees, contract labour)
  are recorded on the job's Financials tab. Each expense has an amount, payee,
  date, category and memo. Gateway processing fees are posted to the job ledger
  automatically.
  ([help, 2026-11-25](https://help.workspace.vsco.co/en/articles/13259728-payments-expenses))
- **Recurring expenses:** Settings › Recurring Expenses takes a payee, amount,
  interval and next date, and logs the expense automatically.
  **Product costs:** "By adding a Cost to your products, you can have expenses
  scheduled to post when they're due". A booked quote or order schedules them as
  anticipated expenses.
  ([help, 2026-11-25](https://help.workspace.vsco.co/en/articles/13259718-automatically-keeping-track-of-expenses-in-vsco-workspace))
- **Per-job figures:** `{{job.total}}` ("total revenue for the job"),
  `{{job.total_cost}}` ("total of all expenses on this job") and
  `{{job.total_profit}}`.
  ([help](https://help.workspace.vsco.co/en/articles/13252400-creating-powerful-templates-with-tokens))
- **Reports:**
  - The Profit & Loss report shows "your income and all of your expenses by
    category for a custom period". It can be filtered by brand or job type, and
    only admins can see it.
    ([help, 2026-02-04](https://help.workspace.vsco.co/en/articles/13620318-profit-loss-report))
  - Profit Centers group job types. The widget shows the year's revenue,
    profits, overhead and number of jobs.
    ([help, 2026-02-04](https://help.workspace.vsco.co/en/articles/13620375-profit-centers))
- **Accounting:** CSV export only. For QuickBooks and Xero, "there is no direct
  integration yet".
  ([vsco.co](https://www.vsco.co/workspace/crm-analytics-reporting))
- **Price:** VSCO One, which includes Workspace, costs $41.67 a month billed
  annually ($499.99), or $49.99 month to month.
  ([vsco.co pricing](https://www.vsco.co/workspace/pricing-plans))

### 2.4 Dubsado

- **Expenses are manual only:** "There are no bank or expense integrations, so
  every expense is one you record yourself."
- **Categories** are custom, each of one of three types: Cost of Goods,
  Operating Expenses, Non-Operating.
- **Project or general:** an expense tied to a project reduces that project's
  net profit. With no project selected, it counts as a general business cost.

([help, 2026-09-15](https://help.dubsado.com/en/articles/15000584-tracking-your-expenses))

- **Price:** Starter $335 a year, Premier $525 a year (USD). The "Bookkeeping
  integration" is in Premier only.
  ([dubsado.com/pricing](https://www.dubsado.com/pricing))

### 2.5 17hats

- **Bookkeeping:**
  - Bank and card import, plus manual expenses.
  - Editable categories.
  - Cash basis.
  - Reports: Profit & Loss, Sales Tax, and receivables.
  - Nothing per project.
  - "The Bookkeeping Module is only available in Standard (Level 2) and
    Premier (Level 3) plans."

  ([help, 2022-10-10](https://help.17hats.com/en/articles/3112838-bookkeeping-overview))
- **Price:** $60 a month, $600 a year or $800 for two years (USD). Bank connect
  is "an additional fee of $5/month". The price page sells one plan with "All
  Features", but its feature grid still has levels.
  ([17hats.com/pricing](https://17hats.com/pricing))

## 3. Could Fotolio connect instead of duplicate?

- **Fotolio today:**
  - `DatevInvoiceExporter` writes issued invoices as a DATEV EXTF
    "Buchungsstapel" (format 21, version 700). It uses SKR03 placeholder
    accounts that the advisor must confirm. It holds revenue only, no
    expenses.
    (`apps/api/src/main/java/com/photographplatform/api/invoice/service/DatevInvoiceExporter.java`)
  - Packages are their own entity (`pricing/domain/Package.java`).
  - Each payment records Fotolio's own commission in `application_fee_cents`
    (`payment/domain/Payment.java`).
- **Lexware Office API**
  ([developers.lexware.io](https://developers.lexware.io/docs/)):
  - `POST /v1/vouchers` creates a bookkeeping voucher. The sample is a
    `salesinvoice` with a booking `categoryId`. "The created voucher will be
    shown in the main voucher list in Lexware."
  - `POST /v1/files` uploads a receipt.
  - `GET /v1/voucherlist?voucherType=purchaseinvoice,…` lists expense vouchers.
  - `GET /v1/posting-categories` returns categories of type `income` or
    `outgo`.
  - Rate limit: 2 requests per second.
  - The Public API is an XL feature. Partner extensions are listed in every
    version, and "Alle Anbindungen nutzen die öffentliche REST-API"
    ([llms.txt](https://www.lexware.de/llms.txt)).
- **sevDesk API:** it can create invoices and vouchers with files, and read
  vouchers ([OpenAPI](https://api.sevdesk.de/openapi.yaml)). The price page
  lists the REST API in Buchhaltung Pro only
  ([preise](https://sevdesk.de/preise/)).
- **DATEV:**
  - The Rechnungsdatenservice 1.0 carries "strukturierte Belegdaten und/oder
    digitale Belege" from partner programs into DATEV's accounting programs.
    The advisor creates a Bestand in DATEV Unternehmen online and grants
    access.
    ([DATEV](https://www.datev.de/web/de/berufsgruppenuebergreifend/mydatev/datenservices/rechnungsdatenservice-1_0-einrichten))
  - To be listed on the DATEV Marktplatz, a vendor must first build a DATEV
    data service and prove a minimum number of users. The number depends on
    the scenario; for payroll it is 25. The vendor also names three reference
    customers.
    ([DATEV](https://www.datev.de/web/de/berufsgruppenuebergreifend/ueber-datev/portfolio/oekosystem/partnering/datev-marktplatz/erste-schritte-zum-partnerstatus))
  - An `accounting:extf-files` API uploads EXTF files into DATEV's data centre.
    It needs a developer account and an approved app. (index)
    ([developer portal](https://developer.datev.de/en/product-detail/accounting-extf-files/2.0/reference/reference-api-overview/accountingextffiles/clients-client-id-extf-files-import-post))
- **Double booking:** if the advisor already books the receipts from DATEV
  Belege online or a bookkeeping tool, a Fotolio expense export would put the
  same expense into DATEV a second time. Nothing on the vendor pages protects
  against that. Inferred from the flows above.

## 4. GoBD, if Fotolio stored receipts

§147 Abs. 3 AO: books and records are kept for "zehn Jahre", *Buchungsbelege*
for "acht Jahre"
([gesetze-im-internet.de](https://www.gesetze-im-internet.de/ao_1977/__147.html)).
Every German tool above advertises an unalterable archive or locked postings:
- Lexware's "GoBD Langzeitbelegarchiv", in all versions
- sevDesk's "Festschreibung"
- BuchhaltungsButler's "revisionssicher festgeschrieben"
- DATEV's "revisionssichere Ablage"

If receipt upload in Fotolio became the Studio's record, Fotolio would take on
the same storage promise. If it were only a convenience copy, it would duplicate
the tool that holds the real record.

## Could not confirm

- **Which tool German photographers actually use**, or how many file through an
  advisor in DATEV versus booking themselves. No vendor publishes this by
  profession. The only scale figures found: Lexware has "über 650.000 Kunden";
  DATEV has over 40,000 members and over a million customers.
- Whether a Lexware partner integration works for a customer on S, M or L, or
  needs XL. The Public API is XL; partner extensions are "ja" in every version.
- BuchhaltungsButler: whether its prices are net or gross, and which plan
  includes its API.
- DATEV: the fees for a Marktplatz listing; the exact production docs for
  `accounting:extf-files` and the Rechnungsdatenservice API, since the portal
  needs JavaScript; DATEV Upload Mail details beyond the search excerpt.
- Accountable: which plan includes the DATEV export (the price table's columns
  could not be read).
- Kontist: whether the app creates an EÜR itself.
- HoneyBook, VSCO Workspace, Dubsado, 17hats: whether any can be bought from
  Germany with EUR prices and German VAT. HoneyBook's own page excludes
  Germany. The others price only in USD (Studio Ninja also in GBP and AUD).
- Receipt photo or OCR in HoneyBook, Dubsado and VSCO Workspace: the help
  articles read do not mention it.
- sevDesk's real current price: its page gives two sets of 12-month prices.
