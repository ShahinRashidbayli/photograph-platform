# AI Act and GDPR duties for AI drafts, AI scoring and AI photo analysis

Research for issue #317 (Wayfinder map #310, AI assistant). Researched
2026-12-26.

> **Research, not legal advice.** This note collects what primary sources say
> and marks where we are interpreting them. The AVV, the privacy notice wording
> and any DPIA template need a lawyer before anything ships.

**Question.** Fotolio may offer three AI uses:

1. AI drafts a Customer message. The Studio reviews it and sends it.
2. AI scores or ranks a Customer's Enquiry.
3. AI analyses a Customer's photos: categories, similar shots, blur, possibly
   faces.

For each: what the AI Act asks of Fotolio and of the Studio, and what the GDPR
asks (roles, Art. 22, Art. 9, DPIA, AVV, privacy notice).

**What this note does not repeat.** The Instagram DM note for #176
([IG-NOTE]) already covers: why the Studio is controller and Fotolio processor,
the Art. 13/14 timing, the German social-bot label (§ 18(3) MStV), transfer
bases for a US AI vendor, retention, and Art. 50 for an LLM that answers a
Customer on its own. This note builds on those findings.

**How to read the labels.**

- **Settled**: the text of a regulation, or the holding of a CJEU judgment.
- **Authority view**: Commission guidelines, the Code of Practice, EDPB/WP29,
  DSK. They carry weight but do not bind courts. Drafts are marked as drafts.
- **Interpretation**: our reading for Fotolio. No authority has ruled on a
  photography CRM.

Sources are linked inline; the list at the end gives the full URLs.

---

## Short answers

### 1. AI drafts a Customer message that the Studio reviews and sends

- **AI Act roles.** Fotolio is the **provider**: it builds the feature on a
  vendor's model and offers it under its own name. The Studio is the
  **deployer**. The model vendor is a provider of a general-purpose AI model,
  and Fotolio is its "downstream provider" ([AIA] Art. 3(3), (4), (68);
  [GL50] paras 10–12).
- **Risk class.** Not prohibited, not high-risk. Only transparency (Art. 50)
  and AI literacy (Art. 4) apply.
- **Art. 50(1), telling a person they talk to an AI.** Not owed to the Customer
  while the photographer really reviews and sends the message. The guidelines
  exclude AI output "properly reviewed and sent by humans as the main
  interlocutors", but a review that is only possible on paper does not count
  ([GL50] para 30(iii)).
- **Art. 50(2), machine-readable marking.** Owed by Fotolio.
  - A draft the AI writes, or a rewrite that changes tone or style, is
    synthetic text. Spelling and grammar fixes and translations are not
    ([GL50] paras 59, 90–92).
  - The Code of Practice calls free-form text under 200 tokens "very short
    text" that need not be watermarked. Longer text needs an imperceptible
    watermark ([COP] Sub-measure 1.1.2 and glossary).
  - No grace period: the four-month transition covers only systems placed on
    the market before 2 August 2026 ([OMNIBUS], new Art. 111(4) AIA).
- **The Studio's own AI Act duty** is AI literacy only. The deployer labelling
  duty for text covers text "published with the purpose of informing the public
  on matters of public interest", not a message to one Customer ([AIA]
  Art. 50(4)).
- **GDPR.** Studio controller, Fotolio processor, AI vendor sub-processor. A
  draft is not an Art. 22 decision. Enquiries can carry Art. 9 data (pregnancy,
  religion); the AI must not turn them into stored labels. **DPIA**: the
  DSK's must-list names AI that "steers the interaction" with data subjects
  (no. 11, [DSK-MUSS]). Whether a reviewed draft falls under it is open, so
  Fotolio should ship a DPIA template.

### 2. AI scores or ranks an Enquiry

- **AI Act.** A score from an ML model or LLM is an AI system. Today's
  rule-based HIGH/MED/LOW score is not one: it follows rules written by people
  ([AIDEF] paras 40, 46). Annex III does not list Enquiry scoring (it lists
  credit scoring, life and health insurance pricing, recruitment) ([AIA] Annex
  III). No Art. 50 duty: the score is backend decision support, a ranking and a
  label ([GL50] examples after para 31, paras 65, 68). Only Art. 4 applies.
- **GDPR.**
  - The score is **profiling**, and the rule-based one already is ([GDPR]
    Art. 4(4)).
  - It stays outside **Art. 22** only while the photographer decides with real
    discretion. A score that declines, hides or prices an Enquiry on its own
    can itself be the decision ([C-634/21] para 50; [WP251] pp. 21–22;
    [DSK-KI] 1.6).
  - **DPIA is mandatory** for the Studio: the DSK's must-list names AI used to
    assess personal aspects of a data subject (no. 11, [DSK-MUSS]).
  - The Customer must be told, and the right to object must be shown "clearly
    and separately" by the first communication ([GDPR] Art. 21(1), (4)).
  - Scores must not disadvantage people by ethnic origin, for example through
    names or language ([AGG-19] § 19(2) with [AGG-2] § 2(1) no. 8).

### 3. AI analyses a Customer's photos

The answer depends on what the feature does.

| Feature | AI Act | GDPR |
|---|---|---|
| Blur, exposure, exact duplicates with classical algorithms | Not an AI system ([AIDEF] paras 40, 46) | Ordinary processing for the gallery |
| Scene categories, similar shots, best-shot ranking with an ML model | AI system, minimal risk. Labels and rankings are outside Art. 50(2) ([GL50] paras 65, 68) | No Art. 9 without face templates. The vision vendor is a sub-processor |
| Eyes closed, smiling | Not emotion recognition ([AIA] recital 18) | As above |
| "Emotional moments" read from faces | Emotion recognition: high-risk (Annex III 1(c)) from 2 December 2027, plus an Art. 50(3) notice ([AIA] Annex III; [OMNIBUS] Art. 113) | Moot: do not build |
| Age, gender or "child" read from faces | Biometric categorisation: the Studio must inform everyone exposed ([GL50] para 104). Not high-risk for age or gender ([HRGL] draft, section 3.1.3) | Not Art. 9 if nobody is uniquely identified ([EDPB-0319] para 80) |
| Religion, sexual orientation, ethnicity read from faces | **Prohibited** ([AIA] Art. 5(1)(g)) | Art. 9 |
| Grouping faces of the same person | Inside one gallery, unnamed: likely not remote biometric identification ([HRGL] draft). Naming people against stored faces across galleries: high-risk ([HRGL] draft) | **Art. 9 biometric data**, even without names ([EDPB-0319] para 82). Needs the explicit consent of every person whose face is processed, guests included ([EDPB-0319] examples 5, 6). DPIA mandatory ([DSK-MUSS] no. 1) |

