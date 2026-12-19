// The arithmetic the Reports screen does on the API's raw figures: rates,
// changes against last year, and the shapes its charts draw. The figures
// themselves, and every rule about which period money counts in, are the
// API's (ADR-004); nothing here decides what a figure means.

import type { Analytics, BookedShare, Figures, MonthFigures } from '@/hooks/useAnalytics';

/** Month initials for the axis, in the active locale. */
export function monthLabels(lang: string): string[] {
  const fmt = new Intl.DateTimeFormat(lang === 'de' ? 'de-DE' : 'en-US', { month: 'short' });
  return Array.from({ length: 12 }, (_, i) => fmt.format(new Date(2024, i, 1)));
}

/**
 * How a figure moved against last year.
 *
 * - `none`: nothing to compare with, or nothing on either side.
 * - `new`: nothing last year and something now. A percentage of zero is not a
 *   number, and "+∞%" reads as a bug.
 * - `ratio`: a relative change, 0.12 for twelve per cent up.
 * - `points`: a difference between two rates, in percentage points.
 */
export type Change =
  | { kind: 'none' }
  | { kind: 'new' }
  | { kind: 'ratio'; value: number }
  | { kind: 'points'; value: number };

const NONE: Change = { kind: 'none' };

/** `current` against `previous`; `previous` is null when there is nothing to compare with. */
export function relativeChange(current: number, previous: number | null | undefined): Change {
  if (previous == null) return NONE;
  if (previous === 0) return current === 0 ? NONE : { kind: 'new' };
  return { kind: 'ratio', value: (current - previous) / Math.abs(previous) };
}

/** Average booking value against last year's; `new` when last year had no Billable booking. */
export function averageChange(current: Figures, previous: Figures | null): Change {
  const now = averageBookingValue(current);
  if (!previous || now === null) return NONE;
  const then = averageBookingValue(previous);
  return then === null ? { kind: 'new' } : relativeChange(now, then);
}

/**
 * Win rate against last year's, in points: 50% then 54% is "+4 pp", not
 * "+8%". Taken between the two rounded rates, so the change is the
 * difference of the two numbers on screen.
 */
export function winRateChange(current: Figures, previous: Figures | null): Change {
  const now = winRate(current);
  if (!previous || now === null) return NONE;
  const then = winRate(previous);
  if (then === null) return { kind: 'new' };
  return { kind: 'points', value: Math.round(now * 100) - Math.round(then * 100) };
}

/** `part` of `whole`; null when there is no whole to take it of. */
export function rate(part: number, whole: number): number | null {
  return whole > 0 ? part / whole : null;
}

/** Win rate: the Enquiries that arrived in the window that were won (GLOSSARY.md). */
export function winRate(f: Figures): number | null {
  return rate(f.wonEnquiries, f.enquiries);
}

/** Average booking value: Booked over the Billable bookings it adds up (GLOSSARY.md). */
export function averageBookingValue(f: Figures): number | null {
  return f.billableBookings > 0 ? Math.round(f.bookedCents / f.billableBookings) : null;
}

/**
 * The month `window.to` falls in. A sparkline of the current year stops
 * there: the months after today hold shoots booked for later, not a trend.
 */
export function lastMonthOfWindow(a: Pick<Analytics, 'window'>): number {
  return Number(a.window.to.slice(5, 7));
}

/** One series of the months, up to and including `lastMonth`. */
export function series(
  months: MonthFigures[],
  pick: (_m: MonthFigures) => number,
  lastMonth = 12
): number[] {
  return months.filter((m) => m.month <= lastMonth).map(pick);
}

export interface PackageRow extends BookedShare {
  /** The packages past the first five, summed into one row. */
  other: boolean;
}

/**
 * The first `limit` packages, one row for the rest, and the bookings without a
 * package on a row of their own. Five named rows and an "Other" read at a
 * glance; fifteen do not, and dropping the rest would make the column stop
 * adding up to the year. A booking without a package is not one of the other
 * packages, so it is never folded into them.
 */
export function topWithOther(shares: BookedShare[], limit = 5): PackageRow[] {
  const named = shares.filter((s) => s.name !== null);
  const none = shares.filter((s) => s.name === null);
  const rows: PackageRow[] = named.slice(0, limit).map((s) => ({ ...s, other: false }));
  const rest = named.slice(limit);
  if (rest.length > 0) {
    rows.push({
      name: null,
      other: true,
      billableBookings: rest.reduce((sum, s) => sum + s.billableBookings, 0),
      bookedCents: rest.reduce((sum, s) => sum + s.bookedCents, 0),
    });
  }
  return [...rows, ...none.map((s) => ({ ...s, other: false }))];
}

/**
 * Whether the year has nothing to show. Not "no Live invoices": the January
 * Storno of a December invoice is −X Invoiced in its own year, and a January
 * payment for it is Collected there, so either keeps the year on screen. A
 * shoot booked for later in the year does too.
 */
export function isEmptyReport(a: Analytics): boolean {
  const months = a.months.some(
    (m) =>
      m.bookedCents !== 0 ||
      m.invoicedCents !== 0 ||
      m.collectedCents !== 0 ||
      m.billableBookings !== 0 ||
      m.enquiries !== 0
  );
  return !months && a.current.notHappening === 0 && a.money.liveInvoices === 0;
}
