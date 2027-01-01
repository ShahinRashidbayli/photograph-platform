import React from 'react';
import { screen, within } from '@testing-library/react';
import { renderWithProviders, setupUser } from '@/test-utils/render';
import { http, HttpResponse, server } from '@/test-utils/msw';
import { useThemeStore } from '@/store/themeStore';
import { getColors } from '@/lib/design-tokens';
import type { Analytics, Figures, MonthFigures } from '@/hooks/useAnalytics';
import ReportsPage from './page';

/**
 * The Reports screen against a faked API.
 *
 * <p>The API sends raw figures and codes; the screen works out the rates and
 * the change against last year, and names everything in the user's language.
 * German shows German only and English English only, the data included
 * (sources, the booking without a package, dates, percentages).
 */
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

const months = (fill: (_month: number) => Partial<MonthFigures> = () => ({})): MonthFigures[] =>
  Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    bookedCents: 0,
    invoicedCents: 0,
    collectedCents: 0,
    billableBookings: 0,
    enquiries: 0,
    ...fill(i + 1),
  }));

/** 2026 up to 14 August, against 2025 up to the same day. */
function thisYear(over: Partial<Analytics> = {}): Analytics {
  return {
    year: 2026,
    availableYears: [2026, 2025],
    window: {
      from: '2026-01-01',
      to: '2026-08-14',
      previousFrom: '2025-01-01',
      previousTo: '2025-08-14',
    },
    current: figures({
      bookedCents: 1_120_000,
      invoicedCents: 900_000,
      collectedCents: 640_000,
      billableBookings: 14,
      notHappening: 2,
      enquiries: 50,
      wonEnquiries: 27,
    }),
    previous: figures({
      bookedCents: 1_000_000,
      invoicedCents: 800_000,
      collectedCents: 0,
      billableBookings: 10,
      notHappening: 1,
      enquiries: 40,
      wonEnquiries: 20,
    }),
    stillToShoot: { billableBookings: 3, bookedCents: 420_000 },
    months: months((m) =>
      m <= 8 ? { bookedCents: 140_000, invoicedCents: 112_500, enquiries: 6 } : {}
    ),
    previousMonths: months((m) => ({ bookedCents: 100_000, invoicedCents: 90_000 + m })),
    money: {
      outstandingCents: 260_000,
      overdueCents: 90_000,
      overdueInvoices: 2,
      liveInvoices: 9,
      averageInvoiceCents: 100_000,
    },
    enquirySources: [
      { source: 'FORM', enquiries: 30, wonEnquiries: 15 },
      { source: 'PORTAL', enquiries: 20, wonEnquiries: 12 },
      { source: 'INSTAGRAM_DM', enquiries: 4, wonEnquiries: 1 },
    ],
    packages: [
      { name: 'Hochzeit', billableBookings: 6, bookedCents: 720_000 },
      { name: null, billableBookings: 2, bookedCents: 100_000 },
      { name: 'Porträt', billableBookings: 2, bookedCents: 60_000 },
      { name: 'Familie', billableBookings: 2, bookedCents: 120_000 },
      { name: 'Business', billableBookings: 1, bookedCents: 70_000 },
      { name: 'Paar', billableBookings: 1, bookedCents: 50_000 },
      { name: 'Mini', billableBookings: 1, bookedCents: 30_000 },
    ],
    photographers: [
      { name: 'Anna', billableBookings: 10, bookedCents: 800_000 },
      { name: null, billableBookings: 4, bookedCents: 320_000 },
    ],
    ...over,
  };
}

function fake(analytics: Analytics) {
  server.use(http.get('/api/analytics', () => HttpResponse.json(analytics)));
}

afterEach(() => useThemeStore.setState({ theme: 'light', preference: 'system' }));

