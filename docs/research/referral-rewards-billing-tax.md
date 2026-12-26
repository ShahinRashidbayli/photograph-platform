# Referral rewards on Stripe Billing, and German tax and law for paying partners

Research for issue #321 (Wayfinder map #311). Researched 2026-12-26.

> **Research, not tax or legal advice.** This note collects what primary sources
> say and marks where we are interpreting them. The VAT treatment of a Studio's
> Referral reward and the partner terms need a Steuerberater and a lawyer before
> anything ships.

**Question.** Fotolio wants to give a **Referral reward** to whoever brings a new
paying Studio. There are two cases:

- **(a) Studio referral.** A Studio brings another Studio and is rewarded with
  credit on its own Fotolio subscription.
- **(b) Outside partner.** An affiliate with an audience of photographers, who is
  not a Studio, is paid in cash.

What does Stripe Billing offer for each case? What do German tax law, the TDDDG,
the GDPR and the UWG require? Which affiliate tools plug into Stripe Billing?

**How to read the labels.**

- **Settled**: the text of a statute, or the holding of a court judgment.
- **Authority view**: guidance from the DSK or the EDPB. It carries weight but does
  not bind courts.
- **Vendor docs**: what Stripe or a tool vendor says about its own product.
- **Interpretation**: our reading for Fotolio's case.
- **Open (not confirmed)**: we could not verify it from a primary source.

Each claim links to its source. The list of sources is at the end.

---

## Short answer

### (a) Studio referral, rewarded with subscription credit

1. **Use Stripe's customer invoice balance, not a coupon, for the referrer's
   reward.** A balance credit is applied to the next invoice "after taxes", never
   expires, is never paid out as cash, and every change sits in an append-only
   ledger ([Stripe: invoice balance][s-balance]). A coupon discounts the
   *subtotal*, so it lowers the taxable amount ([Stripe: Checkout
   discounts][s-checkout-discounts]). That matters for VAT (point 2).
2. **For VAT, a reward for bringing a new customer is payment for a service, not
   a discount.** The CJEU (*Empire Stores*, C-33/93) and the BFH (XI R 72/93)
   both hold that a premium for introducing a new customer is consideration for a
   separate service by the referrer. Only a reward for extending one's *own*
   contract is a price reduction ([CJEU C-33/93][cjeu-empire];
   [BFH XI R 72/93][bfh-xi-r-72-93]). So Fotolio's subscription invoice keeps its
   full price and VAT, and the credit works as a payment. A balance credit does
   exactly that. A coupon would cut Fotolio's VAT base, which is the risk.
3. **Strictly, the referring Studio has then supplied a taxable service to
   Fotolio**, unless it is a Kleinunternehmer. The clean paper trail is a
   Gutschrift (self-billed invoice) per reward
   ([§ 14(2) UStG][ustg-14]). This is heavy for a €19–79 credit.
   *Interpretation.* Whether a simpler treatment is acceptable is the first
   question for the Steuerberater.
4. **The new Studio's welcome discount *is* a price reduction.** A Stripe
   promotion code at Checkout is the right tool there ([Stripe: coupons and
   promotion codes][s-coupons]).
5. **UWG.** A Studio that posts its referral link publicly must label the post as
   advertising, because it gets a reward ([§ 5a(4) UWG][uwg-5a]). Fotolio must not
   send invitation emails to addresses a Studio types in: the BGH treats them as
   Fotolio's own unsolicited advertising ([BGH I ZR 208/12][bgh-empfehlung]).

### (b) Outside partner, paid in cash

1. **Paying.** There are three routes:
   - A plain SEPA transfer from Fotolio's bank account.
   - Stripe Connect transfers to an Express account the partner onboards (Stripe
     does the KYC). In the "you handle pricing" model this costs €2 per monthly
     active account plus 0.25% + €0.10 per payout
     ([Stripe Connect pricing][s-connect-pricing]).
   - An affiliate tool's payouts (PayPal or Wise).

   Stripe Global Payouts, which needs no Connect account, is not open to German
   businesses: it is in private preview for DE ([Stripe: Global
   Payouts][s-global-payouts]).
2. **VAT.** The partner supplies a service to Fotolio, taxed where Fotolio is
   established, which is Germany ([§ 3a(2) UStG][ustg-3a]). The case depends on
   who the partner is:
   - **German partner who charges VAT**: the partner adds 19% and Fotolio
     deducts it.
   - **German Kleinunternehmer** (≤ €25,000 last year, ≤ €100,000 this year since
     2025): no VAT. A Gutschrift that shows VAT anyway makes the partner owe it
     unless the partner objects ([§ 19 UStG][ustg-19]; [§ 14c UStG][ustg-14c]).
   - **Partner in another EU country or outside the EU**: reverse charge. Fotolio
     owes the German VAT and deducts it in the same return ([§ 13b UStG][ustg-13b]).
3. **Gutschrift.** Fotolio may issue the invoice for the partner (self-billing)
   if this is agreed in advance and the document says "Gutschrift". The partner
   can object to it, and then it no longer counts as an invoice
   ([§ 14(2) and (4) UStG][ustg-14]). Keep it 8 years ([§ 14b UStG][ustg-14b]).
4. **No withholding and no reporting duty that fits.** § 50a EStG withholding
   does not list commissions ([§ 50a EStG][estg-50a]). DAC7 (PStTG) covers
   platforms where sellers serve *other users*, not a partner serving Fotolio
   ([§ 3 PStTG][psttg-3]). We found no general German duty to report payments to
   partners.
