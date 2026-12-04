# 006 — What the first Automated reply to an Instagram DM says

**Status:** Proposed (2026-12-04): a person decides on #193; this file records the draft.
**Applies only if** #173's ticket 2 decides that Fotolio sends an Automated reply.
**Related:** `GLOSSARY.md` (Automated reply, Instagram connection, Enquiry source),
#176 (legal requirements), #7 (legal pages and AVV)

## Context

#176 sets two duties for the first message Fotolio sends into a Customer's Instagram DM
thread on a Studio's behalf:

- **§ 18(3) MStV:** content that software creates in a social network must say it is
  automated. The notice must go at the start of the content or next to it, and be
  easy to read. An Instagram DM is plain text, so the label is the first line, in
  words. A badge or an emoji alone does not count.
- **Art. 14(3)(b) GDPR:** when data is used to communicate with the person, they
  must get the privacy information by the first communication at the latest. The
  first Automated reply is that point.

The Studio is the controller. Fotolio processes on its behalf under the AVV (#7). The
reply links to the full privacy notice and carries only the first layer of it here:
who, what, why and on what legal basis.

The request form (`r/[subdomain]`) and its copy address the Customer as *Sie*, so the
German reply does too. It makes no promise about when the Studio will answer (see
9ee7984).

## Decision (proposed)

Placeholders: `{studioName}` is the Studio's display name. `{requestLink}` is the
Studio's request form, `/r/<subdomain>` with the DM's `ref`. `{privacyLink}` is the
Studio's privacy notice, `/p/<subdomain>/datenschutz`.

**de**

```
Automatische Antwort von {studioName}
Danke für Ihre Nachricht! Diese Antwort wurde automatisch gesendet, nicht von {studioName} persönlich geschrieben.

Für eine Shooting-Anfrage nutzen Sie bitte dieses Formular: {requestLink}

Datenschutz: {studioName} verarbeitet Ihren Namen, Ihren Instagram-Benutzernamen und Ihre Nachrichten, um Ihre Anfrage zu beantworten (Art. 6 Abs. 1 lit. b DSGVO). Mehr dazu und zu Ihren Rechten: {privacyLink}
```

**en**

```
Automated reply from {studioName}
Thanks for your message! This reply was sent automatically, not written by {studioName} in person.

To ask about a shoot, please use this form: {requestLink}

Privacy: {studioName} uses your name, Instagram username and messages to answer your enquiry (Art. 6(1)(b) GDPR). More, including your rights: {privacyLink}
```

Both stay well under Instagram's 1,000-character limit for a text message, even with
a long Studio name and full URLs.

## Open for the decider

1. **Privacy wording against #7.** The notice at `{privacyLink}` must name Instagram
   DMs as a source and Meta as a recipient. Until #7 says so, the first layer above
   points at a notice that does not cover it.
2. **One link or two.** The request form's footer already links *Datenschutz*.
   Dropping `{privacyLink}` would make the reply shorter, but the privacy information
   would then be two steps away instead of one.
3. **Which language.** Proposed: `en` when the DM matched an English trigger word
   (`ROADMAP.md` §4.5.4), otherwise `de`.
4. **The DM's `ref`.** `INSTAGRAM_BIO` is the bio link's source. A DM needs its own
   `ref` and Enquiry source, which this ADR does not choose.

## Consequences

- The text is fixed copy, not a Studio setting. A Studio that edits the label or the
  privacy line could break either duty.
- Later Automated replies in the same thread still need the label. They do not need
  the privacy notice again.
