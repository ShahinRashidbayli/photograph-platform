'use client';

import React, { useState } from 'react';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
import { toneToVisual } from '@/lib/booking-status';
import { useColors } from '@/components/ui';
import { useAnalytics, type Analytics, type MonthFigures } from '@/hooks/useAnalytics';
import { AreaChart, LineLegend, RankedBars } from '../analytics.charts';
import {
  averageBookingValue,
  averageChange,
  isEmptyReport,
  lastMonthOfWindow,
  monthLabels,
  rate,
  relativeChange,
  topWithOther,
  winRate,
  winRateChange,
  type PackageRow,
} from '../analytics.data';
import {
  BarTable,
  ChartCard,
  DataTable,
  FigureTile,
  ReportShell,
  StatTile,
  useChangeLabel,
} from '../analytics.shell';
import { SOURCE_LABEL_KEY } from '../leads/leadTypes';
import { figureRow, inGrid, sideBySide, tileRow } from './reports.styles';

/** A figure the tiles can put on the chart: each has a value for every month. */
type Charted =
  'bookedCents' | 'invoicedCents' | 'collectedCents' | 'billableBookings' | 'enquiries';

/**
 * The tiles, in the order the money moves (booked, then invoiced, then
 * collected), then the work. Invoiced sits in the middle because the gaps on
 * either side of it are the two a studio acts on: shoots not yet invoiced,
 * and invoices not yet paid.
 */
const CHARTED: Charted[] = [
  'bookedCents',
  'invoicedCents',
  'collectedCents',
  'billableBookings',
  'enquiries',
];

const LABEL: Record<Charted, TranslationKey> = {
  bookedCents: 'analytics.booked',
  invoicedCents: 'analytics.invoiced',
  collectedCents: 'analytics.collected',
  billableBookings: 'analytics.billableBookings',
  enquiries: 'analytics.enquiries',
};

const IN_EUROS: ReadonlySet<Charted> = new Set(['bookedCents', 'invoicedCents', 'collectedCents']);

/**
 * Figures counted by the shoot date. In the current year their months after
 * today already hold the shoots booked for later, so the chart draws them,
 * dotted. The others count what has happened, and stop at today.
 */
const COUNTED_BY_SHOOT: ReadonlySet<Charted> = new Set(['bookedCents', 'billableBookings']);

/**
 * Reports — the studio's year, compared with the year before.
 *
 * <p>One screen for what used to be two (Invoiced and Collected, and Booking
 * reports): the money and the work are the same events counted two ways, and
 * a photographer checking how the year goes wants both on one page.
 *
 * <p>Laid out as a dashboard: five figure tiles, each of which puts its months
 * on the chart beneath, then the panels that explain them. The current year
 * runs from 1 January to today and is compared with last year up to the same
 * day; the line under the title says which days. Every figure is the API's
 * (ADR-004, GLOSSARY.md). This screen only works out rates and changes, and
 * names each code in the user's language.
 */
export default function ReportsPage() {
  const { t, format } = useTranslation();
  const { data, year, loading, locked, error, selectYear } = useAnalytics();

  const range = data?.window;
  const subtitle = !range
    ? ''
    : range.previousFrom && range.previousTo
      ? t('analytics.window.compared', {
          range: format.dateRange(range.from, range.to),
          previous: format.dateRange(range.previousFrom, range.previousTo),
        })
      : t('analytics.window.ahead', { range: format.dateRange(range.from, range.to) });

  return (
    <ReportShell
      title={t('analytics.title')}
      subtitle={subtitle}
      years={data?.availableYears ?? []}
      year={year}
      onSelectYear={selectYear}
      loading={loading}
      locked={locked}
      error={error}
      isEmpty={!!data && isEmptyReport(data)}
    >
      {data && <Report data={data} />}
    </ReportShell>
  );
}