5. **Tracking needs consent if it uses a link or cookie.** The EDPB names
   affiliate tracking links as covered by the ePrivacy cookie rule
   ([EDPB 2/2023, paras 49–51][edpb-2-2023]). The DSK says being economically
   necessary for a business model does not exempt anything from consent
   ([DSK OH Digitale Dienste, Rn. 78][dsk-oh]). Fotolio has no consent banner
   today (`apps/web/src/lib/legal-content.ts:298`). **A promotion code that the
   new Studio types at Stripe Checkout needs no consent**, and Rewardful and
   FirstPromoter can attribute referrals that way ([Rewardful: promotion-code
   tracking][rw-promo]; [FirstPromoter: tracking codes][fp-promo]).
6. **UWG.** A partner who posts a link must label it as advertising
   ([§ 5a(4) UWG][uwg-5a]; [§ 6 DDG][ddg-6]; [BGH Influencer I][bgh-influencer]).
   Fotolio can be liable for its partners' breaches when they act as its agents
   ([§ 8(2) UWG][uwg-8]; [BGH Partnerprogramm][bgh-partnerprogramm]; limited by
   [BGH I ZR 27/22][bgh-affiliate-2023]).
7. **Tools.**

   | Tool | Price per month | Notes |
   |---|---|---|
   | Rewardful | from $49 | Canada; 0% fee |
   | FirstPromoter | from $49 | Romania, hosting in the US; self-billed VAT invoices from $99 |
   | Tolt | from $99 | US; 2% on automatic payouts |
   | PartnerStack | not public | US; pays partners itself |

   All of them act as processor for Fotolio's data. Details in §8.

---

## 1. What Stripe Billing offers for a reward that is not cash

### Customer invoice balance (credit)

*Vendor docs* ([Stripe: invoice balance][s-balance]):

- Every Billing customer has an invoice balance. A negative adjustment is a
  credit that "applies to the next finalized invoice in the matching currency,
  after taxes and billing credits".
- It has "No expiration timestamp".
- It "doesn't send money to the customer". It can only offset invoices.
- Changes are recorded as customer balance transactions, which can't be edited
  or deleted. You undo a credit with an opposite adjustment, but that "doesn't
  unapply credit from an invoice".
- The Dashboard has an **Adjust balance** button on the customer page, so a
  manual routine works without building anything.
- A credit is applied "up to the invoice total amount". A €0 trial invoice
  therefore leaves the credit in place for the first paid invoice
  ([Stripe: free trials][s-free-trials]: trial subscriptions get an immediate
  invoice whose "amount is 0").

*Interpretation for Fotolio.*

- This is the right shape for a Studio's reward: credit worth a fixed amount, or
  "one month", spent on Fotolio's own subscription and never paid out.
- Because it applies after tax, the invoice still shows the full price and VAT.
  That matches the VAT view in §3.
- If a Studio cancels with credit left, the credit just stays on the Stripe
  customer. The terms must say it is not paid out.

### Coupons and promotion codes

*Vendor docs* ([Stripe: coupons and promotion codes][s-coupons]; [Stripe:
Checkout discounts][s-checkout-discounts]):

- **What a coupon is.** A coupon is `percent_off` or `amount_off` with a
  `duration`: `once`, `repeating` for N months, or `forever`.
- **Promotion codes.** A promotion code is a customer-facing code that wraps a
  coupon. Only promotion codes can be restricted to one customer, to first-time
  customers, or to a minimum amount.
- **Limits.** Up to 20 discounts can sit on one subscription. A Checkout Session
  takes at most one coupon or promotion code.
- **Where codes can be entered.** Checkout shows a code field when
  `allow_promotion_codes` is set. Fotolio's Checkout does not set it today
  (`BillingService.buildCheckoutParams`,
  `apps/api/.../billing/service/BillingService.java:180`).
- **In the customer portal.** The portal can accept promotion codes, but only
  while the customer changes plan or quantity, and the setting is off by default
  ([Stripe: configure the portal][s-portal]).
- **First-time restriction.** `first_time_transaction` blocks customers who have
  ever had a trial subscription in Stripe. Fotolio's trial lives in Fotolio
  (`trial_ends_at`), not in Stripe, so a new Studio's first Checkout still
  counts as first-time. *Interpretation.*
- **What a coupon discounts.** Coupons reduce the amount charged by discounting
  the subtotal ([Stripe: Checkout discounts][s-checkout-discounts]), which is
  before tax.

*Interpretation.*

- A promotion code is the right tool for the **new** Studio's welcome discount.
- It is also a **consent-free way to attribute a referral**: one code per
  referrer, typed at Checkout (see §6).
- A coupon is the wrong tool for the **referrer's** reward, for the VAT reason
  in §3.

*Open (not confirmed):*

- Fotolio passes `trial_end` to Checkout when a Studio subscribes mid-trial
  (`BillingService.java:196`). A trial subscription's first invoice is €0
  ([Stripe: free trials][s-free-trials]). A coupon with `duration=once` applies
  to "the first invoice" ([Stripe: coupons][s-coupons]).
- So a `once` coupon may be spent on the €0 trial invoice and never reach the
  first paid one. The docs don't say this outright.
- Test it in test mode, or use `repeating` with enough months.

### Free months through the trial

*Vendor docs.*

- You can add a new trial to an active subscription by updating `trial_end`
  ([Stripe: free trials][s-free-trials]).
- Stripe's newer Trial Offers can't be combined with `trial_end`, and in
  Checkout they are private preview ([Stripe: trial offers][s-trial-offers]).

*Interpretation.* Avoid both for rewards. Fotolio already uses `trial_end` for
its own 14-day trial and its read-only lock (`docs/PRICING.md` §6–§7.7). A
reward that puts a paying subscription back into `trialing` would mix two
meanings of "trial".

---