**Bottom line for faces.** Face grouping and "find my photos by selfie" need
the explicit consent of every guest in a wedding gallery. A Studio cannot
collect that, so faces belong outside the first slice.

### For every use

- **AI literacy (Art. 4)** binds Fotolio and every Studio that uses an AI
  feature: "take measures to support the development of AI literacy". Since the
  2026 amendment it no longer requires "any specific level" ([OMNIBUS] Art. 4
  AIA as replaced).
- **AVV**: name each AI vendor as a sub-processor, flow the obligations down,
  forbid training on Studio data, and help with the DPIA ([GDPR] Art. 28(2)–(4);
  [EDPB-22]; [DSK-KI] 1.9).
- **Fotolio becomes a controller** if it uses Studio data (prompts, drafts,
  outcomes, photos) to train or tune anything across Studios ([GDPR]
  Art. 28(10)).

---

## 1. Dates: what applies when (as of 2026-12-26)

### Settled

| Date | What applies | Source |
|---|---|---|
| 2 Feb 2025 | Definitions, AI literacy (Art. 4), prohibited practices (Art. 5) | [AIA] Art. 113(a) |
| 2 Aug 2025 | Duties of general-purpose AI model providers (the AI vendor, not Fotolio) | [AIA] Art. 113(b) |
| 27 Jul 2026 | Digital Omnibus on AI in force. Art. 4 reworded | [OMNIBUS] Art. 4, Art. 1 |
| 2 Aug 2026 | General application: Art. 50 transparency | [AIA] Art. 113 |
| 2 Dec 2026 | End of the Art. 50(2) grace period, only for systems on the market before 2 Aug 2026. New bans on AI-generated non-consensual intimate images and child sexual abuse material (Art. 5(1)(ba), (bb)) | [OMNIBUS], Art. 111(4) and Art. 113(a) AIA as amended |
| 2 Dec 2027 | High-risk duties for Annex III systems (was 2 Aug 2026) | [OMNIBUS], Art. 113(c)(i) AIA as amended |
| 2 Aug 2028 | High-risk duties for Annex I product systems | [OMNIBUS], Art. 113(c)(ii) AIA as amended |

- **Fines.** Breaching Art. 50 can cost up to €15 million or 3% of turnover;
  for SMEs, whichever is lower ([AIA] Art. 99(4)(g), (6)). Art. 4 is not in
  the Art. 99(4) list.
- **GDPR is unchanged.** The separate Digital Omnibus that would amend the GDPR
  (procedure 2025/0360/COD) is listed as "Ongoing" ([EU-PROC]).
- **Germany.** The national AI Act law (KI-MIG) applies from 29 July 2026. The
  Bundesnetzagentur is the central market surveillance authority, contact
  point and complaints office ([BNETZA]). Data protection supervision of a
  Studio stays with the Land DPA ([BDSG-40] § 40(1)).

### Interpretation

- Fotolio's AI features ship after v1.0.0, on `release/1.1.0` or later (map
  #310). They reach the market after 2 August 2026, so **Art. 50 applies in
  full from day one**, with no grace period.
- If a face feature ever counted as high-risk, those duties would start on
  2 December 2027. Plan for that date, not 2026.

---

## 2. AI Act roles: provider, deployer, model vendor

### Settled

- **Provider**: whoever "develops an AI system … or that has an AI system …
  developed and places it on the market or puts the AI system into service
  under its own name or trademark" ([AIA] Art. 3(3)).
- **Deployer**: whoever uses an AI system "under its authority except where …
  used in the course of a personal non-professional activity" ([AIA]
  Art. 3(4)).
- **Downstream provider**: the provider of an AI system "which integrates an AI
  model, regardless of whether the AI model is provided by themselves … or
  provided by another entity" ([AIA] Art. 3(68)).
- **AI system**: a machine-based system that "infers, from the input it
  receives, how to generate outputs such as predictions, content,
  recommendations, or decisions" ([AIA] Art. 3(1)).

### Authority view

- A company offering an AI application "under its own name or trademark" to
  professional users, who use it "by integrating the system into their
  existing processes", is the provider. It owes Art. 50(1) and (2) "regardless
  of whether the AI system is provided for free or for payment" ([GL50] para
  11).
- The deployer's authority means "responsibility over the decision to deploy
  the system and over the manner of the actual use". It does not need
  technical control ([GL50] para 12). Staff acting for a deployer are not
  separate deployers ([GL50] para 14).
- Outside the definition: systems "based on the rules defined solely by
  natural persons", and basic data processing such as sorting or filtering by
  fixed criteria ([AIDEF] paras 40, 46).

### Interpretation for Fotolio

| | Fotolio | Studio | AI vendor |
|---|---|---|---|
| AI Act | Provider and downstream provider of each AI feature | Deployer | Provider of a general-purpose AI model (its own Chapter V duties) |
| GDPR | Processor | Controller | Sub-processor |

- The Studio is a deployer even as a one-person business: professional use is
  in scope; only "purely personal, non-professional" use is out ([GL50] para
  19).
- **The rule-based Enquiry score is not an AI system.**
  `InquiryRequestService.calculateScore` maps budget, shoot type and lead time
  to fixed points and applies fixed thresholds. Replacing it with a learned model or an LLM makes it one.
