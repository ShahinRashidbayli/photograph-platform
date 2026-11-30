# GDPR and German law when Fotolio processes a Studio's Instagram DMs

Research for issue #176 (Wayfinder map #173). Researched 2026-11-30.

> **Not legal advice.** This note collects what primary sources say and marks
> where we are interpreting them. Before anything ships, the privacy notice,
> the AVV and any auto-reply wording should be checked by a lawyer.

**Question.** What do GDPR and German law require when a Studio connects its
Instagram professional account, Fotolio receives incoming DMs by webhook, may
auto-reply in the Studio's name, and stores the sender's handle and message
next to an Enquiry? The Customer writes in Instagram, never on a Fotolio page,
before any of this happens.

**How to read the labels.**

- **Settled**: the text of a statute or regulation, or the holding of a court
  judgment.
- **Authority view**: guidance from the DSK, a German DPA, the EDPB/WP29 or the
  Commission. These carry weight but do not bind courts.
- **Interpretation**: our reading for Fotolio's case. No court or authority has
  ruled on Instagram DMs processed by a third-party SaaS. We found nothing.

**Sources.** Primary only: EU legislation, CJEU judgments (retrieved from the
EU Publications Office), German statutes, DSK/DPA papers, Commission
guidelines, Meta's own terms and developer docs. Labels like [GDPR] resolve to
the URL list at the end.

---

## Summary

1. **Roles.** The Studio is the controller of what happens to a DM once it
   reaches its account. Fotolio is its processor. Meta's own terms already force
   that shape: a Tech Provider may use Platform Data "only on behalf of and at
   the direction of" its client and "not for your own purposes" [META-TERMS
   5.b.ii]. *Fashion ID* limits any joint controllership with Meta to the
   operations the Studio actually co-decides [C-40/17 paras 74, 85]. In our
   reading that means the Insights statistics, not the DM pipeline.
2. **Information duty.** The latest legal moment to inform is the first reply.
   GDPR Art. 14(3)(b) says "at the latest at the time of the first
   communication" for data obtained from a third party (Meta's profile API)
   [GDPR]. Art. 13 strictly asks for "the time when personal data are obtained",
   which no one can meet inside an Instagram DM. The workable shape: a privacy
   link in the Studio's profile, plus a short notice and link in the first reply
   (layered approach, [WP260 paras 11, 36, 38]).
3. **AVV and retention.** The repo has no AVV yet: the landing FAQ leaves it out
   "until the operator has settled" it. The AVV still to be drafted must name
   the Instagram processing, its data categories, and any LLM sub-processor
   [GDPR Art. 28(2)-(4)]. DM content has no retention period of its own. It
   needs a default deletion rule. Meta's terms also require deletion when the
   data is no longer needed, when the Studio disconnects, and when the user asks
   [META-TERMS 3.d.i.2].
4. **Auto-replies.** Two different rules apply.
   - **German social-bot labelling** (§ 18(3) MStV): any automated message from
     an account that looks like a person's must carry a label. Pre-written
     template messages count, so this covers a rule-based bot with no AI.
     Breaches are an administrative offence, fine up to €500,000 [MSTV-18]
     [MSTV-115].
   - **AI Act Art. 50(1)** (in force since 2 August 2026): an LLM that answers
     the Customer directly must say it is an AI. The obligation sits with
     Fotolio as provider. Classification-only use and human-reviewed drafts fall
     outside Art. 50(1) [AIA] [AIA-GL paras 30, 68].
5. **DSK/DPAs.** German DPAs hold that Facebook fan pages cannot currently be
   run lawfully, and say the findings likely transfer to Instagram [DSK-FAQ Q5].
   A first-instance court disagreed in 2025 for the Federal Press Office, and
   the BfDI has appealed [BFDI-APPEAL]. None of this addresses DMs. The risk
   comes with the Studio being on Instagram at all; Fotolio neither creates it
   nor cures it.

---

## 1. Roles: the Studio as controller, Fotolio as processor, where Meta sits

### Settled

- A **controller** "determines the purposes and means of the processing"; a
  **processor** processes "on behalf of the controller" (Art. 4(7), (8)). A
  processor that "determin[es] the purposes and means of processing … shall be
  considered to be a controller in respect of that processing" (Art. 28(10))
  [GDPR].
- **Wirtschaftsakademie (C-210/16, 5 June 2018).** The CJEU held that merely
  using Facebook does not make a user a joint controller. A fan page
  administrator who creates the page and defines parameters for the visitor
  statistics (Insights) does take part "in the determination of the purposes
  and means" and is jointly responsible with Facebook Ireland (paras 35–39).
  Joint responsibility "does not necessarily imply equal responsibility" (para
  43). Joint controllers need not each have access to the data (para 38)
  [C-210/16].
- **Fashion ID (C-40/17, 29 July 2019).** A party is a joint controller "only in
  respect of operations … for which it determines jointly the purposes and
  means". It is not a controller for operations "that precede or are subsequent
  in the overall chain" (para 74). For an embedded Like button, that meant only
  the "collection and disclosure by transmission" (paras 76, 85, ruling point
  2). The information duty of that party covers only those operations (para
  105). Each joint controller needs its own legitimate interest (para 97)
  [C-40/17].