## 2. What paying cash would take

### Bank transfer

*Interpretation.*

- A SEPA transfer from Fotolio's business account plus a Gutschrift (§4) is the
  simplest route, with no new vendor.
- The map's rule that money moves only on Stripe Connect or Stripe Billing comes
  from `docs/PRICING.md` §4. It exists so that a Customer's money never lands in
  Fotolio's account on its way to a Studio, which would make Fotolio a payment
  facilitator.
- A Referral reward is Fotolio paying **its own** money for a service it buys.
  In our reading that rule doesn't cover it, but #322 or #323 should say so
  explicitly.

### Stripe Connect

*Vendor docs.*

- **Transfers without a charge.** A platform can transfer money to a connected
  account without a matching charge, for example to pay a service provider when no
  customer payment underlies the transaction. The transfer
  fails if it exceeds the platform's available balance
  ([Stripe: separate charges and transfers][s-sct]).
- **Permitted use.** Transfers may only be used with the permitted use cases for
  charges, top-ups and fees (same page). Top-ups, which add money to the
  platform balance, list paying bonuses or other one-off payouts that are
  independent of specific payments as a use case. They are generally available in the US, UK
  and Japan and in **private preview in the EU** ([Stripe: top-ups][s-topups]).
- **Cross-border transfers.** Transfers work between the EEA (except Iceland),
  the UK, Switzerland, Canada, Singapore, Australia and the US, and need the
  connected account on the full service agreement
  ([Stripe: cross-border payouts][s-xborder]).
- **Global Payouts.** It pays third parties without a Connect account, but is
  generally available only to businesses in GB and the US. DE is in private
  preview ([Stripe: Global Payouts][s-global-payouts]).
- **Fees.** In the "you handle pricing" model, €2 per monthly active account and
  0.25% + €0.10 per payout. In the "Stripe handles pricing" model there are no
  payout fees ([Stripe Connect pricing][s-connect-pricing]).

*Interpretation.*

- A partner would onboard a Stripe Express account (Stripe-hosted KYC and bank
  details), and Fotolio would transfer from its Stripe balance, where Billing
  revenue lands.
- That fits Stripe's "one-off payouts" use case. For an EU platform, confirm with
  Stripe before relying on it, since the documented funding route (top-ups) is
  only in private preview here.
- Studios already have Express accounts with the `transfers` capability
  (`apps/api/.../payment/service/StripeConnectService.java:224`). A cash reward
  to a Studio would therefore be technically easy, but it mixes Billing with the
  Connect flow that carries Customer money.

*Open (not confirmed).* Which Connect pricing model applies to Fotolio's account. Check
the Stripe Dashboard.

---

## 3. VAT on a Studio's reward credit

### Settled

- **CJEU, *Empire Stores* (C-33/93).** An article given to a person for
  introducing a new customer is supplied "in consideration of the introduction
  of a potential customer" (para 13). The link is "direct" (para 16). Its taxable
  amount is separate from the new customer's purchase ([CJEU C-33/93][cjeu-empire]).
- **BFH, 7 March 1995, XI R 72/93.** A publisher gave premiums to subscribers.
  - A premium for recruiting a **new** subscriber "begründet regelmäßig einen
    umsatzsteuerlichen Leistungsaustausch". It is a separate service by the
    existing subscriber (Rn. 16, 18).
  - A premium for extending one's **own** subscription "ist als Preisnachlaß …
    zu werten", which is a price reduction (Rn. 19)
    ([BFH XI R 72/93][bfh-xi-r-72-93]).

### Interpretation for Fotolio

1. **Fotolio's side.** The Studio's subscription invoice keeps its full price
   and VAT. The reward credit is a payment in kind for the referral, not an
   *Entgeltminderung*. Stripe's balance credit behaves exactly like this: it is
   applied after tax ([Stripe: invoice balance][s-balance]). A coupon on the
   referrer's subscription would lower Fotolio's output VAT by 19/119 of the
   reward each time, about €6.23 on a €39 credit.
2. **The Studio's side.** A Studio is a business. Its referral service to Fotolio
   is taxable unless it is a Kleinunternehmer under [§ 19 UStG][ustg-19].
   - Regelbesteuerer Studio: owes VAT on the referral, and Fotolio can deduct it.
   - Kleinunternehmer Studio: no VAT.
   - Either way, Fotolio needs a document, which would be a Gutschrift (§4).
3. **Why this matters for the product.**
   - The strict route needs each Studio's VAT status, and a Gutschrift per
     reward.
   - The common shortcut, treating the reward as a discount, carries the VAT risk
     above.
   - This is a question for a Steuerberater, and should be settled before #322
     picks "credit".
4. **The new Studio's welcome discount** is a reduction of its own price, so a
   coupon or promotion code is correct there.
5. **Income tax.** For the referring Studio, the credit is business income.
   That is the Studio's own tax matter, not something Fotolio withholds.

---

## 4. Paying an outside partner: invoices and VAT

### Where the service is taxed

*Settled.* A service to a business is taxed where the recipient runs its
business ([§ 3a(2) UStG][ustg-3a]). Fotolio is German, so a partner's referral
service is taxed in Germany wherever the partner sits.

### German partner who charges VAT

*Interpretation.* The partner adds 19% VAT and Fotolio deducts it as input tax.

From 2027 or 2028, domestic B2B invoices must be e-invoices
([§ 14(2) Satz 2 Nr. 1 UStG][ustg-14]). Paper or PDF is allowed for supplies up
to the end of 2026, and in 2027 if the issuer's turnover the year before was at
most €800,000 ([§ 27(38) UStG][ustg-27]).

### German Kleinunternehmer

*Settled.*

