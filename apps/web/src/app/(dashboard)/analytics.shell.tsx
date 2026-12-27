'use client';

import React, { useId } from 'react';
import { useTranslation } from '@/lib/i18n';
import { UpgradeCard } from '@/components/UpgradeCard';
import { asyncErrorText, type AsyncError } from '@/lib/async-error';
import { Alert, Card, EmptyState, useColors } from '@/components/ui';
import { pageTitle } from '@/lib/design-tokens';
import type { Change } from './analytics.data';
import { SR_ONLY } from './analytics.charts';

/**
 * The Reports frame: title, the days the figures cover, the year picker, and
 * the three states the screen can be in before there is anything to draw.
 */
export function ReportShell({
  title,
  subtitle,
  years,
  year,
  onSelectYear,
  loading,
  locked,
  error,
  isEmpty,
  children,
}: {
  title: string;
  subtitle: string;
  years: number[];
  year: number | null;
  onSelectYear: (_year: number) => void;
  loading: boolean;
  locked: boolean;
  error: AsyncError | null;
  isEmpty: boolean;
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  const c = useColors();

  return (
    <div style={{ padding: '28px 28px 40px', maxWidth: 1200, margin: '0 auto', color: c.text }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
          marginBottom: 24,
        }}
      >
        <div>
          <h1 style={pageTitle}>{title}</h1>
          <p style={{ fontSize: '0.95rem', color: c.textMuted, margin: 0 }}>{subtitle}</p>
        </div>

        {/* One filter, above the charts. Only rendered when there is more than
            one year to choose between — a picker with a single option is a
            control that cannot do anything. */}
        {!locked && years.length > 1 && (
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem' }}>
            <span style={{ color: c.textMuted }}>{t('analytics.year')}</span>
            <select
              value={year ?? ''}
              onChange={(e) => onSelectYear(Number(e.target.value))}
              style={{
                padding: '7px 10px',
                borderRadius: 8,
                border: `1px solid ${c.border}`,
                background: c.surface,
                color: c.text,
                fontSize: '0.85rem',
                fontFamily: 'inherit',
              }}
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {locked ? (
        <UpgradeCard
          capability="ANALYTICS"
          title={t('analytics.lockedTitle')}
          body={t('analytics.lockedBody')}
        />
      ) : error ? (
        <Alert tone="danger">{asyncErrorText(error, t)}</Alert>
      ) : loading ? (
        <Card>
          <p style={{ color: c.textMuted, fontSize: '0.9rem', margin: 0 }}>
            {t('analytics.loading')}
          </p>
        </Card>
      ) : isEmpty ? (
        <Card>
          {/* An honest empty year, not a chart of zeroes: twelve empty bars
              look like a broken query. */}
          <EmptyState title={t('analytics.emptyTitle')} body={t('analytics.emptyBody')} />
        </Card>
      ) : (
        children
      )}
    </div>
  );
}

/** A change against last year as the screen shows it: the words, and which way it went. */
export interface ChangeLabel {
  /** The whole sentence: "+12% vs last year". */
  text: string;
  /** The amount alone, for a chip beside last year's figure: "+12%". */
  short: string;
  direction: 'up' | 'down' | 'flat' | 'new';
}

/**
 * A change against last year, worded in the user's language: "+12% vs last
 * year", "+4 pp vs last year", or "New" where last year had nothing. Null when
 * there is nothing to compare with.
 */
export function useChangeLabel() {
  const { t, format } = useTranslation();
  return (change: Change): ChangeLabel | null => {
    switch (change.kind) {
      case 'none':
        return null;
      case 'new': {
        const text = t('analytics.change.new');
        return { text, short: text, direction: 'new' };
      }
      case 'ratio':
      case 'points': {
        const amount =
          change.kind === 'ratio'
            ? format.signedPercent(change.value)
            : t('analytics.change.points', { points: format.signedNumber(change.value) });
        // Rounded as shown: +0.3% is "0%", and a flat figure gets no arrow.
        const shown = change.kind === 'ratio' ? Math.round(change.value * 100) : change.value;
        return {
          text: t('analytics.change.vsLastYear', { change: amount }),
          short: amount,
          direction: shown > 0 ? 'up' : shown < 0 ? 'down' : 'flat',
        };
      }
    }
  };
}

function Arrow({ direction }: { direction: ChangeLabel['direction'] }) {
  if (direction === 'up') return <span aria-hidden="true">▲ </span>;
  if (direction === 'down') return <span aria-hidden="true">▼ </span>;
  return null;
}

/**
 * A change as a small pill: "▲ +12%". Neutral whichever way it went: a
 * year-on-year change is not a status, and web.md keeps colour for status.
 * The pill shows the amount, which the figure beside it explains to the eye;
 * a screen reader gets the whole sentence, since "+12%" alone says nothing
 * about against what.
 */
export function ChangeChip({ change }: { change: ChangeLabel | null }) {
  const c = useColors();
  if (!change) return null;
  const abbreviated = change.short !== change.text;
  return (
    <>
      <span
        aria-hidden={abbreviated || undefined}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          padding: '2px 7px',
          borderRadius: 999,
          background: c.neutralBg,
          border: `1px solid ${c.neutralBorder}`,
          color: c.textMuted,
          fontSize: '0.72rem',
          fontWeight: 600,
          whiteSpace: 'nowrap',
          fontVariantNumeric: 'tabular-nums',
          flexShrink: 0,
        }}
      >
        <Arrow direction={change.direction} />
        {change.short}
      </span>
      {abbreviated && <span style={SR_ONLY}>{change.text}</span>}
    </>
  );
}

