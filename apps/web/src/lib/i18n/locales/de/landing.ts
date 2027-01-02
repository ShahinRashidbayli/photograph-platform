import type { EnLanding } from '../en/landing';

/**
 * Public marketing page.
 *
 * Typed against the English namespace: a missing or misspelled key fails the
 * build here, pointing at this file rather than one giant dictionary.
 */
export const landing: Record<keyof EnLanding, string> = {
  // ── Chrome ───────────────────────────────────────────────────────────────
  'landing.aria.skip': 'Zum Inhalt springen',
  'landing.aria.home': 'Fotolio Startseite',
  'landing.aria.sections': 'Abschnitte',
  'landing.aria.openMenu': 'Menü öffnen',
  'landing.aria.closeMenu': 'Menü schließen',
  'landing.aria.billingPeriod': 'Abrechnungszeitraum',
  'landing.aria.steps': 'Schritte',
  'landing.nav.product': 'Produkt',
  'landing.nav.galleries': 'Galerien',
  'landing.nav.workflow': 'Ablauf',
  'landing.nav.pricing': 'Preise',
  'landing.nav.faq': 'FAQ',
  'landing.nav.signIn': 'Anmelden',
  'landing.nav.getStarted': 'Kostenlos testen',
  'landing.nav.menu': 'Menü',
  'landing.nav.clientSignIn': 'Kunden-Login',

  // ── Hero ─────────────────────────────────────────────────────────────────
  'landing.hero.title1': 'Führen Sie Ihr Business.',
  'landing.hero.title2': 'Bewahren Sie Ihr Handwerk.',
  'landing.hero.lede':
    'Fotolio führt jedes Shooting von der ersten Anfrage bis zur ausgelieferten Galerie — damit Sie hinter der Kamera bleiben.',
  'landing.hero.ctaPrimary': '14 Tage kostenlos testen',
  'landing.hero.ctaSecondary': 'Produkt ansehen',
  'landing.hero.note': 'Keine Kreditkarte. Jederzeit kündbar.',
  // The strip at the foot of the hero: one scene per kind of shoot.
  'landing.hero.kinds': 'Arten von Shootings',
  'landing.hero.pause': 'Anhalten',
  'landing.hero.play': 'Abspielen',

  // ── Beispieldaten ────────────────────────────────────────────────────────
  'landing.mock.nav.leads': 'Leads',
  'landing.mock.type.wedding': 'Hochzeit',
  'landing.mock.type.portrait': 'Porträt',
  'landing.mock.type.business': 'Business',
  'landing.mock.type.family': 'Familie',

  // ── Produkt ──────────────────────────────────────────────────────────────
  'landing.product.lede':
    'Termin, Vertrag, Zahlung und Galerie stehen zusammen — nicht verteilt auf fünf Tabs und drei Postfächer.',
  'landing.product.leadsTitle': 'Anfragen, bewertet',
  'landing.product.leadsText':
    'Jede Anfrage bekommt beim Eingang eine Punktzahl. Die wichtigsten stehen oben.',
  'landing.product.contractsTitle': 'Verträge, digital signiert',
  'landing.product.contractsText':
    'Aus der Buchung erstellt, verschickt und vom Kunden online unterschrieben.',
  'landing.product.paymentsTitle': 'Zahlungen über Stripe',
  'landing.product.paymentsText':
    'Anzahlung und Rest per Karte oder SEPA, automatisch abgeglichen.',
  'landing.product.invoicesTitle': 'Rechnungen nach GoBD',
  'landing.product.invoicesText': 'Fortlaufend nummeriert, direkt aus der Buchung.',
  'landing.product.filterActive': 'Aktiv {count}',
  'landing.product.filterBooked': 'Gebucht {count}',
  'landing.product.filterAll': 'Alle {count}',
  'landing.product.dateOpen': 'offen',
  'landing.product.convert': 'In Buchung umwandeln',
  'landing.product.reply': 'Antworten',
  'landing.product.contractWedding': 'Hochzeitsreportage',
  'landing.product.contractPortrait': 'Porträt-Shooting',
  'landing.product.contractNewborn': 'Newborn-Shooting',
  'landing.product.contractCouple': 'Paarshooting',
  'landing.product.statusSigned': 'Signiert',
  'landing.product.statusSent': 'Gesendet',
  'landing.product.statusDraft': 'Entwurf',
  'landing.product.paymentsSummary': 'Juli: {amount} eingegangen',
  'landing.product.payDepositSepa': 'Anzahlung · SEPA',
  'landing.product.payBalance': 'Restbetrag',
  'landing.product.payFullCard': 'Gesamt · Karte',
  'landing.product.payDepositCard': 'Anzahlung · Karte',
  'landing.product.statusReceived': 'Eingegangen',
  'landing.product.statusDue': 'Fällig {date}',
  'landing.product.statusOpen': 'Offen',
  'landing.product.statusPartlyPaid': 'Teilweise bezahlt',
  'landing.product.statusPaid': 'Bezahlt',
  'landing.product.newInvoice': 'Neue Rechnung',

  // ── Galerien ─────────────────────────────────────────────────────────────
  'landing.gallery.lede':
    'Ihre Kunden öffnen ihre Bilder über einen Link, den Sie steuern, und laden sie einzeln oder als Ganzes herunter.',
  'landing.gallery.aria': 'Eine Kundengalerie in der Ansicht des Kunden',
  'landing.gallery.coverTitle': 'Hochzeit Lena\u00a0&\u00a0Kaan',
  'landing.gallery.alt.rings': 'Die beiden Eheringe in den Händen der Braut',
  'landing.gallery.alt.brideBouquet': 'Die Braut mit ihrem Strauß im Garten',
  'landing.gallery.alt.dress': 'Seine Hand auf dem Rücken ihres Kleides',
  'landing.gallery.alt.shoes': 'Ihre Schuhe, wartend auf dem Sessel',
  'landing.gallery.alt.bouquet': 'Hand in Hand neben dem Brautstrauß',
  'landing.gallery.alt.steps': 'Ihre Schuhe auf dem Holzsteg',
  'landing.gallery.meta': '{count} Fotos · Online bis {date}',
  'landing.gallery.downloadAll': 'Alle herunterladen',
  'landing.gallery.linkTitle': 'Im Browser, ohne Anmeldung',
  'landing.gallery.retentionTitle': 'Online, so lange Ihr Tarif es sagt',

  // ── Ablauf ───────────────────────────────────────────────────────────────
  'landing.flow.title': 'Von der Anfrage bis zur Galerie, in fünf Schritten.',
  'landing.flow.enquiryTitle': 'Anfrage',
  'landing.flow.enquiryData': 'Score 92',
  'landing.flow.bookingTitle': 'Buchung',
  'landing.flow.bookingData': 'Shooting {date}',
  'landing.flow.contractTitle': 'Vertrag',
  'landing.flow.contractData': 'signiert {date}',
  'landing.flow.paymentTitle': 'Zahlung',
  'landing.flow.paymentData': '{amount} eingegangen',
  'landing.flow.galleryTitle': 'Galerie',

  // ── Die fünf Schritte als Kapitel ────────────────────────────────────────
  'landing.story.enquiryHead': 'Die guten Anfragen ',
  'landing.story.enquiryHeadEm': 'zuerst.',
  'landing.story.bookingHead': 'Angenommen, ',
  'landing.story.bookingHeadEm': 'im Kalender.',
  'landing.story.bookingText':
    'Ihre Kunden senden über Ihre Buchungsseite eine Anfrage mit Wunschtermin. Sie nehmen sie an, und die Buchung steht in Ihrem Kalender — mit Kunde, Anlass und allem, was danach kommt.',
  'landing.story.contractHead': 'Unterschrieben, ',
  'landing.story.contractHeadEm': 'ohne Drucker.',
  'landing.story.paymentHead': 'Bezahlt, ',
  'landing.story.paymentHeadEm': 'und verbucht.',
  'landing.story.galleryHead': 'Bilder, die ',
  'landing.story.galleryHeadEm': 'ankommen.',
  'landing.story.calendarAria': 'Kalender, {month}',
  'landing.story.month': 'Monat',
  'landing.story.week': 'Woche',
  // The sample contract on the phone: a summary, never a template to copy.
  'landing.story.termService': '§\u00a01 Leistung',
  'landing.story.termServiceText': 'Fotografische Begleitung der Hochzeit am {date} Uhr.',
  'landing.story.termFee': '§\u00a02 Honorar',
  'landing.story.termFeeText': '{fee}, davon {deposit} als Anzahlung.',
  'landing.story.termPictures': '§\u00a03 Bilder',
  'landing.story.termPicturesText': 'Übergabe als Online-Galerie zum Herunterladen.',
  'landing.client.title': 'Für Ihre Kunden: ',
  'landing.client.titleEm': 'ein Link, kein Konto.',
  // Its own copy, not the FAQ's answers: those open with "Nein." to a
  // question this section does not ask, and the FAQ sits further down.
  'landing.client.linkText':
    'Ihre Kunden öffnen die Galerie über einen privaten Link und laden Bilder einzeln oder als ZIP herunter.',
  'landing.client.retentionText':
    'Vor dem Ablauf erinnert eine E-Mail Ihre Kunden ans Herunterladen. Danach ist die Galerie offline.',
  'landing.de.title': 'Für den deutschen Markt gebaut.',
  'landing.de.dsgvoTitle': 'DSGVO-konform',
  'landing.de.dsgvoText': 'Aufbewahrungsfristen und Löschung eingebaut.',
  'landing.de.gobdTitle': 'GoBD-konforme Rechnungen',
  'landing.de.gobdText': 'Direkt aus der Buchung erstellt.',
  'landing.de.smallBusinessTitle': 'Kleinunternehmer',
  'landing.de.smallBusinessText': 'Rechnungen nach §\u00a019 UStG.',
  'landing.de.languagesTitle': 'Deutsch und Englisch',
  'landing.de.languagesText': 'Für Sie und Ihre Kunden umschaltbar.',

  // ── Preise ───────────────────────────────────────────────────────────────
  'landing.pricing.title': 'Einfache Preise.',
  'landing.pricing.sub': '14 Tage kostenlos. Keine Kreditkarte, jederzeit kündbar.',
  'landing.pricing.monthly': 'Monatlich',
  'landing.pricing.yearly': 'Jährlich',
  'landing.pricing.perMonth': '/ Monat',
  'landing.pricing.billedYearlyTotal': 'Jährlich abgerechnet · {total}',
  'landing.pricing.insteadOf': 'statt',
  'landing.pricing.billedMonthly': 'Monatlich abgerechnet',
  'landing.pricing.recommended': 'Empfohlen',
  'landing.pricing.choose': '{plan} wählen',
  'landing.pricing.vatNote': 'Alle Preise zzgl. gesetzlicher MwSt.',
  'landing.pricing.feeNote':
    '* 2 % der über Fotolio eingenommenen Zahlungen, zzgl. Stripe-Gebühr. Bei Pro und Studio entfällt sie.',
  'landing.price.f.portfolioWebsite': 'Eigene Buchungs-Website',
  'landing.price.f.leadMgmt': 'Anfragen-Eingang & Bewertung',
  'landing.price.f.bookingRequests': 'Buchungsanfragen & Kalender',
  'landing.price.f.retention60': 'Galerien 60 Tage online',
  'landing.price.f.retention1y': 'Galerien 1 Jahr online',
  'landing.price.f.retention2y': 'Galerien 2 Jahre online',
  'landing.price.f.everythingStarter': 'Alles aus Starter',
  'landing.price.f.stripeDeposits': 'Karte & SEPA (2 %)',
  'landing.price.f.zeroCommission': 'Keine Transaktionsgebühr',
  'landing.price.f.instagramDm': 'Auto-Antwort auf Instagram-DMs',
  'landing.price.f.contractsEsign': 'Verträge mit digitaler Signatur',
  'landing.price.f.crm': 'Kundenhistorie & Notizen',
  'landing.price.f.everythingPro': 'Alles aus Pro',
  'landing.price.f.upTo3': 'Bis zu 3 Fotografen',
  'landing.price.f.analytics': 'Umsatz- & Buchungsberichte',
  'landing.price.f.whiteLabel': 'Ihr Logo auf Kundenseiten',

  // ── FAQ ──────────────────────────────────────────────────────────────────
  'landing.faq.title': 'Fragen, bevor Sie loslegen.',
  'landing.faq.trialQ': 'Brauche ich für den Test eine Kreditkarte?',
  'landing.faq.trialA':
    'Nein. Sie testen Fotolio 14 Tage kostenlos und entscheiden danach, ob und mit welchem Tarif Sie weitermachen.',
  'landing.faq.cancelQ': 'Kann ich jederzeit kündigen?',
  'landing.faq.cancelA':
    'Ja. Sie kündigen selbst unter Einstellungen → Abrechnung, ohne jemandem schreiben zu müssen.',
  'landing.faq.accountQ': 'Brauchen meine Kunden ein Konto, um ihre Galerie zu sehen?',
  'landing.faq.accountA':
    'Nein. Sie bekommen einen privaten Link, öffnen die Galerie im Browser und laden Bilder einzeln oder als ZIP herunter.',
  'landing.faq.expiryQ': 'Was passiert, wenn eine Galerie abläuft?',
  'landing.faq.expiryA':
    'Ihre Kunden bekommen vorher eine Erinnerung per E-Mail. Nach Ablauf ist die Galerie offline, aber nicht sofort gelöscht — Sie können sie noch eine Zeit lang zurückholen.',
  'landing.faq.smallBusinessQ': 'Funktioniert Fotolio für Kleinunternehmer nach §\u00a019 UStG?',
  'landing.faq.smallBusinessA':
    'Ja. Aktivieren Sie die Kleinunternehmerregelung in den Einstellungen; Ihre Rechnungen weisen dann keine Umsatzsteuer aus und tragen den vorgeschriebenen Hinweis.',

  // ── Abschluss + Footer ───────────────────────────────────────────────────
  'landing.close.title': 'Verbringen Sie Ihren Tag hinter der Kamera.',
  'landing.close.text': '14 Tage kostenlos. Keine Kreditkarte, jederzeit kündbar.',
  'landing.close.cta': '14 Tage kostenlos testen',
  'landing.footer.brandText': 'Buchungen, Kunden und Galerien für Fotografen in Deutschland.',
  'landing.footer.product': 'Entdecken',
  'landing.footer.account': 'Konto',
  'landing.footer.legal': 'Rechtliches',
  'landing.footer.rights': '© {year} Fotolio',
};
