import type { Analytics, Figures } from '@/hooks/useAnalytics';
import {
  averageBookingValue,
  averageChange,
  isEmptyReport,
  lastMonthOfWindow,
  relativeChange,
  series,
  topWithOther,
  winRateChange,
} from './analytics.data';

const figures = (over: Partial<Figures> = {}): Figures => ({
  bookedCents: 0,
  invoicedCents: 0,
  collectedCents: 0,
  billableBookings: 0,
  notHappening: 0,
  enquiries: 0,
  wonEnquiries: 0,
  ...over,
});

const zeroMonths = () =>
  Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    bookedCents: 0,
    invoicedCents: 0,
    collectedCents: 0,
    billableBookings: 0,
    enquiries: 0,
  }));

function emptyYear(): Analytics {
  return {
    year: 2026,
    availableYears: [2026],
    window: {
      from: '2026-01-01',
      to: '2026-08-14',
      previousFrom: '2025-01-01',
      previousTo: '2025-08-14',
    },
    current: figures(),
    previous: figures(),
    stillToShoot: { billableBookings: 0, bookedCents: 0 },
    months: zeroMonths(),
    previousMonths: zeroMonths(),
    money: {
      outstandingCents: 0,
      overdueCents: 0,
      overdueInvoices: 0,
      liveInvoices: 0,
      averageInvoiceCents: 0,
    },
    enquirySources: [],
    packages: [],
    photographers: [],
  };
}

describe('relativeChange', () => {
  it('is the change over last year', () => {
    expect(relativeChange(112, 100)).toEqual({ kind: 'ratio', value: 0.12 });
    expect(relativeChange(90, 100)).toEqual({ kind: 'ratio', value: -0.1 });
  });

  /** A percentage of nothing is not a number; "+∞%" reads as a bug. */
  it('calls something where last year had nothing new', () => {
    expect(relativeChange(5, 0)).toEqual({ kind: 'new' });
  });

  it('has nothing to say when both are zero, or there is nothing to compare with', () => {
    expect(relativeChange(0, 0)).toEqual({ kind: 'none' });
    expect(relativeChange(5, null)).toEqual({ kind: 'none' });
  });
});

describe('winRateChange', () => {
  /** 50% then 54% is four points, not eight per cent. */
  it('is the difference of the two rates in points', () => {
    const now = figures({ enquiries: 50, wonEnquiries: 27 });
    const then = figures({ enquiries: 40, wonEnquiries: 20 });

    expect(winRateChange(now, then)).toEqual({ kind: 'points', value: 4 });
  });

  /** 54.4% and 49.6% show as 54% and 50%; the change says 4, as the two figures do. */
  it('takes the difference of the rates as shown', () => {
    const now = figures({ enquiries: 1000, wonEnquiries: 544 });
    const then = figures({ enquiries: 1000, wonEnquiries: 496 });

    expect(winRateChange(now, then)).toEqual({ kind: 'points', value: 4 });
  });

  it('is new when last year had no Enquiry, and nothing when this year has none', () => {
    expect(winRateChange(figures({ enquiries: 3, wonEnquiries: 1 }), figures())).toEqual({
      kind: 'new',
    });
    expect(winRateChange(figures(), figures({ enquiries: 3, wonEnquiries: 1 }))).toEqual({
      kind: 'none',
    });
    expect(winRateChange(figures({ enquiries: 3, wonEnquiries: 1 }), null)).toEqual({
      kind: 'none',
    });
  });
});

describe('averageBookingValue', () => {
  it('is Booked over the Billable bookings it adds up', () => {
    expect(averageBookingValue(figures({ bookedCents: 300_000, billableBookings: 4 }))).toBe(
      75_000
    );
    expect(averageBookingValue(figures())).toBeNull();
  });

  it('changes against last year, and is new after a year without a booking', () => {
    const now = figures({ bookedCents: 300_000, billableBookings: 4 });

    expect(averageChange(now, figures({ bookedCents: 150_000, billableBookings: 2 }))).toEqual({
      kind: 'ratio',
      value: 0,
    });
    expect(averageChange(now, figures())).toEqual({ kind: 'new' });
  });
});

describe('series', () => {
  /** The months after today hold shoots booked for later, not a trend. */
  it('stops a sparkline at the month the window ends in', () => {
    const a = emptyYear();
    a.months = a.months.map((m) => ({ ...m, bookedCents: m.month * 100 }));

    expect(lastMonthOfWindow(a)).toBe(8);
    expect(series(a.months, (m) => m.bookedCents, lastMonthOfWindow(a))).toEqual([
      100, 200, 300, 400, 500, 600, 700, 800,
    ]);
  });
});

describe('topWithOther', () => {
  const share = (name: string | null, n: number) => ({
    name,
    billableBookings: n,
    bookedCents: n * 1000,
  });

  it('keeps five packages and sums the rest, so the column still adds up', () => {
    const rows = topWithOther([7, 6, 5, 4, 3, 2, 1].map((n) => share(`P${n}`, n)));

    expect(rows.map((r) => r.name)).toEqual(['P7', 'P6', 'P5', 'P4', 'P3', null]);
    expect(rows[5]).toEqual({ name: null, other: true, billableBookings: 3, bookedCents: 3000 });
  });

  /** A booking without a package is not one of the other packages. */
  it('keeps the bookings without a package on a row of their own, last', () => {
    const rows = topWithOther([
      share('P7', 7),
      share(null, 6),
      ...[5, 4, 3, 2, 1].map((n) => share(`P${n}`, n)),
    ]);

    expect(rows.map((r) => [r.name, r.other, r.billableBookings])).toEqual([
      ['P7', false, 7],
      ['P5', false, 5],
      ['P4', false, 4],
      ['P3', false, 3],
      ['P2', false, 2],
      [null, true, 1],
      [null, false, 6],
    ]);
  });

  it('adds no Other row when there is nothing past five', () => {
    expect(topWithOther([share('P1', 1)]).map((r) => r.other)).toEqual([false]);
  });
});

describe('isEmptyReport', () => {
  it('calls a year with nothing in it empty', () => {
    expect(isEmptyReport(emptyYear())).toBe(true);
  });

  /**
   * ADR-004 §3: the January Storno of a December invoice is −X Invoiced in its
   * own year, and a January payment for it is Collected there. Either keeps
   * the year on screen, although it has no Live invoice.
   */
  it("keeps a year whose only figure is a Storno or a payment for last year's invoice", () => {
    const storno = emptyYear();
    storno.months[0] = { ...storno.months[0], invoicedCents: -123_400 };
    const payment = emptyYear();
    payment.months[0] = { ...payment.months[0], collectedCents: 56_700 };

    expect(isEmptyReport(storno)).toBe(false);
    expect(isEmptyReport(payment)).toBe(false);
  });

  it('keeps a year whose only entry is an Enquiry, or a shoot booked for later', () => {
    const enquiry = emptyYear();
    enquiry.months[2] = { ...enquiry.months[2], enquiries: 1 };
    const later = emptyYear();
    later.months[10] = { ...later.months[10], billableBookings: 1, bookedCents: 90_000 };

    expect(isEmptyReport(enquiry)).toBe(false);
    expect(isEmptyReport(later)).toBe(false);
  });
});