- **Meta's Page Insights addendum** ("Informationen zu Seiten-Insights",
  effective 25 April 2023):
  - Meta Ireland takes on the Art. 12–21 GDPR duties for the joint
    Insights processing, including the Art. 13 information.
  - The Page operator must have its own legal basis, give its own identity and
    contact details, and forward data subject requests within seven calendar
    days.
  - The Irish DPC is the lead authority.
  - The text found names **Facebook Pages and Page Insights**. It does not name
    Instagram [META-ADD].
- **Meta Platform Terms** (last updated 3 February 2026) [META-TERMS]:
  - A *Tech Provider* (an app whose main purpose is letting its users access
    the Platform) may process "only on behalf of and at the direction of your
    Client … not for your own purposes" and must keep each Client's Platform
    Data "maintained separately from that of other Clients" (5.b.ii).
  - Service Providers need a written agreement first (5.a).
  - For transfers, Meta Platforms, Inc. and the developer are described as
    "each independent 'controllers'", under SCC Module One (10.A, 10.C).

### Authority view

- The DSK says fan page operators, "public or non-public", are jointly
  responsible with Meta. They must be able to prove the processing is lawful,
  and data subjects can exercise their rights against each controller
  (Art. 26(3)) [DSK-2018].
- The DSK calls Meta's addendum insufficient for Art. 26 ("erfüllt diese
  Anforderungen nicht") [DSK-FAQ Q2]. See §5.

### Interpretation for Fotolio

- **There are two separate processing chains.** Treat them separately.
  - *Insights chain* (Meta builds statistics about visitors to the Studio's
    profile). The Studio may be a joint controller with Meta here, by analogy
    with *Wirtschaftsakademie*. Fotolio is not involved.
  - *DM chain*:
    - Meta delivers a message, as controller of its own messaging service.
    - The Studio decides to receive it in Fotolio, reply and store it as an
      Enquiry. The Studio is the controller of that.
    - Fotolio does it on the Studio's instructions, so Fotolio is the processor.
  - By *Fashion ID*'s logic, connecting Fotolio does not make Fotolio, or the
    Studio, a joint controller with Meta for the DM chain. Neither of them
    determines what Meta does with messages before or after delivery.
- **Meta's terms and GDPR point the same way:** Tech Provider and processor.
  The "independent controllers" wording in Platform Terms §10 covers the
  Meta→developer transfer leg. It does not settle Fotolio's GDPR role toward
  the Studio, which follows from the facts (Art. 4(8)). The AVV should state
  the processor role explicitly so the two documents don't read as
  contradictory. *(Point for counsel.)*
- **The role flips if Fotolio uses DM content for its own purposes.**
  Cross-tenant scoring, model training, product analytics on message text, or
  marketing would make Fotolio a controller for that processing (Art. 28(10)
  [GDPR]). It would also breach Meta's "not for your own purposes" clause
  [META-TERMS 5.b.ii]. ADR-003 (community cross-tenant data) should list DM
  content as never shared across tenants.

---

## 2. The information duty (Art. 13/14): when and how the Customer is told

### Settled

- **Art. 13(1)**: "Where personal data … are collected from the data subject,
  the controller shall, at the time when personal data are obtained, provide"
  the listed information. This includes identity and contact details,
  purposes, legal basis, recipients, retention, rights, and any automated
  decision-making [GDPR].
- **Art. 14(3)**: for data not obtained from the data subject, the information
  is due within a reasonable period, at most one month, and "(b) if the
  personal data are to be used for communication with the data subject, at the
  latest at the time of the first communication to that data subject" [GDPR].
- **Art. 12(1)**: information must be "concise, transparent, intelligible and
  easily accessible", in clear and plain language [GDPR].
- **Legal basis for replying to an enquiry**: Art. 6(1)(b), processing
  "necessary … in order to take steps at the request of the data subject prior
  to entering into a contract" [GDPR].

### Authority view

- WP29/EDPB transparency guidelines:
  - "Easily accessible" includes "linking them to it" or giving the
    information "in an interactive digital context through a chatbot interface"
    (para 11).
  - Art. 14(3)(b) can shorten the one-month limit to the first communication
    (para 27).
  - A layered approach works in any medium. The first layer should give the
    purposes, the controller's identity, the rights, and the processing "which
    could surprise them" (paras 36, 38) [WP260].
- DSK Kurzpapier Nr. 10: for third-party data, the information is due "spätestens
  zum Zeitpunkt der ersten Kontaktaufnahme". A reference to information
  available electronically is fine if it is "leicht auffindbar" (easy to find)
  [DSK-KP10].
- Meta's profile API fields: after a person messages the business, the app can
  fetch `name`, `username`, `profile_pic`, `follower_count`,
  `is_user_follow_business`, `is_business_follow_user` and `is_verified_user`.
  "User consent is required", and it is set by the person messaging first. The
  profile picture URL "expires after a few days" [META-PROFILE].

### Interpretation for Fotolio