- **A Studio bringing its own AI key** (an open item on #310) would not change
  Fotolio's provider role: Fotolio still puts the feature into service under
  its own name. It would change the GDPR chain: the vendor would likely become
  the Studio's own processor under its own contract. *(Point for the
  foundation ticket #320.)*

---

## 3. Risk class: nothing in the three uses is high-risk or prohibited, unless it touches faces

### Settled

- **High-risk** means Annex I products or the Annex III list ([AIA] Art. 6(1),
  (2)). The Annex III entries closest to Fotolio:
  - 1(a) remote biometric identification;
  - 1(b) biometric categorisation by sensitive attributes;
  - 1(c) emotion recognition;
  - 4 employment;
  - 5(b) creditworthiness and credit scores;
  - 5(c) life and health insurance pricing ([AIA] Annex III).
- **Prohibited** practices that a photo or scoring feature could touch:
  - 5(1)(c) social scoring that leads to detrimental treatment "in social
    contexts that are unrelated to the contexts in which the data was
    originally generated", or treatment that is unjustified or
    disproportionate;
  - 5(1)(e) building facial recognition databases by "untargeted scraping";
  - 5(1)(f) emotion recognition at work or in education;
  - 5(1)(g) biometric categorisation that infers "race, political opinions,
    trade union membership, religious or philosophical beliefs, sex life or
    sexual orientation" ([AIA] Art. 5(1)).
- **Biometric definitions in the AI Act:**
  - *Biometric categorisation system*: assigns people to categories from
    biometric data, "unless it is ancillary to another commercial service and
    strictly necessary for objective technical reasons" ([AIA] Art. 3(40);
    recital 16).
  - *Remote biometric identification system*: identifies people "without their
    active involvement, typically at a distance through the comparison of a
    person's biometric data with the biometric data contained in a reference
    database" ([AIA] Art. 3(41)).
  - *Emotion recognition* excludes "the mere detection of readily apparent
    expressions … such as a frown or a smile, … unless they are used for
    identifying or inferring emotions" ([AIA] recital 18).

### Authority view

**Draft** Commission guidelines on high-risk classification, 19 May 2026
([HRGL]). They are for consultation; we found no final version.

- Biometric identification excludes systems "whose intended purpose is not to
  establish the identity of a natural person". Processing biometric data
  without the purpose of identifying people "do[es] not constitute biometric
  identification" (para 132).
- Outside 1(a): crime-scene analysis that clusters "faces, tattoos and
  birthmarks" where "persons are not matched against external databases, i.e.
  their identity is not established". In view of "the closed dataset" this is
  not yet high-risk (examples after para 144).
- Inside 1(a): "facial … recognition for media archives" used "to identify
  selected individuals … by comparing that content against a reference
  database … without the individuals' active involvement" (examples after
  para 144).
- Biometric categorisation by age or gender is not high-risk, because those
  are not Art. 9 attributes (examples after para 170). The Art. 50
  guidelines add that Art. 50(3) still applies to "any biometric
  categorisation systems (e.g. age or gender classification …)" ([GL50] para
  104).
- "The mere observation that a person is smiling is not emotional
  recognition" (examples after para 177).

### Interpretation for Fotolio

- **Drafts**: minimal risk. **Scoring**: minimal risk. Prioritising Enquiries
  inside the same Studio is the same context the data came from, so it is not
  the prohibited social scoring of Art. 5(1)(c).
- **Photos**: minimal risk for scene categories, similar shots, blur and
  best-shot picks. The red lines:
  - Never infer religion, sexual orientation or ethnicity from people in
    photos. Labels like "same-sex couple" or "religious ceremony guests"
    derived from faces or bodies would be a prohibited practice
    (Art. 5(1)(g)).
  - Never score emotions from faces ("most emotional moments"). That is
    high-risk from 2 December 2027 and needs an Art. 50(3) notice. "Eyes
    closed" and "smiling" are fine.
  - Grouping faces inside one gallery, unnamed, is closest to the closed-set
    crime-scene example, so it is likely not high-risk. Recognising named
    people across galleries ("this is Anna, find her everywhere") is closest
    to the media-archive example, which is high-risk.
  - Never pool face data across Studios or from the web (Art. 5(1)(e)).

---

## 4. Art. 50 per use

### Settled

- **50(1).** Providers of AI systems "intended to interact directly with
  natural persons" must design them so people are informed, "unless this is
  obvious" ([AIA] Art. 50(1)).
- **50(2).** Providers of systems "generating synthetic … text content" must
  mark outputs "in a machine-readable format and detectable". The exception is
  "an assistive function for standard editing", or not "substantially
  alter[ing] the input data … or the semantics thereof" ([AIA] Art. 50(2)).
- **50(3).** Deployers of emotion recognition or biometric categorisation
  systems must inform the people exposed ([AIA] Art. 50(3)).
- **50(4), second subparagraph.** Deployers must disclose AI text "published
  with the purpose of informing the public on matters of public interest"
  ([AIA] Art. 50(4)).
- **50(5).** Information must be "clear and distinguishable … at the latest at
  the time of the first interaction or exposure" ([AIA] Art. 50(5)).

### Authority view

**Art. 50 guidelines** (C(2026) 5054, 20 July 2026, non-binding) ([GL50]):

- Direct interaction "excludes … if customer service representatives use AI
  assistance tools to help them communicate". Disclosure is still needed for
  blended answers "unless those AI outputs have been properly reviewed and
  sent by humans as the main interlocutors" (para 30(iii)).
- Out of 50(1): "AI-enabled text and code auto-completion", recommender
  systems, and "backend decision-support systems where the user only sees the
  AI output" (examples after para 31).
- Obvious, so no 50(1) notice: e.g. "an internal employee-facing assistant for
  properly trained staff who is AI literate" (examples after para 45).
- Content "mixed with human-created material also qualifies as synthetic
  content" (para 59).
- Out of 50(2):
  - systems that "only select or rank existing content", and internal
    analysis that extracts and structures data without summarising it (para
    65);
  - "single words, image captions, alt-text, UI labels … and other data
    labels" (para 68).
- Standard editing (no marking): "grammar correction and spellchecking,
  linguistic and minor stylistic polishing …, AI-generated translations of
  text" (para 92).
- Needs marking: "AI-generated summaries of text; paraphrasing or rewriting
  text that changes style, structure and meaning" (para 92).
- Providers "may rely on the marking solution implemented by an upstream model
  provider". They remain responsible for compliance (para 74).
- Signing an adequate code of practice is a straightforward way to show
  compliance. Non-signatories must show "adequate means" of their own (paras
  145–148).

**Code of Practice on Transparency of AI-Generated Content** (final, 10 June
2026; the Commission and the AI Board have confirmed it adequate)
([COP-PAGE], [COP]):

- "Given that free-form text cannot transport metadata", a single layer, the
  imperceptible watermark, "is considered sufficient" for free-form text.
- Watermarks are required "with the exception of very short text. For
  free-form text longer than 200 tokens, watermarking still needs to be
  applied" (Sub-measure 1.1.2).
- "Very short text" means text shorter than 200 tokens for now (glossary).
- Logging AI outputs is an optional extra, "not considered sufficient" on its
  own (Sub-measure 1.1.3).

### Interpretation for Fotolio