function Report({ data }: { data: Analytics }) {
  const { t, tPlural, format, lang } = useTranslation();
  const c = useColors();
  const change = useChangeLabel();
  const [charted, setCharted] = useState<Charted>('bookedCents');

  const months = monthLabels(lang);
  const cur = data.current;
  const prev = data.previous;
  const thisYear = String(data.year);
  const lastYear = data.previousMonths ? String(data.year - 1) : undefined;
  const average = averageBookingValue(cur);
  const wins = winRate(cur);
  // The current year counts up to today (ReportWindow), while Übersicht and
  // Buchungen count its upcoming shoots too. Without the window in the label
  // the two screens show two "Booked" amounts for one year. The server says
  // whether the window stops short of the year: only then is there a
  // stillToShoot, so a past year, a later one and 31 December stay bare.
  const toDate = (figure: string) =>
    data.stillToShoot ? t('analytics.toDate', { figure }) : figure;

  const inFull = (key: Charted, value: number) =>
    IN_EUROS.has(key) ? format.eur(value) : format.number(value);
  const inShort = (key: Charted, value: number) =>
    IN_EUROS.has(key) ? format.eurCompact(value) : format.numberCompact(value);
  const perMonth = (list: MonthFigures[]) => list.map((m) => m[charted]);

  const chartedName = t(LABEL[charted]);
  const values = perMonth(data.months);
  const previousValues = data.previousMonths ? perMonth(data.previousMonths) : undefined;
  // Months behind us: up to today in the current year, all of any other.
  const solidThrough = data.stillToShoot ? lastMonthOfWindow(data) : 12;
  // In December no month follows today's, so there is no dotted line for the
  // legend to name, even while shoots are still booked for later this month.
  const showAhead = !!data.stillToShoot && solidThrough < 12 && COUNTED_BY_SHOOT.has(charted);
  const aheadLabel = t('analytics.chart.ahead', { year: thisYear });
  const seriesYear = (year: string) => t('analytics.seriesYear', { series: chartedName, year });

  const packages = topWithOther(data.packages);
  const packageName = (p: PackageRow) =>
    p.other ? t('analytics.packages.other') : (p.name ?? t('analytics.packages.none'));
  const outcomeTotal = cur.billableBookings + cur.notHappening;
  const busiestSource = Math.max(1, ...data.enquirySources.map((s) => s.enquiries));

  return (
    <>
      <div role="group" aria-label={t('analytics.chart.show')} style={figureRow}>
        {CHARTED.map((key) => {
          const previous = prev ? prev[key] : null;
          return (
            <FigureTile
              key={key}
              label={toDate(t(LABEL[key]))}
              value={inFull(key, cur[key])}
              change={change(relativeChange(cur[key], previous))}
              previous={
                previous === null
                  ? undefined
                  : t('analytics.lastYear', { value: inFull(key, previous) })
              }
              pressed={key === charted}
              onPress={() => setCharted(key)}
            />
          );
        })}
      </div>

      <ChartCard
        title={t('analytics.chart.title', { figure: chartedName })}
        aside={
          <LineLegend
            current={thisYear}
            ahead={showAhead ? aheadLabel : undefined}
            previous={lastYear}
          />
        }
      >
        <AreaChart
          labels={months}
          titles={months}
          values={values}
          solidThrough={solidThrough}
          showAhead={showAhead}
          previous={previousValues}
          seriesLabel={seriesYear(thisYear)}
          previousLabel={lastYear && seriesYear(lastYear)}
          aheadLabel={aheadLabel}
          format={(v) => inFull(charted, v)}
          tickFormat={(v) => inShort(charted, v)}
        />
        <DataTable
          caption={t('analytics.showTable')}
          head={[t('analytics.month'), thisYear, ...(lastYear ? [lastYear] : [])]}
          rows={data.months.map((m, i) => [
            months[m.month - 1],
            inFull(charted, values[i]),
            ...(previousValues ? [inFull(charted, previousValues[i])] : []),
          ])}
        />
        {/* The year's figures that have no month of their own: rates, and
            what is booked beyond today. */}
        <div
          style={{
            ...tileRow,
            marginTop: 20,
            paddingTop: 16,
            borderTop: `1px solid ${c.borderSoft}`,
          }}
        >
          <StatTile
            label={toDate(t('analytics.averageBookingValue'))}
            value={average === null ? '—' : format.eur(average)}
            change={change(averageChange(cur, prev))}
          />
          <StatTile
            label={toDate(t('analytics.winRate'))}
            value={wins === null ? '—' : format.percent(wins)}
            change={change(winRateChange(cur, prev))}
            hint={t('analytics.winRateHint', {
              won: format.number(cur.wonEnquiries),
              enquiries: format.number(cur.enquiries),
            })}
          />
          {data.stillToShoot && (
            <StatTile
              label={t('analytics.stillToShoot', { year: thisYear })}
              value={format.eur(data.stillToShoot.bookedCents)}
              hint={tPlural('analytics.stillToShootCount', data.stillToShoot.billableBookings)}
            />
          )}
        </div>
      </ChartCard>

      {(data.enquirySources.length > 0 || packages.length > 0) && (
        <div style={{ ...sideBySide, alignItems: 'start' }}>
          {data.enquirySources.length > 0 && (
            <ChartCard title={t('analytics.sources.title')} style={inGrid}>
              <BarTable
                head={[
                  t('analytics.enquiries.source'),
                  t('analytics.enquiries'),
                  t('analytics.enquiries.won'),
                  t('analytics.winRate'),
                ]}
                rows={data.enquirySources.map((s) => {
                  const sourceRate = rate(s.wonEnquiries, s.enquiries);
                  return {
                    key: s.source,
                    label: t(SOURCE_LABEL_KEY[s.source]),
                    share: s.enquiries / busiestSource,
                    cells: [
                      format.number(s.enquiries),
                      format.number(s.wonEnquiries),
                      sourceRate === null ? '—' : format.percent(sourceRate),
                    ],
                  };
                })}
              />
            </ChartCard>
          )}

          {packages.length > 0 && (
            <ChartCard title={t('analytics.packages.title')} style={inGrid}>
              <RankedBars
                rows={packages.map((p, i) => ({
                  key: p.other ? 'other' : `${i}:${p.name ?? ''}`,
                  label: packageName(p),
                  value: p.billableBookings,
                  hint: format.eur(p.bookedCents),
                }))}
                format={(v) => format.number(v)}
              />
              <DataTable
                caption={t('analytics.showTable')}
                head={[
                  t('analytics.packages.package'),
                  t('analytics.billableBookings'),
                  t('analytics.booked'),
                  t('analytics.share'),
                ]}
                rows={packages.map((p) => [
                  packageName(p),
                  format.number(p.billableBookings),
                  format.eur(p.bookedCents),
                  format.percent(rate(p.billableBookings, cur.billableBookings) ?? 0),
                ])}
              />
            </ChartCard>
          )}
        </div>
      )}

      {(data.photographers.length > 1 || outcomeTotal > 0) && (
        <div style={{ ...sideBySide, alignItems: 'start' }}>
          {/* Only worth a panel once the work is actually split. A studio of
            one would see a single bar saying it did everything. */}
          {data.photographers.length > 1 && (
            <ChartCard title={t('analytics.photographers.title')} style={inGrid}>
              <RankedBars
                rows={data.photographers.map((p, i) => ({
                  key: `${i}:${p.name ?? ''}`,
                  label: p.name ?? t('analytics.photographers.unassigned'),
                  value: p.billableBookings,
                  hint: format.eur(p.bookedCents),
                }))}
                format={(v) => format.number(v)}
              />
            </ChartCard>
          )}

          {outcomeTotal > 0 && (
            <ChartCard title={t('analytics.outcome.title')} style={inGrid}>
              {/* States, not a ranking: they wear the status colours the
                bookings list already teaches. */}
              <RankedBars
                total={outcomeTotal}
                rows={[
                  {
                    key: 'billable',
                    label: t('analytics.billableBookings'),
                    value: cur.billableBookings,
                    color: toneToVisual('success', c).dot,
                  },
                  {
                    key: 'notHappening',
                    label: t('analytics.notHappening'),
                    value: cur.notHappening,
                    color: toneToVisual('danger', c).dot,
                  },
                ].map((row) => ({
                  ...row,
                  hint: t('analytics.outcome.share', {
                    percent: format.percent(row.value / outcomeTotal),
                  }),
                }))}
                format={(v) => format.number(v)}
              />
            </ChartCard>
          )}
        </div>
      )}

      {/* Where the year's invoices stand today. Invoiced itself is a tile at
          the top: it is a total over the window, and charts by month. */}
      <ChartCard title={t('analytics.money.today')}>
        <div style={tileRow}>
          <StatTile
            label={t('analytics.outstanding')}
            value={format.eur(data.money.outstandingCents)}
            hint={t('analytics.outstandingHint', { year: thisYear })}
            // Amber only when there is something to chase: nothing owed is good news.
            tone={data.money.outstandingCents > 0 ? c.warningText : undefined}
          />
          <StatTile
            label={t('analytics.overdue')}
            value={format.eur(data.money.overdueCents)}
            hint={tPlural('analytics.overdueCount', data.money.overdueInvoices)}
            tone={data.money.overdueCents > 0 ? c.dangerText : undefined}
          />
          <StatTile
            label={t('analytics.averageInvoice')}
            value={format.eur(data.money.averageInvoiceCents)}
            hint={tPlural('analytics.averageInvoiceCount', data.money.liveInvoices)}
          />
        </div>
      </ChartCard>
    </>
  );
}