- **The DM text** is collected from the data subject, so Art. 13 applies.
  **Profile fields that Fotolio fetches from Meta's API** (name, picture,
  follower count, follow relationship) are obtained from a third party, so
  Art. 14 applies. *Minimise:* the handle and the message are enough for an
  Enquiry. Fetching follower counts or follow relationships needs its own
  purpose, and we see none for an Enquiry.
- **Art. 13 timing cannot be met literally.** Instagram's DM composer shows
  nothing from the Studio before the first message. The same is true of an
  unsolicited email. The practical answer is the layered approach:
  1. **Before contact:** a link to the Studio's privacy notice in its
     Instagram profile (bio or links). Fotolio already hosts one per Studio at
     `/p/[subdomain]/datenschutz`.
  2. **First reply** (auto or human, sent through Fotolio): one or two lines
     naming the Studio as controller, saying the message is stored in Fotolio
     to handle the enquiry, and linking to the full notice. This meets
     Art. 14(3)(b) for the profile data and is the earliest practicable point
     for Art. 13.
  3. **Full notice** at the link.
- **Who owes it.** The Studio, as controller. Fotolio can make it the default:
  the template notice, the first-reply footer, a settings checklist when
  connecting Instagram.
- **Messages that are not enquiries** (compliments, friends, suppliers,
  collaboration offers) are not covered by Art. 6(1)(b). Storing them in
  Fotolio "next to an Enquiry" has no clear purpose, which runs against data
  minimisation (Art. 5(1)(c) [GDPR]). Import the DMs the Studio marks as
  enquiries, or that a classifier flags for the Studio to confirm. Do not
  mirror the whole inbox.
- **Special categories turn up in this business.**
  - Data that reveals health, sexual orientation or religion falls under
    Art. 9 even when it is only revealed *indirectly*, "following an
    intellectual operation involving deduction" [C-184/20 paras 123, 127].
    The prohibition applies "independent of whether … the information
    revealed … is correct and of whether the controller is acting with the
    aim of obtaining" it [C-252/21 para 69].
  - For a photographer that means DMs about a maternity or newborn shoot
    (pregnancy), a same-sex wedding, or a church ceremony.
  - This is not specific to Instagram; email and form enquiries carry it too.
  - Two consequences: (a) do not let an LLM derive and store labels like
    "same-sex wedding" or "pregnant"; (b) the privacy notice and the AVV
    should say that such data may come in and how it is handled.
    *(Which Art. 9(2) ground covers volunteered sensitive data in an enquiry is
    a question for counsel.)*

---

## 3. Does the existing AVV cover it, and what retention applies

### Settled

- An Art. 28 contract must set out "the subject-matter and duration …, the
  nature and purpose …, the type of personal data and categories of data
  subjects" (Art. 28(3)). Among the required terms [GDPR]:
  - processing "only on documented instructions" (a);
  - helping the controller answer data subject requests (e);
  - deleting or returning data "after the end of the provision of services"
    (g).
- A processor may engage a sub-processor only with the controller's "prior
  specific or general written authorisation" and must pass on the same
  obligations (Art. 28(2), (4)) [GDPR].
- Storage limitation: kept "no longer than is necessary" (Art. 5(1)(e)) [GDPR].
- **Meta's deletion triggers** [META-TERMS 3.d.i.2]:
  - "When retaining the Platform Data is no longer necessary for a legitimate
    business purpose";
  - "When you stop operating the product or service";
  - when Meta requests it;
  - "When a User requests their Platform Data be deleted".
- **Commercial and tax retention**:
  - Every *Kaufmann* keeps received "Handelsbriefe" for 6 years. Handelsbriefe
    are "nur Schriftstücke, die ein Handelsgeschäft betreffen" (§ 257(1)
    no. 2, (2), (4) HGB) [HGB-257].
  - § 147 AO: received and sent "Handels- oder Geschäftsbriefe", and other
    documents "soweit sie für die Besteuerung von Bedeutung sind", are kept for
    6 years from the end of the calendar year (§ 147(1) nos. 2, 3, 5, (3), (4)
    AO) [AO-147].

### What the repo has today

- **No AVV text exists.**
  [`apps/web/src/app/_landing/Faq.tsx`](../../apps/web/src/app/_landing/Faq.tsx)
  says "hosting location and the AVV are left out until the operator has
  settled them". Yet the Studio's public privacy page already claims "Fotolio
  als Auftragsverarbeiter gemäß Art. 28 DSGVO"
  ([`PhotographerLegalPage.tsx`](../../apps/web/src/components/legal/PhotographerLegalPage.tsx)).
  So there is no existing AVV to stretch. The AVV that still has to be written
  should include the Instagram processing from the start.
- The `leads` table already has `ig_message_id` and `ig_username`
  ([`Lead.java`](../../apps/api/src/main/java/com/photographplatform/api/lead/domain/Lead.java)),
  and `LeadEraser` deletes a subject's leads on erasure. There is no scheduled
  retention job for leads or inquiries.

### Interpretation: what the AVV needs for this feature

- **Data categories:** Instagram-scoped ID, username, display name; message text
  and attachments or shared-media URLs; timestamps; the Studio's own replies;
  possibly Art. 9 data volunteered in messages (see §2). Leave out the profile
  picture and follower data unless a purpose is named.
