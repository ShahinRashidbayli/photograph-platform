# Which AI providers can process a Studio's Customer data under GDPR, and at what cost?

Research for [#316](https://github.com/ShahinRashidbayli/photograph-platform/issues/316),
a research ticket of the map [#310 "AI assistant"](https://github.com/ShahinRashidbayli/photograph-platform/issues/310).
Researched **2026-12-26**.

> **Research, not legal advice.** This note collects what providers' own docs,
> contracts and price lists say, and marks where it interprets them. The legal
> conclusions (transfer basis, AVV wording, whether a route is "GDPR-compliant")
> need a lawyer before anything ships.

**Question.** Which AI providers could Fotolio use for text (drafting Customer
messages, summarising Enquiries, reading a Studio's figures) and for images
(tagging, grouping and judging gallery photos)? Per provider: where the data is
processed, the data processing agreement (AVV) and its sub-processors, whether
inputs are retained or used for training, the transfer basis for a US provider,
and the price of three typical tasks.

**Sources.** Primary only: provider docs, DPAs, sub-processor lists, price
pages and price APIs, the official Data Privacy Framework (DPF) list, EU law.
Links in square brackets resolve to the list at the end. Provider pages change
often: re-check a source before acting on it.

**Prices** are in USD as the providers publish them, per million tokens (MTok),
input / output, standard tier, short context, read on 2026-12-26.

---

## Short answer

1. **Every provider except Anthropic's own API offers EU-only processing.**
   - Anthropic direct runs inference in the US or "global", and stores data in
     the US only [ANT-DR].
   - Claude is available with EU-only processing through **AWS Bedrock** (EU
     geographic inference profile) and **Google Vertex** (`eu` multi-region)
     [AWS-CARD-HAIKU55] [G-DR].
   - OpenAI offers EU processing directly (data residency, by approval) and
     through **Azure** (EU Data Zone) [OAI-DR] [AZ-PRIV].
   - **Google Gemini** on Vertex `eu` keeps processing in EU member states
     [G-DR]. **Mistral** is an EU company with EEA infrastructure for its API
     [M-SUB].
2. **No provider trains on API data by default, with one exception to check.**
   Anthropic, OpenAI, AWS, Google and Azure all say so in their terms or docs.
   Mistral's terms make training depend on a per-product default and an opt-out
   toggle, so it must be switched off explicitly [M-TOS] [M-HELP-OPTOUT].
3. **Default retention is 0 to 30 days, and the top models are the exception.**
   - Claude Haiku and Sonnet on Bedrock and Vertex are not on either cloud's
     list of models retained for abuse monitoring [AWS-ABUSE] [G-ZDR].
   - Anthropic direct, OpenAI and Mistral keep inputs and outputs up to 30 days
     by default; zero data retention needs an application [ANT-RET-COMM]
     [OAI-DATA] [M-PRIV].
   - Frontier models (Claude Opus 5.6 and Fable, Google's "Frontier" Gemini
     models) are retained up to 30 days for abuse review, on every route that
     offers them [ANT-RET-API] [AWS-RETENTION] [G-ZDR] [G-ABUSE].
4. **Transfer basis.** AWS (Amazon.com, Inc.), Google LLC and Microsoft are
   active DPF participants. Anthropic and OpenAI are not on the DPF list at all;
   their DPAs rely on the SCCs [DPF-LIST] [ANT-DPA] [OAI-DPA].
5. **Cost is small.** A busy Studio (40 drafted Customer messages, 40 Enquiry
   summaries, 4 galleries of 500 photos a month) costs about **$0.32 to $0.34 a
   month** on a small model (Claude Haiku 5.5, gpt-6-luna) on any EU route,
   about **$0.60** with a mid-size model for drafts only, and **$2 to $7** with
   a mid-size model for everything. Photo tagging is about 90% of the
   small-model bill.

---

## Comparison

"EU processing" means the provider documents that inference runs inside the
EU/EEA for that route. Small and mid models are the cheapest model and a
mid-size model the route offers with EU processing.

| Route | EU processing for Customer data | Default retention of prompts and outputs | Training on API data | Transfer basis (US parent) | Small model, $/MTok in / out | Mid model, $/MTok in / out | Busy Studio / month, small model |
|---|---|---|---|---|---|---|---|
| **Anthropic direct** | **No.** Inference `us` or `global`; storage `us` only [ANT-DR] | Deleted within 30 days; flagged content up to 2 years [ANT-RET-COMM] | No [ANT-TERMS] | Not on DPF list; SCCs in DPA [DPF-LIST] [ANT-DPA] | Haiku 5.5: 0.10 / 0.50 (global) [ANT-PRICE] | Sonnet 5.6: 2 / 10 (global) | $0.30 (global, no EU option) |
| **Claude on AWS Bedrock, EU profile** | Yes for Haiku 5.5 and Sonnet 5.5; **Sonnet 5.6 is global-only in EU regions** [AWS-CARD-HAIKU55] [AWS-CARD-SONNET56] | None for Haiku/Sonnet; up to 30 days for Fable and Opus 5.6 [AWS-ABUSE] | No; Anthropic gets no access [AWS-FAQ] [AWS-DATAPROT] | AWS on DPF; SCCs in AWS Service Terms [DPF-AMAZON] [AWS-GDPR] | Haiku 5.5: 0.11 / 0.55 [AWS-PRICELIST] | Sonnet 5.5: 2.20 / 11 | $0.33 |
| **Claude on Google Vertex, `eu`** | Yes; EU member states only, not UK or CH [G-DR] [G-LOC] | None for Haiku/Sonnet; up to 30 days for Opus 5.6, Fable, Mythos [G-ZDR] | No [G-ZDR] | Google on DPF; CDPA [DPF-GOOGLE] [G-CDPA] | Haiku 5.5: 0.11 / 0.55 [G-PARTNER-PRICE] | Sonnet 5.6: 2.20 / 11 | $0.33 |
| **OpenAI direct, EU data residency** | Yes, for approved organisations; region "Europe (EEA + Switzerland)" [OAI-DR] | Abuse logs up to 30 days; Responses API state 30 days unless `store=false` [OAI-DATA] | No (since 1 March 2023) [OAI-DATA] | Not on DPF list; SCCs in DPA [DPF-LIST] [OAI-DPA] | gpt-6-luna: 0.11 / 0.55 (0.10 / 0.50 + 10% uplift) [OAI-PRICE] [OAI-DR] | gpt-6.1-terra: 1.10 / 5.50 | $0.32 |
| **Azure OpenAI, EU Data Zone** | Yes; any EU member state [AZ-PRIV] | Flagged content may be stored for human review; period open (not confirmed) [AZ-ABUSE] | No; not available to OpenAI [AZ-PRIV] | Microsoft on DPF; Microsoft DPA, EU Data Boundary [DPF-MS] [MS-EUDB] | gpt-6-luna: 0.12 / 0.60 [AZ-PRICES] | gpt-6.1-terra: 1.20 / 6.00 | $0.34 |
| **Google Gemini on Vertex, `eu`** | Yes; EU member states only [G-DR] [G-LOC] | Cache up to 24 h (can be turned off); flagged prompts up to 90 days [G-ZDR] [G-ABUSE] | No [G-ZDR] | Google on DPF; CDPA [DPF-GOOGLE] [G-CDPA] | Gemini 3.5 Flash-Lite: 0.33 / 2.75 [G-PRICE] | Gemini 3.8 Flash: 1.65 / 8.25 from 2027-01-01 | $1.29 |
| **Mistral** (French company) | Yes for chat inference: Microsoft (SE, NO), Mistral Compute (FR), CoreWeave (EEA) [M-SUB] | Up to 30 days for abuse monitoring [M-PRIV] | **Depends on an opt-out toggle** [M-TOS] [M-HELP-OPTOUT] | EU provider; SCCs for any transfer out [M-DPA] | Mistral 5 Flash: 0.21 / 0.60 [M-PRICE] | Mistral Large 4: 0.70 / 2.10 | $0.56 |

---

## What three typical tasks cost

### Assumptions

| Task | Input | Output |
|---|---|---|
| Drafted Customer message | 1,500 tokens (system prompt, Studio's tone, Enquiry or booking context) | 400 tokens |
| Enquiry summary | 2,000 tokens (form fields, a few messages, instructions) | 250 tokens |
| Tagging one photo | Image downscaled by Fotolio to 1024 × 683 px (a 3:2 photo, 1024 px long edge), plus 150 text tokens of instructions | 60 tokens (tags as JSON) |
| Tagging a gallery | 500 photos, one request per photo | |
| Busy Studio, per month | 40 drafts + 40 summaries + 4 galleries (2,000 photos) | |

Image tokens per photo, from each provider's own rule:

| Provider | Rule | 1024 × 683 photo |
|---|---|---|
| Claude | ⌈w/28⌉ × ⌈h/28⌉ visual tokens [ANT-VISION] | 37 × 25 = **925** |
| OpenAI | ⌈w/32⌉ × ⌈h/32⌉ patches × 1.2 [OAI-VISION] | 32 × 22 × 1.2 = **845** (open (not confirmed): assumes gpt-6-luna uses the 1.2 multiplier of the listed GPT-6/5.x models; it is not in the table) |
| Gemini 3+ | Fixed per image: 1,120 by default, 560 medium, 280 low [G-IMG] | **1,120** (default) |
| Mistral | (w × h) / 784 for Mistral Large 3, Small 3.2, Medium 3, Ministral 3 [M-VISION] | **892** (open (not confirmed): assumes Mistral 5 models use the same rule; they are not in the table) |

The estimates count no reasoning tokens. Reasoning is billed as output: on
Claude "you pay for all thinking as output tokens" [ANT-THINK], and Google
prices "text output (response and reasoning)" together [G-PRICE]. For these
short tasks, run with thinking off or at low effort; a model that reasons at
length can cost several times these figures.

### Results (USD)

| Route and model | One draft | One summary | One 500-photo gallery | Busy Studio / month |
|---|---|---|---|---|
| Anthropic direct, Claude Haiku 5.5 (global, no EU) | 0.00035 | 0.00032 | 0.069 | **0.30** |
| Anthropic direct, Claude Sonnet 5.6 (global, no EU) | 0.0070 | 0.0065 | 1.38 | 6.04 |
| Bedrock EU or Vertex `eu`, Claude Haiku 5.5 | 0.00039 | 0.00036 | 0.076 | **0.33** |
| Bedrock EU, Claude Sonnet 5.5 / Vertex `eu`, Claude Sonnet 5.6 | 0.0077 | 0.0072 | 1.51 | 6.64 |
| OpenAI EU residency, gpt-6-luna | 0.00039 | 0.00036 | 0.071 | **0.32** |
| OpenAI EU residency, gpt-6.1-terra | 0.0039 | 0.0036 | 0.71 | 3.15 |
| Azure EU Data Zone, gpt-6-luna | 0.00042 | 0.00039 | 0.078 | **0.34** |
| Azure EU Data Zone, gpt-6.1-terra | 0.0042 | 0.0039 | 0.78 | 3.43 |
| Vertex `eu`, Gemini 3.5 Flash-Lite | 0.0016 | 0.0014 | 0.29 (0.15 at low image resolution) | 1.29 |
| Vertex `eu`, Gemini 3.8 Flash (2027 price) | 0.0058 | 0.0054 | 1.30 | 5.63 |
| Mistral, Mistral 5 Flash | 0.00056 | 0.00057 | 0.13 | **0.56** |
| Mistral, Mistral Large 4 | 0.0019 | 0.0019 | 0.43 | 1.86 |
| **Mixed, Vertex `eu`:** Sonnet 5.6 drafts, Haiku 5.5 summaries and tagging | 0.0077 | 0.00036 | 0.076 | **0.62** |

What the numbers say:

- Text tasks cost fractions of a cent. A busy Studio's 80 text tasks cost
  about 3 cents a month on a small model, and about 60 cents on a mid model.
- Gallery tagging dominates: 2,000 photos are about 90% of a small-model bill.
  A per-plan AI limit is mostly a limit on photos, not on text.
- Tagging is not urgent, so a batch API halves it where the EU route offers
  one: Vertex `eu` lists Claude Haiku 5.5 batch at 0.055 / 0.275
  [G-PARTNER-PRICE]; OpenAI supports Batch with EU residency for gpt-6-luna
  [OAI-DR]; Mistral batch is 50% off [M-PRICE-FAQ].
- Between EU routes for the same model, prices differ by 10 to 20%. The choice
  between providers should rest on terms and quality, not price.

---

## Details per provider

### Anthropic direct (Claude API)

- **Where.** Inference runs in `"global"` (any geography, the default) or
  `"us"`, set per request with `inference_geo`. "Only `"us"` and `"global"` are
  available." Workspace geo, which controls data at rest and endpoint
  processing such as image transcoding, is `"us"` only [ANT-DR]. There is no
  EU option.
- **Price.** US-only inference costs 1.1× [ANT-DR]. Claude Haiku 5.5 $0.10 /
  $0.50 (prompts up to 100,000 tokens), Claude Sonnet 5.6 $2 / $10, Claude Opus
  5.6 $4 / $20; Batch API 50% off [ANT-PRICE].
- **Retention.** "We automatically delete inputs and outputs on our backend
  within 30 days of receipt or generation"; content flagged by trust and safety
  systems is kept up to 2 years [ANT-RET-COMM] [ANT-RET-API]. Zero data
  retention is enabled per organisation by the account team [ANT-RET-API].
  "Covered Models" (Claude Fable 5.x, Mythos 5.x, Opus 5.6) require 30-day
  retention [ANT-RET-API].
- **Training.** "Anthropic may not train models on Customer Content from
  Services" [ANT-TERMS].
- **Contract.** Customers in the EEA contract with Anthropic Ireland, Limited
  [ANT-TERMS]. The DPA (effective 24 February 2025) is part of the Commercial
  Terms: "Customer is the controller and Anthropic is Customer's processor". It
  incorporates SCC Module Two and Module Three, gives transfer impact
  assessment information on request, allows objection to a new sub-processor
  within 15 days, and deletes Customer Data within 30 days of termination
  [ANT-DPA].
- **Sub-processors.** Cloud infrastructure from Google Cloud, AWS and Microsoft
  Azure, each "Worldwide"; Cloudflare for routing [ANT-SUB].
- **DPF.** No Anthropic record, active or inactive, on the DPF list [DPF-LIST].

### Claude on AWS Bedrock (EU)

- **Where.** Bedrock offers global endpoints and regional endpoints; "regional
  endpoints carry a 10 percent pricing premium" [ANT-BEDROCK]. Geographic
  cross-region inference "keeps data processing within specified geographic
  boundaries"; data stored for abuse detection is stored in the destination
  region [AWS-GEO-CRIS].
- **Which models.** Claude Haiku 5.5 and Claude Sonnet 5.5 have an EU
  geographic profile (`eu.anthropic.…`) from all EU regions. From Frankfurt it
  routes to Frankfurt, Stockholm, Milan, Spain, Ireland and Paris
  [AWS-CARD-HAIKU55] [AWS-CARD-SONNET55]. **Claude Sonnet 5.6 has no EU
  profile:** in every European region it is "Global" only [AWS-CARD-SONNET56],
  and the price list for Frankfurt and Ireland carries only global prices for
  it [AWS-PRICELIST]. AWS advises calling `GetInferenceProfile` from each
  source region to verify destinations [AWS-PROFILES].
- **Price** (AWS Price List, published 2026-12-22, eu-central-1): Claude Haiku
  5.5 $0.11 / $0.55 (global $0.10 / $0.50); Claude Sonnet 5.5 $2.20 / $11
  [AWS-PRICELIST].
- **Retention.** Model providers "don't have any access" to Bedrock's
  deployment accounts, logs, prompts or completions [AWS-DATAPROT]. Bedrock
  retains all traffic for up to 30 days only for Claude Fable 5.x, Claude Opus
  5.6 and the Cyber Verification Program [AWS-ABUSE]; those models also require
  the `aws_review` retention mode. Models whose allowed modes include `none`
  are not persisted [AWS-RETENTION].
- **Training.** "Your content is not used to improve the base models and is not
  shared with any model providers" [AWS-FAQ].
- **Contract and transfer.** The AWS Service Terms include the 2021 SCCs, and
  the AWS DPA applies them automatically [AWS-GDPR]. Amazon.com, Inc. is an
  active DPF participant, with Amazon Web Services, Inc. as a covered entity
  [DPF-AMAZON].

### Claude on Google Vertex (`eu` multi-region)

- **Where.** Claude Haiku 5.5, Sonnet 5.5, Sonnet 5.6 and Opus 5.6 are
  available on the `eu` multi-region [G-LOC]. With a multi-region endpoint "ML
  processing stays within that specific geographical region", and `eu`
  "strictly covers data residency within EU member states", excluding the UK
  and Switzerland [G-DR]. Single-region endpoints serve only Claude Sonnet 4.6
  and earlier; multi-region endpoints cost 10% more than global [ANT-VERTEX].
- **Price** (`eu` tab): Claude Haiku 5.5 $0.11 / $0.55, batch $0.055 / $0.275;
  Claude Sonnet 5.6 $2.20 / $11 [G-PARTNER-PRICE].
- **Retention.** Claude Opus (other than 5.6), Sonnet and Haiku without the
  Cyber Verification Program "aren't subject to 30-day abuse-monitoring
  logging". Claude Opus 5.6, Fable and Mythos are "Advanced AI": prompts and
  responses are logged for up to 30 days [G-ZDR]. Claude Opus 5.6 also needs
  "data sharing" turned on, which "gives Anthropic access to your prompts to
  this model and its responses" [ANT-VERTEX].
- **Training.** Google "won't use your data to train or fine-tune any AI/ML
  models without your prior permission or instruction" [G-ZDR].
- **Contract and transfer.** Google Cloud Data Processing Addendum: "Google is
  a processor". New sub-processors are announced at least 30 days ahead, and
  data is deleted within 180 days of the end of the term. Transfers rely on the
  SCCs or an "Alternative Transfer Solution" [G-CDPA]. Google LLC is an active
  DPF participant [DPF-GOOGLE].

### OpenAI direct (EU data residency)

- **Where.** "Eligible organizations can enable data residency when creating a
  project"; eligibility goes through sales. The Europe region ("EEA +
  Switzerland", `eu.api.openai.com`) supports both storage and processing.
  Image support in these regions "requires additional approval". gpt-6-luna,
  gpt-6.1-terra and others support EU residency with Standard, Flex and Batch
  processing [OAI-DR].
- **Price.** gpt-6-luna $0.10 / $0.50, gpt-6.1-terra $1 / $5, gpt-6.2-sol $2 /
  $10; Batch half [OAI-PRICE]. "Data residency endpoints are charged a 10%
  uplift for models released on or after March 5, 2026" [OAI-DR]. This note
  assumes the uplift applies to the GPT-6 models: open (not confirmed).
- **Retention.** Abuse monitoring logs, which may contain prompts and
  responses, are "retained for up to 30 days". Zero Data Retention or Modified
  Abuse Monitoring need prior approval. The Responses API keeps application
  state for 30 days unless `store` is false [OAI-DATA].
- **Training.** "Data sent to the OpenAI API is not used to train or improve
  OpenAI models (unless you explicitly opt in)" [OAI-DATA].
- **Contract.** EEA customers sign the DPA with OpenAI Ireland Ltd. OpenAI
  "acts as a Data Processor"; transfers rely on SCCs; a new sub-processor can
  be objected to within 30 days [OAI-DPA].
- **Sub-processors** for the API: Microsoft, CoreWeave, Oracle, Google Cloud
  (each with EU and non-EU locations), AWS (US), Cerebras (US, Canada);
  Snowflake, Fivetran and Cinder (US; not with Zero Data Retention); TaskUs and
  Accenture for moderation and support [OAI-SUB].
- **DPF.** No OpenAI record on the DPF list [DPF-LIST].

### Azure OpenAI (EU Data Zone)

- **Where.** "If you create a DataZone deployment in a Foundry resource located
  in a European Union Member Nation, prompts and responses may be processed in
  that or any other European Union Member Nation." Data at rest, including the
  abuse monitoring store, stays in the customer's geography [AZ-PRIV]
  [AZ-DEPLOY].
- **Price** (Azure Retail Prices API, Sweden Central): gpt-6-luna Data Zone
  $0.12 / $0.60 against Global $0.10 / $0.50; gpt-6.1-terra Data Zone $1.20 /
  $6.00 [AZ-PRICES]. Data Zone is a 20% premium here.
- **Retention.** Flagged prompts and completions can be reviewed by humans;
  "for Models sold by Azure deployed in the European Economic Area, the
  authorized Microsoft employees are located in the European Economic Area".
  Modified Abuse Monitoring (no storage, no human review) needs an
  application [AZ-ABUSE]. It "will no longer be available" for models first
  made available on or after 15 January 2027 [AZ-PRIV].
- **Training.** Prompts and outputs "are NOT available to OpenAI" and "are NOT
  used to train any generative AI foundation models" [AZ-PRIV].
- **Contract and transfer.** The service is subject to Microsoft's DPA
  [AZ-PRIV]; Azure regional services in an EU region fall under the EU Data
  Boundary [MS-EUDB]. Microsoft Corporation is an active DPF participant
  [DPF-MS].

### Google Gemini on Vertex (`eu` multi-region)

- **Where.** Gemini 3.8 Flash, Gemini 3.5 Flash-Lite and Gemini 3.1 Flash-Lite
  are available on `eu` [G-LOC], with ML processing in EU member states [G-DR].
- **Price** (non-global): Gemini 3.5 Flash-Lite $0.33 / $2.75; Gemini 3.1
  Flash-Lite $0.275 / $1.65; Gemini 3.8 Flash $0.825 / $4.125 until 31 December
  2026, then $1.65 / $8.25 [G-PRICE]. Images cost 1,120 tokens by default, 560
  or 280 at lower resolution [G-IMG].
- **Retention.** Gemini caches Customer Data in memory and on disk for up to 24
  hours by default; the on-disk cache stays inside the chosen multi-region.
  Caching can be turned off per project. Grounding with Google Search stores
  data and cannot be turned off [G-ZDR]. For Gemini models outside "Frontier"
  and "Advanced AI", prompts are logged only when classifiers flag them, for up
  to 90 days in the chosen region; customers on a Google Cloud Master Agreement
  are exempt. Frontier models (Gemini Helium, Neon, Carbon) are logged for up
  to 30 days [G-ABUSE].
- **Training, contract, transfer.** As for Claude on Vertex: no training
  without permission [G-ZDR]; CDPA [G-CDPA]; Google LLC on DPF [DPF-GOOGLE].

### Mistral

- **Where.** Sub-processors for "Studio / API": Microsoft (Sweden, Norway),
  Mistral Compute (France), CoreWeave (EEA). Google LLC serves the US API
  endpoint. US sub-processors appear for side features: Brave (web search),
  Black Forest Labs (image generation), Stripe (billing), Twilio (phone
  verification) [M-SUB]. Mistral's pages state no single "API data stays in the
  EU" commitment; the list above is the evidence.
- **Price.** Mistral 5 Nano $0.105 / $0.30, Mistral 5 Flash $0.21 / $0.60,
  Mistral Large 4 $0.70 / $2.10 (also in euros) [M-PRICE]; batch 50% off
  [M-PRICE-FAQ]. Mistral also resells third-party models (DeepSeek, GLM)
  [M-PRICE]; their terms were not researched.
- **Retention.** "We keep your Input and Output for the period necessary to
  generate the Output and then for thirty (30) rolling days to monitor abuse
  (unless zero data retention is activated)" [M-PRIV]. Zero data retention is
  available on pay-as-you-go for stateless endpoints such as chat completions,
  not for batch, files or agents [M-ZDR].
- **Training.** The terms allow training when a customer "ha[s] not opted-out
  of training on a Mistral AI Product set to opt-in by default", on feedback,
  and on Labs or Preview models [M-TOS]. For Studio and the API, the opt-out is
  an "Anonymous improvement data" toggle in the Admin panel [M-HELP-OPTOUT];
  the help centre says pay-as-you-go customers "have the right to opt out at
  any time" [M-HELP-TRAIN]. The pay-as-you-go default is open (not
  confirmed), so treat it as on until switched off.
- **Contract.** DPA effective 27 July 2026: SCCs for transfers to a country
  without adequacy; objection to a new sub-processor within 10 days; data no
  longer accessible 30 days after termination [M-DPA].

---

## What this means for Fotolio (interpretation)

These points read the facts above for Fotolio's case. They are not legal
advice.

1. **Roles.** The Studio is the controller of its Customers' data and Fotolio
   its processor, as #176 found for Instagram DMs. The AI provider is then
   Fotolio's sub-processor (GDPR Art. 28(2) and 28(4) [GDPR]). The AVV still
   to be written must name it.
2. **Claude means Bedrock or Vertex, not the Anthropic API.** The Anthropic API
   has no EU processing or storage [ANT-DR]. On Bedrock, check the model:
   Sonnet 5.6 is global-only in Europe today [AWS-CARD-SONNET56].
3. **Stay on Haiku- and Sonnet-class models for Customer data.** The frontier
   models (Claude Opus 5.6 and Fable, Google's Frontier Gemini models) carry
   mandatory 30-day retention, human review, or data sharing with Anthropic
   [ANT-RET-API] [AWS-RETENTION] [G-ZDR] [ANT-VERTEX] [G-ABUSE]. The three
   tasks here do not need them.
4. **Transfer basis differs by contract partner.** An EU-processing route
   through AWS, Google or Microsoft has a DPF-certified US parent and SCCs in
   its terms [DPF-AMAZON] [DPF-GOOGLE] [DPF-MS] [EU-DPF]. Anthropic and OpenAI
   direct rely on SCCs alone [ANT-DPA] [OAI-DPA]; SCC Clause 14 then requires
   an assessment of the destination country's laws [EU-SCC]. Whether EU-only
   processing by a US-owned provider avoids a "transfer" altogether is a
   question for a lawyer.
5. **Cost does not drive the plan question.** On a small model a busy Studio
   costs about $0.33 a month, under 1% of the Studio plan's €79. Even a
   mid-size model for everything stays under $7. The cost that grows is
   photos: a per-plan limit should count images.
6. **Turn off what retains data.** Request zero data retention where offered;
   on Mistral switch off training; on Vertex turn off caching if the AVV
   promises no storage; avoid grounding with web search for Customer data
   [G-ZDR] [M-HELP-OPTOUT] [M-ZDR].

---

## Open (not confirmed)

- **Azure abuse-monitoring retention period.** The current Microsoft pages
  describe storage for human review but state no number of days [AZ-ABUSE]
  [AZ-PRIV].
- **gpt-6-luna image token rule.** It is not in OpenAI's sizing table; the
  estimate assumes the 1.2× multiplier of the listed GPT-6/5.x models
  [OAI-VISION]. Whether OpenAI's 10% residency uplift applies to gpt-6-luna
  depends on its release date, which we did not find [OAI-DR].
- **Mistral 5 image token rule** and **Mistral's pay-as-you-go training
  default**, see above [M-VISION] [M-HELP-TRAIN].
- **Claude Haiku 5.5 batch price on Bedrock in EU regions.** The Frankfurt
  price list carries no batch entry for it [AWS-PRICELIST].
- **Anthropic's sub-processor regions.** The list says "Worldwide" for all
  three clouds and gives no regions [ANT-SUB].
- **Quality.** This note compares terms and prices only. Whether a small model
  writes German Customer messages well enough, or tags wedding photos usefully,
  needs a test with real (fake) data.

---

## Sources

All read on 2026-12-26.

**Anthropic**

- [ANT-DR]: Data residency. https://platform.claude.com/docs/en/manage-claude/data-residency
- [ANT-PRICE]: Pricing. https://platform.claude.com/docs/en/about-claude/pricing
- [ANT-VISION]: Vision, "Resolution and token cost". https://platform.claude.com/docs/en/build-with-claude/vision
- [ANT-THINK]: Thinking. https://platform.claude.com/docs/en/build-with-claude/thinking
- [ANT-RET-API]: API and data retention. https://platform.claude.com/docs/en/manage-claude/api-and-data-retention
- [ANT-RET-COMM]: How long do you store my organization's data? (updated 1 July 2026). https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data
- [ANT-TERMS]: Commercial Terms of Service (effective 17 June 2025), section B and definition of "Anthropic". https://www.anthropic.com/legal/commercial-terms
- [ANT-DPA]: Data Processing Addendum (effective 24 February 2025), sections B.1, C.3, H.1, I.1, I.4. https://assets.claude.com/d16e60156ee20e9a1c5cfff5c0cabfba39b7c9bf.pdf
- [ANT-SUB]: Sub-processors. https://trust.anthropic.com/subprocessors
- [ANT-BEDROCK]: Claude in Amazon Bedrock, "Regions". https://platform.claude.com/docs/en/build-with-claude/claude-in-amazon-bedrock
- [ANT-VERTEX]: Claude Models on Google Cloud (Google managed). https://platform.claude.com/docs/en/build-with-claude/claude-models-on-google-cloud/google-managed

**AWS**

- [AWS-DATAPROT]: Bedrock, Data protection. https://docs.aws.amazon.com/bedrock/latest/userguide/data-protection.html
- [AWS-RETENTION]: Bedrock, Data retention. https://docs.aws.amazon.com/bedrock/latest/userguide/data-retention.html
- [AWS-ABUSE]: Bedrock, Abuse detection. https://docs.aws.amazon.com/bedrock/latest/userguide/abuse-detection.html
- [AWS-GEO-CRIS]: Bedrock, Geographic cross-Region inference. https://docs.aws.amazon.com/bedrock/latest/userguide/geographic-cross-region-inference.html
- [AWS-PROFILES]: Bedrock, Supported Regions and models for inference profiles. https://docs.aws.amazon.com/bedrock/latest/userguide/inference-profiles-support.html
- [AWS-CARD-HAIKU55]: Model card, Claude Haiku 5.5. https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-anthropic-claude-haiku-5-5.html
- [AWS-CARD-SONNET55]: Model card, Claude Sonnet 5.5. https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-anthropic-claude-sonnet-5-5.html
- [AWS-CARD-SONNET56]: Model card, Claude Sonnet 5.6. https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-anthropic-claude-sonnet-5-6.html
- [AWS-PRICELIST]: AWS Price List API, `AmazonBedrockFoundationModels`, eu-central-1 and eu-west-1 (publication 2026-12-22). https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonBedrockFoundationModels/current/eu-central-1/index.json
- [AWS-FAQ]: Amazon Bedrock FAQs, Security. https://aws.amazon.com/bedrock/faqs/
- [AWS-GDPR]: AWS GDPR Center. https://aws.amazon.com/compliance/gdpr-center/

**Google**

- [G-DR]: Gemini platform, Data residency (updated 2026-12-23). https://docs.cloud.google.com/gemini/platform/resources/data-residency
- [G-LOC]: Gemini platform, Locations, `eu` multi-region tables. https://docs.cloud.google.com/gemini/platform/resources/locations
- [G-ZDR]: Gemini platform and zero data retention (updated 2026-12-23). https://docs.cloud.google.com/gemini/platform/resources/zero-data-retention
- [G-ABUSE]: Abuse monitoring (updated 2026-12-23). https://docs.cloud.google.com/gemini/platform/models/safety/abuse-monitoring
- [G-IMG]: Image understanding (updated 2026-12-25). https://docs.cloud.google.com/gemini/platform/models/capabilities/image-understanding
- [G-PRICE]: Gemini platform pricing. https://cloud.google.com/model-garden/pricing
- [G-PARTNER-PRICE]: Partner models pricing, Anthropic's Claude models, "EU Multi-Region" tab. https://cloud.google.com/model-garden/partner-models/pricing
- [G-CDPA]: Cloud Data Processing Addendum, sections 4.1, 6.2, 11.4, Appendix 3. https://cloud.google.com/terms/data-processing-addendum

**OpenAI and Microsoft**

- [OAI-DATA]: Data controls in the OpenAI platform. https://developers.openai.com/api/docs/guides/your-data
- [OAI-DR]: Data residency. https://developers.openai.com/api/docs/guides/data-residency
- [OAI-PRICE]: Pricing. https://developers.openai.com/api/docs/pricing
- [OAI-VISION]: Images and vision, "Calculating costs". https://developers.openai.com/api/docs/guides/images-vision
- [OAI-DPA]: Data Processing Addendum (effective 1 January 2026), sections 1.1, 2.9, 2.11, 4.1. https://openai.com/policies/data-processing-addendum/
- [OAI-SUB]: Sub-processor list (updated 15 December 2026). https://openai.com/policies/sub-processor-list/
- [AZ-PRIV]: Data, privacy, and security for Models sold by Azure (ms.date 2026-12-15). https://learn.microsoft.com/en-us/azure/foundry/responsible-ai/openai/data-privacy
- [AZ-ABUSE]: Abuse monitoring (ms.date 2026-12-15). https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/abuse-monitoring
- [AZ-DEPLOY]: Deployment types. https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/deployment-types
- [AZ-PRICES]: Azure Retail Prices API, product "Azure OpenAI GPT6", region swedencentral (meters `6-luna ShortCo Inp/Opt Std DZ` and `Gl`, `61 terra ShortCo … DZ`). https://prices.azure.com/api/retail/prices?$filter=armRegionName%20eq%20%27swedencentral%27%20and%20productName%20eq%20%27Azure%20OpenAI%20GPT6%27
- [MS-EUDB]: What is the EU Data Boundary? https://learn.microsoft.com/en-us/privacy/eudb/eu-data-boundary-learn

**Mistral**

- [M-PRICE]: Pricing (docs). https://docs.mistral.ai/inference/pricing.md
- [M-PRICE-FAQ]: Pricing page, FAQ "How is API pricing calculated?". https://mistral.ai/pricing
- [M-VISION]: Vision, "Image size and token usage". https://docs.mistral.ai/inference/conversations/vision.md
- [M-PRIV]: Privacy Policy. https://legal.mistral.ai/terms/privacy-policy/
- [M-ZDR]: Zero data retention. https://docs.mistral.ai/admin/monitor-comply/zero-data-retention
- [M-TOS]: Commercial Terms of Service (effective 25 September 2026), section 4.2. https://legal.mistral.ai/terms/commercial-terms-of-service/
- [M-DPA]: Data Processing Addendum (effective 27 July 2026), sections 7, 8, 10. https://legal.mistral.ai/terms/data-processing-addendum/
- [M-SUB]: Trust Center, Subprocessors. https://trust.mistral.ai/subprocessors
- [M-HELP-TRAIN]: Do you use my user data to train your Artificial Intelligence models? https://help.mistral.ai/en/articles/347617-do-you-use-my-user-data-to-train-your-artificial-intelligence-models
- [M-HELP-OPTOUT]: Can I opt out of my input or output data being used for training? https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training

**Data Privacy Framework and EU law**

- [DPF-LIST]: Data Privacy Framework List, searched for "Anthropic", "OpenAI" and "OpenAI OpCo" with status Active and Inactive: no records. https://www.dataprivacyframework.gov/list
- [DPF-AMAZON]: Amazon.com, Inc. (EU-US: Active; covered entity Amazon Web Services, Inc.). https://www.dataprivacyframework.gov/participant/5776
- [DPF-GOOGLE]: Google LLC (EU-US: Active). https://www.dataprivacyframework.gov/participant/5780
- [DPF-MS]: Microsoft Corporation (EU-US: Active). https://www.dataprivacyframework.gov/participant/6474
- [EU-DPF]: Commission Implementing Decision (EU) 2023/1795 (EU-US Data Privacy Framework). https://eur-lex.europa.eu/eli/dec_impl/2023/1795/oj
- [EU-SCC]: Commission Implementing Decision (EU) 2021/914 (Standard Contractual Clauses). https://eur-lex.europa.eu/eli/dec_impl/2021/914/oj
- [GDPR]: Regulation (EU) 2016/679, Art. 28 and Chapter V. https://eur-lex.europa.eu/eli/reg/2016/679/oj

[ANT-DR]: https://platform.claude.com/docs/en/manage-claude/data-residency
[ANT-PRICE]: https://platform.claude.com/docs/en/about-claude/pricing
[ANT-VISION]: https://platform.claude.com/docs/en/build-with-claude/vision
[ANT-THINK]: https://platform.claude.com/docs/en/build-with-claude/thinking
[ANT-RET-API]: https://platform.claude.com/docs/en/manage-claude/api-and-data-retention
[ANT-RET-COMM]: https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data
[ANT-TERMS]: https://www.anthropic.com/legal/commercial-terms
[ANT-DPA]: https://assets.claude.com/d16e60156ee20e9a1c5cfff5c0cabfba39b7c9bf.pdf
[ANT-SUB]: https://trust.anthropic.com/subprocessors
[ANT-BEDROCK]: https://platform.claude.com/docs/en/build-with-claude/claude-in-amazon-bedrock
[ANT-VERTEX]: https://platform.claude.com/docs/en/build-with-claude/claude-models-on-google-cloud/google-managed
[AWS-DATAPROT]: https://docs.aws.amazon.com/bedrock/latest/userguide/data-protection.html
[AWS-RETENTION]: https://docs.aws.amazon.com/bedrock/latest/userguide/data-retention.html
[AWS-ABUSE]: https://docs.aws.amazon.com/bedrock/latest/userguide/abuse-detection.html
[AWS-GEO-CRIS]: https://docs.aws.amazon.com/bedrock/latest/userguide/geographic-cross-region-inference.html
[AWS-PROFILES]: https://docs.aws.amazon.com/bedrock/latest/userguide/inference-profiles-support.html
[AWS-CARD-HAIKU55]: https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-anthropic-claude-haiku-5-5.html
[AWS-CARD-SONNET55]: https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-anthropic-claude-sonnet-5-5.html
[AWS-CARD-SONNET56]: https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-anthropic-claude-sonnet-5-6.html
[AWS-PRICELIST]: https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonBedrockFoundationModels/current/eu-central-1/index.json
[AWS-FAQ]: https://aws.amazon.com/bedrock/faqs/
[AWS-GDPR]: https://aws.amazon.com/compliance/gdpr-center/
[G-DR]: https://docs.cloud.google.com/gemini/platform/resources/data-residency
[G-LOC]: https://docs.cloud.google.com/gemini/platform/resources/locations
[G-ZDR]: https://docs.cloud.google.com/gemini/platform/resources/zero-data-retention
[G-ABUSE]: https://docs.cloud.google.com/gemini/platform/models/safety/abuse-monitoring
[G-IMG]: https://docs.cloud.google.com/gemini/platform/models/capabilities/image-understanding
[G-PRICE]: https://cloud.google.com/model-garden/pricing
[G-PARTNER-PRICE]: https://cloud.google.com/model-garden/partner-models/pricing
[G-CDPA]: https://cloud.google.com/terms/data-processing-addendum
[OAI-DATA]: https://developers.openai.com/api/docs/guides/your-data
[OAI-DR]: https://developers.openai.com/api/docs/guides/data-residency
[OAI-PRICE]: https://developers.openai.com/api/docs/pricing
[OAI-VISION]: https://developers.openai.com/api/docs/guides/images-vision
[OAI-DPA]: https://openai.com/policies/data-processing-addendum/
[OAI-SUB]: https://openai.com/policies/sub-processor-list/
[AZ-PRIV]: https://learn.microsoft.com/en-us/azure/foundry/responsible-ai/openai/data-privacy
[AZ-ABUSE]: https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/abuse-monitoring
[AZ-DEPLOY]: https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/deployment-types
[AZ-PRICES]: https://prices.azure.com/api/retail/prices?$filter=armRegionName%20eq%20%27swedencentral%27%20and%20productName%20eq%20%27Azure%20OpenAI%20GPT6%27
[MS-EUDB]: https://learn.microsoft.com/en-us/privacy/eudb/eu-data-boundary-learn
[M-PRICE]: https://docs.mistral.ai/inference/pricing.md
[M-PRICE-FAQ]: https://mistral.ai/pricing
[M-VISION]: https://docs.mistral.ai/inference/conversations/vision.md
[M-PRIV]: https://legal.mistral.ai/terms/privacy-policy/
[M-ZDR]: https://docs.mistral.ai/admin/monitor-comply/zero-data-retention
[M-TOS]: https://legal.mistral.ai/terms/commercial-terms-of-service/
[M-DPA]: https://legal.mistral.ai/terms/data-processing-addendum/
[M-SUB]: https://trust.mistral.ai/subprocessors
[M-HELP-TRAIN]: https://help.mistral.ai/en/articles/347617-do-you-use-my-user-data-to-train-your-artificial-intelligence-models
[M-HELP-OPTOUT]: https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training
[DPF-LIST]: https://www.dataprivacyframework.gov/list
[DPF-AMAZON]: https://www.dataprivacyframework.gov/participant/5776
[DPF-GOOGLE]: https://www.dataprivacyframework.gov/participant/5780
[DPF-MS]: https://www.dataprivacyframework.gov/participant/6474
[EU-DPF]: https://eur-lex.europa.eu/eli/dec_impl/2023/1795/oj
[EU-SCC]: https://eur-lex.europa.eu/eli/dec_impl/2021/914/oj
[GDPR]: https://eur-lex.europa.eu/eli/reg/2016/679/oj
