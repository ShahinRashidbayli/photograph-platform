# Instagram messaging API: what a multi-studio SaaS can and cannot do

Research for issue #175 (Wayfinder map #173). Researched 2026-11-30.

**Question.** What does Instagram's messaging API allow, and require, for a SaaS
(Fotolio: one Meta app) that acts for many photographers' (Studios') Instagram
accounts?

**Sources.** Meta's own developer docs only (developers.facebook.com), plus the
Platform Terms and Developer Policies. Link labels like [OV] resolve to the
URL list at the end.

**Dating caveat.** Meta's doc pages carry no "last updated" date. What dates
them:

- Code samples use Graph API `v27.0`.
- The newest Instagram Platform changelog entry is July 30, 2026 [CL].
- The Developer Policies and Platform Terms say "Last updated February 3, 2026"
  [DEVPOL] [TERMS].

Meta moved its docs to a new `/documentation/` tree. Old `/docs/` links
sometimes render nothing. Items marked **(unconfirmed)** could not be checked
against a primary page, or the primary pages contradict each other.

---

## 1. API path and account types

### Three setups exist, not two

The Instagram Platform overview now lists three setups [OV]:

| | Unified Login | Instagram Login | Facebook Login |
|---|---|---|---|
| Recommended use | **"New integrations"** | Existing Instagram Login integrations | Existing Page-linked integrations |
| Client logs in with | Instagram or Facebook | Instagram | Facebook |
| Facebook Page | Not required | Not required | **Required** |
| Business portfolio | **Required** | Not required | Depends on config |
| Token | Business Integration System User Access Token | Instagram User access token | Facebook User or Page token |
| Host | `graph.facebook.com` | `graph.instagram.com` | `graph.facebook.com` |
| Messaging | Supported | Supported | Supported, via the Messenger Platform |

Notes on each setup:

- **Unified Login is new, and Meta now pushes it.**
  - "New Instagram API features are released only for this setup" [UL]. The
    Instagram Login migration guide repeats this [IGL-MIG].
  - Meta announces no retirement date for the other two setups [UL-MIG].
  - Unified Login does not appear in the Instagram Platform changelog [CL].
    Treat it as recently launched and still moving.
- **Unified Login has a known messaging gap (temporary).** If a client shares
  their Instagram account but not its linked Facebook Page, "your app might not
  receive `messages` or other webhook notifications". A successful subscription
  or dashboard test "doesn't confirm delivery". The workaround is a second
  configuration that requests the Page, which forces a Facebook login [WH-SETUP]
  [UL-ELIG].
- **Unified Login asks a lot of one-person Studios at onboarding.**
  - The client must pick a **business portfolio**. Meta itself warns: "Many
    clients think of their business as just their Instagram account. Tell them
    before they start" [UL-ONB].
  - Instagram login "opens in the browser, not in the Instagram app, so your
    client needs their Instagram password" [UL-ONB].
- **Pick one login family.** "Your app can either use Facebook Login or
  Instagram Login but not both" [AR-IG].

### Account types

- **Only Instagram professional accounts can connect** (business or creator)
  [OV].
- **Personal accounts are not supported.** A personal account, or one switched
  back to personal after connecting, gets
  `(#10) Access is denied because the instagram account type is not business or creator.`
  [UL-ELIG].
- The old consumer API (Instagram Basic Display) is deprecated and every call
  to it returns an error [CL].
- **Creator accounts can use messaging.** On the Messenger Platform path,
  messaging works for business and creator professional accounts. A creator
  account "must send an API request using the Instagram Conversations API
  before the account can receive webhooks" [IGM-OV].
- **The people who write to a Studio need no particular account type.** They
  are ordinary Instagram users.

### Studio-side prerequisite

**"Allow access to messages"** must be on in the Studio's Instagram app
settings:

- Path: Settings > Messages and story replies > Message controls > Connected
  Tools [IGM-GS].
- While it is off, messaging calls fail with
  `(#200) The account owner has disabled access to Instagram Direct Messaging Outside of Instagram App.`
  [UL-ELIG].
