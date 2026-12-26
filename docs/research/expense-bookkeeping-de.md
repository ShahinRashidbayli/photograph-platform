# What German bookkeeping requires of a photographer's expense records and receipts

Research for issue #324 (Wayfinder map #312, Expenses & profit). Researched 2026-12-26.

> **Research, not tax advice.** This note collects what primary sources say and
> marks where we are reading them for Fotolio's case. A Steuerberater should
> check the category mapping, the account mapping and the depreciation defaults
> before anything ships.

**Question.** A self-employed photographer or small Studio in Germany, mostly
on an Einnahmenüberschussrechnung (EÜR), some as GmbH or UG. What must an
expense record hold? How long and in what form must receipts be kept, and what
does "unalterable" mean for an app that stores them? How does Vorsteuer work
for a Studio that charges VAT against one under § 19 UStG? When is equipment
depreciated rather than expensed? Which categories does the Anlage EÜR use?
What does a tax advisor expect to receive?

**How to read the labels.**

- **Settled**: the text of a statute or regulation.
- **Administration view**: BMF letters (GoBD, UStAE changes), the EStR/EStH,
  the official Anlage EÜR and its Anleitung, and the BMF AfA table. They bind
  the tax offices, not the courts. In practice they are what an auditor applies.
- **DATEV**: DATEV's own product and developer documentation.
- **Interpretation**: our reading for Fotolio. Nobody has ruled on Fotolio.
- **Open (not confirmed)**: we looked and could not confirm it from a primary
  source. Collected at the end.

**Sources.** Primary only: statutes on gesetze-im-internet.de and in the
Bundesgesetzblatt, BMF letters and forms, the BMF's official AO and EStG
handbooks, and DATEV's developer portal and product pages. Labels like
[AO-147] link to the source and resolve in the list at the end.

---

## Short answer

1. **An expense record is a Beleg plus a record of it.** Every business
   transaction needs a Beleg (receipt or invoice). Where none exists, the Studio
   writes its own (Eigenbeleg) [GOBD] (Rz. 61). The record carries a unique
   number, the date, the amount, the issuer, what was bought, and a link to the
   Beleg [GOBD] (Rz. 37, 71-72, 77). Some expenses need more: gifts and client
   meals are recorded separately with recipients or participants and occasion
   [ESTG-4] (Abs. 5 Nr. 2, Abs. 7). Equipment expensed above €250 net goes into
   a register [ESTG-6] (Abs. 2).
2. **Receipts: 8 years. The records themselves: 10 years.** Since 1 January
   2025, Buchungsbelege are kept 8 years. Books and records (Aufzeichnungen),
   and the working instructions that explain them, are kept 10 years
   [AO-147] (Abs. 3) [BEG-IV]. The clock starts at the end of the calendar year
   [AO-147] (Abs. 4). It does not run out while the tax assessment period is
   still open [AO-147] (Abs. 3 Satz 5).
3. **Form.** Keep a receipt in the format it arrived in: an e-invoice as its
   XML, a PDF as the PDF. A scan of paper must match the original as an image
   [AO-147] (Abs. 2) [GOBD] (Rz. 119, 130-131).
4. **"Unalterable" means no silent change or deletion.** Every change must leave
   both the original and the fact of the change visible. The change log itself
   must be unalterable. A plain file store is "regularly" not enough
   [AO-146] (Abs. 4) [GOBD] (Rz. 58-59, 107-111). The Studio stays responsible
   even when Fotolio does the storing [GOBD] (Rz. 21). No certificate binds the
   tax office [GOBD] (Rz. 179-181).
5. **Vorsteuer only for a Regelbesteuerer.** A Studio that charges VAT deducts
   the VAT on its purchases if it holds a proper invoice [USTG-15] (Abs. 1
   Nr. 1). A § 19 Kleinunternehmer's sales are tax-free since 2025, so it gets
   no Vorsteuer [USTG-19] (Abs. 1) [USTG-15] (Abs. 2 Nr. 1) [BMF-KU-2025]. On
   the Anlage EÜR the Regelbesteuerer enters expenses net, with paid Vorsteuer
   on its own line. The Kleinunternehmer enters them gross [EUER-2026].
6. **Depreciate or expense.** Up to €800 net per item: expense at once (GWG).
   Above that: spread over the useful life (AfA) [ESTG-6] (Abs. 2) [ESTG-7].
   The BMF table gives cameras 7 years [AFA-AV] (6.14.4). Computers and their
   peripherals may use a 1-year life and be written off in the year of purchase
   [BMF-HW-2022]. The €800 test always uses the net price, even for a
   Kleinunternehmer [ESTR-9B] (Abs. 2).
7. **The Anlage EÜR 2026** has about 40 fixed expense lines (Zeilen 24 to 76).
   Some are limited in deduction (gifts, meals, home office, car)
   [EUER-2026]. Fotolio's roadmap categories do not map one to one onto these
   lines (section 5).
8. **What a tax advisor on DATEV wants:** the receipt images in "Belege online"
   (part of DATEV Unternehmen online), ideally with structured data that becomes
   booking suggestions. They come in through the DATEV XML-Schnittstelle online
   (a ZIP, uploaded with the free DATEV Belegtransfer app or by API), or as
   bookings in the DATEV-Format (EXTF CSV) that link to those images
   [DATEV-XML] [DATEV-FORMAT] [DATEV-UC-RDS].

---

## 1. What an expense record must hold

### Settled

- Bookings and records must be made "einzeln, vollständig, richtig, zeitgerecht
  und geordnet". Cash in and out is recorded daily [AO-146] (Abs. 1).
- An expense is a Betriebsausgabe if "durch den Betrieb veranlasst"
  [ESTG-4] (Abs. 4).
- EÜR timing: an expense counts in the year it is paid (Abfluss)
  [ESTG-11] (Abs. 2 Satz 1). Regularly recurring expenses paid "kurze Zeit"
  before or after year end count in the year they belong to
  [ESTG-11] (Abs. 1 Satz 2, Abs. 2 Satz 2).
- Client meals (Bewirtung) are 70 % deductible. The Studio must record "Ort,
  Tag, Teilnehmer und Anlass der Bewirtung sowie Höhe der Aufwendungen". For a
  restaurant, occasion and participants plus the bill are enough
  [ESTG-4] (Abs. 5 Satz 1 Nr. 2).
- Gifts and meals must be recorded "einzeln und getrennt von den sonstigen
  Betriebsausgaben". Otherwise they are not deductible [ESTG-4] (Abs. 7).
- Equipment expensed as a GWG above €250 goes into "ein besonderes, laufend zu
  führendes Verzeichnis" with the acquisition date and cost. Not needed if the
  books show the same [ESTG-6] (Abs. 2).
- A Regelbesteuerer must record the net amounts of purchases made for the
  business and the VAT on them [USTG-22] (Abs. 2 Nr. 5). A Kleinunternehmer
  records only what it received for its own sales [USTDV-65].

### Administration view

- **Every transaction needs a Beleg.** "Ist kein Fremdbeleg vorhanden, muss ein
  Eigenbeleg erstellt werden" [GOBD] (Rz. 61).
- **What a Beleg must carry** [GOBD] (Rz. 77):
  - a unique Belegnummer (an index or document ID will do; the supplier's
    invoice number will do if it is unique);
  - issuer and recipient (relaxed for small receipts under § 33 UStDV);
  - the amount, or the quantities and values that produce it;
  - currency and exchange rate for foreign currency;
  - the Belegdatum.
- The record must also say what the transaction was and who the counterparty
  was, "soweit zumutbar" [GOBD] (Rz. 37).