- **Thresholds.** Since 2025 the supplies of a Kleinunternehmer are tax-exempt
  if total turnover "im vorangegangenen Kalenderjahr 25 000 Euro nicht
  überschritten hat und im laufenden Kalenderjahr 100 000 Euro nicht
  überschreitet" ([§ 19(1) UStG][ustg-19]).
- **Invoice wording.** Its invoice must carry a note that the small-business
  exemption applies. It may always be sent as an ordinary, non-e-invoice
  ([§ 34a UStDV][ustdv-34a]).
- **VAT shown by mistake.** Whoever shows VAT without being entitled to owes it.
  This also applies to a business that does not promptly object to a Gutschrift
  showing VAT ([§ 14c(2) UStG][ustg-14c]).

*Interpretation.* Fotolio must ask each partner for their VAT status before the
first Gutschrift, and keep it current. Thresholds are per calendar year, and the
€100,000 limit applies within the current year.

### Partner abroad

*Settled.*

- **Partner in another EU country.** For services "eines im übrigen
  Gemeinschaftsgebiet ansässigen Unternehmers" that are taxable in Germany,
  Fotolio owes the VAT, because it is a business ([§ 13b(1), (5)
  UStG][ustg-13b]).
- **Partner outside the EU.** The same applies under § 13b(2) Nr. 1.

*Interpretation.* Fotolio declares the VAT and deducts it in the same return, so
the net cost is zero, but the paperwork is real: the partner's invoice is net
and marked as reverse charge.

### Private person, once

*Interpretation.* A private person who refers once is not acting as a business.
There is then no VAT and no invoice, and Fotolio keeps its own payment record.
Someone who refers regularly to earn money is a business for VAT purposes, and
usually a Kleinunternehmer.

### Gutschrift (self-billing)

*Settled* ([§ 14 UStG][ustg-14]):

- **When it is allowed.** The recipient of a service may issue the invoice
  "sofern dies vorher vereinbart wurde (Gutschrift)" (Abs. 2 Satz 5).
- **When it stops counting.** It "verliert die Wirkung einer Rechnung, sobald
  der Empfänger der Gutschrift dem ihm übermittelten Dokument widerspricht"
  (Abs. 2 Satz 6).
- **Wording.** It must carry the word "Gutschrift" (Abs. 4 Nr. 10). It needs the
  usual invoice data, including the partner's tax number or VAT ID.
- **Retention.** Both sides keep invoices for **8 years** ([§ 14b UStG][ustg-14b]).

*Interpretation.* The partner terms (the prior agreement) must:

- set up self-billing;
- collect the partner's tax number or VAT ID and VAT status;
- name the payout cycle.

FirstPromoter's Business plan generates VAT-compliant self-billed invoices for
EU companies ([FirstPromoter pricing][fp-pricing]). Whether these satisfy § 14
UStG in detail is *open (not confirmed)*.

---

## 5. Income tax and reporting

*Settled.*

- **Occasional referral income.** It falls under "sonstige Einkünfte". It is
  untaxed if it totals "weniger als 256 Euro im Kalenderjahr"
  ([§ 22 Nr. 3 EStG][estg-22]). Regular referral work is a business of its own,
  and the partner declares it.
- **Withholding.** § 50a EStG withholding for non-residents covers performances,
  their exploitation, licences of rights, and supervisory-board fees. It does not
  cover commissions or ordinary services ([§ 50a(1) EStG][estg-50a]). Fotolio
  withholds nothing.
- **DAC7 (PStTG).** It applies to a platform that lets users contact each other
  for "relevante Tätigkeiten … durch Anbieter für andere Nutzer". Software that
  only advertises or redirects is expressly not a platform ([§ 3(1)
  PStTG][psttg-3]). The relevant activities are renting property, personal
  services, selling goods and renting vehicles ([§ 5 PStTG][psttg-5]).

*Interpretation.*

- A partner's referral is a service to Fotolio itself, not to another user
  through Fotolio. DAC7 doesn't cover the Referral reward.
- Whether Fotolio as a whole is a DAC7 platform for Studios' photography services
  is a separate question that we did not research.
- We found no general German duty to report payments to partners, nothing like a
  US 1099.

---

## 6. Tracking a referral: § 25 TDDDG and the GDPR

### Settled

[§ 25 TDDDG][tdddg-25]:

- **The rule.** Storing information on, or reading it from, a user's device is
  allowed only with consent.
- **The exception.** No consent is needed when the storage or access is
  "unbedingt erforderlich" for "einen vom Nutzer ausdrücklich gewünschten
  digitalen Dienst".

### Authority view

**EDPB Guidelines 2/2023 on the technical scope of Art. 5(3) ePrivacy** (v2.0,
adopted 7 October 2024) ([EDPB 2/2023][edpb-2-2023]):

- Para 49 describes tracking links: "the identifier is appended to the website
  address". It names the practice of giving partners tracked links "so that the
  e-commerce website knows which of their partners is responsible for a sale and
  pay a commission, a practice known as affiliate marketing".
- Para 50: distributing such links "does constitute storage, at the very least
  through the caching mechanism … Article 5(3) ePD is applicable".
- Para 51: adding tracking information to URLs "constitutes an instruction to
  the terminal equipment to send back the targeted information".
- Para 56: being in scope "does not systematically mean that consent needs to be
  collected". Exemptions are assessed case by case.

**DSK, OH Digitale Dienste** (v1.2, November 2024) ([DSK OH][dsk-oh]):

- Rn. 78: the exemption is read strictly, as technical necessity. An exemption
  "kann daher nicht dadurch begründet werden, dass das Speichern … wirtschaftlich
  für das Geschäftsmodell erforderlich ist".