- With Unified Login, only clients who log in with Instagram are prompted to
  turn it on. Clients who log in with Facebook must do it themselves [UL-ONB].

---

## 2. Permissions, App Review, Business Verification, access levels, timeline

### Permissions

| Setup | Messaging permissions |
|---|---|
| Instagram Login | `instagram_business_basic` + `instagram_business_manage_messages` [MSG] |
| Unified / Facebook Login | `instagram_basic` + `instagram_manage_messages` (Facebook Login also needs Page permissions) [UL-PERM] [OV] |

Allowed usage of `instagram_business_manage_messages`: "View, manage, and
respond to messages" and "Use third-party customer relationship management
(CRM) tools to manage messages" [PERM].

### Access levels

- **Standard Access** (the default) only works for people who have a role on
  the app [AL].
- **Advanced Access** is required to serve "Instagram professional accounts that
  you don't own or manage". It "requires App Review and Business Verification"
  [OV] [AL].
- Every Studio is such an account. **Without Advanced Access, no real Studio
  can connect.**
- **The app must be Live** to receive webhooks for app users [WH-SETUP].
- **Meta classifies Fotolio as a Tech Provider.** The App Review matrix says
  "I am a Tech Provider and my app serves multiple businesses" → Advanced Access
  → App Review **Required** [AR-IG].
- **Access Verification is gone.** The former extra Tech Provider step "is no
  longer required", per a Meta blog post of 2026-10-09 [AV].

### Business Verification

- Since 2023, Advanced Access requires the app to be connected to a verified
  business [BV] [AR-CONTENT].
- Until then, "app users from other Businesses will be unable to grant these
  apps permissions and all features will be inactive" [BV].
- Verification is done in Business Manager, with documents [BV].

### App Review: what Meta wants to see

- **A working, externally testable app.** "If we are unable to access your app
  to test it, your entire submission will be rejected" [AR].
- **Proof of use for each permission.**
  - At least one successful API call per requested permission, made within 30
    days before submitting [AR-GUIDE].
  - The call shows up in Meta's logs "within 2 days" [AR-GUIDE].
  - A screencast per permission, ideally with the UI in English or with
    captions [AR-IG].