describe('ReportsPage', () => {
  it('shows each figure with its change against last year', async () => {
    fake(thisYear());
    renderWithProviders(<ReportsPage />, { lang: 'en' });

    // The heading is there while the figures load; the line under it is not.
    expect(
      await screen.findByText('Jan 1 – Aug 14, 2026, compared with Jan 1 – Aug 14, 2025')
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Reports' })).toBeInTheDocument();
    // Booked 11,200 against 10,000; Billable bookings 14 against 10.
    expect(screen.getByText('+12% vs last year')).toBeInTheDocument();
    expect(screen.getByText('+40% vs last year')).toBeInTheDocument();
    // Win rate 54% against 50%: points, not per cent.
    expect(screen.getByText('54%')).toBeInTheDocument();
    expect(screen.getByText('+4 pp vs last year')).toBeInTheDocument();
    // Nothing Collected last year: a percentage of nothing is not a number.
    expect(screen.getByText('New')).toBeInTheDocument();
    expect(screen.getByText('Still to shoot in 2026')).toBeInTheDocument();
    expect(screen.getByText('3 bookings after today')).toBeInTheDocument();
  });

  it('shows German only in German, the data included', async () => {
    fake(thisYear());
    const { container } = renderWithProviders(<ReportsPage />, { lang: 'de' });

    expect(
      await screen.findByText('1. Jan. – 14. Aug. 2026, im Vergleich zu 1. Jan. – 14. Aug. 2025')
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Berichte' })).toBeInTheDocument();
    expect(screen.getAllByText('Gebucht').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Feste Buchungen').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Abschlussquote').length).toBeGreaterThan(0);
    expect(screen.getByText('+12 % zum Vorjahr')).toBeInTheDocument();
    expect(screen.getByText('+4 Pp. zum Vorjahr')).toBeInTheDocument();
    expect(screen.getByText('Neu')).toBeInTheDocument();
    expect(screen.getByText('Noch anstehend in 2026')).toBeInTheDocument();
    // Codes and nulls from the API, named in German.
    expect(screen.getByText('Anfrageformular')).toBeInTheDocument();
    expect(screen.getByText('Kundenportal')).toBeInTheDocument();
    expect(screen.getByText('Instagram-DM')).toBeInTheDocument();
    expect(screen.getAllByText('Kein Paket').length).toBeGreaterThan(0);
    expect(screen.getByText('Nicht zugewiesen')).toBeInTheDocument();

    const text = container.textContent ?? '';
    for (const english of [
      'Booked',
      'Billable',
      'Enquiries',
      'vs last year',
      'Win rate',
      'Request form',
      'Portal',
      'No package',
      'Unassigned',
      'Aug 14',
    ]) {
      expect(text).not.toContain(english);
    }
  });

  /**
   * A change against last year is not a status, and web.md keeps colour for
   * status alone: it stays in muted ink, and the arrow and sign say which way.
   * A tile shows the amount in a chip and gives a screen reader the sentence.
   */
  it('shows a change against last year in muted ink, not a status colour', async () => {
    fake(thisYear());
    renderWithProviders(<ReportsPage />, { lang: 'en' });

    const muted = getColors('light').textMuted;
    // Booked 11,200 against 10,000; Billable bookings 14 against 10.
    expect(await screen.findByText('+12%')).toHaveStyle({ color: muted });
    expect(screen.getByText('+40%')).toHaveStyle({ color: muted });
    expect(screen.getByText('+12% vs last year')).toBeInTheDocument();
    expect(screen.getByText('+4 pp vs last year')).toHaveStyle({ color: muted });
  });

  /** The words and their order come from the dictionaries, so a translator can move them. */
  it('names the money chart and the year it is compared with in the page language', async () => {
    fake(thisYear());
    renderWithProviders(<ReportsPage />, { lang: 'de' });

    expect(
      await screen.findByRole('img', { name: 'Gebucht 2026 gegenüber Gebucht 2025' })
    ).toBeInTheDocument();
  });

  /** Outcomes are shares of one whole, so a bar is measured against the total, not the longest row. */
  it('shows what became of the shoots as shares of all of them', async () => {
    fake(thisYear());
    renderWithProviders(<ReportsPage />, { lang: 'en' });

    const panel = (
      await screen.findByRole('heading', { name: 'What became of the shoots' })
    ).closest('div')!.parentElement!;
    // 14 billable and 2 not happening: 87.5% and 12.5% of 16.
    expect(within(panel).getByText('Not happening')).toBeInTheDocument();
    expect(within(panel).getByText(/88% of all/)).toBeInTheDocument();
    expect(within(panel).getByText(/13% of all/)).toBeInTheDocument();
    expect(panel.querySelector('[style*="width: 87.5%"]')).not.toBeNull();
    expect(panel.querySelector('[style*="width: 12.5%"]')).not.toBeNull();
  });

  it('names a booking without a package and sums the packages past five into one row', async () => {
    fake(thisYear());
    renderWithProviders(<ReportsPage />, { lang: 'en' });

    const panel = (await screen.findByRole('heading', { name: 'Packages' })).closest(
      'div'
    )!.parentElement!;
    expect(within(panel).getAllByText('No package').length).toBeGreaterThan(0);
    expect(within(panel).getAllByText('Other packages').length).toBeGreaterThan(0);
    expect(within(panel).queryByText('Mini')).toBeNull();
  });

  /**
   * The tiles are the chart's switch, money first in the order it moves:
   * Invoiced sits between Booked and Collected, where its two gaps are.
   */
  it('charts the figure its tile picks, Invoiced between Booked and Collected', async () => {
    fake(thisYear());
    const user = setupUser();
    renderWithProviders(<ReportsPage />, { lang: 'en' });

    const tiles = within(await screen.findByRole('group', { name: 'Figure shown' })).getAllByRole(
      'button'
    );
    expect(tiles.map((tile) => tile.textContent?.split(' to date')[0])).toEqual([
      'Booked',
      'Invoiced',
      'Collected',
      'Billable bookings',
      'Enquiries',
    ]);

    const booked = screen.getByRole('button', { name: 'Booked to date' });
    expect(booked).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('heading', { name: 'Booked by month' })).toBeInTheDocument();
    // Booked 1,400 a month this year, in the table view.
    expect(screen.getAllByText('€1,400').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: 'Invoiced to date' }));

    expect(screen.getByRole('button', { name: 'Invoiced to date' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(booked).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('heading', { name: 'Invoiced by month' })).toBeInTheDocument();
    expect(screen.getAllByText('€1,125').length).toBeGreaterThan(0);
    expect(screen.queryByText('€1,400')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Enquiries to date' }));
    expect(screen.getByRole('heading', { name: 'Enquiries by month' })).toBeInTheDocument();
  });

  /** Booked counts shoots, so its months after today already hold the ones booked. */
  it('draws the shoots after today only for a figure counted by shoot date', async () => {
    fake(thisYear());
    const user = setupUser();
    renderWithProviders(<ReportsPage />, { lang: 'en' });

    expect(await screen.findByText('2026, shoots after today')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Collected to date' }));
    expect(screen.queryByText('2026, shoots after today')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Billable bookings to date' }));
    expect(screen.getByText('2026, shoots after today')).toBeInTheDocument();
  });

  /** In December there is no month after today to draw, so the legend must not name one. */
  it('names no shoots after today once the year is in its last month', async () => {
    fake(
      thisYear({
        window: {
          from: '2026-01-01',
          to: '2026-12-14',
          previousFrom: '2025-01-01',
          previousTo: '2025-12-14',
        },
      })
    );
    renderWithProviders(<ReportsPage />, { lang: 'en' });

    expect(await screen.findByRole('heading', { name: 'Booked by month' })).toBeInTheDocument();
    expect(screen.queryByText('2026, shoots after today')).toBeNull();
  });

  /** Invoiced moved up into the tiles; the panel at the foot is what stands today. */
  it('keeps the invoices panel to where they stand today', async () => {
    fake(thisYear());
    renderWithProviders(<ReportsPage />, { lang: 'en' });

    const panel = (await screen.findByRole('heading', { name: 'Invoices today' })).closest(
      'div'
    )!.parentElement!;
    expect(within(panel).getByText('Outstanding')).toBeInTheDocument();
    expect(within(panel).getByText('Overdue')).toBeInTheDocument();
    expect(within(panel).getByText('Average invoice')).toBeInTheDocument();
    expect(within(panel).queryByText(/Invoiced/)).toBeNull();
  });

  it('compares nothing for a year that has not started', async () => {
    fake(
      thisYear({
        year: 2027,
        availableYears: [2027, 2026],
        window: { from: '2027-01-01', to: '2027-12-31', previousFrom: null, previousTo: null },
        previous: null,
        previousMonths: null,
        stillToShoot: null,
      })
    );
    renderWithProviders(<ReportsPage />, { lang: 'en' });

    expect(
      await screen.findByText(
        'Jan 1 – Dec 31, 2027: the shoots booked so far. No earlier year is like it, so nothing is compared.'
      )
    ).toBeInTheDocument();
    expect(screen.queryByText(/vs last year/)).toBeNull();
    expect(screen.queryByText('New')).toBeNull();
    expect(screen.queryByText(/Still to shoot/)).toBeNull();
  });

  /**
   * ADR-004 §3: the January Storno of a December invoice is −X Invoiced in its
   * own year. The old revenue screen once called a year without a Live
   * invoice empty, which hid the correction.
   */
  it("keeps a year whose only document is the Storno of last year's invoice", async () => {
    const empty = thisYear({
      current: figures({ invoicedCents: -123_400 }),
      previous: figures(),
      stillToShoot: null,
      months: months((m) => (m === 1 ? { invoicedCents: -123_400 } : {})),
      previousMonths: months(),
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
    });
    fake(empty);
    renderWithProviders(<ReportsPage />, { lang: 'en' });

    expect((await screen.findAllByText('-€1,234')).length).toBeGreaterThan(0);
    expect(screen.queryByText('Nothing in this year yet')).toBeNull();
  });

  it('shows an empty year as empty rather than as charts of zeroes', async () => {
    fake(
      thisYear({
        current: figures(),
        previous: figures(),
        stillToShoot: { billableBookings: 0, bookedCents: 0 },
        months: months(),
        previousMonths: months(),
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
      })
    );
    renderWithProviders(<ReportsPage />, { lang: 'en' });

    expect(await screen.findByText('Nothing in this year yet')).toBeInTheDocument();
  });

  /**
   * The current year counts up to today, Übersicht its whole year: the gap is
   * the shoots still ahead. Each figure over the window says so, or the two
   * screens show two "Booked" amounts for one year with nothing to explain it.
   */
  it('says the current year counts to date, in the page language', async () => {
    fake(thisYear());
    renderWithProviders(<ReportsPage />, { lang: 'de' });

    expect(await screen.findByText('Gebucht bis heute')).toBeInTheDocument();
    for (const figure of [
      'Eingegangen',
      'Durchschnittlicher Buchungswert',
      'Feste Buchungen',
      'Anfragen',
      'Abschlussquote',
      'In Rechnung gestellt',
    ]) {
      expect(screen.getByText(`${figure} bis heute`)).toBeInTheDocument();
    }
    // Booked to date plus what is still to shoot is the year Übersicht shows.
    expect(screen.getByText('Noch anstehend in 2026')).toBeInTheDocument();
  });

  it('labels a whole year without a window, since it counts every day of it', async () => {
    fake(
      thisYear({
        year: 2025,
        availableYears: [2026, 2025],
        window: {
          from: '2025-01-01',
          to: '2025-12-31',
          previousFrom: '2024-01-01',
          previousTo: '2024-12-31',
        },
        stillToShoot: null,
      })
    );
    renderWithProviders(<ReportsPage />, { lang: 'en' });

    await screen.findByText('Booked by month');
    expect(screen.queryByText(/to date/)).toBeNull();
    expect(screen.getAllByText('Booked').length).toBeGreaterThan(1);
  });

  it('leaves the photographer split out for a studio of one', async () => {
    fake(
      thisYear({ photographers: [{ name: 'Anna', billableBookings: 14, bookedCents: 1_120_000 }] })
    );
    renderWithProviders(<ReportsPage />, { lang: 'en' });

    await screen.findByText('Booked by month');
    expect(screen.queryByRole('heading', { name: 'Who shot what' })).toBeNull();
  });

  /**
   * The visual system: no fixed white (dark mode inverts the ink, so white on
   * it is invisible) and no weight above 600. Colour is for status only, so
   * the one coloured figure is a change, Outstanding, Overdue or an outcome.
   */
  it('keeps to the visual system in dark mode', async () => {
    useThemeStore.setState({ theme: 'dark', preference: 'dark' });
    fake(thisYear());
    const { container } = renderWithProviders(<ReportsPage />, { lang: 'en' });
    await screen.findByText('Booked by month');

    const html = container.innerHTML;
    expect(html).not.toMatch(/#fff(fff)?\b/i);
    expect(html).not.toMatch(/rgb\(255, 255, 255\)/);
    expect(html).not.toMatch(/font-weight:\s*[7-9]00/);
  });
});