- **Data subjects:** anyone who DMs the Studio. That means prospective
  Customers, but also friends, suppliers and other photographers, so import
  scope matters (§2).
- **Operations:** receiving webhooks, storing, creating Enquiries, sending
  replies through Meta's Send API on the Studio's instruction, and
  classification or extraction if offered.
- **Sub-processors:** hosting and database as today; **any LLM provider** must
  be listed and authorised (Art. 28(2), (4)). Per the DSK, an external AI
  service used for one's own purposes is typically a processor that needs an
  Art. 28(3) contract. Prefer providers that do not train on inputs; otherwise
  a legal basis is needed for training [DSK-KI 1.9, 2]. For a US provider:
  - a Chapter V transfer basis is needed, e.g. the EU-US Data Privacy
    Framework adequacy decision [DPF];
  - its challenge is on appeal before the CJEU as C-703/25 P [DPF-APPEAL]
    (status at 2026-11 not checked).
  - Meta is **not** a sub-processor: it is the channel and its own controller.
- **Deletion:** when the Studio disconnects Instagram or ends its subscription
  (Art. 28(3)(g), [META-TERMS 3.d.i.2.b]), and on a Customer's erasure request
  (the existing `PersonalDataEraser` pattern).

### Interpretation: retention for DM content

- **No statute sets a retention period for enquiry DMs.** Storage limitation
  applies, and the Studio (controller) decides. Fotolio should ship a default
  that the Studio can change:
  - **Enquiry that became a booking:** the DM thread can count as business
    correspondence. It falls under the 6-year rule for a Studio that is a
    *Kaufmann* or keeps tax records, *if* the thread concerns the transaction
    (§ 257 HGB, § 147 AO). Many solo photographers are *Freiberufler*, not
    *Kaufleute*, so whether this applies depends on the Studio.
  - **Enquiry that went nowhere:** no retention duty found. Delete after a
    short, stated period, e.g. months rather than years. *(The exact number is
    a product decision.)*
  - **Non-enquiry DMs:** don't import them; if imported by mistake, delete.
- The current Studio notice says only that enquiries are deleted when no longer
  needed, "spätestens jedoch nach Ablauf etwaiger handels- und
  steuerrechtlicher Aufbewahrungsfristen". That wording fits only once a real
  deletion rule exists.

---

## 4. Does an automated reply need disclosure?

### 4.1 AI Act Art. 50 (if an LLM writes or classifies)

**Settled**

- Art. 50(1): "Providers shall ensure that AI systems intended to interact
  directly with natural persons are designed and developed in such a way that
  the natural persons concerned are informed that they are interacting with an
  AI system, unless this is obvious …" [AIA].
- Art. 50(2): providers of AI systems "generating synthetic … text content"
  must mark outputs "in a machine-readable format and detectable". This does
  not apply where the system performs "an assistive function for standard
  editing or do[es] not substantially alter the input data" [AIA].
- Art. 50(5): the information must be "clear and distinguishable … at the
  latest at the time of the first interaction or exposure" [AIA].
- Art. 50 applies from 2 August 2026 (Art. 113). Fines go up to €15 million or
  3 % of turnover, whichever is higher; for SMEs, whichever is lower
  (Art. 99(4)(g), (6)) [AIA].
- The Digital Omnibus on AI (Regulation (EU) 2026/1744, OJ 24 July 2026) gives
  only the Art. 50(2) **marking** duty a transition period. The period runs to
  2 December 2026 and covers only systems "placed on the market before
  2 August 2026" (new Art. 111(4)). It does not delay Art. 50(1) [OMNIBUS].

**Authority view** (Commission guidelines C(2026) 5054, 20 July 2026, non-binding) [AIA-GL]

- Art. 50(1) needs four elements: an AI system, intended to interact,
  directly, with natural persons. "Simple non-AI automated response mechanisms
  (e.g., traditional out-of-office emails, rule-based quick message answers)"
  are excluded (para 30(i)).
- Direct interaction "excludes … if customer service representatives use AI
  assistance tools to help them communicate". However, "the mere possibility
  for humans to intervene or review … should not be used to circumvent" the
  duty. Blended responses need disclosure "unless those AI outputs have been
  properly reviewed and sent by humans as the main interlocutors" (para
  30(iii)).
- "AI bots on social networks" are listed as in scope (examples after para 31).
  "AI chatbots embedded in online platforms or … helpdesks" do not meet the
  obviousness exception (examples after para 45).
- AI agents that manage correspondence "must … disclose both their artificial
  nature and the person on whose behalf they are acting" (para 31).
- Provider: a company offering an interactive or generative AI application
  "under its own name or trademark" to professional users, who may use it "by
  integrating the system into their existing processes", is the provider. The
  user acting under its authority is the deployer (paras 10–12).
- Outside Art. 50(2): short outputs such as "single words … UI labels … and
  other data labels", and machine-readable outputs such as JSON (para 68).
  Grammar correction, "minor stylistic polishing" and "AI-generated
  translations of text" count as standard editing (para 92 examples).

**Interpretation for Fotolio** (Fotolio = provider, Studio = deployer)

