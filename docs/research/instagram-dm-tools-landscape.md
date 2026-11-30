# Instagram DM auto-replies: what photographers already get free or cheaply

Researched 2026-11-30 for issue #174 (Wayfinder map #173). Question: can a German
photographer already auto-reply to Instagram DMs (keyword → link to a request
form) for free in Meta's own apps or cheaply through third-party tools, and what
would be left that only Fotolio could do?

## How this was researched, and how far to trust it

- Primary sources only: Meta's Help Center, Meta for Developers docs, Meta's
  newsroom, and each vendor's own pricing and help pages. Third-party blogs were
  used only to find those pages.
- **Meta Help Center pages could not be loaded directly.** `facebook.com/business/help/*`
  and `help.instagram.com/*` return an error page or an empty shell to
  non-browser clients. Claims marked **(index)** come from search-engine
  excerpts of those official pages, not from a full read. They are official
  wording, but surrounding conditions may be missing.
- **ManyChat's site and help center returned HTTP 403** to automated fetches. The
  ManyChat facts below are also **(index)** excerpts of manychat.com /
  help.manychat.com pages.
- Meta pages carry no visible "last updated" date. Where a page shows a date, it
  is given; otherwise "no date shown, read 2026-11-30". Meta changes these
  features often; re-check before quoting any limit to a customer.

## At a glance

