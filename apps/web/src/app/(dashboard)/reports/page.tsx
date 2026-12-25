'use client';

import React, { useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import { toneToVisual } from '@/lib/booking-status';
import { Card, useColors } from '@/components/ui';
import { useAnalytics, type Analytics, type MonthFigures } from '@/hooks/useAnalytics';
import { ColumnChart, CompareLegend, RankedBars } from '../analytics.charts';
import {
  averageBookingValue,
  averageChange,
  isEmptyReport,
  lastMonthOfWindow,
  monthLabels,
  rate,
  relativeChange,
  series,
  topWithOther,
  winRate,
  winRateChange,
  type PackageRow,
} from '../analytics.data';
import {
  ChartCard,
  DataTable,
  FigureTable,
  KpiTile,
  ReportShell,
  SeriesSwitch,
  StatTile,
  useChangeLabel,
} from '../analytics.shell';
import { SOURCE_LABEL_KEY } from '../leads/leadTypes';
import { groupHeading, inGrid, sideBySide, tileRow } from './reports.styles';

type MoneySeries = 'bookedCents' | 'invoicedCents' | 'collectedCents';

/**
 * Reports — the studio's year, compared with the year before.
 *
 * <p>One screen for what used to be two (Invoiced and Collected, and Booking
 * reports): the money and the work are the same events counted two ways, and
 * a photographer checking how the year goes wants both on one page.
 *
 * <p>The current year runs from 1 January to today and is compared with last
 * year up to the same day; the line under the title says which days. Every
 * figure is the API's (ADR-004, GLOSSARY.md). This screen only works out
 * rates and changes, and names each code in the user's language.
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
  const [moneySeries, setMoneySeries] = useState<MoneySeries>('bookedCents');

  const months = monthLabels(lang);
  const cur = data.current;
  const prev = data.previous;
  const upTo = lastMonthOfWindow(data);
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

  const columns = (pick: (_m: MonthFigures) => number) =>
    data.months.map((m, i) => ({
      label: months[m.month - 1].slice(0, 1),
      title: months[m.month - 1],
      value: pick(m),
      previous: data.previousMonths ? pick(data.previousMonths[i]) : undefined,
    }));
  const monthRows = (pick: (_m: MonthFigures) => number, fmt: (_v: number) => string) =>
    data.months.map((m, i) => [
      months[m.month - 1],
      fmt(pick(m)),
      ...(data.previousMonths ? [fmt(pick(data.previousMonths[i]))] : []),
    ]);
  const monthHead = [t('analytics.month'), thisYear, ...(lastYear ? [lastYear] : [])];

  const moneyLabel: Record<MoneySeries, string> = {
    bookedCents: t('analytics.booked'),
    invoicedCents: t('analytics.invoiced'),
    collectedCents: t('analytics.collected'),
  };
  const pickMoney = (m: MonthFigures) => m[moneySeries];

  const packages = topWithOther(data.packages);
  const packageName = (p: PackageRow) =>
    p.other ? t('analytics.packages.other') : (p.name ?? t('analytics.packages.none'));
  const outcomeTotal = cur.billableBookings + cur.notHappening;

  return (
    <>
      <div style={sideBySide}>
        <Card style={inGrid}>
          <h2 style={{ ...groupHeading, color: c.textMuted }}>{t('analytics.group.money')}</h2>
          <div style={tileRow}>
            <KpiTile
              label={toDate(t('analytics.booked'))}
              value={format.eur(cur.bookedCents)}
              change={change(relativeChange(cur.bookedCents, prev?.bookedCents))}
              trend={series(data.months, (m) => m.bookedCents, upTo)}
            />
            <KpiTile
              label={toDate(t('analytics.collected'))}
              value={format.eur(cur.collectedCents)}
              change={change(relativeChange(cur.collectedCents, prev?.collectedCents))}
              trend={series(data.months, (m) => m.collectedCents, upTo)}
            />
            <KpiTile
              label={toDate(t('analytics.averageBookingValue'))}
              value={average === null ? '—' : format.eur(average)}
              change={change(averageChange(cur, prev))}
            />
            {data.stillToShoot && (
              <KpiTile
                label={t('analytics.stillToShoot', { year: thisYear })}
                value={format.eur(data.stillToShoot.bookedCents)}
                hint={tPlural('analytics.stillToShootCount', data.stillToShoot.billableBookings)}
              />
            )}
          </div>
        </Card>

        <Card style={inGrid}>
          <h2 style={{ ...groupHeading, color: c.textMuted }}>{t('analytics.group.work')}</h2>
          <div style={tileRow}>
            <KpiTile
              label={toDate(t('analytics.billableBookings'))}
              value={format.number(cur.billableBookings)}
              change={change(relativeChange(cur.billableBookings, prev?.billableBookings))}
              trend={series(data.months, (m) => m.billableBookings, upTo)}
            />
            <KpiTile
              label={toDate(t('analytics.enquiries'))}
              value={format.number(cur.enquiries)}
              change={change(relativeChange(cur.enquiries, prev?.enquiries))}
              trend={series(data.months, (m) => m.enquiries, upTo)}
            />
            <KpiTile
              label={toDate(t('analytics.winRate'))}
              value={wins === null ? '—' : format.percent(wins)}
              change={change(winRateChange(cur, prev))}
              hint={t('analytics.winRateHint', {
                won: format.number(cur.wonEnquiries),
                enquiries: format.number(cur.enquiries),
              })}
            />
          </div>
        </Card>
      </div>

      <ChartCard
        title={t('analytics.money.title')}
        aside={
          <SeriesSwitch
            label={t('analytics.money.show')}
            value={moneySeries}
            onChange={setMoneySeries}
            options={(['bookedCents', 'invoicedCents', 'collectedCents'] as const).map((value) => ({
              value,
              label: moneyLabel[value],
            }))}
          />
        }
      >
        <div style={{ marginBottom: 12 }}>
          <CompareLegend current={thisYear} previous={lastYear} />
        </div>
        <ColumnChart
          columns={columns(pickMoney)}
          seriesLabel={t('analytics.seriesYear', {
            series: moneyLabel[moneySeries],
            year: thisYear,
          })}
          previousLabel={
            lastYear &&
            t('analytics.seriesYear', { series: moneyLabel[moneySeries], year: lastYear })
          }
          format={(v) => format.eur(v)}
          tickFormat={(v) => format.eurCompact(v)}
        />
        <DataTable
          caption={t('analytics.showTable')}
          head={monthHead}
          rows={monthRows(pickMoney, (v) => format.eur(v))}
        />
        <div
          style={{
            ...tileRow,
            marginTop: 20,
            paddingTop: 16,
            borderTop: `1px solid ${c.borderSoft}`,
          }}
        >
          <StatTile label={toDate(t('analytics.invoiced'))} value={format.eur(cur.invoicedCents)} />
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

      <ChartCard
        title={t('analytics.bookings.title')}
        aside={<CompareLegend current={thisYear} previous={lastYear} />}
      >
        <ColumnChart
          columns={columns((m) => m.billableBookings)}
          seriesLabel={thisYear}
          previousLabel={lastYear}
          format={(v) => format.number(v)}
          tickFormat={(v) => format.numberCompact(v)}
        />
        <DataTable
          caption={t('analytics.showTable')}
          head={monthHead}
          rows={monthRows(
            (m) => m.billableBookings,
            (v) => format.number(v)
          )}
        />
      </ChartCard>

      <ChartCard
        title={t('analytics.enquiries.title')}
        aside={<CompareLegend current={thisYear} previous={lastYear} />}
      >
        <ColumnChart
          columns={columns((m) => m.enquiries)}
          seriesLabel={thisYear}
          previousLabel={lastYear}
          format={(v) => format.number(v)}
          tickFormat={(v) => format.numberCompact(v)}
        />
        <DataTable
          caption={t('analytics.showTable')}
          head={monthHead}
          rows={monthRows(
            (m) => m.enquiries,
            (v) => format.number(v)
          )}
        />
        {data.enquirySources.length > 0 && (
          <div style={{ marginTop: 20 }}>
            <FigureTable
              head={[
                t('analytics.enquiries.source'),
                t('analytics.enquiries'),
                t('analytics.enquiries.won'),
                t('analytics.winRate'),
              ]}
              rows={data.enquirySources.map((s) => {
                const sourceRate = rate(s.wonEnquiries, s.enquiries);
                return [
                  t(SOURCE_LABEL_KEY[s.source]),
                  format.number(s.enquiries),
                  format.number(s.wonEnquiries),
                  sourceRate === null ? '—' : format.percent(sourceRate),
                ];
              })}
            />
          </div>
        )}
      </ChartCard>

      <div style={{ ...sideBySide, alignItems: 'start' }}>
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
      </div>

      {outcomeTotal > 0 && (
        <ChartCard title={t('analytics.outcome.title')}>
          {/* The one panel with colour: these are states, and they wear the
              status colours the bookings list already teaches. */}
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
    </>
  );
}