- Rn. 70: a user who clicks a link wants that page. That does not mean they
  explicitly asked for everything behind it.
- The guidance says nothing about affiliate tracking as such.

### Interpretation for Fotolio

1. **Attribution cookie** (Rewardful and FirstPromoter default to 60 days):
   - These tools set a first-party cookie on Fotolio's domain
     ([Rewardful: cookie window][rw-cookie-window];
     [Rewardful: first-party cookies][rw-first-party];
     [FirstPromoter: how it works][fp-how]).
   - It exists so that the partner gets paid, not because the visitor asked for
     it. That is the "economically necessary for the business model" case that
     the DSK rules out. **Consent needed.**
   - Tolt's policy says the merchant must ask for consent "where the law
     requires" ([Tolt privacy policy][tolt-privacy]).
2. **Fotolio has no consent banner.** The privacy notice says no tracking or
   marketing cookies are set, and that a banner will be added "sobald solche
   eingesetzt werden" (`apps/web/src/lib/legal-content.ts:298`). A cookie-based
   tool therefore brings a consent banner with it. Without consent, the referral
   is simply not recorded.
3. **`?ref=` link carried through sign-up without a cookie.** This is still in
   scope under EDPB paras 49–51. It may be exempt if the link also gives the new
   Studio something it chose, such as the welcome discount, so that carrying the
   code is necessary for the offer the user asked for. This is untested.
4. **A promotion code typed at Stripe Checkout** stores nothing on the device for
   tracking, so § 25 does not apply. Stripe's own Checkout cookies are already
   covered as necessary for payment (`legal-content.ts:294`).
   - Rewardful: "we can connect the two without ever needing to visit your
     website or store a cookie in your browser" ([Rewardful: promotion-code
     tracking][rw-promo]).
   - FirstPromoter generates a Stripe promotion code per affiliate
     ([FirstPromoter: tracking codes][fp-promo]).
   - The cost: the new Studio must type the code. And because a Checkout Session
     takes one code, the referral code is also the welcome discount.

### GDPR (interpretation)

- **Partners' data** (name, address, tax number, bank details): needed for the
  contract and for tax records ([GDPR Art. 6(1)(b), (c)][gdpr]). Keep it
  8 years with the Gutschriften ([§ 14b UStG][ustg-14b]).
- **Who referred whom is personal data** when the Studio is a sole trader. It
  belongs in Fotolio's privacy notice ([GDPR Art. 13][gdpr]). If an affiliate
  tool stores it, Fotolio needs a DPA with the tool (Art. 28) and a transfer
  basis for data leaving the EU (Art. 44 ff.).
- **What a referrer sees** (a "Not yet specified" item on the map): data
  minimisation suggests counts and statuses ("1 paying Studio") rather than the
  referred Studio's name and payment history, unless that Studio agrees
  ([GDPR Art. 5(1)(c)][gdpr]).

---

## 7. UWG: what partners and referring Studios must do

### Settled

- **Labelling.** Not making a commercial purpose recognisable is unfair. When
  acting for another business, there is no commercial purpose only if the person
  gets no payment "oder keine ähnliche Gegenleistung". Receiving one "wird
  vermutet" ([§ 5a(4) UWG][uwg-5a]). The rule protects "sonstige Marktteilnehmer"
  too, so it covers Studio-to-Studio (B2B) referrals.
- **Commercial communication must be clearly recognisable**, and it must be
  clear on whose behalf it is made ([§ 6(1) DDG][ddg-6]).
- **Influencer I** (BGH, 9 September 2021, I ZR 90/20): a post paid for by a
  third party must make the purpose of promoting that business recognisable. A
  link to the business's website regularly makes it advertising
  ([BGH press release 170/2021][bgh-influencer]).
- **Liability for agents.** A business is liable for breaches by its employees
  and agents (*Beauftragte*) ([§ 8(2) UWG][uwg-8]).
  - Affiliates paid a performance-based commission were held to be such agents
    ([BGH I ZR 109/06 "Partnerprogramm"][bgh-partnerprogramm]).
  - In 2023 the BGH held Amazon not liable for affiliates who link out of their
    own business with no mandate. Liability needs an extension of the merchant's
    business and "einer gewissen Beherrschung des Risikobereichs"
    ([BGH I ZR 27/22][bgh-affiliate-2023]).
- **Recommendation emails.** A website function that sends recommendation emails
  to third parties without their consent is treated like the company's own
  unsolicited advertising email ([BGH I ZR 208/12 "Empfehlungs-E-Mail"][bgh-empfehlung]).

### Interpretation

1. **Partner terms.** The terms Fotolio writes should:
   - oblige partners and referring Studios to label posts ("Werbung" or
     "Anzeige");
   - forbid spam, misleading claims and brand-keyword bidding;
   - let Fotolio switch a partner off.
2. **Ready-made share text.** Fotolio's share text for Studios should already
   carry the label.
3. **Liability.** A hand-picked partner programme with Fotolio's materials looks
   more like the 2009 *Partnerprogramm* case than the 2023 Amazon one. Expect
   § 8(2) liability.
4. **No invitation emails.** Don't build a "send an invitation email" feature
   that mails addresses a Studio enters. Give the Studio a link or code to share
   itself.

---

## 8. Affiliate tools that plug into Stripe Billing

All four connect to Stripe. Rewardful, FirstPromoter and Tolt cap plans by the
revenue that affiliates bring in, not by Fotolio's total revenue.

### Rewardful

- **Price** ([pricing][rw-pricing]):
  - $49 a month up to $7,500 of affiliate revenue a month;
  - $99 up to $15,000;
  - $149+ above that;
  - 0% of affiliate revenue.