| Use | 50(1) to the Customer | 50(1) to the photographer | 50(2) marking (Fotolio) | 50(3)/(4) (Studio) |
|---|---|---|---|---|
| Polish or translate the photographer's own text | No | Label it as AI anyway | No, standard editing | No |
| AI writes a draft; photographer reviews and sends | No, if the review is real | Label the feature ("KI-Entwurf"). It is likely obvious to the photographer, but labelling is cheap | **Yes**. Under the Code: no watermark below 200 tokens, a text watermark above | No: one Customer is not "the public" |
| Tone rewrite (friendly, formal) | No, if reviewed | As above | **Yes**: changes style | No |
| Enquiry score or ranking shown to the Studio | No | No: backend decision support | No: a ranking and a label | No |
| Photo categories, similar shots, blur | No | No | No: labels and selection | No, unless biometric categorisation or emotion recognition is used |
| AI sends replies on its own | **Yes**, see [IG-NOTE] | — | Yes | — |

**Practical consequences.**

- **Keep drafts short.** Most Customer messages are short; under the Code's
  threshold they need no watermark. Above it, Fotolio needs a vendor that
  watermarks text, or a third-party watermark. *(Input for vendor choice in
  #320.)*
- **Make the review real.** The draft must open in the editor and never send
  itself. A "send AI draft" button with no edit step risks the
  "properly reviewed" condition.
- **The review protects only 50(1).** It does not remove Fotolio's 50(2)
  marking duty: content "mixed with human-created material" still counts
  ([GL50] para 59).

---

## 5. AI literacy (Art. 4)

### Settled

- As replaced by the Digital Omnibus: providers and deployers "shall take
  measures to support the development of AI literacy of their staff and other
  persons dealing with the operation and use of AI systems on their behalf …
  This obligation does not require providers or deployers to guarantee any
  specific level of AI literacy of any individual" ([OMNIBUS], Art. 4(1) AIA as
  replaced).
- The Commission and Member States must support SMEs. The Commission publishes
  practical examples ([OMNIBUS], Art. 4(2) AIA as replaced).
- AI literacy means the skills and understanding needed "to make an informed
  deployment of AI systems, as well as to gain awareness about the
  opportunities and risks of AI" ([AIA] Art. 3(56)).
- Art. 4 has applied since 2 February 2025 ([AIA] Art. 113(a)). It is not in
  the fine list of Art. 99(4) ([AIA] Art. 99(4)).

### Authority view

- Literacy duties "also apply to both providers and deployers of AI systems
  within the scope of Article 50" ([GL50] para 25).
- The Bundesnetzagentur's KI-Service Desk gives SMEs guidance on building AI
  literacy ([BNETZA]).

### Interpretation for Fotolio

- **Fotolio** owes it for its own staff who build and run the features.
- **Each Studio** owes it for the owner and any staff who use AI features. A
  solo photographer is both.
- Fotolio can make the Studio's duty easy:
  - a short in-product explanation where each AI feature is switched on: what
    it does, what it gets wrong, and that the photographer checks every
    draft;
  - a help page. The DSK also asks controllers to train staff on whether and
    how to use AI tools, and to check AI results before using them
    ([DSK-KI] 2.7, 3.3).
- This is cheap and does not depend on the plan.

---

## 6. GDPR roles, sub-processors and the AVV

### Settled

- A processor needs the controller's "prior specific or general written
  authorisation" for a sub-processor. With a general authorisation it must
  announce changes, "thereby giving the controller the opportunity to object"
  ([GDPR] Art. 28(2)).
- The contract must set out "the nature and purpose of the processing, the type
  of personal data and categories of data subjects" ([GDPR] Art. 28(3)). Among
  the required terms:
  - processing "only on documented instructions" (a);
  - helping with data subject requests (e);
  - helping "with the obligations pursuant to Articles 32 to 36", which
    include the DPIA (f);
  - deleting or returning data at the end (g).
- Sub-processors get "the same data protection obligations" ([GDPR]
  Art. 28(4)).
- A processor that determines purposes and means becomes a controller for that
  processing ([GDPR] Art. 28(10)).

### Authority view

- **EDPB Opinion 22/2024** ([EDPB-22]):
  - Controllers should have the identity ("name, address, contact person") of
    all processors and sub-processors "readily available at all times". The
    processor should provide it proactively and keep it current.
  - The decision to engage a sub-processor "remains with the controller".
  - For high-risk processing the controller should check more closely.
- **DSK guidance on AI** (6 May 2024) ([DSK-KI]):
  - An external AI service used for the controller's own purposes is usually
    a processor under an Art. 28 contract (2.1).
  - Check whether inputs and outputs are used for training. Prefer services
    that do not, otherwise a legal basis is needed (1.9).
  - A controller that does not build the AI depends on the provider's
    information to meet Art. 12 ff. duties (1.8) and to run a DPIA (2.3).
- **EDPB Opinion 28/2024** on AI models ([EDPB-28]):
  - A controller deploying a model built by someone else should make "an
    appropriate assessment … to ascertain that the AI model was not developed
    by unlawfully processing personal data" (para 129).
  - The opinion also sets out the legitimate-interest test for developing
    models. That test would be Fotolio's own problem if it ever trained on
    Studio data.
- **DSK guidance on RAG** (October 2025) ([DSK-RAG]):
  - Storing reference documents as embeddings in a vector database needs a
    legal basis (3.6).
  - Entries there "sind direkt adressierbar und damit auch personenbezogene
    Daten gezielt löschbar" (are directly addressable, so personal data can be
    deleted one by one) (3.5).

### Interpretation for Fotolio

- **Roles stay as in [IG-NOTE].** The AI features are tools the Studio uses
  for its own Customers. The Studio is controller and Fotolio processor.
- **Each AI vendor is a sub-processor**, for the text model and for any vision
  model. Fotolio must list it, flow the Art. 28 terms down, and announce any
  new or changed vendor in advance.
- **A Studio may object to a new AI vendor.** The clean product answer: each
  AI feature is off until the Studio switches it on, and can be switched off
  again. Switching a feature on then doubles as the Studio's documented
  instruction (Art. 28(3)(a)).
- **Fotolio must not use Studio data for its own purposes.** That covers
  prompts, drafts, scores, outcomes (won or lost) and photos. Training,
  fine-tuning or cross-Studio "learning" would make Fotolio a controller with
  its own legal basis and information duties. Keep it out of the first slice;
  ADR-003 already treats cross-tenant data as a separate decision.