- **Link between Beleg and record.** It needs a unique key (index, document ID)
  that the record carries, so an auditor can go from the receipt to the record
  and back [GOBD] (Rz. 71-72). Useful extras to keep: payment method (cash or
  not), discounts, and the reason for any tax exemption [GOBD] (Rz. 79).
- **Timeliness.** Recording non-cash transactions within ten days "ist
  unbedenklich". Cash is recorded daily [GOBD] (Rz. 47-48).
- **The ten-day rule.** "Kurze Zeit" means up to ten days. Within those ten
  days the payment must be both due and made [ESTH-11]. Examples:
  - January rent due on 1 January and paid on 28 December counts in the new
    year.
  - A December VAT prepayment paid by 10 January counts in the old year
    [EUER-2026] (Anleitung, Zeile 59).
- **Mixed private and business use.** Only the business share goes on the
  Anlage EÜR, e.g. for a phone contract [EUER-2026] (Anleitung, Betriebsausgaben).
- **Gifts.** Gifts to non-employees are deductible only up to €50 per recipient
  per year. The recipient must appear on the Beleg or in the records, except
  for give-aways such as pens [EUER-2026] (Anleitung, Zeilen 63-68).
- **Digital meal receipts.** A digital Bewirtung Eigenbeleg is accepted only
  if all of these hold [BMF-BEWIRTUNG-2025] (Rz. 19-22):
  - it is created promptly and the creation time is recorded;
  - the Studio signs or approves it electronically, and that time is recorded
    too;
  - it cannot be changed afterwards without a record of the change;
  - it is linked to the restaurant bill (a unique index will do);
  - it is stored under the GoBD and described in the Verfahrensdokumentation.
- **Assets.** Assets go into a running register with acquisition date, cost
  and depreciation taken [EUER-2026] (Anleitung, Zeilen 32-39, citing § 4
  Abs. 3 Satz 5 EStG). On the form this is the Anlage AVEÜR, a "notwendiger
  Bestandteil" of the EÜR [EUER-2026] (cover letter).

### Interpretation: the fields a Fotolio expense needs

| Field | Why |
|---|---|
| Unique number (Fotolio ID) | GoBD Rz. 71, 77 |
| Supplier name (and address for invoices over €250) | GoBD Rz. 77; § 14 Abs. 4 Nr. 1 UStG for Vorsteuer |
| Supplier's invoice number | Needed to check the Vorsteuer invoice |
| Receipt date | GoBD Rz. 77 |
| Supply date, if it differs | Decides the Vorsteuer period (§ 15 UStG) |
| Payment date and method (bank, cash, private card) | § 11 EStG Abfluss; cash daily; a private payment is an Einlage |
| What was bought | GoBD Rz. 37 |
| Gross, net and VAT per rate (Regelbesteuerer) or gross only (Kleinunternehmer) | § 22 UStG; Anleitung Betriebsausgaben |
| Currency and rate if not EUR | GoBD Rz. 77 |
| Category, mapped to an Anlage EÜR line | Section 5 |
| Business-use share for mixed costs | Anleitung Betriebsausgaben |
| Asset fields: GWG, pool or AfA, useful life, start month | §§ 6, 7 EStG |
| Gift: recipient. Meal: occasion, participants, signed-off Eigenbeleg | § 4 Abs. 5, 7 EStG; BMF 19.11.2025 |
| Link to the receipt file(s) | GoBD Rz. 71-72 |
| Change history | § 146 Abs. 4 AO; GoBD Rz. 58-59 |

---

## 2. Retention: how long, in what form, and "unalterable"

### Settled

- **What must be kept** [AO-147] (Abs. 1):
  - books and records (Bücher und Aufzeichnungen), plus the working
    instructions and organisation documents needed to understand them (Nr. 1);
  - received and sent business letters (Nr. 2, 3);
  - Buchungsbelege (Nr. 4);
  - other documents relevant for tax (Nr. 5).
- **How long** [AO-147] (Abs. 3):

  | Documents | Period |
  |---|---|
  | Nr. 1: books, records, working instructions | 10 years |
  | Nr. 4: Buchungsbelege | 8 years |
  | Everything else, including business letters | 6 years |

- **The Buchungsbelege change.** It came with the Viertes
  Bürokratieentlastungsgesetz of 23 October 2024 (BGBl. 2024 I Nr. 323), which
  cut the period from ten to eight years [BEG-IV] (Art. 3 Nr. 4).
  - It applies to every document whose old ten-year period had not run out on
    31 December 2024 [EGAO-19A] (Abs. 2).
  - Banks, insurers and securities firms keep the old rule
    [EGAO-19A] (Abs. 3).
  - The same cut was made for merchants in § 257 Abs. 4 HGB [HGB-257] and for
    invoices in § 14b Abs. 1 UStG [USTG-14B] [USTG-27] (Abs. 40).
- **When the clock starts and stops.**
  - It starts at the end of the calendar year in which the Beleg arose or the
    record was made [AO-147] (Abs. 4).
  - It does not run out "soweit und solange die Unterlagen für Steuern von
    Bedeutung sind, für welche die Festsetzungsfrist noch nicht abgelaufen
    ist" [AO-147] (Abs. 3 Satz 5).
- **Worked example** (Interpretation of the above):
  - A receipt dated 2026 may be destroyed from 1 January 2035.
  - The 2026 expense records may be destroyed from 1 January 2037.
  - Both only if no assessment is still open.
  - Today (end of 2026), receipts from 2017 and earlier may go. Receipts from
    2018 may go from 1 January 2027.
- **Form.** Documents other than annual accounts may be kept "als Wiedergabe
  auf einem Bildträger oder auf anderen Datenträgern" if two things hold
  [AO-147] (Abs. 2):
  1. Received letters and Buchungsbelege match the original as an image
     ("bildlich"). Everything else matches in content.
  2. They are available at any time for the whole period, can be made readable
     without delay, and can be analysed by machine.
- **Unalterable.** A booking or record "darf nicht in einer Weise verändert
  werden, dass der ursprüngliche Inhalt nicht mehr feststellbar ist". The rule
  also forbids changes that leave it unclear whether they were made at once or
  later [AO-146] (Abs. 4). Records may be kept on data carriers if they stay
  available and readable [AO-146] (Abs. 5).
- **Data access.** In an audit the tax office may [AO-147] (Abs. 6):
  - look into the system itself;
  - have the Studio run analyses for it;
  - demand the data "in einem maschinell auswertbaren Format".
- **Invoices.** Invoices must keep "Echtheit der Herkunft", "Unversehrtheit"
  and "Lesbarkeit" for the whole period [USTG-14] (Abs. 3) [USTG-14B].

### Administration view (GoBD)

The GoBD are the BMF letter of 28 November 2019, amended on 11 March 2024 and
on 14 July 2025. The July 2025 version has applied since 14 July 2025
[GOBD] (Rz. 182-185) [GOBD-2025]. We found no later amendment. The BMF's AO
handbook for 2026 shows the July 2025 text [GOBD].

- **EÜR is covered.** Taxpayers on § 4 Abs. 3 EStG must also keep records and
  documents under § 147 Abs. 1 AO [GOBD] (Rz. 115).
