# Fotolio

A studio sells photography to its Customers and gets paid through invoices. These
are its words, one term per concept, used the same way in code, UI copy, commits
and reviews.

## Studios and their Customers

**Studio**:
The photography business that uses Fotolio to sell to its Customers, run by an
owner and their staff. One studio is one account on Fotolio.
_Avoid_: Tenant (outside multi-tenancy code), photographer (when the business is meant)

**Customer**:
A person a studio photographs or may photograph, from their first Enquiry onward.
_Avoid_: Client, lead (that names an Enquiry, not the person)

**Customer message**:
A message a studio sends to one of its Customers, in the studio's name and voice.
In German UI copy: *Kundennachricht*.
_Avoid_: Notification, email (as the concept)

**Notification**:
A message Fotolio sends to a studio's owner or staff about their studio.
_Avoid_: Customer message, alert

**Space**:
A room a Studio rents out to others for their shoots.
_Avoid_: Studio (that is the business), room, location (a place to shoot outside)

## Money a studio earns

"Revenue" is not a term here: it has meant all three of the figures below at
different times. Name the figure.

**Booked**:
The quoted value of the Billable bookings whose shoot falls in a period, before
any invoice exists. In German UI copy: *Gebucht*.
_Avoid_: Revenue, pipeline

**Invoiced**:
The total of the invoices issued in a period, net of Storno. In German UI copy:
*In Rechnung gestellt*.
_Avoid_: Revenue, sales, billed

**Collected**:
The total of the payments that succeeded in a period, counted in the month the
money arrived. In German UI copy: *Eingegangen*.
_Avoid_: Revenue, received, paid (as a total)

**Average booking value**:
Booked divided by the number of Billable bookings in the same period. In German
UI copy: *Durchschnittlicher Buchungswert*.
_Avoid_: Average order value, average revenue