- **Model provenance.** Each Studio is expected to check that the model was
  not built unlawfully, and it can only do that with Fotolio's information.
  Fotolio should document its vendor assessment once and share it with every
  Studio, e.g. in the AVV annex.
- **If drafts reuse a Studio's past messages** (retrieval), the vector store
  holds personal data. It must be tenant-scoped and reached by the
  `PersonalDataEraser` for the Customer.

---

## 7. Art. 22: which uses could become an automated decision

### Settled

- People have the right "not to be subject to a decision based solely on
  automated processing, including profiling, which produces legal effects …
  or similarly significantly affects" them ([GDPR] Art. 22(1)). Recital 71
  gives "automatic refusal of an online credit application or e-recruiting
  practices without any human intervention" as examples ([GDPR] recital 71).
- *SCHUFA*: where a probability value "plays a determining role" in a third
  party's decision, "the establishment of that value must be qualified in
  itself as a decision" ([C-634/21] para 50).
- *Dun & Bradstreet*: where Art. 22 applies, the person may ask for an
  explanation of "the procedure and principles actually applied", so that
  they can see which of their data were used and how ([C-203/22] para 61).

### Authority view

- Human involvement must be "meaningful, rather than just a token gesture",
  by someone "who has the authority and competence to change the decision".
  Fabricated involvement does not count ([WP251] p. 21).
- "Only serious impactful effects" are covered. Examples include credit,
  health services, employment and education. "Prohibitively high prices"
  that "bar someone from certain goods or services" can qualify ([WP251]
  pp. 21–22).
- The DSK: "Eine lediglich formelle Beteiligung eines Menschen im
  Entscheidungsprozess ist nicht ausreichend" (merely formal human involvement
  is not enough). Time pressure and missing transparency must not lead to AI
  results being adopted unchecked ([DSK-KI] 1.6).

### Interpretation for Fotolio

- **Drafts**: no decision. An AI-sent decline would be different; see
  [IG-NOTE] §4.6.
- **Scoring**: this is the use where Art. 22 can bite. Not getting one
  photographer is rarely as serious as being refused credit. But a score that
  quietly drops LOW Enquiries, auto-declines them or sets a higher price comes
  close, and under *SCHUFA* the score itself can be the decision. Design
  rules:
  - the score only sorts and suggests; every decline is a person's action;
  - show the reasons next to the score ("budget under €500, date in 3
    weeks"), so the photographer can overrule it;
  - never hide an Enquiry because of its score, and never price from it.
- **Photos**: no decision about a person. Sorting shots or flagging blur
  shapes the Studio's product, not the Customer's rights.

---

## 8. Art. 9: when photo analysis becomes biometric data, and inferred sensitive traits

### Settled

- *Biometric data* means data "resulting from specific technical processing …
  which allow or confirm the unique identification of that natural person,
  such as facial images" ([GDPR] Art. 4(14)).
- Art. 9(1) prohibits processing "biometric data for the purpose of uniquely
  identifying a natural person", unless an Art. 9(2) exception applies
  ([GDPR] Art. 9(1), (2)).
- "The processing of photographs should not systematically be considered to be
  processing of special categories of personal data as they are covered by the
  definition of biometric data only when processed through a specific
  technical means allowing the unique identification or authentication of a
  natural person" ([GDPR] recital 51).
- Data that *reveals* sensitive traits indirectly is Art. 9 data, whether or
  not the inference is correct ([C-184/20] paras 123, 127; [C-252/21] para
  69; both summarised in [IG-NOTE] §2).

### Authority view

- **EDPB Guidelines 3/2019** ([EDPB-0319]):
  - Three criteria: data about physical characteristics, "resulting from a
    specific technical processing", used "for the purpose of uniquely
    identifying a natural person" (paras 75–76).
  - "When the purpose of the processing is for example to distinguish one
    category of people from another but not to uniquely identify anyone the
    processing does not fall under Article 9" (para 80).
  - Art. 9 applies where templates are stored to "detect a data subject
    re-entering the area", even without a name. That "would constitute a
    biometric identification method" (para 82).
  - A system that creates templates of people "who have not consented …, even
    if their template is deleted within the shortest possible period" is
    unlawful (example 5). A hotel's VIP recognition is unlawful "unless all
    other guests monitored … have consented" (example 6).
- **DSK position paper on biometric analysis** (2019) ([DSK-BIO]):
  - Art. 9 applies when automated biometric recognition is used to identify
    people (6.2.1).
  - Templates are biometric data (6.1.4).
  - Consent under Art. 9(2)(a) must refer explicitly to the biometric data and
    its sensitivity: "Eine konkludente Einwilligung ist somit nicht möglich"
    (implied consent is not possible) (6.2.2.1).

### Interpretation for Fotolio

- **Blur, exposure, scene categories, similar shots** (by image content, not
  faces): photos, but not biometric data in the Art. 9 sense. Ordinary
  processing for the gallery's purpose.
- **Face detection** only to count people or check eyes are open, with no
  template kept and no matching: close to EDPB para 80, so not Art. 9.
- **Face grouping** ("all photos of this person") recognises the same person
  across photos. That is EDPB para 82's re-detection, so it is Art. 9 even
  with no names attached.
  - The only realistic basis is explicit consent, Art. 9(2)(a).
  - Every face in the gallery is templated, guests and children included.
    EDPB examples 5 and 6 make that unlawful without everyone's consent.
  - **"Find my photos by selfie"** has the same problem: the searcher
    consents, but the other guests' faces are still templated to find the
    match.
- **Labels that reveal sensitive traits** are Art. 9 data even when inferred:
  "pregnant", "same-sex wedding", "church wedding" attached to a person. The
  AI Act's Art. 5(1)(g) ban adds to this when the inference comes from faces
  or bodies. Keep categories about the shot (ceremony, rings, first dance,
  details), not about the people.
- **Drafts and scoring**: the same inference rule applies. Do not let the
  model derive and store sensitive labels from an Enquiry's text, and do not
  feed such traits into a score.

---

## 9. DPIA: which uses need one, and who writes it

### Settled

- The controller runs a DPIA where processing, "in particular using new
  technologies", is "likely to result in a high risk" ([GDPR] Art. 35(1)).
  Art. 35(3) lists three cases:
  - (a) systematic evaluation with decisions that have legal or similar
    effects;
  - (b) "large scale" special-category data;
  - (c) monitoring public areas.
- National authorities publish must-lists ([GDPR] Art. 35(4)).
- "The processing of personal data should not be considered to be on a large
  scale if the processing concerns personal data from patients or clients by
  an individual physician, other health care professional or lawyer" ([GDPR]
  recital 91).