- **Payouts.** PayPal and Wise are on all plans. Managed Payouts cost 3%.
- **Tracking.** A first-party cookie, 60 days by default and configurable
  ([cookie window][rw-cookie-window]). Or per-affiliate Stripe promotion codes
  with no cookie ([promotion codes][rw-promo]).
- **GDPR.** Rewardful Inc. is in Alberta, Canada. It acts as processor for
  merchant data ([privacy][rw-privacy]). Canada has an EU adequacy decision for
  organisations under PIPEDA ([Decision 2002/2/EC][canada-adequacy]).
- **Open (not confirmed).** Hosting region, and whether there is a standard DPA.

### FirstPromoter

- **Price** ([pricing][fp-pricing]):
  - $49 a month up to $5,000 of affiliate revenue a month;
  - $99 up to $15,000;
  - custom above that.
- **Payouts.** PayPal, Wise, Stripe or bank. Self-billed VAT invoices for EU
  companies are included from $99.
- **Tracking.** Cookies `_fprom_tid` and `_fprom_ref`, 60 days by default
  ([how it works][fp-how]). Or per-affiliate promotion codes
  ([tracking codes][fp-promo]).
- **GDPR.** Igil Webs SRL is in Romania. It hosts with Linode and Vercel,
  "Place of processing: United States" ([privacy][fp-privacy]).
- **Open (not confirmed).** The DPA terms. Its GDPR page returned 404 on 2026-12-26.

### Tolt

- **Price** ([pricing][tolt-pricing]):
  - $99 a month up to $20,000 of affiliate revenue a month;
  - $199 up to $50,000;
  - custom above that;
  - 2% of payouts made automatically.
- **Payouts.** PayPal, Wise or bank. Tolt issues invoices for affiliates on all plans.
- **Tracking.** First-party cookies `tolt_referral` and `tolt_data`. The merchant
  must ask for consent ([privacy][tolt-privacy]).
- **GDPR.** Tolt, Inc. is in Delaware, US. Its DPA makes Tolt the processor, with
  core processing in the US and EU SCCs ([DPA][tolt-dpa]).

### PartnerStack

- **Price.** "Book your demo". Pricing depends on programme size
  ([pricing][ps-pricing]).
- **Payouts.** PartnerStack pays partners itself:
  - Fotolio gets "a single monthly invoice";
  - partners withdraw via Stripe, PayPal or direct deposit
    ([payouts][ps-payouts]).
- **GDPR.** PartnerStack LLC is a Delaware company. The customer is controller
  and PartnerStack is processor, with SCCs ([DPA][ps-dpa]). Sub-processors are
  in the US, including Stripe, PayPal and Airwallex for payments
  ([sub-processors][ps-subprocessors]).
- **Open (not confirmed).** The fee percentage, and whether PartnerStack's payouts fit
  a German Gutschrift. Its support article refused our fetch.

### Interpretation

- **None of the four turns German tax into a solved problem.** Fotolio still has
  to know each partner's VAT status and keep compliant Gutschriften.
  FirstPromoter's self-billing is the closest fit.
- **Cookie-based tracking means adding a consent banner** to the landing page.
  Promotion-code tracking avoids that.
- **At Fotolio's launch volume**, a handful of partners on €19–79 plans, the
  entry plans are enough. The alternative is the Stripe Dashboard plus a manual
  routine: one promotion code per partner, and a monthly Gutschrift and SEPA
  transfer.

---

## 9. What this means for #322 and #323

For #322, "Who earns a Referral reward, and what is it?":

1. **Credit or cash?**
   - **Studio referral, credit:** use the Stripe balance credit, not a coupon.
     The VAT treatment of the credit (service or discount) needs a Steuerberater.
   - **Affiliate, cash:** Gutschrift plus VAT status per partner, reverse charge
     for partners abroad, and no withholding.
2. **When it is earned.**
   - A promotion code is redeemed at Checkout, which with a mid-trial Checkout
     is before the first paid invoice. "Earned on the first paid invoice" is
     detected from Billing webhooks.
   - A balance credit can be reversed by an opposite adjustment, but credit
     already applied to an invoice cannot be taken back
     ([Stripe: invoice balance][s-balance]).
3. **Attribution.** A per-referrer promotion code is the only route that needs
   neither a consent banner nor new tracking code on the landing page.
4. **Day one.** There are no paying Studios at launch, so an affiliate-first
   slice has referrers on day one. The cost is the Gutschrift and VAT handling
   per partner.

For #323, "Who runs referrals on Fotolio's side, and with which tool?":

5. **Manual routine.** A first slice can run without an operator back-office:
   - Stripe Dashboard: create promotion codes, use "Adjust balance" for credits;
   - a monthly Gutschrift and SEPA transfer.

   Stripe gives no partner management, no payout approval and no fraud review.
6. **Third-party tool.** A tool adds those features for $49–199 a month. It
   becomes a processor needing a DPA, its data leaves the EU (US, or Canada with
   adequacy), and cookie tracking brings a consent banner.
7. **Money-flow rule.** Whichever route is chosen, the map should confirm that
   the "money moves only on Stripe" rule (`docs/PRICING.md` §4) is about
   Customer money and does not forbid paying a partner by bank transfer.

---

## 10. Noticed in passing (not researched further)

- **Old law name.** The privacy notice cites "§25 Abs. 2 TTDSG"
  (`legal-content.ts:290`, `:294`, `:298`). The law has been named TDDDG since
  2024 ([§ 25 TDDDG][tdddg-25]).