| Shape | Art. 50(1) disclosure | Art. 50(2) marking |
|---|---|---|
| No AI: keyword/template auto-reply | No, not an AI system | No |
| LLM classifies a DM / extracts date, type into fields | No, no direct interaction | No, labels and structured data are out of scope (para 68) |
| LLM polishes or translates what the photographer wrote | No, the human is the interlocutor | No, standard-editing exception |
| LLM drafts, photographer reviews and sends | Likely no, if review is real ("properly reviewed and sent by humans") | **Open.** Drafting is generation, not standard editing. How to mark plain text sent through Instagram's API is unclear. Ask counsel / check the Code of Practice |
| LLM replies automatically in the Studio's name | **Yes**, in the first reply: it is AI, acting for the Studio | **Yes** |

### 4.2 German social-bot labelling: § 18(3) MStV (applies with or without AI)

**Settled** (Medienstaatsvertrag, text in force from 1 December 2025) [MSTV-18]

- "Anbieter von Telemedien in sozialen Netzwerken" (providers of telemedia on
  social networks) must label content or messages ("Inhalte oder Mitteilungen")
  created automatically by a computer program. This applies if the account, by
  its outward appearance, is provided for use by natural persons.
- The label must be "gut lesbar" (clearly legible) and placed with or before
  the content. It says the message was created and sent automatically by a
  program controlling the account.
- "Erstellen" (creating) also covers sending "a pre-written content or a
  pre-programmed message" automatically. So a fixed template reply counts.
- Failing to label is an administrative offence (§ 115(1) sentence 2 no. 2),
  fine up to €500,000 (§ 115(2)), enforced by the competent
  Landesmedienanstalt (§ 115(3)) [MSTV-115].

**Interpretation**

- A solo photographer's account under their own name and face plainly "looks
  like" a natural person's account. A keyword bot or template auto-reply sent
  from it matches the wording.
- The text does not say whether "Mitteilungen" covers private 1:1 DMs. We found
  no case law or Landesmedienanstalt guidance on that point. **Label every
  automated DM** (e.g. "Automatische Antwort im Auftrag von …"); it costs
  nothing.
- Unlike the AI Act, this catches **non-AI** auto-replies. It is the main
  German-specific finding.

### 4.3 Meta's own messaging policy (contract, not law)

- "When required by applicable law, automated chat experiences must disclose
  that a person is interacting with an automated service" at the start of a
  thread, after a significant lapse of time, and when a chat moves from human
  to automated. Meta names "German market or German users" as needing "special
  attention" [META-POLICY].
- Apps using Instagram messaging must support escalation to a human agent. A
  bot can hand off via a fallback intent, a keyword or quick replies
  [META-HUMAN].
- Replies are possible only after the user messages first, within a 24-hour
  window (7 days with the Human Agent tag) [META-IGMSG].

### 4.4 UWG

**Settled**

- § 7(1) UWG bans unreasonable harassment, in particular advertising "obwohl
  erkennbar ist, dass der angesprochene Marktteilnehmer diese Werbung nicht
  wünscht" (even though it is evident that the person does not want it).
- § 7(2) no. 2 treats advertising by "elektronische Post" without "vorherige
  ausdrückliche Einwilligung" (prior express consent) as always unreasonable.
- § 7(3) has a narrow exception for existing customers [UWG-7].
- The ePrivacy Directive, which § 7(2) implements, defines "electronic mail" as
  "any text … message sent over a public communications network which can be
  stored … until it is collected by the recipient" (Art. 2(h)) [EPRIV].
- BGH VI ZR 134/15 (15 December 2015): an automatic confirmation email that
  carried advertising violated the recipient's general personality right, at
  least where sent after he had expressly objected [BGH-PM] [BGH].

**Interpretation**

- A reply that answers the Customer's own enquiry is not unsolicited
  advertising.
- Risky: appending promotions to the auto-reply (other packages, vouchers, "follow
  us"), and later marketing DMs. A DM likely counts as "electronic mail" in the
  Art. 2(h) sense. Keep automated replies strictly about the enquiry.

### 4.5 TDDDG

**Settled**

- § 25 TDDDG covers storing information in, or reading it from, the end user's
  *terminal equipment* [TDDDG-25].
- § 3 (telecommunications secrecy) binds providers of telecommunications
  services and the persons who help provide them [TDDDG-3].

**Interpretation**

- Fotolio receiving webhooks from Meta's servers does not touch the Customer's
  device, so § 25 is not triggered by the DM processing. It matters only for
  Fotolio's own web pages, such as the request-form link.
- Fotolio acts for the *recipient* (the Studio), not as part of Meta's
  messaging service. So § 3 likely does not bind it. Unsettled; we found no
  authority.
- Side finding: Fotolio's platform privacy text still cites "TTDSG"
  ([`legal-content.ts`](../../apps/web/src/lib/legal-content.ts)). The law's
  current name is TDDDG [TDDDG-25].

### 4.6 Automated decisions (GDPR Art. 22)

- **Authority view.** Decisions with legal effect must in principle be made
  by humans. A human's "lediglich formelle Beteiligung" (merely formal
  involvement) is not enough. The DSK's example: an AI that screens
  applications and sends interview invitations on its own breaches Art. 22(1)
  [DSK-KI 1.6].