- One DPIA can cover "a common application or processing environment across an
  industry sector" ([GDPR] recital 92).
- The processor must assist with Arts. 32–36 ([GDPR] Art. 28(3)(f)).

### Authority view

- **DSK must-list, non-public sector** (v1.1, 17 October 2018) ([DSK-MUSS]):
  - **No. 1**: biometric data for unique identification plus at least one
    WP248 criterion, such as "innovative use or applying new technological …
    solutions".
  - **No. 11**: "Einsatz von künstlicher Intelligenz zur Verarbeitung
    personenbezogener Daten zur Steuerung der Interaktion mit den Betroffenen
    oder zur Bewertung persönlicher Aspekte der betroffenen Person" (AI used
    to steer the interaction with data subjects, or to assess their personal
    aspects). Examples: "Kundensupport mittels künstlicher Intelligenz", a
    call centre analysing callers' mood, a system that talks to customers.
  - The list is "nicht abschließend" (not exhaustive).
- **WP248** ([WP248] pp. 9–11):
  - Nine criteria, among them evaluation or scoring (1), sensitive or highly
    personal data (4) and innovative use of new technology (8).
  - "In most cases, a data controller can consider that a processing meeting
    two criteria would require a DPIA".
- **DSK**: with AI applications a DPIA "wird dies vielfach der Fall sein" (will
  often be required). The controller depends on the provider's information to
  run it ([DSK-KI] 2.3).

### Interpretation for Fotolio

| Use | DSK must-list | WP248 criteria met | Our reading |
|---|---|---|---|
| AI drafts | No. 11 "Steuerung der Interaktion"? Its examples are direct customer-facing AI; a draft a human sends is at the edge | Innovative technology; sometimes sensitive data in the Enquiry | **Open; treat as required** |
| AI scoring | **No. 11 "Bewertung persönlicher Aspekte"** fits directly | Scoring + innovative technology | **Required** |
| Scene categories, similar shots, blur | — | Innovative technology only | Likely not required; record the assessment |
| Face grouping or face search | **No. 1** | Biometric + innovative technology | **Required** |
| Emotion or attribute inference | — | Innovative technology; possibly sensitive data | Do not build |

- Recital 91 means a solo photographer's processing is not "large scale".
  But the must-list items have no size threshold, so recital 91 does not
  rescue AI scoring.
- **Who writes it.** Legally each Studio, as controller. In practice no solo
  photographer will write a DPIA for an AI model they cannot see. Recital 92
  and Art. 28(3)(f) support **one DPIA template per AI feature, prepared by
  Fotolio**. It would describe the system, the vendor, the data flow, the
  risks and the measures, and each Studio adopts it. This also gives the
  Studio the "information on the functioning" the DSK says it needs.

---

## 10. What the AVV must say for AI features

The AVV is still unwritten ([IG-NOTE] §3). For the AI features it needs, in our
reading:

1. **Per feature, the subject, nature and purpose**: drafting Customer
   messages, ranking Enquiries, analysing gallery photos ([GDPR] Art. 28(3)).
2. **Data types**:
   - Enquiry text and fields, Customer messages and their history;
   - photos;
   - possibly Art. 9 data that Customers volunteer.
3. **Data subjects**: Customers, and everyone in a gallery (guests, children),
   not only the Customer.
4. **AI vendors as sub-processors**:
   - name, address and processing location, kept current ([EDPB-22]);
   - general written authorisation, advance notice of changes and a right to
     object ([GDPR] Art. 28(2));
   - transfer basis if outside the EEA ([IG-NOTE] §3).
5. **Flow-down terms**: the same obligations bind the vendor; no training on
   Studio data; inputs and outputs kept only as long as needed ([GDPR]
   Art. 28(4); [DSK-KI] 1.9).
6. **No use for Fotolio's own purposes**, AI training included ([GDPR]
   Art. 28(10)).
7. **Instructions**: an AI feature runs only after the Studio switches it on
   ([GDPR] Art. 28(3)(a)).
8. **Assistance**:
   - the DPIA template per feature;
   - the logic of the score in plain words;
   - the vendor and model provenance assessment ([GDPR] Art. 28(3)(f);
     [EDPB-28] para 129).
9. **Data subject rights and deletion**: AI outputs, embeddings and logs are
   found and erased with the rest of the Customer's data, and at contract end
   ([GDPR] Art. 28(3)(e), (g); [DSK-RAG] 3.5).
10. **No biometric processing**, unless a later face feature comes with its
    own consent flow and contract terms.

---

## 11. What the Studio's privacy notice must say

This is the Studio's notice at `/p/[subdomain]/datenschutz`
([`PhotographerLegalPage.tsx`](../../apps/web/src/components/legal/PhotographerLegalPage.tsx)).
Today it mentions neither AI nor the Enquiry score.

### Settled

- Art. 13(1) requires: purposes and legal basis (c); "recipients or categories
  of recipients" (e); third-country transfers (f) ([GDPR]).
- The notice must state the existence of Art. 22 decisions "and, at least in
  those cases, meaningful information about the logic involved" ([GDPR]
  Art. 13(2)(f)).
- The right to object to processing based on Art. 6(1)(f), "including
  profiling", must be "explicitly brought to the attention of the data subject
  and … presented clearly and separately from any other information", at the
  latest at the first communication ([GDPR] Art. 21(1), (4)).
- Art. 50(3) information can be added to the data protection notice ([GL50]
  para 110).

### Authority view

- If profiling falls short of Art. 22, "it is nevertheless good practice" to
  tell people about it, its logic and its consequences ([WP251] p. 25).

### Interpretation: what to add

1. **AI-assisted replies**: replies may be drafted with AI and are checked by
   the Studio before sending. Name the AI vendor as a recipient, and the
   transfer basis if any.
2. **Enquiry prioritisation**:
   - Enquiries are ranked to decide which to answer first. This already
     happens with the rule-based score.
   - What it looks at (budget, shoot type, date), and that a person always
     decides.
   - Legal basis, in our reading Art. 6(1)(f), since ranking is not
     "necessary" for the pre-contract step.
   - The right to object, set apart from the rest of the text.
   - This gap exists **today**, before any AI.