- **E-invoices for Fotolio's own invoices.** Fotolio's own subscription invoices
  to German Studios are domestic B2B invoices. The e-invoice duty and its
  transition periods apply to them too ([§ 14(2) UStG][ustg-14];
  [§ 27(38) UStG][ustg-27]). Stripe's PDF invoices are not a structured
  e-invoice. *Open (not confirmed):* whether Stripe offers XRechnung or ZUGFeRD output.

## 11. Open (not confirmed)

- A BMF/UStAE passage that applies the *Empire Stores* reasoning to "customers
  recruit customers" credits. The official USt-Handbuch returned 503 on
  2026-12-26.
- Whether a `once` coupon combined with Fotolio's `trial_end` is spent on the €0
  trial invoice.
- Whether transfers from the platform balance to partner Express accounts are a
  permitted use for an EU platform while EU top-ups are in private preview.
- Which Connect pricing model Fotolio's account is on.
- Rewardful's hosting region and DPA, FirstPromoter's DPA, and PartnerStack's fee
  and payout mechanics.
- EU-US Data Privacy Framework certification of the US tools. Not checked.
- Whether a `?ref=` link without a cookie can be exempt under § 25(2) Nr. 2
  TDDDG when it carries an offer the user chose.

---

## Sources

Stripe (vendor docs, retrieved 2026-12-26):