- **Interpretation.** An acknowledgement or an availability answer is not a
  decision with legal or similarly significant effect. An automatic
  *rejection* is closer to one, e.g. "we don't shoot weddings under €X", or
  silently dropping LOW-scored Enquiries. Keep declines with the photographer.

---

## 5. What the DSK and German DPAs have said about business use of Facebook/Instagram

- **DSK resolution, 5 September 2018:**
  - Following *Wirtschaftsakademie*, a fan page run without an Art. 26
    agreement "ist … rechtswidrig" (is unlawful).
  - Operators, "unabhängig davon, ob es sich um öffentliche oder
    nicht-öffentliche Verantwortliche handelt" (public or private alike), must
    ensure and prove lawfulness.
  - The resolution lists questions operators must be able to answer, incl.
    who meets the Art. 13/14 duties [DSK-2018].
- **DSK resolution, 23 March 2022, and Kurzgutachten** (v1.1, updated
  November 2022):
  - The cookies set when a fan page is visited need § 25 TTDSG consent that
    is not obtained.
  - There is "keine wirksamen Rechtsgrundlagen" (no valid legal basis) for the
    jointly controlled processing.
  - The Art. 13 duties "nicht hinreichend erfüllt" (are not adequately met).
  - Meta's addendum is too vague for operators to meet their accountability
    duty.
  - DPAs would first press public bodies to deactivate their pages
    [DSK-2022] [DSK-GUT pp. 24–25, 28].
- **DSK FAQ on fan pages** (dated 22 June 2022; file "Stand 2022-11-21"):
  - Many findings "dürften auch auf andere Social-Media-Auftritte übertragbar
    sein" (are likely transferable to other social media), naming Instagram.
    Only Facebook fan pages have been clarified by a court (Q5).
  - The position applies to companies too. OVG Schleswig upheld a
    deactivation order against a non-public body (Q6).
  - "Übergangsfristen kennt die DSGVO nicht" (the GDPR has no transition
    periods) (Q4) [DSK-FAQ].
- **LfDI Baden-Württemberg, 30 March 2022:** public bodies that cannot prove
  compliance must stop using fan pages and move to alternatives [LFDI-BW].
- **Courts since then:**
  - VG Köln, 17 July 2025, annulled the BfDI's order against the Federal Press
    Office's Facebook page [BFDI-PM] [BFDI-APPEAL]. Press reports give the case
    number as 13 K 1419/23; we did not see it on a primary page.
  - The BfDI appealed to OVG Münster. It says "the respectively applicable
    conditions remain completely unclear", and that private use is unaffected
    [BFDI-APPEAL].
  - So the question is open in Germany.
- **On AI in customer communication:** the DSK's AI guidance (6 May 2024)
  covers processor contracts with AI vendors, training opt-out, transparency
  and Art. 22 [DSK-KI].
- **Not found:** any DSK or German DPA paper specifically on Instagram DMs,
  business messaging automation or third-party inbox tools. We searched the
  DSK site and DPA publications.

**Interpretation.** The DPA position concerns Insights and cookies from the
Studio merely having an Instagram presence. Fotolio's integration neither
creates nor cures that exposure. Fotolio should not market the feature as
making Instagram "DSGVO-konform", and the Studio notice template can say
plainly that Meta processes data as its own controller, linking Meta's policy.

---

## What is already covered in the repo

| Text | Covers | Missing for DMs |
|---|---|---|
| Studio notice, `/p/[subdomain]/datenschutz` ([`PhotographerLegalPage.tsx`](../../apps/web/src/components/legal/PhotographerLegalPage.tsx)) | Request form data (name, email, phone, date, type, budget, message); Art. 6(1)(b); Fotolio as processor; rights; vague retention | Instagram as a channel; handle and DM storage; Meta's role; automated replies / AI; concrete retention; possible Art. 9 data |
| Platform notice, `/datenschutz` ([`legal-content.ts`](../../apps/web/src/lib/legal-content.ts), marked draft) | Fotolio's own processing; processors Resend, R2, hosting, Redis, Stripe | Meta API connection (Studio tokens); any LLM provider; cites "TTDSG" |
| AGB Part A ([`legal-content.ts`](../../apps/web/src/lib/legal-content.ts)) | Service description, data protection by reference | Instagram feature, Studio's duty to label auto-replies and inform its contacts |
| AVV | Nothing, not written yet ([`Faq.tsx`](../../apps/web/src/app/_landing/Faq.tsx) comment) | Everything in §3 |

---

## What this means for the ticket

### Looks fine with ordinary notice and AVV work

- **Inbox import, human replies.** DMs arrive by webhook. Only the threads the
  Studio marks (or a classifier flags *for the Studio to confirm*) become an
  Enquiry with handle and message. The photographer replies herself.
  - Needs: the Studio notice update, an AVV with the Instagram data categories,
    a deletion default, and deletion on disconnect.
  - No AI Act or MStV issue.