3. **Photo analysis**: what is analysed (sharpness, duplicates, scene
   categories), that no face recognition takes place, and the vendor.
4. **Fotolio's own platform notice**
   ([`legal-content.ts`](../../apps/web/src/lib/legal-content.ts)): add the AI
   vendor as a processor, for the Studio users whose own text goes into
   prompts.

Fotolio can ship all of this as optional template blocks that appear when the
Studio switches a feature on.

---

## 12. What this means for #319 ("Which AI feature does a Studio get first?")

Ranked by legal cost, in our reading:

1. **Cheapest**:
   - polishing or translating the photographer's own text (no Art. 50
     marking, no DPIA trigger);
   - photo blur, exposure and duplicate detection with classical algorithms
     (no AI Act at all, and no AI vendor if it runs in Fotolio's own
     infrastructure).
2. **Cheap**: scene categories, similar shots, best-shot picks with a vision
   model.
   - No Art. 50, no Art. 9 without faces, DPIA likely not required.
   - Needs a vision sub-processor. Image volume and cost are #320's question.
3. **Moderate: AI drafts that the photographer reviews.**
   - Art. 50(2) marking for drafts of 200 tokens or more.
   - A DPIA template.
   - An AI vendor in the AVV and the notice.
   - Tone rewrites need marking too; translations do not.
4. **Higher: AI scoring.**
   - Mandatory DPIA for every Studio.
   - The Art. 21(4) notice.
   - Bias testing (AGG § 19(2); [DSK-KI] 3.4).
   - Art. 22 design rules.
   - The rule-based score already carries all of the GDPR duties. AI adds
     little extra benefit for a Studio with 10–40 Enquiries a month.
5. **Avoid in the first slice**:
   - face grouping, face search or naming people;
   - emotion detection;
   - age, gender or other attributes read from faces.

**The plan doesn't change any duty.** None of these duties depend on Starter,
Pro or Studio. Gate by cost and value, not by compliance.

---

## Could not verify / open

- **DSK must-list no. 11 and reviewed drafts.** Whether "Steuerung der
  Interaktion" covers an AI draft that a person reviews and sends. No DSK text
  found.