- [Customer invoice balance](https://docs.stripe.com/billing/customer/balance)
- [Coupons and promotion codes](https://docs.stripe.com/billing/subscriptions/coupons)
- [Checkout: add discounts](https://docs.stripe.com/payments/checkout/discounts?ui=full-page)
- [Configure the customer portal](https://docs.stripe.com/customer-management/configure-portal)
- [Free trial periods (legacy `trial_end`)](https://docs.stripe.com/billing/subscriptions/trials/free-trials)
- [Trial offers](https://docs.stripe.com/billing/subscriptions/trials)
- [Separate charges and transfers](https://docs.stripe.com/connect/separate-charges-and-transfers)
- [Add funds to the platform balance](https://docs.stripe.com/connect/top-ups)
- [Cross-border payouts](https://docs.stripe.com/connect/cross-border-payouts)
- [Global Payouts](https://docs.stripe.com/global-payouts)
- [Connect pricing (Germany)](https://stripe.com/de/connect/pricing)

German and EU law (settled):

- [§ 3a UStG](https://www.gesetze-im-internet.de/ustg_1980/__3a.html)
- [§ 13b UStG](https://www.gesetze-im-internet.de/ustg_1980/__13b.html)
- [§ 14 UStG](https://www.gesetze-im-internet.de/ustg_1980/__14.html)
- [§ 14b UStG](https://www.gesetze-im-internet.de/ustg_1980/__14b.html)
- [§ 14c UStG](https://www.gesetze-im-internet.de/ustg_1980/__14c.html)
- [§ 19 UStG](https://www.gesetze-im-internet.de/ustg_1980/__19.html)
- [§ 27 UStG](https://www.gesetze-im-internet.de/ustg_1980/__27.html)
- [§ 34a UStDV](https://www.gesetze-im-internet.de/ustdv_1980/__34a.html)
- [§ 22 EStG](https://www.gesetze-im-internet.de/estg/__22.html)
- [§ 50a EStG](https://www.gesetze-im-internet.de/estg/__50a.html)
- [§ 3 PStTG](https://www.gesetze-im-internet.de/psttg/__3.html)
- [§ 5 PStTG](https://www.gesetze-im-internet.de/psttg/__5.html)
- [§ 25 TDDDG](https://www.gesetze-im-internet.de/ttdsg/__25.html)
- [§ 5a UWG](https://www.gesetze-im-internet.de/uwg_2004/__5a.html)
- [§ 8 UWG](https://www.gesetze-im-internet.de/uwg_2004/__8.html)
- [§ 6 DDG](https://www.gesetze-im-internet.de/ddg/__6.html)
- [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj)
- [Commission Decision 2002/2/EC (Canada)](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32002D0002)

Courts (settled):

- [CJEU C-33/93 *Empire Stores*](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:61993CJ0033)
- [BFH, 7.3.1995, XI R 72/93 (full text)](https://lexetius.com/1995,186)
- [BGH press release 170/2021 (I ZR 90/20, 125/20, 126/20)](https://www.bundesgerichtshof.de/SharedDocs/Pressemitteilungen/DE/2021/2021170.html)
- [BGH, 7.10.2009, I ZR 109/06 *Partnerprogramm* (full text)](https://lexetius.com/2009,2975)
- [BGH press release 18/2023 (I ZR 27/22)](https://www.bundesgerichtshof.de/SharedDocs/Pressemitteilungen/DE/2023/2023018.html)
- [BGH, 12.9.2013, I ZR 208/12 *Empfehlungs-E-Mail* (full text)](https://lexetius.com/2013,3982)

Authority views:

- [EDPB Guidelines 2/2023, v2.0](https://www.edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf)
- [DSK OH Digitale Dienste, v1.2](https://datenschutzkonferenz-online.de/media/oh/OH_Digitale_Dienste.pdf)

Affiliate tools (vendor docs, retrieved 2026-12-26):

- [www.rewardful.com/pricing](https://www.rewardful.com/pricing)
- [www.rewardful.com/privacy](https://www.rewardful.com/privacy)
- [help.rewardful.com/en/articles/2155812-how-long-are-referral-cookies-valid](https://help.rewardful.com/en/articles/2155812-how-long-are-referral-cookies-valid)
- [help.rewardful.com/en/articles/9094146-does-rewardful-use-third-party-cookies](https://help.rewardful.com/en/articles/9094146-does-rewardful-use-third-party-cookies)
- [help.rewardful.com/en/articles/9336630-how-to-use-promotion-codes-for-referral-tracking](https://help.rewardful.com/en/articles/9336630-how-to-use-promotion-codes-for-referral-tracking)
- [firstpromoter.com/pricing](https://firstpromoter.com/pricing)
- [firstpromoter.com/privacy](https://firstpromoter.com/privacy)
- [docs.firstpromoter.com/how-it-works](https://docs.firstpromoter.com/how-it-works)
- [help.firstpromoter.com/en/articles/9546784-how-to-automatically-generate-tracking-coupon-codes-in-stripe-using-firstpromoter](https://help.firstpromoter.com/en/articles/9546784-how-to-automatically-generate-tracking-coupon-codes-in-stripe-using-firstpromoter)
- [tolt.com/pricing](https://tolt.com/pricing)
- [tolt.com/privacy-policy](https://tolt.com/privacy-policy)
- [tolt.com/dpa](https://tolt.com/dpa)
- [partnerstack.com/pricing](https://partnerstack.com/pricing)
- [partnerstack.com/payouts](https://partnerstack.com/payouts)
- [partnerstack.com/legal/data-processing-addendum](https://partnerstack.com/legal/data-processing-addendum)
- [partnerstack.com/legal/sub-processors](https://partnerstack.com/legal/sub-processors)

[s-balance]: https://docs.stripe.com/billing/customer/balance
[s-coupons]: https://docs.stripe.com/billing/subscriptions/coupons
[s-checkout-discounts]: https://docs.stripe.com/payments/checkout/discounts?ui=full-page
[s-portal]: https://docs.stripe.com/customer-management/configure-portal
[s-free-trials]: https://docs.stripe.com/billing/subscriptions/trials/free-trials
[s-trial-offers]: https://docs.stripe.com/billing/subscriptions/trials
[s-sct]: https://docs.stripe.com/connect/separate-charges-and-transfers
[s-topups]: https://docs.stripe.com/connect/top-ups
[s-xborder]: https://docs.stripe.com/connect/cross-border-payouts
[s-global-payouts]: https://docs.stripe.com/global-payouts
[s-connect-pricing]: https://stripe.com/de/connect/pricing
[ustg-3a]: https://www.gesetze-im-internet.de/ustg_1980/__3a.html
[ustg-13b]: https://www.gesetze-im-internet.de/ustg_1980/__13b.html
[ustg-14]: https://www.gesetze-im-internet.de/ustg_1980/__14.html
[ustg-14b]: https://www.gesetze-im-internet.de/ustg_1980/__14b.html
[ustg-14c]: https://www.gesetze-im-internet.de/ustg_1980/__14c.html
[ustg-19]: https://www.gesetze-im-internet.de/ustg_1980/__19.html
[ustg-27]: https://www.gesetze-im-internet.de/ustg_1980/__27.html
[ustdv-34a]: https://www.gesetze-im-internet.de/ustdv_1980/__34a.html
[estg-22]: https://www.gesetze-im-internet.de/estg/__22.html
[estg-50a]: https://www.gesetze-im-internet.de/estg/__50a.html
[psttg-3]: https://www.gesetze-im-internet.de/psttg/__3.html
[psttg-5]: https://www.gesetze-im-internet.de/psttg/__5.html
[tdddg-25]: https://www.gesetze-im-internet.de/ttdsg/__25.html
[uwg-5a]: https://www.gesetze-im-internet.de/uwg_2004/__5a.html
[uwg-8]: https://www.gesetze-im-internet.de/uwg_2004/__8.html
[ddg-6]: https://www.gesetze-im-internet.de/ddg/__6.html
[gdpr]: https://eur-lex.europa.eu/eli/reg/2016/679/oj
[canada-adequacy]: https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32002D0002
[cjeu-empire]: https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:61993CJ0033
[bfh-xi-r-72-93]: https://lexetius.com/1995,186
[bgh-influencer]: https://www.bundesgerichtshof.de/SharedDocs/Pressemitteilungen/DE/2021/2021170.html
[bgh-partnerprogramm]: https://lexetius.com/2009,2975
[bgh-affiliate-2023]: https://www.bundesgerichtshof.de/SharedDocs/Pressemitteilungen/DE/2023/2023018.html
[bgh-empfehlung]: https://lexetius.com/2013,3982
[edpb-2-2023]: https://www.edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf
[dsk-oh]: https://datenschutzkonferenz-online.de/media/oh/OH_Digitale_Dienste.pdf
[rw-pricing]: https://www.rewardful.com/pricing
[rw-privacy]: https://www.rewardful.com/privacy
[rw-cookie-window]: https://help.rewardful.com/en/articles/2155812-how-long-are-referral-cookies-valid
[rw-first-party]: https://help.rewardful.com/en/articles/9094146-does-rewardful-use-third-party-cookies
[rw-promo]: https://help.rewardful.com/en/articles/9336630-how-to-use-promotion-codes-for-referral-tracking
[fp-pricing]: https://firstpromoter.com/pricing
[fp-privacy]: https://firstpromoter.com/privacy
[fp-how]: https://docs.firstpromoter.com/how-it-works
[fp-promo]: https://help.firstpromoter.com/en/articles/9546784-how-to-automatically-generate-tracking-coupon-codes-in-stripe-using-firstpromoter
[tolt-pricing]: https://tolt.com/pricing
[tolt-privacy]: https://tolt.com/privacy-policy
[tolt-dpa]: https://tolt.com/dpa
[ps-pricing]: https://partnerstack.com/pricing
[ps-payouts]: https://partnerstack.com/payouts
[ps-dpa]: https://partnerstack.com/legal/data-processing-addendum
[ps-subprocessors]: https://partnerstack.com/legal/sub-processors