- **LLM used only to classify or extract** (is this an enquiry? date, shoot
  type). Not Art. 50(1) and not Art. 50(2).
  - Needs: the LLM vendor as an authorised sub-processor, no-training terms, a
    transfer basis if outside the EU, and no sensitive-trait labels.
- **LLM that polishes or translates the photographer's own text.** Standard
  editing; no Art. 50 duty.

### Fine, but needs a visible label and contract work

- **Template or keyword auto-reply** (no AI). It needs:
  - a visible "automated" label in every automated message (§ 18(3) MStV,
    Meta's policy);
  - a privacy line and link in the first reply (Art. 13/14);
  - no promotional content (UWG § 7, BGH VI ZR 134/15);
  - a way to reach the human (Meta).
- **LLM drafts, photographer reviews and sends.** Probably outside Art. 50(1),
  but only if the review is real. Art. 50(2) marking of drafted text is an
  open point for counsel before building this.

### Looks risky

- **LLM auto-sends replies in the Studio's name.** This triggers:
  - an AI disclosure in the first message, including on whose behalf the
    reply is sent (Art. 50(1), (5); guidelines para 31);
  - machine-readable marking (Art. 50(2));
  - the MStV label;
  - Meta's disclosure rule.
  Wrong answers land in the photographer's brand voice, and auto-declines edge
  toward Art. 22.
- **Mirroring the whole inbox** (private chats, suppliers): no clear legal
  basis and against minimisation.
- **Using DM content for Fotolio's own purposes** (cross-tenant scoring,
  training, analytics): Fotolio becomes a controller (Art. 28(10)) and breaches
  Meta Platform Terms 5.b.ii.
- **Promotional or follow-up DMs** beyond answering the enquiry: UWG § 7
  exposure; Meta's 24-hour window limits them anyway.
- **Storing profile pictures, follower counts or LLM-derived traits**: no
  purpose for an Enquiry; Art. 9 exposure for inferred traits.

### Checklist for the privacy notice and AVV wording ("Not yet specified" on #173)

1. Studio notice: Instagram as a channel; what is stored (handle, message,
   replies); purpose and basis (Art. 6(1)(b) for enquiries); Fotolio as
   processor; Meta as its own controller with a link to its policy; automated
   replies and AI if used; retention defaults; rights.
2. First-reply footer: a label if automated, the Studio's name, and a link to
   the notice.
