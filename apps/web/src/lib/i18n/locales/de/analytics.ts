import type { EnAnalytics } from '../en/analytics';

/** Berichte — siehe englische Datei für die Regel dahinter. Begriffe wie im GLOSSARY.md, nie „Umsatz“. */
export const analytics: Record<keyof EnAnalytics, string> = {
  'analytics.title': 'Berichte',
  'analytics.year': 'Jahr',
  'analytics.month': 'Monat',
  'analytics.loading': 'Zahlen werden geladen…',
  'analytics.loadError': 'Ihre Berichte konnten nicht geladen werden.',
  'analytics.showTable': 'Zahlen als Tabelle anzeigen',
  'analytics.lockedTitle': 'Berichte gehören zu Studio',
  'analytics.lockedBody':
    'Berichte darüber, was Sie gebucht, in Rechnung gestellt und eingenommen haben und was aus Ihren Anfragen wurde, werten aus, was Sie bereits getan haben. Sie sind im Studio-Tarif enthalten.',
  'analytics.lockedCta': 'Tarif ansehen',
  'analytics.emptyTitle': 'In diesem Jahr noch nichts',
  'analytics.emptyBody':
    'Sobald eine Anfrage eingeht, Sie ein Shooting buchen oder eine Rechnung stellen, erscheinen die Zahlen dieses Jahres hier. Nichts wird geschätzt — ein leeres Jahr bleibt leer.',

  'analytics.window.compared': '{range}, im Vergleich zu {previous}',
  'analytics.window.ahead':
    '{range}: die bisher gebuchten Shootings. Kein früheres Jahr ist damit vergleichbar, daher gibt es keinen Vergleich.',

  'analytics.booked': 'Gebucht',
  'analytics.invoiced': 'In Rechnung gestellt',
  'analytics.collected': 'Eingegangen',
  'analytics.averageBookingValue': 'Durchschnittlicher Buchungswert',
  'analytics.stillToShoot': 'Noch anstehend in {year}',
  'analytics.stillToShootCount_one': '{count} Buchung nach heute',
  'analytics.stillToShootCount_other': '{count} Buchungen nach heute',
  'analytics.billableBookings': 'Feste Buchungen',
  'analytics.enquiries': 'Anfragen',
  'analytics.winRate': 'Abschlussquote',
  'analytics.winRateHint': '{won} von {enquiries} gewonnen',

  'analytics.change.vsLastYear': '{change} zum Vorjahr',
  'analytics.change.points': '{points} Pp.',
  'analytics.change.new': 'Neu',

  'analytics.seriesYear': '{series} {year}',
  'analytics.toDate': '{figure} bis heute',
  'analytics.seriesAgainst': '{current} gegenüber {previous}',

  'analytics.chart.show': 'Angezeigte Kennzahl',
  'analytics.chart.title': '{figure} nach Monat',
  'analytics.chart.ahead': '{year}, Shootings nach heute',
  'analytics.lastYear': 'Vorjahr: {value}',
  'analytics.sources.title': 'Woher die Anfragen kommen',
  'analytics.money.today': 'Rechnungen heute',
  'analytics.outstanding': 'Noch offen',
  'analytics.outstandingHint': 'aus den Rechnungen von {year}, Stand heute',
  'analytics.overdue': 'Überfällig',
  'analytics.overdueCount_one': '{count} Rechnung',
  'analytics.overdueCount_other': '{count} Rechnungen',
  'analytics.averageInvoice': 'Durchschnittliche Rechnung',
  'analytics.averageInvoiceCount_one': 'aus {count} Rechnung',
  'analytics.averageInvoiceCount_other': 'aus {count} Rechnungen',

  'analytics.enquiries.source': 'Quelle',
  'analytics.enquiries.won': 'Gewonnen',

  'analytics.packages.title': 'Pakete',
  'analytics.packages.package': 'Paket',
  'analytics.packages.none': 'Kein Paket',
  'analytics.packages.other': 'Weitere Pakete',
  'analytics.share': 'Anteil',

  'analytics.photographers.title': 'Wer hat was fotografiert',
  'analytics.photographers.unassigned': 'Nicht zugewiesen',

  'analytics.outcome.title': 'Was aus den Shootings wurde',
  'analytics.notHappening': 'Findet nicht statt',
  'analytics.outcome.share': '{percent} aller',
};