- **Marking text in practice.** Which AI vendors offer text watermarking that
  meets the Code. How detection would work for an email. How many tokens
  typical Customer messages actually have. (Vendor choice is #320.)
- **High-risk guidelines.** Only the May 2026 draft exists; the face-related
  examples may change.
- **The GDPR Digital Omnibus** (2025/0360/COD) is still in negotiation. Changes
  to Art. 9 or Art. 22 could alter sections 7 and 8. We did not read the
  Council or Parliament texts.
- **Who enforces Art. 50 in Germany** for a SaaS like Fotolio. The
  Bundesnetzagentur press release names it central authority; we did not read
  the KI-MIG text itself.
- **The Commission's opinion** that the Code of Practice is adequate. We relied
  on the Commission's policy page and did not read the opinion.
- **The BfDI's LLM consultation report** ([BFDI-KONS]), announced but not found
  published. It concerns models and training. The BfDI does not supervise
  private Studios ([BDSG-40] § 40(1)).
- **The Art. 5(1)(c) social-scoring reading** for Enquiry scoring is ours. We
  did not re-read the Commission's guidelines on prohibited practices for it.
- **Whether a church wedding category** attached to a gallery, not a person,
  reveals religion in the *C-184/20* sense.

---

## Sources

- [AIA] Regulation (EU) 2024/1689 (AI Act): Arts. 3, 4, 5, 6, 25, 50, 99, 113,
  Annex III, recitals 14–18, 53, 132–133: https://eur-lex.europa.eu/eli/reg/2024/1689/oj
- [OMNIBUS] Regulation (EU) 2026/1744 (Digital Omnibus on AI), OJ 24 July 2026:
  replaces Art. 4, inserts Art. 4a, amends Arts. 50(7), 111, 113:
  https://eur-lex.europa.eu/eli/reg/2026/1744/oj
- [GDPR] Regulation (EU) 2016/679: Arts. 4, 9, 13, 21, 22, 28, 35, recitals 51,
  71, 91, 92: https://eur-lex.europa.eu/eli/reg/2016/679/oj
- [EU-PROC] EUR-Lex, procedure 2025/0360/COD (Digital Omnibus, GDPR part),
  status "Ongoing": https://eur-lex.europa.eu/procedure/EN/2025_360
- [GL50] Commission Guidelines on the transparency obligations under Art. 50
  AI Act, C(2026) 5054, 20 July 2026:
  https://ai-act-service-desk.ec.europa.eu/sites/default/files/2026-07/guidelines_on_the_implementation_of_the_transparency_obligations_for_certain_ai_systems_under_article_50_of_the_ai_act_bzptwqhk0ikg1dtlddap41psfy_131215.pdf
- [COP] Code of Practice on Transparency of AI-Generated Content (final, 10 June
  2026): https://ec.europa.eu/newsroom/dae/redirection/document/129555
- [COP-PAGE] Commission policy page on the Code (publication date, adequacy):
  https://digital-strategy.ec.europa.eu/en/policies/code-practice-ai-generated-content
- [HRGL] **Draft** Commission guidelines on the classification of high-risk AI
  systems, Annex III part (19 May 2026):
  https://ec.europa.eu/newsroom/dae/redirection/document/128561 (landing page:
  https://digital-strategy.ec.europa.eu/en/library/draft-commission-guidelines-classification-high-risk-ai-systems)
- [AIDEF] Commission Guidelines on the definition of an AI system, C(2025) 5053:
  https://ec.europa.eu/newsroom/dae/redirection/document/112455
- [EDPB-28] EDPB Opinion 28/2024 on AI models (17 December 2024):
  https://www.edpb.europa.eu/system/files/2024-12/edpb_opinion_202428_ai-models_en.pdf
- [EDPB-22] EDPB Opinion 22/2024 on processors and sub-processors (7 October
  2024):
  https://www.edpb.europa.eu/system/files/2024-10/edpb_opinion_202422_relianceonprocessors-sub-processors_en.pdf
- [EDPB-0319] EDPB Guidelines 3/2019 on processing of personal data through
  video devices, v2.0, section 5:
  https://www.edpb.europa.eu/sites/default/files/files/file1/edpb_guidelines_201903_video_devices_en_0.pdf
- [WP248] WP29 Guidelines on DPIA, WP248 rev.01 (endorsed by the EDPB):
  https://ec.europa.eu/newsroom/article29/redirection/document/47711
- [WP251] WP29 Guidelines on automated decision-making and profiling, WP251
  rev.01 (endorsed by the EDPB):
  https://ec.europa.eu/newsroom/article29/redirection/document/49826
- [C-634/21] CJEU, *SCHUFA Holding (Scoring)*, 7 December 2023:
  https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62021CJ0634
- [C-203/22] CJEU, *Dun & Bradstreet Austria*, 27 February 2025:
  https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62022CJ0203
- [C-184/20] CJEU, *OT v Vyriausioji tarnybinės etikos komisija*, 1 August 2022:
  https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62020CJ0184
- [C-252/21] CJEU, *Meta Platforms v Bundeskartellamt*, 4 July 2023:
  https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62021CJ0252
- [DSK-MUSS] DSK, Liste der Verarbeitungstätigkeiten, für die eine DSFA
  durchzuführen ist (non-public sector), v1.1, 17 October 2018:
  https://www.datenschutzkonferenz-online.de/media/ah/20181017_ah_DSK_DSFA_Muss-Liste_Version_1.1_Deutsch.pdf
- [DSK-KI] DSK, Orientierungshilfe Künstliche Intelligenz und Datenschutz,
  6 May 2024:
  https://www.datenschutzkonferenz-online.de/media/oh/20240506_DSK_Orientierungshilfe_KI_und_Datenschutz.pdf
- [DSK-RAG] DSK, Orientierungshilfe zu datenschutzrechtlichen Besonderheiten
  generativer KI-Systeme mit RAG-Methode, v1.0, October 2025 (copy hosted by
  the Berlin DPA):
  https://www.datenschutz-berlin.de/fileadmin/user_upload/pdf/publikationen/DSK/orientierungshilfen/2025-DSK-OH_RAG.pdf
- [DSK-BIO] DSK, Positionspapier zur biometrischen Analyse, v1.0, 3 April 2019:
  https://www.datenschutzkonferenz-online.de/media/oh/20190405_oh_positionspapier_biometrie.pdf
- [BNETZA] Bundesnetzagentur, press release on its role under the AI Act
  (KI-MIG), 29 July 2026:
  https://www.bundesnetzagentur.de/SharedDocs/Pressemitteilungen/DE/2026/20260729_KI_VO.html
- [BFDI-KONS] BfDI, consultation on personal data in AI models (2025):
  https://www.bfdi.bund.de/EN/BfDI/Konsultationsverfahren/KI-Modelle-pbD/KI-Modelle-pbD_node.html
- [BDSG-40] § 40 BDSG: https://www.gesetze-im-internet.de/bdsg_2018/__40.html
- [AGG-19] § 19 AGG: https://www.gesetze-im-internet.de/agg/__19.html
- [AGG-2] § 2 AGG: https://www.gesetze-im-internet.de/agg/__2.html
- [IG-NOTE] Fotolio research note for #176, "GDPR and German law when Fotolio
  processes a Studio's Instagram DMs" (2026-11-30):
  https://github.com/ShahinRashidbayli/photograph-platform/blob/research/instagram-dm-gdpr/docs/research/instagram-dm-gdpr.md

[AIA]: https://eur-lex.europa.eu/eli/reg/2024/1689/oj
[OMNIBUS]: https://eur-lex.europa.eu/eli/reg/2026/1744/oj
[GDPR]: https://eur-lex.europa.eu/eli/reg/2016/679/oj
[EU-PROC]: https://eur-lex.europa.eu/procedure/EN/2025_360
[GL50]: https://ai-act-service-desk.ec.europa.eu/sites/default/files/2026-07/guidelines_on_the_implementation_of_the_transparency_obligations_for_certain_ai_systems_under_article_50_of_the_ai_act_bzptwqhk0ikg1dtlddap41psfy_131215.pdf
[COP]: https://ec.europa.eu/newsroom/dae/redirection/document/129555
[COP-PAGE]: https://digital-strategy.ec.europa.eu/en/policies/code-practice-ai-generated-content
[HRGL]: https://ec.europa.eu/newsroom/dae/redirection/document/128561
[AIDEF]: https://ec.europa.eu/newsroom/dae/redirection/document/112455
[EDPB-28]: https://www.edpb.europa.eu/system/files/2024-12/edpb_opinion_202428_ai-models_en.pdf
[EDPB-22]: https://www.edpb.europa.eu/system/files/2024-10/edpb_opinion_202422_relianceonprocessors-sub-processors_en.pdf
[EDPB-0319]: https://www.edpb.europa.eu/sites/default/files/files/file1/edpb_guidelines_201903_video_devices_en_0.pdf
[WP248]: https://ec.europa.eu/newsroom/article29/redirection/document/47711
[WP251]: https://ec.europa.eu/newsroom/article29/redirection/document/49826
[C-634/21]: https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62021CJ0634
[C-203/22]: https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62022CJ0203
[C-184/20]: https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62020CJ0184
[C-252/21]: https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62021CJ0252
[DSK-MUSS]: https://www.datenschutzkonferenz-online.de/media/ah/20181017_ah_DSK_DSFA_Muss-Liste_Version_1.1_Deutsch.pdf
[DSK-KI]: https://www.datenschutzkonferenz-online.de/media/oh/20240506_DSK_Orientierungshilfe_KI_und_Datenschutz.pdf
[DSK-RAG]: https://www.datenschutz-berlin.de/fileadmin/user_upload/pdf/publikationen/DSK/orientierungshilfen/2025-DSK-OH_RAG.pdf
[DSK-BIO]: https://www.datenschutzkonferenz-online.de/media/oh/20190405_oh_positionspapier_biometrie.pdf
[BNETZA]: https://www.bundesnetzagentur.de/SharedDocs/Pressemitteilungen/DE/2026/20260729_KI_VO.html
[BFDI-KONS]: https://www.bfdi.bund.de/EN/BfDI/Konsultationsverfahren/KI-Modelle-pbD/KI-Modelle-pbD_node.html
[BDSG-40]: https://www.gesetze-im-internet.de/bdsg_2018/__40.html
[AGG-19]: https://www.gesetze-im-internet.de/agg/__19.html
[AGG-2]: https://www.gesetze-im-internet.de/agg/__2.html
[IG-NOTE]: https://github.com/ShahinRashidbayli/photograph-platform/blob/research/instagram-dm-gdpr/docs/research/instagram-dm-gdpr.md
