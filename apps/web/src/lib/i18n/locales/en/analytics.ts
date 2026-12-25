/**
 * The Reports screen — Studio's `ANALYTICS` capability.
 *
 * <p>The wording carries one rule the screen depends on: every figure is named
 * by what it is (GLOSSARY.md), never as a forecast. Booked, Invoiced and
 * Collected are three different facts, and a report that blurred them would
 * tell a photographer they had a good year while the money was still in
 * somebody else's account. "Revenue" is not used: it has meant all three.
 */
export const analytics = {
  'analytics.title': 'Reports',
  'analytics.year': 'Year',
  'analytics.month': 'Month',
  'analytics.loading': 'Loading your figures…',
  'analytics.loadError': 'Could not load your reports.',
  'analytics.showTable': 'Show the figures as a table',
  // Shown when the plan does not include reports. An upgrade prompt, not an
  // error: the customer has done nothing wrong.
  'analytics.lockedTitle': 'Reports are part of Studio',
  'analytics.lockedBody':
    'Reports on what you booked, invoiced and collected, and on what your enquiries turned into, read the work you have already done. They are included in the Studio plan.',
  'analytics.lockedCta': 'See your plan',
  'analytics.emptyTitle': 'Nothing in this year yet',
  'analytics.emptyBody':
    'Once an enquiry arrives, you book a shoot or you issue an invoice, the figures for that year appear here. Nothing is estimated — an empty year stays empty.',

  // The days the figures cover, under the title. The current year runs to
  // today and is compared with last year up to the same day.
  'analytics.window.compared': '{range}, compared with {previous}',
  'analytics.window.ahead':
    '{range}: the shoots booked so far. No earlier year is like it, so nothing is compared.',

  'analytics.group.money': 'Money',
  'analytics.group.work': 'Bookings and enquiries',
  'analytics.booked': 'Booked',
  'analytics.invoiced': 'Invoiced',
  'analytics.collected': 'Collected',
  'analytics.averageBookingValue': 'Average booking value',
  'analytics.stillToShoot': 'Still to shoot in {year}',
  'analytics.stillToShootCount_one': '{count} booking after today',
  'analytics.stillToShootCount_other': '{count} bookings after today',
  'analytics.billableBookings': 'Billable bookings',
  'analytics.enquiries': 'Enquiries',
  'analytics.winRate': 'Win rate',
  'analytics.winRateHint': '{won} of {enquiries} won',

  // A change against last year, beneath a figure.
  'analytics.change.vsLastYear': '{change} vs last year',
  'analytics.change.points': '{points} pp',
  'analytics.change.new': 'New',

  // A chart's series named with its year ("Booked 2026"), and the two a chart
  // compares, as a screen reader hears them.
  'analytics.seriesYear': '{series} {year}',
  'analytics.toDate': '{figure} to date',
  'analytics.seriesAgainst': '{current} against {previous}',

  'analytics.money.title': 'Money by month',
  'analytics.money.show': 'Figure shown',
  'analytics.outstanding': 'Outstanding',
  'analytics.outstandingHint': "on {year}'s invoices, today",
  'analytics.overdue': 'Overdue',
  'analytics.overdueCount_one': '{count} invoice',
  'analytics.overdueCount_other': '{count} invoices',
  'analytics.averageInvoice': 'Average invoice',
  'analytics.averageInvoiceCount_one': 'across {count} invoice',
  'analytics.averageInvoiceCount_other': 'across {count} invoices',

  'analytics.bookings.title': 'Billable bookings by month',
  'analytics.enquiries.title': 'Enquiries by month',
  'analytics.enquiries.source': 'Source',
  'analytics.enquiries.won': 'Won',

  'analytics.packages.title': 'Packages',
  'analytics.packages.package': 'Package',
  'analytics.packages.none': 'No package',
  'analytics.packages.other': 'Other packages',
  'analytics.share': 'Share',

  'analytics.photographers.title': 'Who shot what',
  'analytics.photographers.unassigned': 'Unassigned',

  'analytics.outcome.title': 'What became of the shoots',
  'analytics.notHappening': 'Not happening',
  'analytics.outcome.share': '{percent} of all',
} as const;

export type EnAnalytics = typeof analytics;