- **For "apps for other businesses"** (Fotolio's case) [IGM-AR-OB]:
  - Show how a business sets up an automated experience or custom inbox.
  - Show the automated experience answering "within 30 seconds".
  - Show how it escalates to a human agent.
  - Show how unsent (deleted) messages are handled.
- **Human Agent is a separate, optional feature.** Request it "only … if you
  have a custom inbox solution to process human agent escalations". Explain why
  replies can take up to 7 days [IGM-AR-OB].
- **Submission limits.** At most 3 submissions in progress at once, and 15 per
  developer (30 per portfolio) in any rolling 30 days [AR].
- **After approval: recurring obligations.**
  - An annual Data Use Checkup [AL].
  - Possibly a Data Protection Assessment [MDA].

### Timeline

Meta gives no service-level agreement:

- App Review FAQ: "At the moment we are dealing with increased volume. The
  entire process may take up to several weeks." Business verification "should
  take a few days, however it will depend on the quality of documentation"
  [AR-FAQ]. The FAQ page is undated.
- An older, undated Facebook Login page says permissions are "generally
  reviewed within 3 business days" but "may take several weeks" [FBL-REVIEW].
  **This looks outdated.**

**Realistic plan (my estimate, not Meta's):**

1. Business Verification: days to ~2 weeks.
2. Building a reviewable feature, including the API calls Meta wants to see
   logged: before the first submission.
3. App Review: 1 to several weeks.
4. Rejections: each one adds another cycle.

That is **~3–8 weeks from a working build to the first non-role Studio
connecting**, plus build time. The repo note "weeks of waiting" matches Meta's
own wording.

---

## 3. Messaging window and the human-agent tag

### Who can start a conversation

- **Only the Instagram user can.** "Only after an Instagram user has sent your
  app user's Instagram professional account a message can your app send a
  message" [MSG].
- Conversations "only begin when an Instagram user sends a message" [MSG].

### The standard window

- **Length:** 24 hours for most user actions. It can be **up to 7 days** after
  someone's first message from a Click-to-Direct ad [OV] [MP-POL].
- **What opens or reopens it:**
  - a user message;
  - tapping an ice breaker or persistent-menu item [PM];
  - tapping an `ig.me` link with `ref` on an existing thread [MP-POL] [IGME];
  - a reaction [MP-POL].
- Messages inside the window may contain promotional content [MP-POL].

### Outside the window

- **Only the Human Agent tag is available on Instagram.** It gives a separate
  window of 7 days since the user's last message or in-thread action [HA] [OV].
- **Not available for the IG Messaging API** [MP-POL]:
  - One-time notifications
  - Sponsored messages
  - News messaging
- Meta's general Send-API guide retires three Messenger tags
  (`CONFIRMED_EVENT_UPDATE`, `ACCOUNT_UPDATE`, `POST_PURCHASE_UPDATE`) as of
  2026-04-27 [MP-SEND].

### Human Agent tag rules

- Its purpose is "to respond to user messages on Instagram/Messenger
  **manually** outside the 24-hour standard messaging window" [HA].
- Allowed usage: "Provide human agent support in cases where a user's issue
  cannot be resolved in the standard messaging window" [HA].
- Meta's examples: "the business is closed for the weekend", or the issue
  "requires more than 24 hours to resolve" [OV].
- It needs App Review and Business Verification [HA].
- Tags must not carry promotional content [MP-SEND] [DEVPOL §5].
- **(unconfirmed)** The Instagram Login messaging page does not show the exact
  request parameter for the tag on `graph.instagram.com`. The Send API
  reference page could not be read as text.

### What this means for software vs the photographer

| Who sends | Inside 24 h | 24 h – 7 days | After 7 days |
|---|---|---|---|
| Fotolio automation (auto-reply, bot) | Allowed, subject to policy in §8 | **Not allowed** | Not allowed |
| Photographer typing in a Fotolio inbox (custom inbox) | Allowed | Allowed with the Human Agent tag (feature approved) | Not allowed until the customer writes again |
| Photographer in the Instagram app | Not limited by the API | Not limited by the API | Not limited by the API |

The window constrains the app only. Fotolio can never re-contact a customer who
has gone quiet. Only the customer's next message, or a tap on a menu, ice
breaker or `ig.me` link, reopens the window.

---

## 4. What a webhook says about the sender, and matching a sender to a web form

### What the `messages` webhook contains

- `entry.id` (the Studio's IG account), `sender.id`, `recipient.id`,
  `timestamp`, and `message.mid` [WH-EX].
- Optional fields: `text`, `attachments`, `is_echo`, `is_deleted`,
  `is_unsupported`, `quick_reply`, `reply_to`, and `referral` (ads) [WH-EX].
- **No username and no name for the sender.** Comment webhooks do carry
  `username`; message webhooks don't [WH-EX].
- A shared post arrives only as its URL [MSG].
- **Delivery and retries:**
  - Payloads are signed with `X-Hub-Signature-256` [WH-SETUP].
  - Failed deliveries are retried "over the next 36 hours", then dropped. Your
    endpoint must de-duplicate [WH-SETUP].
  - Webhooks have no history store [WH-SETUP].

### The Instagram-scoped ID (IGSID)

- It is "specific to the person **and the Instagram account** they are
  interacting with" [OV].
- **So the same couple gets a different IGSID at each Studio.** IGSIDs cannot
  link one person across Studios.

### Getting a name and username: the User Profile API

- Call `GET /<IGSID>?fields=name,username,profile_pic,follower_count,is_user_follow_business,is_business_follow_user`
  [UP]. `is_verified_user` is also available.
- **Consent is required.** It "is set only when an Instagram user sends a message
  to your app user, or clicks an icebreaker or persistent menu". A commenter who
  never sent a DM returns an error [UP].
- `name` can be null. The `profile_pic` URL "will expire in a few days" [UP].
- If the user has blocked the Studio, no profile data comes back [UP].

### Matching a DM sender to a later web-form Enquiry

No Meta API identifies a web visitor as an Instagram user. Consumer Instagram
login for third-party sites is gone (Basic Display deprecated [CL]). The
login flows available only connect *professional* accounts [OV].

Two documented building blocks remain:

1. **Web → DM: `ig.me` link with `ref`.**
   - Meta names the use case: "Tie an Instagram professional user to a session
     or account in an external app" [IGME].
   - How it works: put `https://ig.me/<USERNAME>?ref=<token>` on the request
     page. When the visitor opens the thread and messages, the webhook carries
     `referral.ref` together with the sender's IGSID [IGME] [WH-EX].
   - `ref` limits: up to 2,083 characters; only letters, digits, `-`, `_` and
     `=` [IGME].
   - **The customer sees a notice** that the account "will see that you used
     their link" [IGME].
   - Not supported on Instagram Web [IGME].
2. **DM → web: a link carrying a per-conversation token.**
   - The API can send links, text, URL buttons (button template, up to 3
     buttons) and generic templates [MSG] [BT] [GT].
   - URL buttons open "in the in-app browser" [BT].
   - Fotolio would mint the token. The token is our design, not a Meta
     feature.

**Policy limit on using this data.** "Don't use any data obtained from us about
the people you reach in … Instagram Messaging, other than the content of
message threads …, for any purpose other than as reasonably necessary to
support the message … types you elect to use" [DEVPOL §5].

- Linking the sender to the Studio's Enquiry so the Studio can answer is
  arguably "reasonably necessary". That is my reading; Meta does not confirm
  it.
- Cross-Studio use is ruled out separately (§8).

---

## 5. Ice breakers, persistent menu, private replies, other UI, rate limits

| Feature | Facts |
|---|---|
| Ice breakers | FAQ-style starter questions; "maximum of 4 questions"; per-locale sets; "not available on desktop"; tap → `messaging_postbacks` with your payload; set via `POST /<IG_ID>/messenger_profile` [IB]. Meta suggests one `ref` per ice breaker with `ig.me` [IGME]. |
| Persistent menu | `postback` or `web_url` buttons; tap opens the 24 h window. Not real-time: existing threads see updates only after an inbox refresh. Cannot be customised per IGSID; `composer_input_disabled` is unavailable; Meta recommends ≤ 5 items [PM]. |
| Quick replies | ≤ 13 buttons, 20 characters each, plain text only, not on desktop [QR]. |
| Button / generic template | Button template: text + up to 3 buttons (URL or postback) [BT]. Generic template: ≤ 10 elements, title and subtitle 80 characters each, not on desktop [GT]. |
| Private replies (to comments) | **One** message to a commenter, within **7 days** of the comment (Live: only during the broadcast). It lands in Requests if the person doesn't follow the account, and includes a link to the post. Follow-ups only if the person replies, then within 24 h [PR]. |
| Message limits | Text ≤ 1,000 bytes UTF-8; images png/jpeg ≤ 8 MB; video/audio/PDF ≤ 25 MB; only media the Studio owns; no group chats [MSG]. |

**Contradiction in Meta's docs (unconfirmed).** The general Messenger Send-API
guide lists "A person comments on a post on your … Instagram Professional
account" as opening the standard window [MP-SEND]. The Instagram private-replies
page allows only one message until the person replies [PR]. Design to the
stricter rule.

### Rate limits

Per Instagram professional account [OV]:

| API | Limit |
|---|---|
| Send API: text, links, reactions, stickers | 100 calls/s |
| Send API: audio or video | 10 calls/s |
| Conversations API | 2 calls/s |
| Private replies to post and reel comments | 750 calls/hour |
| Private replies to Live comments | 100 calls/s |

Non-messaging calls are limited to `4800 × impressions` per 24 h per app–user
pair [OV]. **At a photographer's message volume these limits do not bind.**

---

## 6. When the photographer also replies in the Instagram app

### Nothing stops the photographer

- The Studio's own Instagram inbox keeps working [OV].
- Meta's zero-config routing says you may use the native inbox "in addition to
  the application connected, but **you are responsible for coordinating
  responses** between your app and the Inbox to avoid sending multiple
  responses" [IGM-CR].
- Conversation Routing (default app, thread control) exists only for accounts
  **linked to a Facebook Page** [IGM-CR].
- **(unconfirmed)** The Instagram Login and Unified Login pages document no
  routing or thread-control setup for Page-less accounts. The Instagram Login
  webhook list does include `messaging_handover` and `standby` fields [WH-FIELDS].

### Can software tell who replied?

**Partly.**

- Messages the account sends arrive as `messages` webhooks with
  `is_echo: true`, "when the message was sent by your app user" or "sent from
  the Instagram account itself" [WH-EX] [IGM-WH].
- On Messenger, echoes include `app_id`: the sending app, or the Page-inbox app
  ID when typed in the inbox [MP-ECHO]. **Instagram echo examples document no
  `app_id` (unconfirmed whether it is present).**
- **Workable rule (inference, not a Meta feature):**
  1. Fotolio stores every `message_id` its own Send API calls return [MSG].
  2. Any echo whose `mid` is not in that set was sent by someone else: the
     Instagram app, Meta Business Suite, or another connected app.
- Message ID formats differ between login setups, so don't mix IDs across a
  migration [IGL-MIG].

### Visible side effects of Fotolio's integration in the photographer's app

- **Read state.** Messages Fotolio fetches through the API "will not be
  considered as Read in the Instagram app inbox". Only a reply marks them read
  [MSG].
- **Folders.** Replying through a third-party app moves the conversation to the
  **General** folder, regardless of settings [OV] [MSG].
- **Message requests.** New conversations from non-followers sit in
  **Requests**. Requests inactive for 30 days are no longer returned by the API
  [MSG].
- **History.** The Conversations API returns details only for the 20 most recent
  messages in a thread [CONV]. Fotolio must store what it needs from webhooks.

---

## 7. Token lifetime, revocation, and what the app sees

### Token lifetimes by setup

**Instagram Login** [BL] [REFRESH]:

| Token | Lifetime |
|---|---|
| Authorization code | 1 h, single use |
| Short-lived token | 1 h |
| Long-lived token | 60 days |

- A long-lived token can be refreshed for another 60 days if it is at least
  24 h old, still valid, and `instagram_business_basic` is granted.
- "Tokens that have not been refreshed in 60 days will expire and can no longer
  be refreshed" [BL].
- **So Fotolio needs a refresh job.** Otherwise the Studio must reconnect.

**Unified Login** [UL-AUTH] [FBL4B]:

- The Business Integration System User token belongs to the client's business
  portfolio. It "keeps working if that person leaves the business".
- Its expiry is chosen in the configuration. For system-user tokens it defaults
  to "never expire", or optionally 60 days.
- It stops working if the client removes the app from the portfolio or moves
  the IG account to another portfolio. Then: "stop retrying and ask your client
  to connect again" [UL-AUTH].
- `business_integration_uninstall` and `business_integration_update` webhooks
  report removals and asset changes [BIW].

**Facebook Login:** a long-lived Page token has no expiry date. It is
invalidated only under certain conditions [LLT].

### What the app sees when access is lost

- **Graph API error `190`** (OAuthException), with subcodes [ERR]:
  - `458` app not installed
  - `460` password changed
  - `463` expired
  - `467` invalid token
  - `492` user lacks a Page role
- **Permission or setting errors:** `(#10)` for a missing permission or a
  personal account, and `(#200)` when message access is off [UL-ELIG].
- **App-wide inactivity.** If an app has no logins, API calls or webhooks for 90
  days, "all access tokens associated with the app will be invalidated" [MDA].

### Deletion duties

- **Callbacks.** The App Dashboard has a **Deauthorize callback URL** and a
  **Data deletion request URL** for Instagram Login [CREATE].
  - The data-deletion callback is a signed `POST` with an app-scoped user ID.
    It must return a status URL and a confirmation code [DDC].
  - **(unconfirmed)** The current Instagram docs do not describe the deauthorize
    payload.
- **Delete what users delete.** Deleted DMs arrive with `is_deleted: true`.
  Meta requires apps to "Delete messages when you receive a webhooks
  notification to do so" [IGM-OV].
- **Platform Terms (Tech Providers).** Delete Platform Data when [TERMS §3.d]:
  - "a User or the Client requests their Platform Data be deleted or the Client
    no longer has an account with you";
  - it is no longer needed for a legitimate business purpose.

---

## 8. Meta's policy on automated messaging and required disclosure

### Bot disclosure, with Germany named

Every Instagram messaging page carries the same rule [OV] [MSG] [MP-POL]:

> When required by applicable law, automated chat experiences must disclose that
> a person is interacting with an automated service: at the beginning of any
> conversation or message thread, after a significant lapse of time, or when a
> chat moves from human interaction to automated experience. Automated chat
> experiences that serve the following groups should pay special attention to
> this requirement: California market or California users; **German market or
> German users**.

- Meta's suggested wording includes "I'm the [Page Name] bot" and "You are
  talking to a bot" [MP-POL].
- Meta recommends disclosure even where the law does not require it [MP-POL].

### Human escalation and responsiveness

- **A human escalation path is mandatory.** "Apps that use the Instagram
  Messaging APIs must have an escalation path to a human agent" [IGM-OV].
  - Options: a custom inbox in the same app, or handing the thread to another
    app or inbox [IGM-HA].
  - App Review checks for it [IGM-AR-OB].
- **Responsiveness.** Automated bots "must respond to **any and all input** …
  **within 30 seconds**" [MP-POL].
  - The policy targets bots classed as "automated", as opposed to "hybrid" or
    "manual reply".
  - App Review for automated experiences also checks the 30-second reply
    [IGM-AR-OB].

### Developer Policies §5 (messaging) [DEVPOL]

- **Opt-in.** Contact people only with "legally sufficient consent".
- **Opt-out.** Honour block and opt-out requests "immediately", on or off
  Instagram.
- **Tech Providers.**
  - Have authority "to act as an agent" for each business.
  - Use the platform "strictly for the benefit of that entity".
  - Don't help businesses violate policies.
- **Banned content and behaviour:**
  - "confusing or nonsensical messages" and generic error messages;
  - spam, including "directing users off Facebook or Instagram via deceptive or
    malicious URLs";
  - tags or utility messages used for promotion;
  - prefilled content unless the person, or the business's own staff, created
    it.
- **No card data.** Don't share or ask for payment card or account numbers in
  messages.
- **Negative feedback.** Experiences with "excessive negative feedback" may be
  limited or removed.

### Platform Terms §5.b (Tech Providers) [TERMS]

- Process Platform Data "only … on behalf of and at the direction of your
  Client … and not for your own purposes or another Client's or entity's
  purposes".
- Keep each Client's data "separately from that of other Clients".
- Platform Data explicitly includes "Meta user IDs, … profile pictures and
  usernames".
- No profiling without consent; no selling Platform Data [TERMS §3.a].

---

## 9. Can a link open a specific DM thread in the Instagram app?

**For the customer: yes.**

- `https://ig.me/<USERNAME>` "redirects users to a conversation in Instagram".
  It opens a new thread, or the existing one if the person has messaged before
  [IGME].
- Adding `?ref=` passes a value to the webhook (§4) [IGME].
- An `ig.me` tap on an existing thread opens a fresh 24 h window [IGME]
  [MP-POL].
- **Caveats:**
  - Not supported on Instagram Web [IGME].
  - The person sees a notice that the business can see they used the link
    [IGME].
- **Meta's docs disagree on the details (unconfirmed which is right):**
  - URL format: the docs give `ig.me/<USERNAME>`; the widely used form
    `ig.me/m/<USERNAME>` is not on the current page.
  - Webhook type: the `ig.me` page says the ref comes in `messaging_postback`,
    or in a `message`/`postback` with `source: SHORTLINKS`. The webhook
    examples page shows a `messaging_referral` event with `source` set to the
    link [IGME] [WH-EX].

**For the photographer (from a Fotolio notification into one conversation in
their own Instagram inbox): not documented.**

- No Meta developer page describes a link that opens a given conversation in
  the business's own inbox (by conversation ID or IGSID).
- Treat this as unavailable unless proven otherwise.
- The fallback is a link to the customer's profile, which is not a DM thread
  (not verified here).

---

## What this means for the ticket

### Hard constraints (Meta decides; no amount of engineering removes them)

1. **Only professional (business or creator) Instagram accounts can connect.**
   - Personal accounts get an error.
   - Each Studio must also switch on "Allow access to messages".
2. **No Studio outside Fotolio's own team can connect until Meta approves:**
   - Business Verification;
   - App Review for the messaging permissions, with Advanced Access;
   - the app in Live mode.
   Meta's own words are "up to several weeks". There is no SLA, and a
   reviewable, working feature is needed first.
3. **Fotolio can never start a conversation.** Automated replies are only
   possible within 24 h of the customer's last action.
   - After that, only a **human typing in a Fotolio inbox** can reply, using
     the Human Agent tag, for up to 7 days. That feature needs separate
     approval.
   - After 7 days, nothing can be sent until the customer writes again.
   - The DM conversation can't be "taken over" by software beyond that.
4. **Automation needs three things:**
   - **bot disclosure**, with Meta explicitly flagging the German market;
   - a **human escalation path**;
   - **replies to every input within 30 seconds**.
5. **The webhook identifies the sender only by an IGSID that differs per
   Studio.**
   - Name and username need a separate profile call, allowed only after the
     person has messaged.
   - Combined with the Tech Provider terms (per-Client purpose, data kept
     separate), **Fotolio may not match or deduplicate the same couple across
     Studios.**
6. **The photographer can always reply in the Instagram app.** Meta does not
   coordinate this on Page-less accounts.
   - Fotolio can detect replies it didn't send only by comparing echoes against
     its own sent message IDs.
   - Fotolio's integration changes the photographer's inbox: reading through
     the API doesn't mark messages read, and replying through Fotolio moves the
     thread to General.
7. **Data duties.**
   - Delete messages the user deletes.
   - Honour deletion callbacks and requests.
   - Delete a Studio's data when it leaves.
   - Use DM data only as needed for the messaging itself.

### Merely effort (buildable; a design choice)

- **Choose a setup.**
  - Unified Login is where new features go, but it is new. It has a temporary
    gap in messaging webhooks without a Page, and it needs a business
    portfolio, which confuses solo photographers.
  - Instagram Login is simpler to onboard, but frozen.
  - Facebook Login needs a Page.
  - This is a product decision; all three can message.
- **Token handling.**
  - A 60-day refresh job (Instagram Login), or storing a system-user token
    (Unified Login).
  - A reconnect flow on errors `190`, `#10` and `#200`.
  - Deauthorize and data-deletion endpoints.
- **Webhook plumbing.** Signature check, de-duplication, 36 h retries, and
  storing everything locally (no history; only 20 recent messages are
  readable).
- **Linking a DM to a form Enquiry.** Use an `ig.me?ref=<token>` link on the
  web page (web → DM), or a tokenised form link sent in the DM (DM → web).
  Both are documented building blocks; the customer sees a "you used their
  link" notice for the former.
- **Entry UI.** Ice breakers (≤ 4), persistent menu, quick replies, and
  button/generic templates. Several are not shown on desktop.
- **A Fotolio inbox for the photographer.** It is a precondition for the Human
  Agent tag. It also lets Fotolio satisfy the escalation-path rule without
  handing the thread to another app.
- **Rate limits** (100 sends/s per account) are not a factor at this scale.

### Could not verify

- The exact `human_agent` tag syntax on `graph.instagram.com`: the Send API
  reference page could not be read as text.
- Whether Instagram echo webhooks carry `app_id`.
- The Instagram Help Center article "Automated chats on Instagram"
  (help.instagram.com/655277382759165), linked from [OV]: it did not render.
- The deauthorize-callback payload for Instagram Login.
- Any deep link into a specific thread in the business's own Instagram inbox.
- Which `ig.me` URL form and webhook type are current (Meta's pages disagree).
- Real-world App Review and Business Verification durations: only Meta's
  undated "up to several weeks" and "a few days".

---

## Sources

All accessed 2026-11-30.

- [OV] https://developers.facebook.com/documentation/instagram-platform/overview
- [UL] https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login
- [UL-AUTH] https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/authentication
- [UL-PERM] https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/permissions
- [UL-ELIG] https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/eligibility-and-troubleshooting
- [UL-ONB] https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/business-onboarding
- [UL-MIG] https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/migration
- [IGL-MIG] https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/migration-guide
- [BL] https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login
- [MSG] https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/messaging-api
- [UP] https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/messaging-api/user-profile
- [QR] https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/messaging-api/quick-replies
- [BT] https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/messaging-api/button-template
- [GT] https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/messaging-api/generic-template
- [PM] https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/messaging-api/persistent-menu
- [IB] https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/messaging-api/ice-breakers
- [IGME] https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/messaging-api/ig-me
- [CONV] https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/conversations-api
- [PR] https://developers.facebook.com/documentation/instagram-platform/private-replies
- [WH-SETUP] https://developers.facebook.com/documentation/instagram-platform/webhooks/setup
- [WH-FIELDS] https://developers.facebook.com/documentation/instagram-platform/webhooks/fields
- [WH-EX] https://developers.facebook.com/documentation/instagram-platform/webhooks/examples
- [AR-IG] https://developers.facebook.com/documentation/instagram-platform/app-review
- [CREATE] https://developers.facebook.com/documentation/instagram-platform/create-an-instagram-app
- [REFRESH] https://developers.facebook.com/documentation/instagram-platform/reference/refresh_access_token
- [CL] https://developers.facebook.com/documentation/instagram-platform/changelog
- [IGM-OV] https://developers.facebook.com/documentation/business-messaging/instagram-messaging/overview
- [IGM-GS] https://developers.facebook.com/documentation/business-messaging/instagram-messaging/get-started
- [IGM-WH] https://developers.facebook.com/documentation/business-messaging/instagram-messaging/webhooks
- [IGM-HA] https://developers.facebook.com/documentation/business-messaging/instagram-messaging/features/human-agent-escalation
- [IGM-CR] https://developers.facebook.com/documentation/business-messaging/instagram-messaging/features/conversation-routing
- [IGM-AR-OB] https://developers.facebook.com/documentation/business-messaging/instagram-messaging/app-review/apps-for-other-businesses
- [MP-POL] https://developers.facebook.com/documentation/business-messaging/messenger-platform/policy
- [MP-SEND] https://developers.facebook.com/documentation/business-messaging/messenger-platform/send-messages
- [MP-ECHO] https://developers.facebook.com/documentation/business-messaging/messenger-platform/webhooks/webhook-events/message-echoes
- [HA] https://developers.facebook.com/documentation/development/features-reference/human-agent
- [PERM] https://developers.facebook.com/docs/permissions/reference/instagram_business_manage_messages
- [AL] https://developers.facebook.com/documentation/development/graph-api/overview/access-levels
- [BV] https://developers.facebook.com/documentation/development/release/business-verification
- [AV] https://developers.facebook.com/documentation/development/release/access-verification
- [MDA] https://developers.facebook.com/documentation/development/maintaining-data-access
- [DDC] https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/data-deletion-callback
- [AR] https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review
- [AR-CONTENT] https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/content
- [AR-GUIDE] https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/submission-guide
- [AR-FAQ] https://developers.facebook.com/documentation/resp-plat-initiatives/appreview/FAQs
- [FBL-REVIEW] https://developers.facebook.com/documentation/facebook-login/guides/permissions/review
- [FBL4B] https://developers.facebook.com/documentation/facebook-login/facebook-login-for-business
- [BIW] https://developers.facebook.com/documentation/facebook-login/facebook-login-for-business/integration-webhooks
- [LLT] https://developers.facebook.com/documentation/facebook-login/guides/access-tokens/get-long-lived
- [ERR] https://developers.facebook.com/docs/graph-api/guides/error-handling
- [DEVPOL] https://developers.facebook.com/devpolicy/ (last updated February 3, 2026)
- [TERMS] https://developers.facebook.com/terms/ (last updated February 3, 2026)