3. AVV: the §3 data categories, data subjects and operations; LLM
   sub-processor if any; deletion on disconnect, at contract end and on
   request; no use for Fotolio's own purposes; a statement that Fotolio acts
   as processor (in line with Meta's Tech Provider clause).
4. AGB Part A: the Studio is responsible for labelling and informing its
   contacts. Fotolio provides the defaults.

---

## Could not verify / open

- Whether Meta extends an Insights controller addendum to **Instagram**
  professional accounts. The addendum found names Facebook Pages and Page
  Insights only [META-ADD].
- Whether "Mitteilungen" in § 18(3) MStV covers private 1:1 DMs. No case law or
  Landesmedienanstalt guidance found.
- How Art. 50(2) marking would work for LLM-drafted text sent as a plain
  Instagram DM. Not addressed in the guidelines sections read.
- The Art. 9(2) ground for sensitive data volunteered in an enquiry.
- The current stage of the BfDI appeal (OVG Münster) and of the DPF appeal
  (C-703/25 P).
- The full reasoning of BGH VI ZR 134/15. We read the press release; the
  holding is tied to the prior objection.

---

## Sources

- [GDPR] Regulation (EU) 2016/679: https://eur-lex.europa.eu/eli/reg/2016/679/oj
- [AIA] Regulation (EU) 2024/1689 (AI Act), Arts. 3, 50, 99, 113: https://eur-lex.europa.eu/eli/reg/2024/1689/oj
- [OMNIBUS] Regulation (EU) 2026/1744 (Digital Omnibus on AI), amending Art. 50(7) and adding Art. 111(4): https://eur-lex.europa.eu/eli/reg/2026/1744/oj
- [AIA-GL] Commission Guidelines on the transparency obligations under Article 50 AI Act, C(2026) 5054, 20 July 2026: https://ai-act-service-desk.ec.europa.eu/sites/default/files/2026-07/guidelines_on_the_implementation_of_the_transparency_obligations_for_certain_ai_systems_under_article_50_of_the_ai_act_bzptwqhk0ikg1dtlddap41psfy_131215.pdf (landing page: https://digital-strategy.ec.europa.eu/en/library/guidelines-transparency-obligations-providers-and-deployers-ai-systems)
- [EPRIV] Directive 2002/58/EC, Art. 2(h), Art. 13: https://eur-lex.europa.eu/eli/dir/2002/58/oj
- [C-210/16] CJEU, *Wirtschaftsakademie Schleswig-Holstein*, 5 June 2018, ECLI:EU:C:2018:388: https://curia.europa.eu/juris/document/document.jsf?docid=202543&doclang=EN
- [C-40/17] CJEU, *Fashion ID*, 29 July 2019, ECLI:EU:C:2019:629: https://curia.europa.eu/juris/document/document.jsf?docid=216555&doclang=EN
- [C-184/20] CJEU, *OT v Vyriausioji tarnybinės etikos komisija*, 1 August 2022: https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62020CJ0184
- [C-252/21] CJEU, *Meta Platforms v Bundeskartellamt*, 4 July 2023: https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62021CJ0252
- [WP260] WP29 Guidelines on transparency (WP260 rev.01, endorsed by the EDPB): https://ec.europa.eu/newsroom/article29/redirection/document/51025
- [DPF] Commission Implementing Decision (EU) 2023/1795 (EU-US Data Privacy Framework): https://eur-lex.europa.eu/eli/dec_impl/2023/1795/oj
- [DPF-APPEAL] Appeal C-703/25 P, *Latombe v Commission*, OJ C/2025/6610: https://eur-lex.europa.eu/eli/C/2025/6610/oj
- [META-ADD] Meta, "Informationen zu Seiten-Insights" / Page Insights Controller Addendum: https://www.facebook.com/legal/terms/page_controller_addendum
- [META-TERMS] Meta Platform Terms (last updated 3 February 2026), §§ 3.d, 5, 10, 12: https://developers.facebook.com/terms/dfc_platform_terms/
- [META-POLICY] Meta, Messenger Platform and IG Messaging API policy: https://developers.facebook.com/documentation/business-messaging/messenger-platform/policy
- [META-HUMAN] Meta, Instagram Messaging, Human Agent Escalation: https://developers.facebook.com/documentation/business-messaging/instagram-messaging/features/human-agent-escalation
- [META-IGMSG] Meta, Instagram API with Instagram Login, Messaging API: https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/messaging-api
- [META-PROFILE] Meta, Instagram User Profile: https://developers.facebook.com/docs/messenger-platform/instagram/features/user-profile
- [DSK-2018] DSK, Beschluss zu Facebook Fanpages, 5 September 2018: https://www.datenschutzkonferenz-online.de/media/dskb/20180905_dskb_facebook_fanpages.pdf
- [DSK-2022] DSK, Beschluss zur Task Force Facebook-Fanpages, 23 March 2022: https://www.datenschutzkonferenz-online.de/media/dskb/DSK_Beschluss_Facebook_Fanpages.pdf
- [DSK-GUT] DSK Taskforce, Kurzgutachten Facebook-Fanpages, v1.1 (November 2022): https://www.datenschutzkonferenz-online.de/media/weitere_dokumente/Kurzgutachten_Facebook-Fanpages_V1_1_clean.pdf
- [DSK-FAQ] DSK, FAQ zu Facebook-Fanpages: https://www.datenschutzkonferenz-online.de/media/oh/20221121_oh_Fanpages_FAQ_Stand2022_11_21.pdf
- [DSK-KP10] DSK, Kurzpapier Nr. 10, Informationspflichten bei Dritt- und Direkterhebung: https://www.datenschutzkonferenz-online.de/media/kp/dsk_kpnr_10.pdf
- [DSK-KI] DSK, Orientierungshilfe Künstliche Intelligenz und Datenschutz, 6 May 2024: https://www.datenschutzkonferenz-online.de/media/oh/20240506_DSK_Orientierungshilfe_KI_und_Datenschutz.pdf
- [LFDI-BW] LfDI Baden-Württemberg, press release 30 March 2022: https://www.baden-wuerttemberg.datenschutz.de/wp-content/uploads/2022/04/20220330_LfDI_DSK_gewerbliche-Social-Media-Plattformen.pdf
- [BFDI-PM] BfDI, press release on the VG Köln fan page judgment, 22 July 2025: https://www.bfdi.bund.de/SharedDocs/Pressemitteilungen/EN/2025/11_Urteil-Fanpages.html
- [BFDI-APPEAL] BfDI, press release on the appeal, 22 August 2025: https://www.bfdi.bund.de/SharedDocs/Pressemitteilungen/EN/2025/12_Fanpage-appeals.html
- [MSTV-18] Medienstaatsvertrag § 18: https://www.gesetze-bayern.de/Content/Document/MStV-18
- [MSTV-115] Medienstaatsvertrag § 115: https://www.gesetze-bayern.de/Content/Document/MStV-115
- [UWG-7] § 7 UWG: https://www.gesetze-im-internet.de/uwg_2004/__7.html
- [TDDDG-25] § 25 TDDDG: https://www.gesetze-im-internet.de/ttdsg/__25.html
- [TDDDG-3] § 3 TDDDG: https://www.gesetze-im-internet.de/ttdsg/__3.html
- [BGH-PM] BGH press release 205/2015 (VI ZR 134/15): https://www.bundesgerichtshof.de/SharedDocs/Pressemitteilungen/DE/2015/2015205.html
- [BGH] BGH, judgment of 15 December 2015, VI ZR 134/15: https://juris.bundesgerichtshof.de/cgi-bin/rechtsprechung/document.py?Gericht=bgh&Art=pm&Datum=2015&nr=73609&linked=urt&Blank=1&file=dokument.pdf
- [HGB-257] § 257 HGB: https://www.gesetze-im-internet.de/hgb/__257.html
- [AO-147] § 147 AO: https://www.gesetze-im-internet.de/ao_1977/__147.html