- **No silent change.**
  - Changes and deletions must be logged so that § 146 Abs. 4 AO holds
    [GOBD] (Rz. 58-59).
  - Information that has entered processing (Beleg, record, booking) may not
    be "unterdrückt oder ohne Kenntlichmachung überschrieben, gelöscht,
    geändert oder verfälscht" [GOBD] (Rz. 108).
  - Unalterability can be achieved by hardware, by software ("Sicherungen,
    Sperren, Festschreibung, Löschmerker, automatische Protokollierung,
    Historisierungen, Versionierungen") or by organisation (access rights)
    [GOBD] (Rz. 110).
  - Storing files in a file system "erfüllt die Anforderungen der
    Unveränderbarkeit regelmäßig nicht" without extra measures
    [GOBD] (Rz. 110).
  - Later changes must leave the original content and the fact of the change
    visible. Master data changes must not change the meaning of older records;
    historise them if needed. "Auch eine Änderungshistorie darf nicht
    nachträglich veränderbar sein" [GOBD] (Rz. 111).
- **Keep the received format.**
  - Electronic documents are kept in the form in which they arrived and may not
    be deleted before the period ends. A PDF invoice received by email may not
    be kept only as a printout [GOBD] (Rz. 119).
  - Incoming electronic Belege are kept "in dem Format, in dem sie empfangen
    wurden (z. B. Rechnungen im XML-Format …)". Converting them is allowed only
    under the conditions of Rz. 135 [GOBD] (Rz. 131).
  - For an e-invoice, the structured part is enough. The human-readable part
    (e.g. the PDF of a ZUGFeRD invoice) is needed only if it carries extra
    tax-relevant information such as booking notes
    [GOBD] (Rz. 119, 125, 131) [GOBD-2025].
  - For received structured data, content match replaces image match
    [GOBD] (Rz. 118).
- **Scanning and phone photos.**
  - Paper may be scanned or photographed, smartphones included. The image must
    match the original. OCR text must be kept after it has been checked
    [GOBD] (Rz. 130).
  - The scanning process must be documented: who scans, when, what, and how
    quality is checked [GOBD] (Rz. 136).
  - No electronic signature or timestamp is required [GOBD] (Rz. 138).
  - After scanning, further work uses the digital copy [GOBD] (Rz. 139). The
    paper may then be destroyed unless another law requires the original
    [GOBD] (Rz. 140).
- **Leaving a system.** If data moves out of the production system, or the
  system is switched off, the old system need not be kept only if the data
  stays complete and machine-readable. Keeping only "Datenextrakten, Reports
  oder Druckdateien" is not allowed where data is lost [GOBD] (Rz. 142-144).
- **Verfahrensdokumentation.** Each DV system needs a procedure description
  that an expert third party can follow in reasonable time [GOBD] (Rz. 151).
- **Responsibility.** "Allein der Steuerpflichtige" is responsible, also when
  bookkeeping is outsourced to a Steuerberater or a data centre
  [GOBD] (Rz. 21).
- **No certificates.** The tax office gives no "Positivtestate" for
  bookkeeping systems. Third-party "Zertifikate" do not bind it
  [GOBD] (Rz. 179-181).
- **Payment-processor notices.** A payment processor's technical proof of a
  payment need not be kept, unless it is used as a Buchungsbeleg or is the only
  settlement with that processor [GOBD] (Rz. 121) [GOBD-2025].
- **For VAT alone,** storing an e-invoice outside a GoBD-compliant system is
  "regelmäßig kein Verstoß" against § 14b UStG, if the structured part stays
  intact in its original form [BMF-ERECH-2025] (Abschnitt 14b.1 Abs. 1 UStAE).
  The GoBD still apply for income tax.

### Interpretation: what this means for an app that stores receipts

1. **Edits.** An expense that has been recorded is never overwritten. Edits
   create a new version. The old version and who changed what, when, stay
   visible. The history itself is append-only.
2. **Deletes.** Within the retention period, "delete" is a reversal or a
   deletion marker, not a hard delete. The same holds for the receipt file.
3. **Storage.** Receipt files go to storage that cannot be overwritten or
   deleted before the period ends, for example object lock or a write-once
   bucket, with a hash per file. A normal bucket where Fotolio or the Studio
   can replace objects is the "file system" case of Rz. 110.
4. **Formats.** Store the original as received: XML for an e-invoice, the PDF
   as sent, the photo for a phone capture. Derived images and OCR are extras.
   Turning an XML e-invoice into an image and dropping the XML breaks Rz. 125
   and 131.
5. **Two clocks per expense.** The record stays 10 years (§ 147 Abs. 1 Nr. 1).
   The receipt stays 8 years (Nr. 4). Both count from year end. Neither may be
   purged while the Studio's assessment is open, and Fotolio cannot know that.
   So purging after the minimum should be the Studio's explicit act, not an
   automatic job.
6. **Category changes.** Renaming or remapping a category must not change the
   meaning of past expenses (Rz. 111). Version categories, or copy the Anlage
   EÜR line onto each expense.
7. **Export when leaving.** A Studio that cancels must be able to take
   everything with it: records, receipts in their original formats, and the
   change history, in machine-readable form. Otherwise Rz. 142-144 is broken,
   and Fotolio would hold the data for up to 10 years.
8. **Verfahrensdokumentation.** The Studio needs one. Fotolio can supply its
   part: how capture, storage, versioning and export work.
9. **GDPR erasure vs retention.** Receipts can hold personal data, e.g. a sole
   trader's name or meal participants. GDPR Art. 17(3)(b) exempts processing
   needed to meet a legal obligation [GDPR]. A personal-data eraser must keep
   retained expenses and receipts until both clocks have run. The repo's
   `PersonalDataEraser` pattern fits only if the eraser knows these dates.

---

## 3. Vorsteuer: a Regelbesteuerer against a § 19 Studio

### Settled

- **The deduction.** A business may deduct "die gesetzlich geschuldete Steuer
  für Lieferungen und sonstige Leistungen, die von einem anderen Unternehmer
  für sein Unternehmen ausgeführt worden sind" [USTG-15] (Abs. 1 Nr. 1).
  - It needs an invoice under §§ 14, 14a in the Studio's hands.
  - For advance payments, the tax is deductible once the invoice is held and
    the payment made.
- **Timing differs from the EÜR.** Apart from advance payments, the right
  turns on the supply and the invoice, not the payment. The EÜR turns on the
  payment (§ 11 EStG).
- **Limits.**
  - An item used less than 10 % for business is not acquired "für das
    Unternehmen" [USTG-15] (Abs. 1 Satz 2).
  - Vorsteuer on non-deductible costs under § 4 Abs. 5 EStG is excluded.
    Bewirtung is the exception: its VAT stays deductible although only 70 %
    counts for income tax [USTG-15] (Abs. 1a).
  - Vorsteuer is excluded for purchases used for "steuerfreie Umsätze"
    [USTG-15] (Abs. 2 Satz 1 Nr. 1).
- **What a proper invoice must show** [USTG-14] (Abs. 4):
  - supplier's and recipient's name and address;
  - the supplier's Steuernummer or USt-IdNr.;
  - the issue date and a unique sequential number;
  - quantity and kind of goods, or scope and kind of service;
  - the date of supply;
  - the net amount by tax rate;
  - the tax rate and the tax amount.
- **Small-amount invoices** (Kleinbetragsrechnung, gross total up to €250)
  need only the supplier's full name and address, the date, the goods or
  service, and gross amount plus tax rate [USTDV-33]. Most fuel, parking and
  shop receipts are of this kind.
- **The § 19 reform (since 1 January 2025).**
  - A Kleinunternehmer's sales are tax-free ("steuerfrei") if total turnover
    was at most €25,000 last year and stays at most €100,000 this year
    [USTG-19] (Abs. 1).
  - The Studio may waive the scheme. The waiver binds it for at least five
    calendar years [USTG-19] (Abs. 3).
  - Because those sales are now tax-free, the general exclusion for tax-free
    sales applies [USTG-15] (Abs. 2 Satz 1 Nr. 1).

### Administration view

- **No Vorsteuer for a Kleinunternehmer.** The BMF says so outright: "Ein
  Unternehmer ist nicht zum Vorsteuerabzug aus Eingangsleistungen berechtigt,
  die er zur Ausführung von der Steuerbefreiung für Kleinunternehmer nach § 19
  Abs. 1 oder 4 UStG … unterliegenden Ausgangsumsätzen verwendet"
  [BMF-KU-2025] (new Abschnitt 15.2 Abs. 3 Nr. 3 UStAE).
- **Where non-deductible VAT goes.** It becomes part of the asset's cost
  [ESTR-9B] (Abs. 1).
- **On the Anlage EÜR** [EUER-2026] (Anleitung, Betriebsausgaben and
  Zeilen 58-59):
  - Expenses are entered net, and the Vorsteuer paid goes into Zeile 58 when
    paid.
  - "Kleinunternehmer geben den Bruttobetrag an." Expenses whose Vorsteuer is
    excluded are also entered gross.
  - VAT paid to the tax office goes into Zeile 59, with the ten-day rule.
  - VAT collected and VAT refunded count as income (Zeilen 17, 18)
    [ESTH-9B].
- **E-invoices since 2025.**
  - Every domestic business, a § 19 Studio included, must be able to receive
    e-invoices. An ordinary email inbox is enough [BMF-ERECH-2025]
    (Abschnitt 14.5 Abs. 5 UStAE).
  - Small-amount invoices, Kleinunternehmer invoices and tickets may always
    stay "sonstige Rechnungen" [BMF-ERECH-2025] (Rz. 22).
  - For e-invoices, the Vorsteuer comes only from the structured part
    [BMF-ERECH-2025] (Abschnitt 14.4 Abs. 4a UStAE).
  - Once the transition ends, a supplier that should have sent an e-invoice but
    sent a PDF has not issued a proper invoice, "so dass diese Rechnung dem
    Grunde nach nicht zum Vorsteuerabzug berechtigt" until it is corrected
    [BMF-ERECH-2025] (Abschnitt 15.2a Abs. 1 UStAE).
  - **Transition.** Sales up to 31 December 2026 may still be invoiced on paper
    or as a PDF. Sales in 2027 may be too, if the issuer's 2026 turnover was at
    most €800,000 [USTG-27] (Abs. 38). From 2027, and for everyone from 2028, a
    Regelbesteuerer Studio will receive more and more XML invoices that only
    count for Vorsteuer in that form.

### Interpretation

- **For a Regelbesteuerer**, an expense is three amounts: net, Vorsteuer, gross.
  The Vorsteuer is claimed in the VAT return (UStVA) for the period of supply
  and invoice. On the EÜR it shows when paid. An app that stores only gross
  amounts can feed neither.
- **For a § 19 Studio**, an expense is one gross amount. Asking it for VAT is
  noise.
- **Tax mode decides the expense form.** The repo already stores the Studio's
  tax mode (`TaxMode.KLEINUNTERNEHMER` / `REGELBESTEUERUNG` on `Tenant`). The
  expense form should key off it.
- **The invoice check.** An invoice over €250 must name the Studio as recipient
  for the Vorsteuer to count. A receipt-capture flow can warn when it does not.

---

## 4. Depreciate or expense: the thresholds, with a camera example

### Settled

- **AfA.** An asset used for more than a year is written off evenly over its
  "betriebsgewöhnliche Nutzungsdauer". In the year of purchase the amount drops
  by one twelfth for each full month before the purchase month
  [ESTG-7] (Abs. 1).
- **Degressive AfA.** For movable assets bought after 30 June 2025 and before
  1 January 2028, the Studio may choose declining balance instead: up to three
  times the linear rate, at most 30 % [ESTG-7] (Abs. 2).
- **GWG.** Movable, separately usable assets costing at most €800 "vermindert
  um einen darin enthaltenen Vorsteuerbetrag" may be expensed in full in the
  year of purchase. Above €250 they go into the register [ESTG-6] (Abs. 2).
- **Sammelposten.** As an alternative, assets above €250 and up to €1,000 go
  into a yearly pool written off by one fifth over five years
  [ESTG-6] (Abs. 2a).
- **EÜR.** It must apply §§ 6 Abs. 2, 2a and AfA [ESTG-4] (Abs. 3 Satz 3).

### Administration view

- **Net test.** Whether a threshold is crossed is "stets" judged on the net
  price. "Ob der Vorsteuerbetrag umsatzsteuerrechtlich abziehbar ist, spielt in
  diesem Fall keine Rolle" [ESTR-9B] (Abs. 2). For a Kleinunternehmer the cost
  booked is still gross [ESTR-9B] (Abs. 1).
- **Pool or GWG, not both.** The pool choice applies to all of a year's assets.
  In a pool year only items up to €250 can be expensed at once
  [EUER-2026] (Anleitung, Zeile 38).
- **Computers and software: 1 year.** For computer hardware "einschließlich
  der dazu gehörenden Peripheriegeräte" and operating or application software,
  a useful life of one year may be used [BMF-HW-2022] (Rz. 1-5).
  - It is not a special write-off. The items still go into the asset register
    (Anlage AVEÜR) [BMF-HW-2022] (Rz. 1.1-1.2) [EUER-2026] (Anleitung,
    Zeilen 32-39).
  - The full amount may be taken in the year of purchase, without the monthly
    cut [BMF-HW-2022] (Rz. 1.4).
  - It applies to financial years ending after 31 December 2020 and replaced
    the letter of 26 February 2021 [BMF-HW-2022] (Rz. 6).
  - The peripherals list names "Kamera" among input devices next to keyboard,
    mouse, scanner and microphone [BMF-HW-2022] (Rz. 3).
- **Cameras: 7 years.** The BMF's AfA table for general assets lists
  "Foto-, Film-, Video- und Audiogeräte (… Kameras, Monitore u.ä.)" with
  7 years. "Workstations, Personalcomputer, Notebooks und deren
  Peripheriegeräte" have 3 years there, overtaken by the 1-year letter
  [AFA-AV] (6.14.3.2, 6.14.4) [BMF-HW-2022] (Rz. 8).
- **§ 7g special write-off.** Up to 40 % extra over the first five years, if
  the previous year's profit was at most €200,000 and the asset is used at
  least 90 % for the business [EUER-2026] (Anleitung, Zeilen 32-39).

### Interpretation: which camera rule applies

We read "Kamera" in the 2022 letter as a computer input device, such as a
webcam or document camera. A photographer's camera body works on its own and
falls under the AfA table's "Kameras", 7 years. Whether a camera body may use
the 1-year rule is **open (not confirmed)**: we found no ruling either way, and
a Studio that wants it should ask its advisor.

### Worked example

A Studio buys a mirrorless camera body on 10 May 2026 for €2,380 gross
(€2,000 net + €380 VAT), paid the same day.

| | Regelbesteuerer | § 19 Kleinunternehmer |
|---|---|---|
| Vorsteuer | €380 in the UStVA for May 2026; €380 in Anlage EÜR Zeile 58 for 2026 | none |
| GWG? | No: €2,000 net > €800 | No: the net test gives €2,000 > €800 |
| Sammelposten? | No: > €1,000 | No |
| Cost to depreciate | €2,000 | €2,380 (VAT is part of the cost) |
| Linear AfA, 7 years | €285.71 a year; 2026: 8/12 = **€190.48** | €340 a year; 2026: 8/12 = **€226.67** |
| Degressive (bought after 30.06.2025) | 30 %: €2,000 × 30 % × 8/12 = **€400** in 2026 | €2,380 × 30 % × 8/12 = **€476** in 2026 |
| Where on the form | Anlage AVEÜR, then Anlage EÜR Zeile 34 | same |

Two more items bought the same day:

- **A lens at €833 gross (€700 net).** A GWG for both Studios, because the net
  test gives €700 ≤ €800.
  - Regelbesteuerer: expense €700 in Zeile 37, plus €133 Vorsteuer in
    Zeile 58.
  - Kleinunternehmer: expense the full €833 in Zeile 37.
  - Either way it is above €250, so it goes into the GWG register unless the
    books show the date and cost.
- **A laptop at €1,800 net.** With the 1-year rule it may be written off in
  full in 2026. It is still listed in the Anlage AVEÜR.

---

## 5. The Anlage EÜR categories

### Administration view

The BMF published the Anlage EÜR 2026, the Anlage AVEÜR and the Anleitung on
1 September 2026 [EUER-2026]. The EÜR is filed electronically in the
prescribed data format. Paper is allowed only on request, for hardship
[ESTDV-60] (Abs. 4) [EUER-2026]. Expense lines, Zeilen 24 to 76:

| Zeile | Line |
|---|---|
| 24-27 | Flat-rate allowances for certain professions and farming |
| 29 | Waren, Rohstoffe und Hilfsstoffe |
| 30 | Bezogene Fremdleistungen (incl. "Kosten für freie Mitarbeiter") |
| 31 | Ausgaben für eigenes Personal |
| 32-34 | AfA: buildings, intangibles, movable assets (from Anlage AVEÜR) |
| 35-36 | § 7b / § 7g special write-offs, § 7g reductions |
| 37 | GWG (§ 6 Abs. 2) |
| 38 | Auflösung Sammelposten (§ 6 Abs. 2a) |
| 39 | Restbuchwerte of assets sold or scrapped |
| 40 | Miete/Pacht für Geschäftsräume |
| 41 | Doppelte Haushaltsführung |
| 42-43 | Other costs of business premises (of which repairs) |
| 44 | Telekommunikation (Telefon, Internet) |
| 45 | Übernachtungs- und Reisenebenkosten |
| 46 | Fortbildungskosten (ohne Reisekosten) |
| 47 | Rechts- und Steuerberatung, Buchführung |
| 48 | Miete/Leasing für bewegliche Wirtschaftsgüter (ohne Kfz) |
| 49 | Erhaltungsaufwendungen (Wartung, Reparatur; ohne Gebäude und Kfz) |
| 50 | Beiträge, Gebühren, Abgaben und Versicherungen (ohne Gebäude und Kfz) |
| 51 | Laufende EDV-Kosten (Beratung, Wartung, Reparatur) |
| 52 | Arbeitsmittel (Bürobedarf, Porto, Fachliteratur) |
| 53-54 | Entsorgung; Verpackung und Transport |
| 55 | Werbekosten (Inserate, Werbespots, Plakate) |
| 56-57 | Schuldzinsen (asset finance; other) |
| 58 | Gezahlte, nach § 15 UStG abziehbare Vorsteuerbeträge |
| 59 | An das Finanzamt gezahlte Umsatzsteuer (ten-day rule) |
| 60 | Rücklagen, stille Reserven, Ausgleichsposten |
| 61 | Übrige unbeschränkt abziehbare Betriebsausgaben |
| 63 | Geschenke (limited: €50 per recipient per year) |
| 64 | Bewirtungsaufwendungen (limited: 70 %) |
| 65 | Verpflegungsmehraufwendungen |
| 66 | Häusliches Arbeitszimmer |
| 67 | Tagespauschale for working at home |
| 68 | Sonstige beschränkt abziehbare Betriebsausgaben |
| 69-74 | Car and other travel costs (leasing; tax, insurance, tolls; other actual costs; private vehicles; commute) |
| 75 | Non-deductible amounts |
| 76 | Summe Betriebsausgaben |

Line numbers come from the 2026 form and its Anleitung. They can move between
years, so an app should store the line's meaning, not its number. The limited
lines 63 to 68 are split into a deductible and a non-deductible part. Amounts
are entered there even when fully deductible or fully non-deductible
[EUER-2026] (Anleitung, Zeilen 63-68).

### Interpretation: Fotolio's roadmap categories against the form

The map's source list (#312, roadmap 3.2) proposes eleven categories. Most map
to one line. Some split by amount or purpose:

| Roadmap category | Anlage EÜR line(s) | Note |
|---|---|---|
| Equipment; Camera & lenses | 37 (GWG), 38 (pool), 34 via AVEÜR (AfA), 48 (rental), 49 (repairs) | Splits by price, and by buy, rent or repair |
| Studio rent | 40 | A home office is not 40 but 66/67 |
| Travel & transport | 45 (hotels, side costs), 65 (meal allowance), 69-74 (car, train, flights) | Three blocks on the form |
| Marketing & advertising | 55 | Gifts to clients go to 63, client meals to 64, both recorded separately |
| Software & subscriptions | 51 or 61; bought licences as assets (1-year rule) | The form does not name SaaS subscriptions; open (not confirmed) |
| Insurance | 50 (car insurance: 70) | |
| Employees & freelancers | 31 (employees), 30 (second shooters, retouchers, assistants) | Two lines |
| Education & workshops | 46 | Travel to a workshop goes to 45 / 69-74 |
| Office | 52 (supplies, postage, books), 44 (phone, internet) | |
| Other | 61 | |
| (missing) Prints, albums, lab costs passed to clients | 29 | Not in the roadmap list |
| (missing) Tax advisor, bookkeeping | 47 | Not in the roadmap list |

Gifts and client meals need categories of their own because the law treats
them differently (§ 4 Abs. 7 EStG). A Regelbesteuerer also needs the Vorsteuer
kept apart (Zeile 58), and the 7 % or 19 % rate on each receipt.

---

## 6. What a tax advisor expects to receive

### DATEV

Most German tax advisors work in DATEV. DATEV offers several ways in.

- **Belege online / DATEV Unternehmen online.** The shared receipt store
  between Studio and advisor. Receipts uploaded there can be linked from the
  advisor's bookings [DATEV-UC-BBS] [DATEV-BBS].
  - Studios upload with DATEV's free tools, e.g. DATEV Upload online
    [DATEV-UPLOAD], or the free DATEV Belegtransfer app [DATEV-XML].
  - Partner software can send receipts automatically through the
    "Belegbilderservice Rechnungswesen". The service is free, but needs a paid
    DATEV Unternehmen online contract, a paid Belege online stock, and a
    supported partner solution [DATEV-BBS].
- **DATEV XML-Schnittstelle online.** "Eine dateibasierte Schnittstelle für
  die Übertragung von strukturierten Rechnungs- und Kassendaten inkl. deren
  digitalisierten Belege an DATEV Unternehmen online" [DATEV-XML].
  - **Package.** A ZIP ("Document-Package") holds a `document.xml`, one ledger
    XML per invoice, and the receipt files.
  - **Size.** Files up to 20 MB each, packages up to 465 MB, 100 MB
    recommended.
  - **Upload.** Either "über die kostenlose App DATEV Belegtransfer oder
    mittels der Online API accounting:dxso-jobs".
  - **Fields.** The ledger format has a record for incoming invoices
    (`accountsPayableLedger`) with date, amount ("Brutto empfohlen"), tax rate,
    invoice ID, supplier name, booking text, and optionally account and tax
    key.
  - **Use.** DATEV's "Rechnungsdatenservice 1.0" turns such data into booking
    suggestions in the advisor's accounting program, with the images linked
    [DATEV-UC-RDS] [DATEV-RDS].
  - **Limits.** DATEV says the XML route is built for Unternehmen online. It
    cannot carry pure G/L-to-G/L bookings or debtor/creditor master data, among
    other things. For full detail in DATEV Rechnungswesen, DATEV points to the
    DATEV-Format [DATEV-XML].
- **DATEV-Format (EXTF Buchungsstapel).** The CSV that Fotolio already writes
  for invoices (`DatevInvoiceExporter`).
  - **Layout.** A header line, a column line, then one booking per line:
    amount, debit/credit, account, contra account, tax key (BU-Schlüssel),
    Belegdatum (TTMM, year from the header), Belegfeld 1, booking text, and so
    on [DATEV-FORMAT] [DATEV-BOOKING].
  - **Belegfeld 1.** At most 36 characters: letters, digits and `$ & % * + - /`
    only. No spaces, umlauts, dots, commas, semicolons or colons
    [DATEV-BOOKING].
  - **Beleglink (field 20).** Links a booking to a receipt stored in Unternehmen
    online: `BEDI` plus the receipt's GUID [DATEV-BOOKING].
  - **Import.** Manual or automated import in DATEV Rechnungswesen, or "via
    DATEV Rechenzentrum mit Online API accounting:extf-files" [DATEV-FORMAT].
- **Buchungsdatenservice.** For partner software that sends bookings, master
  data and the linked images together. Bookings land in the advisor's DATEV
  Rechnungswesen, images in Belege online. The advisor switches it on in DATEV
  Arbeitsplatz [DATEV-UC-BDS] [DATEV-BDS].
- **Partner programme.** The online APIs (`accounting:documents`,
  `accounting:dxso-jobs`, `accounting:extf-files`) are booked through the DATEV
  developer portal, and going live needs a technical review [DATEV-UC-RDS]
  [DATEV-UC-BDS].

### Interpretation: what to offer, in order of effort

1. **Something any advisor can use, DATEV or not.** One ZIP per period with:
   - every receipt in its original format;
   - an index (CSV) with Fotolio ID, supplier, receipt date, payment date,
     gross, net and VAT per rate, category with its Anlage EÜR line, and file
     name.

   This also covers the GoBD "take your data with you" case.
2. **DATEV XML-Schnittstelle online as a ZIP export.** The Studio uploads it
   with DATEV Belegtransfer. No partner contract is needed for a file export:
   "Möchte man dem Kunden die Schnittstelle zum lokalen Dateiexport anbieten, so
   entspricht das Document-Package einer ZIP-Datei" [DATEV-XML]. The advisor
   gets booking suggestions with the images attached. This is the closest match
   to "compatible with DATEV" for expenses.
3. **The EXTF Buchungsstapel**, extended to expenses. The advisor must set
   accounts and tax keys; the repo's invoice export already says its SKR03
   numbers are placeholders. Without a Beleglink, the images travel separately.
4. **A DATEV API partnership** (`accounting:dxso-jobs`, Belegbilderservice).
   Automatic and the smoothest for the Studio, but it needs DATEV's review and
   the Studio's paid Unternehmen online contract.

---

## 7. GmbH and UG

### Settled

- A GmbH (and so a UG) "gilt als Handelsgesellschaft". The rules for merchants
  apply to it [GMBHG-13] (Abs. 3) [HGB-6].
- Merchants must keep double-entry books [HGB-238]. So a GmbH or UG files no
  EÜR. It draws up a balance sheet, which counts expenses when incurred, not
  when paid.
- A sole-trader photographer whose work counts as Gewerbebetrieb must also keep
  books once turnover exceeds €800,000 or profit €80,000 and the tax office has
  said so [AO-141] (Abs. 1-2).
- Retention for merchants matches the AO: 10, 8 and 6 years
  [HGB-257] (Abs. 4).

### Interpretation

For a GmbH or UG, a Fotolio expense list feeds the advisor's books. It is not
the tax figure. The receipt and record rules above still apply, because the
GoBD and § 147 AO cover every taxpayer.

---

## 8. What this means for the grilling tickets (Interpretation)

For **#326 "Where does Fotolio's expense tracking stop…"**:

- **The line to draw.** An app that captures receipts and expense records takes
  on GoBD duties the moment a Studio relies on it as its record:
  - no silent edits or deletes;
  - receipts kept in their original format, on storage that cannot be altered,
    for 8 years;
  - records kept for 10 years;
  - full machine-readable export;
  - a Verfahrensdokumentation.

  Stopping short of that ("a planning tool, not your books") must be said
  plainly. Even then, Studios will treat the receipt store as their archive.
- **Expensing vs depreciation** needs at least the GWG/AfA choice, a useful
  life and a start month. Otherwise the expense list overstates the year's
  costs for anything above €800 net. Full AfA schedules are a bigger step; the
  advisor's Anlage AVEÜR is the alternative.
- **DATEV.** For expenses, the cheapest route to "DATEV-compatible" is a ZIP in
  the DATEV XML-Schnittstelle online format, uploaded with Belegtransfer, plus a
  plain CSV/ZIP for everyone else. Extending the existing EXTF export needs
  accounts the advisor sets.

For **#327 "What is a Studio's profit in Fotolio…"**:

- **Cash or accrual.** The EÜR is cash-based: income when received, expenses
  when paid (§ 11 EStG), with the ten-day rule for recurring items. Of the
  glossary's figures, Collected matches EÜR income timing. Invoiced and Booked
  do not.
- **Net or gross.** For a Regelbesteuerer, VAT passes through: collected VAT is
  income, and Vorsteuer and VAT paid to the tax office are expenses (Zeilen 17,
  18, 58, 59). A profit that mixes gross Collected with net expenses is neither
  the tax figure nor the economic one. Profit should use net amounts for a
  Regelbesteuerer and gross for a Kleinunternehmer, keyed off `TaxMode`.
- **Assets.** Tax profit counts AfA, not the purchase price, for assets above
  €800 net. Calling cash-out "profit" in a year with a big equipment purchase
  will disagree with the advisor's EÜR.
- **Limited costs.** Only 70 % of client meals counts, and gifts only up to €50
  per recipient. A "profit" that ignores this comes out slightly above the tax
  profit.

Adjacent, and not about expenses: B2B invoices that Studios issue must be
e-invoices from 2027 (if the Studio's 2026 turnover exceeds €800,000) or 2028
[USTG-27] (Abs. 38) [USTG-14] (Abs. 2). Kleinunternehmer invoices are exempt
[BMF-ERECH-2025] (Rz. 22). That concerns the invoice module.

---

## Open (not confirmed)

- **`accounting:extf-files` status.** A search snippet called the API
  "deprecated" on the DATEV developer portal. The portal renders client-side
  and we could not confirm it. The portal's own DATEV-Format page still names
  it as an import path.
- **DATEV's accepted file types** for Belege online are in DATEV Hilfe-Center
  document 1071558, which also renders client-side. We did not read it, so
  whether a bare XML e-invoice is accepted as a receipt there is open.
- **DATEV BU-Schlüssel values for Vorsteuer**, and SKR03/SKR04 accounts per
  category: not researched. They are the advisor's choice.
- **Software subscriptions.** Whether SaaS subscriptions belong in Zeile 51 or
  61: the Anleitung does not say.
- **Camera bodies and the 1-year rule.** Whether a camera body can count as a
  "Peripheriegerät": no ruling found (section 4).
- **Anleitung line matching.** The Anleitung text for Zeilen 58, 59 and 63-68
  was read from the official 2026 PDF. Text extraction split line headings from
  their paragraphs, so we matched them by content.
- **A GoBD amendment after 14 July 2025.** None found. The 2026 AO handbook
  shows the July 2025 text.

---

## Sources

- [AO-141] § 141 AO: https://www.gesetze-im-internet.de/ao_1977/__141.html
- [AO-146] § 146 AO: https://www.gesetze-im-internet.de/ao_1977/__146.html
- [AO-147] § 147 AO: https://www.gesetze-im-internet.de/ao_1977/__147.html
- [EGAO-19A] Art. 97 § 19a EGAO: https://www.gesetze-im-internet.de/aoeg_1977/art_97__19a.html
- [BEG-IV] Viertes Bürokratieentlastungsgesetz, 23 October 2024, BGBl. 2024 I Nr. 323 (Art. 3 Nr. 4 amends § 147 Abs. 3 AO): https://www.recht.bund.de/bgbl/1/2024/323/regelungstext.pdf
- [HGB-6] § 6 HGB: https://www.gesetze-im-internet.de/hgb/__6.html
- [HGB-238] § 238 HGB: https://www.gesetze-im-internet.de/hgb/__238.html
- [HGB-257] § 257 HGB: https://www.gesetze-im-internet.de/hgb/__257.html
- [GMBHG-13] § 13 GmbHG: https://www.gesetze-im-internet.de/gmbhg/__13.html
- [ESTG-4] § 4 EStG: https://www.gesetze-im-internet.de/estg/__4.html
- [ESTG-6] § 6 EStG: https://www.gesetze-im-internet.de/estg/__6.html
- [ESTG-7] § 7 EStG: https://www.gesetze-im-internet.de/estg/__7.html
- [ESTG-11] § 11 EStG: https://www.gesetze-im-internet.de/estg/__11.html
- [ESTDV-60] § 60 EStDV: https://www.gesetze-im-internet.de/estdv_1955/__60.html
- [ESTH-11] Amtliches Einkommensteuer-Handbuch 2025, H 11 ("Allgemeines", "Umsatzsteuervorauszahlungen"): https://esth.bundesfinanzministerium.de/esth/2025/A-Einkommensteuergesetz/II-Einkommen-2-24b/6-Vereinnahmung-und-Verausgabung-11-11b/Paragraf-11/inhalt.html
- [ESTR-9B] / [ESTH-9B] EStH 2025, R 9b Abs. 1-2 EStR and H 9b ("Gewinnermittlung nach § 4 Abs. 3"): https://esth.bundesfinanzministerium.de/esth/2025/A-Einkommensteuergesetz/II-Einkommen-2-24b/4a-Umsatzsteuerrechtlicher-Vorsteuerabzug-9b/Paragraf-9b/inhalt.html
- [BMF-HW-2022] BMF, 22 February 2022, Nutzungsdauer von Computerhardware und Software zur Dateneingabe und -verarbeitung, BStBl I S. 187 (EStH 2025, Anhang 1 V): https://esth.bundesfinanzministerium.de/esth/2025/B-Anhaenge/Anhang-01/V/inhalt.html
- [AFA-AV] BMF, AfA-Tabelle für die allgemein verwendbaren Anlagegüter, positions 6.14.3.2 and 6.14.4: https://www.bundesfinanzministerium.de/Content/DE/Standardartikel/Themen/Steuern/Weitere_Steuerthemen/Betriebspruefung/AfA-Tabellen/Ergaenzende-AfA-Tabellen/AfA-Tabelle_AV.html (data set read: https://www.bundesfinanzministerium.de/Datenportal/Daten/offene-daten/steuern-zoelle/afa-tabellen/datensaetze/AfA-Tabelle_allgemein-verwendbare-Anlagengueter_numerisch_csv.csv)
- [EUER-2026] BMF, 1 September 2026, Standardisierte Einnahmenüberschussrechnung nach § 60 Abs. 4 EStDV; Anlage EÜR 2026, with Anlage AVEÜR and Anleitung, GZ IV C 6 - S 2142/00024/010/001: https://www.bundesfinanzministerium.de/Content/DE/Downloads/BMF_Schreiben/Steuerarten/Einkommensteuer/2026-09-01-anlage-EUER-2026.html (PDF: https://www.bundesfinanzministerium.de/Content/DE/Downloads/BMF_Schreiben/Steuerarten/Einkommensteuer/2026-09-01-anlage-EUER-2026.pdf)
- [GOBD] GoBD (BMF 28 November 2019, BStBl I S. 1269, amended 11 March 2024 and 14 July 2025), consolidated in the BMF's Amtliches AO-Handbuch 2026, Anhang 33: https://ao.bundesfinanzministerium.de/ao/2026/Anhaenge/BMF-Schreiben-und-gleichlautende-Laendererlasse/Anhang-33/anhang-33.html
- [GOBD-2025] BMF, 14 July 2025, GoBD; 2. Änderung, GZ IV D 2 - S 0316/00128/005/088: https://www.bundesfinanzministerium.de/Content/DE/Downloads/BMF_Schreiben/Weitere_Steuerthemen/Abgabenordnung/2025-07-14-GoBD-2-aenderung.html
- [USTG-14] § 14 UStG: https://www.gesetze-im-internet.de/ustg_1980/__14.html
- [USTG-14B] § 14b UStG: https://www.gesetze-im-internet.de/ustg_1980/__14b.html
- [USTG-15] § 15 UStG: https://www.gesetze-im-internet.de/ustg_1980/__15.html
- [USTG-19] § 19 UStG: https://www.gesetze-im-internet.de/ustg_1980/__19.html
- [USTG-22] § 22 UStG: https://www.gesetze-im-internet.de/ustg_1980/__22.html
- [USTG-27] § 27 UStG (Abs. 38 e-invoice transition, Abs. 40 retention): https://www.gesetze-im-internet.de/ustg_1980/__27.html
- [USTDV-33] § 33 UStDV: https://www.gesetze-im-internet.de/ustdv_1980/__33.html
- [USTDV-65] § 65 UStDV: https://www.gesetze-im-internet.de/ustdv_1980/__65.html
- [BMF-KU-2025] BMF, 18 March 2025, Sonderregelung für Kleinunternehmer (UStAE changes), GZ III C 3 - S 7360/00027/044/105: https://www.bundesfinanzministerium.de/Content/DE/Downloads/BMF_Schreiben/Steuerarten/Umsatzsteuer/Umsatzsteuer-Anwendungserlass/2025-03-18-sonderregelung-kleinunternehmer.pdf
- [BMF-ERECH-2025] BMF, 15 October 2025, Einführung der obligatorischen elektronischen Rechnung (second letter), GZ III C 2 - S 7287-a/00019/007/243: https://www.bundesfinanzministerium.de/Content/DE/Downloads/BMF_Schreiben/Steuerarten/Umsatzsteuer/Umsatzsteuer-Anwendungserlass/2025-10-15-einfuehrung-obligatorische-e-rechnung.pdf
- [BMF-BEWIRTUNG-2025] BMF, 19 November 2025, Bewirtung in einem Bewirtungsbetrieb als Betriebsausgaben, GZ IV C 6 - S 2145/00026/005/033: https://www.bundesfinanzministerium.de/Content/DE/Downloads/BMF_Schreiben/Steuerarten/Einkommensteuer/2025-11-19-bewirtungskosten-als-betriebsausgaben.pdf
- [GDPR] Regulation (EU) 2016/679, Art. 17(3)(b): https://eur-lex.europa.eu/eli/reg/2016/679/oj
- [DATEV-FORMAT] DATEV Developer Portal, DATEV-Format, "Einstieg" and "Import/Export": https://developer.datev.de/de/file-formats/details/datev-format/getting-started (renders client-side; text read from the portal's content API, https://developer.datev.de/mediator/strapi/file-formats/slug/datev-format)
- [DATEV-BOOKING] DATEV Developer Portal, DATEV-Format, Formatbeschreibung "Buchungsstapel": https://developer.datev.de/de/file-formats/details/datev-format/format-description/booking-batch (same content API)
- [DATEV-XML] DATEV Developer Portal, DATEV XML-Schnittstelle online ("DATEV XML-Schnittstelle online", "Einstieg", "Belegsatzdatendatei"), listed under https://developer.datev.de/de/file-formats (renders client-side; text read from https://developer.datev.de/mediator/strapi/file-formats/fjtc1k4juxxd4dlsw5suiyhe)
- [DATEV-UC-RDS] DATEV Developer Portal, use case "Rechnungen und Belegbilder übermitteln" (Rechnungsdatenservice 1.0): https://developer.datev.de/de/use-cases/details/slrbi0e8sk2ja7pgm4etu1x8
- [DATEV-UC-BDS] DATEV Developer Portal, use case "Buchungen und Belegbilder übermitteln" (Buchungsdatenservice): https://developer.datev.de/de/use-cases/details/ho52s4xnzhjttieuqosy1alv
- [DATEV-UC-BBS] DATEV Developer Portal, use case "Belegbilder übermitteln" (Belegbilderservice Rechnungswesen): https://developer.datev.de/de/use-cases/details/lzhy081h2e7xqokknet1hgp0
- [DATEV-RDS] DATEV shop, Rechnungsdatenservice 1.0: https://www.datev.de/web/de/shop/produkt-details/datev-rechnungsdatenservice-1
- [DATEV-BDS] DATEV shop, Buchungsdatenservice: https://www.datev.de/web/de/shop/produkt-details/datev-buchungsdatenservice-91000
- [DATEV-BBS] DATEV shop, Belegbilderservice Rechnungswesen: https://www.datev.de/web/de/shop/produkt-details/datev-belegbilderservice-rechnungswesen-92902
- [DATEV-UPLOAD] DATEV, DATEV Upload online: https://www.datev.de/web/de/berufsgruppenuebergreifend/mydatev/cloud-anwendungen/datev-upload-online

[AO-141]: https://www.gesetze-im-internet.de/ao_1977/__141.html
[AO-146]: https://www.gesetze-im-internet.de/ao_1977/__146.html
[AO-147]: https://www.gesetze-im-internet.de/ao_1977/__147.html
[EGAO-19A]: https://www.gesetze-im-internet.de/aoeg_1977/art_97__19a.html
[BEG-IV]: https://www.recht.bund.de/bgbl/1/2024/323/regelungstext.pdf
[HGB-6]: https://www.gesetze-im-internet.de/hgb/__6.html
[HGB-238]: https://www.gesetze-im-internet.de/hgb/__238.html
[HGB-257]: https://www.gesetze-im-internet.de/hgb/__257.html
[GMBHG-13]: https://www.gesetze-im-internet.de/gmbhg/__13.html
[ESTG-4]: https://www.gesetze-im-internet.de/estg/__4.html
[ESTG-6]: https://www.gesetze-im-internet.de/estg/__6.html
[ESTG-7]: https://www.gesetze-im-internet.de/estg/__7.html
[ESTG-11]: https://www.gesetze-im-internet.de/estg/__11.html
[ESTDV-60]: https://www.gesetze-im-internet.de/estdv_1955/__60.html
[ESTH-11]: https://esth.bundesfinanzministerium.de/esth/2025/A-Einkommensteuergesetz/II-Einkommen-2-24b/6-Vereinnahmung-und-Verausgabung-11-11b/Paragraf-11/inhalt.html
[ESTR-9B]: https://esth.bundesfinanzministerium.de/esth/2025/A-Einkommensteuergesetz/II-Einkommen-2-24b/4a-Umsatzsteuerrechtlicher-Vorsteuerabzug-9b/Paragraf-9b/inhalt.html
[ESTH-9B]: https://esth.bundesfinanzministerium.de/esth/2025/A-Einkommensteuergesetz/II-Einkommen-2-24b/4a-Umsatzsteuerrechtlicher-Vorsteuerabzug-9b/Paragraf-9b/inhalt.html
[BMF-HW-2022]: https://esth.bundesfinanzministerium.de/esth/2025/B-Anhaenge/Anhang-01/V/inhalt.html
[AFA-AV]: https://www.bundesfinanzministerium.de/Content/DE/Standardartikel/Themen/Steuern/Weitere_Steuerthemen/Betriebspruefung/AfA-Tabellen/Ergaenzende-AfA-Tabellen/AfA-Tabelle_AV.html
[EUER-2026]: https://www.bundesfinanzministerium.de/Content/DE/Downloads/BMF_Schreiben/Steuerarten/Einkommensteuer/2026-09-01-anlage-EUER-2026.html
[GOBD]: https://ao.bundesfinanzministerium.de/ao/2026/Anhaenge/BMF-Schreiben-und-gleichlautende-Laendererlasse/Anhang-33/anhang-33.html
[GOBD-2025]: https://www.bundesfinanzministerium.de/Content/DE/Downloads/BMF_Schreiben/Weitere_Steuerthemen/Abgabenordnung/2025-07-14-GoBD-2-aenderung.html
[USTG-14]: https://www.gesetze-im-internet.de/ustg_1980/__14.html
[USTG-14B]: https://www.gesetze-im-internet.de/ustg_1980/__14b.html
[USTG-15]: https://www.gesetze-im-internet.de/ustg_1980/__15.html
[USTG-19]: https://www.gesetze-im-internet.de/ustg_1980/__19.html
[USTG-22]: https://www.gesetze-im-internet.de/ustg_1980/__22.html
[USTG-27]: https://www.gesetze-im-internet.de/ustg_1980/__27.html
[USTDV-33]: https://www.gesetze-im-internet.de/ustdv_1980/__33.html
[USTDV-65]: https://www.gesetze-im-internet.de/ustdv_1980/__65.html
[BMF-KU-2025]: https://www.bundesfinanzministerium.de/Content/DE/Downloads/BMF_Schreiben/Steuerarten/Umsatzsteuer/Umsatzsteuer-Anwendungserlass/2025-03-18-sonderregelung-kleinunternehmer.pdf
[BMF-ERECH-2025]: https://www.bundesfinanzministerium.de/Content/DE/Downloads/BMF_Schreiben/Steuerarten/Umsatzsteuer/Umsatzsteuer-Anwendungserlass/2025-10-15-einfuehrung-obligatorische-e-rechnung.pdf
[BMF-BEWIRTUNG-2025]: https://www.bundesfinanzministerium.de/Content/DE/Downloads/BMF_Schreiben/Steuerarten/Einkommensteuer/2025-11-19-bewirtungskosten-als-betriebsausgaben.pdf
[GDPR]: https://eur-lex.europa.eu/eli/reg/2016/679/oj
[DATEV-FORMAT]: https://developer.datev.de/de/file-formats/details/datev-format/getting-started
[DATEV-BOOKING]: https://developer.datev.de/de/file-formats/details/datev-format/format-description/booking-batch
[DATEV-XML]: https://developer.datev.de/de/file-formats
[DATEV-UC-RDS]: https://developer.datev.de/de/use-cases/details/slrbi0e8sk2ja7pgm4etu1x8
[DATEV-UC-BDS]: https://developer.datev.de/de/use-cases/details/ho52s4xnzhjttieuqosy1alv
[DATEV-UC-BBS]: https://developer.datev.de/de/use-cases/details/lzhy081h2e7xqokknet1hgp0
[DATEV-RDS]: https://www.datev.de/web/de/shop/produkt-details/datev-rechnungsdatenservice-1
[DATEV-BDS]: https://www.datev.de/web/de/shop/produkt-details/datev-buchungsdatenservice-91000
[DATEV-BBS]: https://www.datev.de/web/de/shop/produkt-details/datev-belegbilderservice-rechnungswesen-92902
[DATEV-UPLOAD]: https://www.datev.de/web/de/berufsgruppenuebergreifend/mydatev/cloud-anwendungen/datev-upload-online