| Option | Cost | Trigger | Can send | Account needed | German |
|---|---|---|---|---|---|
| Instagram app: FAQ in chats | Free | Customer taps one of up to 4 questions | Optional automated reply per question | Business or Creator | Free text, so yes |
| Meta Business Suite: instant reply | Free | First message from a person | Custom message | Professional account in Business Suite | UI and help localised in German |
| Meta Business Suite: custom keywords | Free | Message with one of up to 5 keywords; case-sensitive, exact | Text, links, buttons, photos/videos (index) | Same; **desktop only** | Yes, but "Hochzeit" ≠ "hochzeit" |
| Meta Business Agent (AI) | Free to start; paid subscriptions announced | Any message (AI) | Answers, appointment booking, lead qualification | Professional business account | "Local language"; **not in Germany as of July 2026** |
| ManyChat | $0 (25 active contacts/mo), $17/mo Essential (250), $39/mo Pro (2,500); USD only | DM keywords, comments, story replies/mentions, ads, conversation starters, default reply | Text, links, buttons, quick replies, media | Business or Creator | Message text yes; UI in German not confirmed |
| Inrō | €0 (100 active contacts/mo), from €12.99/mo Pro | Icebreakers, DMs, comments, stories, ads, live | Automated DMs; AI agent sends booking/checkout links | Not stated (runs on Meta's official API) | AI replies "in any language"; UI English-first |
| LinkDM | $0 (1,000 DMs/mo), $19/mo Pro | Mainly comment/story/reel → DM | Link DMs | Instagram + connected Facebook Page | Not stated |

## 1. Meta's own tools (free)

### 1.1 Instagram app, professional account

- **Frequently asked questions in chats.** A Business or Creator account can
  add up to four questions that are shown when people start a chat; each can
  have an optional automated response. Set up under Messages → Tools →
  Frequently asked questions. If none are set, Instagram may show four suggested
  questions based on the account type. (index)
  [help.instagram.com/4153704678000867](https://help.instagram.com/4153704678000867/),
  [help.instagram.com/561062241952036](https://help.instagram.com/561062241952036/)
  — no date shown; the search index flagged the FAQ page as several years old.
- This is a tap-a-button menu, not keyword detection: it fires only when the
  customer taps a question, not when they type "Ist der 14. Juni frei?".
- **AI auto replies** exist only for a *creator AI* built in Meta AI Studio
  (Professional dashboard → Your AI → Auto replies). Meta says the feature "is
  being gradually introduced and may not be available to you yet". (index)
  [help.instagram.com/317190238019695](https://help.instagram.com/317190238019695),
  [help.instagram.com/1164300158112141](https://help.instagram.com/1164300158112141)
  — availability for German accounts **not confirmed**.
- **Saved replies** (manual text shortcuts) are listed by Meta among its
  business messaging tools, but they are typed by a person, not sent
  automatically. Meta's overview page:
  [facebook.com/business/help/419420149025345](https://www.facebook.com/business/help/419420149025345)
  — the Instagram-specific help article for saved replies **could not be found**.
- Constraint: a professional account cannot be set to private.
  [help.instagram.com/138925576505882](https://help.instagram.com/138925576505882/) (index)

### 1.2 Meta Business Suite inbox automations

All free, covering Facebook, Messenger and Instagram. Source for this section,
unless noted: "About automated responses in Meta Business Suite Inbox"
[facebook.com/business/help/395965998733706](https://www.facebook.com/business/help/395965998733706)
and "Set up Inbox automations on Meta Business Suite desktop"
[facebook.com/business/help/318238182723007](https://www.facebook.com/business/help/318238182723007)
— both (index), no date shown, read 2026-11-30. The help page is served in German
("Postfachautomatisierungen in der Meta Business Suite"), so the feature is
localised for German users.

- **Instant reply**: "a customized response that will send instantly to the
  first message someone sends your business." This alone already reproduces
  §4.5's "DM in → link to the form out" for every new conversation.
- **Away message**: sent while the business is marked away, including on a
  schedule.
- **Frequently asked questions**: suggested presets "for up to 5 frequently
  asked questions".
- **Custom keywords**: "customized automated responses to messages that include
  up to 5 specific keywords. Keywords are case-sensitive, and an automated
  message will not be sent unless the keywords match exactly. The same keyword
  or phrase can only be used in one keyword automated response."
  - "Only available on the Business Suite desktop experience at this time."
  - The response can include photos, videos, buttons and links (index; the
    exact options could not be read from the full page).
  - Can be delayed until the chat has been inactive for a set time (Meta's
    example: 15 minutes), which gives the photographer a chance to answer
    first.
  - Priority: if a keyword response and a preset (such as the away message)
    both trigger, **the preset is sent, not the keyword response**.
- **German-specific weakness**: case-sensitive exact matching means "Hochzeit",
  "hochzeit" and "Hochzeitsfotos" are different; "Wir heiraten im Juni" matches
  none of them.
- Account: Meta's Business Suite course says you need "a Facebook Page or an
  Instagram business account" to start
  ([facebook.com/business/learn/lessons/introduction-meta-business-suite](https://www.facebook.com/business/learn/lessons/introduction-meta-business-suite), index).
  Whether a Facebook Page is still required to use inbox automations for an
  Instagram-only business **could not be confirmed**.

### 1.3 Meta Business Agent (AI), launched June 2026

The bigger competitor to the Pro anchor is not keyword replies but Meta's own AI
agent.

- Announced **3 June 2026** and "expanding Business Agent to Instagram". Listed
  capabilities: "Answer questions specific to your business", "Book
  appointments and qualify incoming leads", "Let you decide when a team member
  steps in". Pricing: "getting started is free"; "In the coming months,
  businesses will access the agent through paid subscription offerings" (no
  amounts). Calendar connection is described as a later step ("connecting with
  the tools to manage your calendar").
  [about.fb.com/news/2026/06/meta-business-agent](https://about.fb.com/news/2026/06/meta-business-agent/);
  German version: "Termine buchen", "Der Einstieg in den Business Agent ist
  kostenlos", calendar tools "in Zukunft"
  [business.meta.com/news/conversations-2026-introducing-meta-business-agent](https://business.meta.com/news/conversations-2026-introducing-meta-business-agent/).
- Instagram product page: replies "24/7 … in your voice", learns from the
  account's posts, website and catalogue; "Requires a professional business
  account"; "Available to eligible businesses in select markets, with
  additional markets launching soon"; every agent conversation appears in the
  normal Inbox.
  [ai.meta.com/meta-business-agent/instagram](https://ai.meta.com/meta-business-agent/instagram/) (no date shown)
- Developer platform: "currently supports WhatsApp and Instagram messages";
  "50+ languages"; bookings "in sync with your calendar"; pre-built connectors to
  CRM or order systems; priced per message ("one token-based fee").
  [ai.meta.com/en-gb/meta-business-agent/platform](https://ai.meta.com/en-gb/meta-business-agent/platform/) (no date shown)
- Third-party guides quote Meta as saying that turning on Business Agent pauses
  existing automations such as away messages and instant replies; the Meta page
  behind that quote **could not be identified**.
- **Germany**: German trade press, 4 June 2026, says Instagram DMs get the agent
  "erstmals" but names no regions
  ([onlinemarketing.de](https://onlinemarketing.de/technologie/meta-business-agents-whatsapp-business-instagram-neu));
  StartupValley, 23 July 2026: "die neuen Agents [sind] derzeit noch nicht in
  Deutschland angekommen"
  ([startupvalley.news](https://startupvalley.news/de/?p=125875)).
  **Status for German accounts on 2026-11-30 could not be confirmed.**

### 1.4 Rules every tool inherits (including a Fotolio build)

- Instagram messaging APIs serve **professional accounts (business or
  creator)**; Instagram API with Instagram Login works "without requiring a
  linked Facebook Page". Serving accounts you don't own needs **Advanced
  Access, which needs App Review and Business Verification**. Send API: 100
  calls/s per account for text and links.
  [developers.facebook.com/documentation/instagram-platform/overview](https://developers.facebook.com/documentation/instagram-platform/overview) (no date shown)
- A conversation starts only when the Instagram user messages first. Standard
  window: 24 hours (up to 7 days after a click-to-Direct ad); a human reply can
  use the separate 7-day Human Agent tag. Text ≤ 1000 bytes; images, PDFs,
  posts and reactions can be sent.
  [developers.facebook.com/…/instagram-api-with-instagram-login/messaging-api](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/messaging-api.md) (examples use Graph API v27.0)
- Automated experiences must disclose they are automated "when required by
  applicable law" (Meta recommends it everywhere) and must answer within 30
  seconds.
  [developers.facebook.com/…/messenger-platform/policy](https://developers.facebook.com/documentation/business-messaging/messenger-platform/policy/)
- Quick-reply buttons: max 13, 20 characters each, plain text, not on desktop;
  phone/email quick replies are disabled on Instagram.
  [developers.facebook.com/…/features/quick-replies](https://developers.facebook.com/documentation/business-messaging/instagram-messaging/features/quick-replies)
- Ice breakers (conversation starters) via API: max 4, localisable, not on
  desktop.
  [developers.facebook.com/…/messaging-api/ice-breakers](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/messaging-api/ice-breakers.md) (index)
- Comment-to-DM (private reply): one message, within 7 days of the comment;
  lands in Requests if the person doesn't follow the account; the conversation
  continues only if they answer.
  [developers.facebook.com/…/features/private-replies](https://developers.facebook.com/documentation/business-messaging/instagram-messaging/features/private-replies)

## 2. Third-party tools

### 2.1 ManyChat (US; the market leader)

- **Pricing since 2 March 2026** (index,
  [help.manychat.com Pro plan](https://help.manychat.com/hc/en-us/articles/25800228332572-Pro-plan),
  [Free plan](https://help.manychat.com/hc/en-us/articles/25800197498652-Free-plan),
  [Essential plan](https://help.manychat.com/hc/en-us/articles/25800276116508-Essential-plan),
  [manychat.com/pricing](https://manychat.com/pricing)):
  - Free: $0, **25 active contacts per month**, up to 4 live automations, 1
    user, up to 2 channels. Over the limit, automations stop for new contacts.
  - Essential: $17/mo ($14/mo yearly), 250 active contacts, unlimited
    automations, email/phone capture, tags, Google Sheets sync; $0.10 per extra
    contact.
  - Pro: $39/mo ($29/mo yearly), 2,500 active contacts, AI automation included
    (the old $29/mo AI add-on is legacy), CRM/email integrations, API; branding
    "Powered by Manychat" removed on Pro.
  - An "active contact" is anyone who interacted through ManyChat in the
    billing month, so a photographer with 30–100 new DMs a month outgrows Free.
- **Currency**: the Terms say all prices and payments are in US dollars (except
  BRL) ([manychat.com/legal/tos](https://manychat.com/legal/tos), index); a
  ManyChat staff reply in the community (about March 2026) says billing is
  USD-only for European customers
  ([community.manychat.com](https://community.manychat.com/general-q-a-43/billing-currency-change-request-9362), index).
  At 0.85–0.95 €/$, Essential is about €14–16/mo and Pro €33–37/mo on monthly
  billing, plus tax; no evidence of an EU VAT number on invoices.
- **Triggers** for Instagram: DM keywords, post/reel comments, story replies,
  story mentions, share-to-DM, ads, live comments, conversation starters, and a
  default reply for everything else (index,
  [help.manychat.com comments trigger](https://help.manychat.com/hc/en-us/articles/14281316989724-Instagram-Post-and-Reel-Comments-trigger),
  [manychat.com/blog/key-instagram-automation-features](https://manychat.com/blog/key-instagram-automation-features/)).
- **Keyword matching** is more forgiving than Meta's: not case-sensitive; rules
  "is", "contains", "contains a whole word", "begins with", "doesn't contain"
  (index,
  [help.manychat.com keywords trigger](https://help.manychat.com/hc/en-us/articles/14281211785884-How-to-use-Keywords-Trigger-in-Manychat)).
  "Contains" catches German compounds ("Hochzeitsfotos"); it still misses
  "Wir heiraten im Juni" unless you list it.
- **Account**: Instagram Business or Creator account; the help center also
  asks for a linked Facebook Business Page, and "Allow access to messages" must
  be on (index,
  [help.manychat.com can't connect Instagram](https://help.manychat.com/hc/en-us/articles/14281291094428-Can-t-connect-Instagram-to-Manychat)).
- **German**: messages are free text, so a German bot works; ManyChat has no
  built-in language detection. A German **dashboard** language **could not be
  confirmed**.

### 2.2 Inrō (EUR-priced, Instagram-only)

Source: [inro.social/pricing](https://www.inro.social/pricing) (© 2026) and
[inro.social/ai-info](https://www.inro.social/ai-info) (last updated 17 Nov 2026).
Both read directly.

- Free €0: 100 active contacts/month, 3 active automations, 50 AI credits.
  Pro: from **€12.99/month** (14-day trial), metered by contacts, unlimited
  automations, up to 10 team members, webhooks and API, AI agent included.
  Annual Pro €1,249/year (10,000 contacts/month). Prices shown in €, no VAT
  note.
- Triggers: icebreakers, incoming DMs, comments, story mentions/replies, live
  comments, ads, m.me links, QR codes, webhooks.
- AI agent: answers questions, detects intent, asks qualifying questions,
  **sends booking or checkout links**, follows up, hands off to a human.
  Calendly integration exists (not on Free); no native calendar.
- Languages: AI replies "in any language"; interface English-first. Says it is
  a "Meta Tech Provider". Company seat not stated on its own pages.

### 2.3 LinkDM (cheapest comment-to-DM)

[linkdm.com/pro](https://linkdm.com/pro) (no date shown): Free up to 1,000
DMs/month; Pro **$19/month**, 25,000 DMs/month, 3 accounts, comment
auto-reply, removes LinkDM branding. Built around post/reel/story → DM; a
DM-keyword trigger is not documented. Needs the Instagram account attached to a
connected Facebook Page.

### 2.4 Reference point: photographer CRM without the Messaging API

HoneyBook (US photographer CRM) does not read DMs at all. Its "screenshot to
lead" lets the photographer share a screenshot of a DM to the mobile app;
"HoneyBook AI reads the screenshot and automatically pulls out the lead's name,
project type, date, and location", checks for duplicates, and creates the lead
and project
([help.honeybook.com/en/articles/6554485](https://help.honeybook.com/en/articles/6554485-manage-your-leads-in-honeybook),
updated "over 2 weeks ago"; August 2026 update
[honeybook.com/blog/product-updates-august-2026](https://www.honeybook.com/blog/product-updates-august-2026)).
HoneyBook supports only the US, Canada, UK and Australia
([honeybook.com/ai-information](https://www.honeybook.com/ai-information), index;
UK/AU launch 28 May 2026), so it does not compete in Germany, but it shows the
"DM → Enquiry" job can be done with no Meta dependency.

## 3. Could not confirm

- Whether Meta Business Agent is live for German Instagram accounts today (it
  was not in July 2026), and its future subscription price.
- Whether Instagram creator-AI auto replies (Meta AI Studio) are available to
  German accounts.
- Full option list of Business Suite keyword responses (buttons/media are from a
  search excerpt), and whether a Facebook Page is still required for Business
  Suite inbox automations on Instagram.
- The exact Meta page stating that Business Agent pauses existing automations.
- ManyChat's dashboard languages and whether Essential removes ManyChat
  branding; Inrō's legal seat (a directory lists France; not on Inrō's pages).
- An Instagram Help Center article on saved replies.

## What this means for the ticket

1. **The §4.5 mechanism is free.** Instant reply (every first DM) and custom
   keywords (desktop, up to 5 exact keywords) in Meta Business Suite already
   send a request-form link at no cost; Instagram's own FAQ buttons can too.
   ManyChat (from $0/$17) and Inrō (from €0/€12.99) do it better (fuzzy
   keywords, buttons, comment-to-DM). "Auto-reply to Instagram DMs" as worded
   cannot carry a €39 plan; ManyChat Pro costs the same $39 with far more.
2. **Meta is moving past keywords.** Its free-to-start Business Agent answers,
   books appointments and qualifies leads inside the DM. It was not in Germany
   in July 2026 and has no calendar link yet, but any Fotolio DM bot would be
   competing with the platform owner on its own surface.
3. **What none of these do, and Fotolio can:**
   - Put the conversation into the **Studio's own inbox as an Enquiry**,
     deduplicated against existing Clients (`@mariaaa_k` ↔ Maria Kellner),
     with shoot type, date, budget and source, next to quotes, contracts,
     invoices and galleries. Meta keeps it in Meta's inbox; ManyChat and Inrō
     keep a marketing contact list, not a booking pipeline.
   - Answer "Is 14 June free?" from the **Studio's real calendar and
     bookings**. Meta has calendar sync only on its roadmap; ManyChat and Inrō
     need a Calendly link (paid tier).
   - **German/EU fit**: EUR invoices with VAT, German contract, Art. 13 notice
     and DPA for the DM data; ManyChat bills in USD from the US.
4. **The Enquiry capture does not need Meta's API.** HoneyBook shows a
   screenshot/paste → Enquiry flow; combined with a bio or ig.me link to the
   request form (and Meta's free instant reply pointing to it), Fotolio could
   deliver the valuable part without App Review, Business Verification or the
   24-hour window. A Fotolio-built DM bot would carry all of those constraints
   (§1.4).