**Uncollected**:
What a Billable booking's quote has still to bring in: its quoted value less what has been paid for it, never below zero. An Enquiry or a booking that is Not happening has nothing Uncollected.
_Avoid_: Open balance, remaining, Outstanding (that is an invoice's)

**Billable**:
A booking that will happen or has happened: confirmed, postponed or completed. An
Enquiry is never Billable. In German UI copy: *Feste Buchung*.
_Avoid_: Active (when money is meant)

**Not happening**:
A booking that was cancelled or declined. In German UI copy: *Findet nicht
statt*; a cancelled booking is *Abgesagt*, a declined one *Abgelehnt*.
_Avoid_: Inactive, closed

## Invoices and their settlement

**Storno**:
The negative counter-document that legally withdraws an issued invoice. It never
replaces or deletes the original, and the two net to zero.
_Avoid_: Credit note, refund, cancellation

**Storniert**:
An invoice that a Storno has withdrawn. It stays on record and is never paid.
Only ever an invoice: a cancelled booking is *Abgesagt*.
_Avoid_: Cancelled invoice, deleted invoice

**Live invoice**:
An issued invoice that is neither a Storno nor Storniert. It is the only kind of
invoice a Customer can owe money on.
_Avoid_: Active invoice, valid invoice

**Outstanding**:
What is still owed on a Live invoice: its total minus its succeeded payments.
In German UI copy: *Noch offen*.
_Avoid_: Balance, remaining

**Collectable**:
A Live invoice with an Outstanding amount above zero.
_Avoid_: Payable, open

**Due date**:
The day by which a Live invoice is to be paid.
_Avoid_: Deadline, payment date

**Overdue**:
A Collectable invoice whose Due date has passed. In German UI copy: *Überfällig*.
_Avoid_: Late, unpaid

**Carried-over payment**:
A payment made on an invoice that was later Storniert. It counts against the same
booking's Live invoices, oldest first, so the Customer is never asked to pay twice.
_Avoid_: Refund, transfer

**Credit**:
Money Collected for a booking beyond what its Live invoices ask for. The studio
holds it until a new invoice uses it or it is paid back.
_Avoid_: Overpayment, balance, credit note

**Settlement**:
Where an invoice (or all invoices of one booking) stands: whether it is live, what
is Outstanding, whether it is Overdue, and which period it counts in.
_Avoid_: Billing status

**Billing**:
A studio paying the platform for its plan. Never a Customer paying a studio.
_Avoid_: Using it for invoices or payments between a studio and its Customers

**Commission**:
The share Fotolio keeps of a payment a Customer makes to a Studio through Stripe.
Only the Starter plan has one; a payment the Studio records itself carries none.
_Avoid_: Fee (unqualified), cut; using it for money Fotolio pays out

**Studio referral**:
A Studio bringing another photography business to Fotolio as a new Studio.
_Avoid_: Referral (unqualified), invitation (that adds staff to a Studio)

## Marketing pages

**Band**:
One full-width stripe of the landing page: the nav, a section, or the footer.
_Avoid_: Block, strip, panel

**Band tone**:
Whether a Band changes with the visitor's theme. Each Band declares one of two
values (`data-tone` in the markup):
- **Follows the theme**: light in light mode, dark in dark mode (`theme`).
- **Dark in both themes**: charcoal whatever the theme (`dark`).
_Avoid_: Dark section, dark room (as a type of Band), inverted

## Studios, Customers and what reaches them

**Studio**:
One photographer's business on Fotolio: one tenant, with its own Customers,
bookings and plan.
_Avoid_: Tenant (in UI copy), account, photographer (for the business)

**Customer**:
A person a Studio photographs or may photograph: whoever sent an Enquiry, holds
a booking or logs in to the portal.
_Avoid_: `client` in new code; the existing `client` names stay until #57

**Customer message**:
An email from a Studio to one of its Customers, written in the Customer's
language. Composed only in the `messaging` module.
_Avoid_: Notification, mail, email (as the concept)

**Notification**:
A message from Fotolio to a Studio about something that happened in it, such as
a new Enquiry. Never sent to a Customer.
_Avoid_: Customer message, alert

**Personal note**:
Optional plain text a photographer adds to one send action of a Customer
message, at most 1000 characters. It is never stored after delivery.
_Avoid_: Comment, custom message, note (unqualified)

## Enquiries and first contact

**Enquiry**:
Any request to photograph a Customer before the Studio takes the work on, however
it arrives. In code today it is a `Lead` (anonymous, from the bio-link form or
entered by hand) or an `InquiryRequest` (signed in, from the portal). In German
UI copy: *Anfrage*.
_Avoid_: Lead (as the concept), inquiry, request

**Enquiry source**:
Where an Enquiry came from: the studio's public request form, the same form
reached through its Instagram bio link, an Instagram DM, the Customer portal, or
entered by hand by the studio. In code: `EnquirySource` (`FORM`, `INSTAGRAM_BIO`,
`INSTAGRAM_DM`, `MANUAL`), stored in `leads.source`; a portal request lives in
`inquiry_requests` and is reported as `PORTAL`.
_Avoid_: Channel, origin, referrer, lead source, the raw `ref` (it is mapped, never stored)

**Won enquiry**:
An Enquiry that became a Billable booking. One whose booking was cancelled or
declined is not won. In German UI copy: *Gewonnene Anfrage*.
_Avoid_: Converted, became a booking, conversion

**Customer referral**:
A Customer bringing a friend to a Studio as a new Enquiry.
_Avoid_: Referral (unqualified), recommendation

**Win rate**:
The share of the Enquiries that arrived in a period that were won. In German UI
copy: *Abschlussquote*.
_Avoid_: Conversion rate, close rate

**Instagram connection**:
A Studio's link to its own professional Instagram account, which lets Fotolio read
and answer that account's DMs.
_Avoid_: Instagram integration, Instagram account (for the link), Meta login

**Automated reply**:
A message software sends in the Studio's name without a person writing it. It is
always labelled as automated.
_Avoid_: Auto-responder, auto-reply, bot message