/**
 * A headline figure that is also the switch for the chart under it: the
 * dataviz stat tile and the chart's one filter in a single control, as the
 * reference dashboards do it. Pressed, it wears the chart's accent, so the
 * tile and the line it drew read as one thing.
 *
 * <p>Named by its label alone, so "Booked, pressed" is what a screen reader
 * says when tabbing across; the figure and its change are the description.
 */
export function FigureTile({
  label,
  value,
  change,
  previous,
  pressed,
  onPress,
}: {
  label: string;
  value: string;
  change: ChangeLabel | null;
  /** Last year's figure, worded: "Last year: €10,000". */
  previous?: string;
  pressed: boolean;
  onPress: () => void;
}) {
  const c = useColors();
  const labelId = useId();
  const detailId = useId();
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-labelledby={labelId}
      aria-describedby={detailId}
      onClick={onPress}
      className="ui-press"
      style={{
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        textAlign: 'left',
        font: 'inherit',
        cursor: 'pointer',
        background: c.surface,
        color: c.text,
        border: `1px solid ${pressed ? c.chartAccent : c.border}`,
        // A second pixel of the accent for the pressed tile: a ring, not a glow.
        boxShadow: pressed ? `0 0 0 1px ${c.chartAccent}` : c.shadowRaised,
        borderRadius: 12,
        padding: '14px 16px',
      }}
    >
      <span id={labelId} style={{ fontSize: '0.8rem', color: c.textMuted, marginBottom: 8 }}>
        {label}
      </span>
      {/* Pushed to the foot: a label that wraps to two lines in one tile
          must not lift its figure above the others in the row. */}
      <span id={detailId} style={{ marginTop: 'auto', minWidth: 0 }}>
        <span
          style={{
            display: 'block',
            fontSize: '1.55rem',
            fontWeight: 600,
            letterSpacing: '-0.03em',
            lineHeight: 1.1,
            whiteSpace: 'nowrap',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {value}
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8, minWidth: 0 }}>
          <ChangeChip change={change} />
          {previous && (
            <span
              style={{
                fontSize: '0.75rem',
                color: c.textSubtle,
                minWidth: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {previous}
            </span>
          )}
        </span>
      </span>
    </button>
  );
}

/**
 * A figure that is not charted by month: the year's rates beneath the chart,
 * and the invoices as they stand today. Its change, when it has one, is
 * written out in muted ink with the arrow and the sign saying which way.
 */
export function StatTile({
  label,
  value,
  change,
  hint,
  tone,
}: {
  label: string;
  value: string;
  change?: ChangeLabel | null;
  hint?: string;
  tone?: string;
}) {
  const c = useColors();
  return (
    <div style={{ flex: '1 1 160px', minWidth: 0 }}>
      <div style={{ fontSize: '0.78rem', color: c.textMuted, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: '1.1rem', fontWeight: 600, color: tone ?? c.text, lineHeight: 1.2 }}>
        {value}
      </div>
      {change && (
        <div style={{ fontSize: '0.75rem', color: c.textMuted, marginTop: 4 }}>
          <Arrow direction={change.direction} />
          {change.text}
        </div>
      )}
      {hint && <div style={{ fontSize: '0.75rem', color: c.textSubtle, marginTop: 3 }}>{hint}</div>}
    </div>
  );
}

/** The panel a chart sits in, with its heading. */
export function ChartCard({
  title,
  aside,
  style,
  children,
}: {
  title: string;
  aside?: React.ReactNode;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  const c = useColors();
  return (
    <Card style={{ marginBottom: 16, ...style }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          marginBottom: 18,
        }}
      >
        <h2 style={{ fontSize: '0.95rem', fontWeight: 600, color: c.text, margin: 0 }}>{title}</h2>
        {aside}
      </div>
      {children}
    </Card>
  );
}

/**
 * The table view every chart owes its reader.
 *
 * <p>Collapsed by default so it does not compete with the chart, but present on
 * the page rather than behind a mode switch: it is what makes the figures
 * reachable when colour is not — screen readers, printouts, forced-colors.
 */
export function DataTable({
  caption,
  head,
  rows,
}: {
  caption: string;
  head: string[];
  rows: (string | number)[][];
}) {
  const c = useColors();
  return (
    <details style={{ marginTop: 16 }}>
      <summary style={{ cursor: 'pointer', fontSize: '0.82rem', color: c.textMuted }}>
        {caption}
      </summary>
      <div style={{ marginTop: 10 }}>
        <FigureTable head={head} rows={rows} />
      </div>
    </details>
  );
}

/** Figures in rows and columns, the first column naming each row. Numbers align to the right. */
export function FigureTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  const c = useColors();
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th
                key={i}
                scope="col"
                style={{
                  textAlign: i === 0 ? 'left' : 'right',
                  padding: '6px 0 6px 12px',
                  paddingLeft: i === 0 ? 0 : 12,
                  color: c.textMuted,
                  fontWeight: 600,
                  borderBottom: `1px solid ${c.border}`,
                  whiteSpace: 'nowrap',
                }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td
                  key={j}
                  style={{
                    textAlign: j === 0 ? 'left' : 'right',
                    padding: '6px 0 6px 12px',
                    paddingLeft: j === 0 ? 0 : 12,
                    color: j === 0 ? c.text : c.textMuted,
                    borderBottom: `1px solid ${c.borderSoft}`,
                    fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * A ranked table whose rows each carry a bar beside their name — Enquiry
 * sources. A table rather than bars alone because every row has three figures
 * (Enquiries, Won, Win rate) and they belong in columns; the bar keeps the
 * ranking visible at a glance. The bar is single-series ink, not the accent.
 */
export function BarTable({
  head,
  rows,
}: {
  /** The name column first, then one heading per figure; the bar column has none. */
  head: string[];
  rows: { key: string; label: string; share: number; cells: string[] }[];
}) {
  const c = useColors();
  const cell: React.CSSProperties = {
    padding: '9px 0 9px 12px',
    borderBottom: `1px solid ${c.borderSoft}`,
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
  };
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
        <thead>
          <tr>
            {[head[0], '', ...head.slice(1)].map((h, i) => (
              <th
                key={i}
                scope="col"
                style={{
                  textAlign: i < 2 ? 'left' : 'right',
                  padding: '0 0 8px',
                  paddingLeft: i === 0 ? 0 : 12,
                  color: c.textMuted,
                  fontWeight: 600,
                  borderBottom: `1px solid ${c.border}`,
                  whiteSpace: 'nowrap',
                }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              <td style={{ ...cell, paddingLeft: 0, color: c.text }}>{row.label}</td>
              <td style={{ ...cell, width: '36%' }} aria-hidden="true">
                <div style={{ height: 6, borderRadius: 999, background: c.borderSoft }}>
                  <div
                    style={{
                      // As in RankedBars: a small value keeps 2px, nothing draws nothing.
                      width: `${row.share === 0 ? 0 : Math.max(2, row.share * 100)}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: c.chartCurrent,
                    }}
                  />
                </div>
              </td>
              {row.cells.map((value, i) => (
                <td
                  key={i}
                  style={{
                    ...cell,
                    textAlign: 'right',
                    color: i === 0 ? c.text : c.textMuted,
                    fontWeight: i === 0 ? 600 : 400,
                  }}
                >
                  {value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
