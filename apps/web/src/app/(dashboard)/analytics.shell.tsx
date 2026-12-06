'use client';

import React from 'react';
import { useTranslation } from '@/lib/i18n';
import { UpgradeCard } from '@/components/UpgradeCard';
import { asyncErrorText, type AsyncError } from '@/lib/async-error';
import { Alert, Card, EmptyState, useColors } from '@/components/ui';
import { pageTitle } from '@/lib/design-tokens';
import type { Change } from './analytics.data';
import { Sparkline } from './analytics.charts';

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
    <div style={{ padding: '28px 28px 40px', maxWidth: 1080, margin: '0 auto', color: c.text }}>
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

/**
 * A change against last year, worded in the user's language: "+12% vs last
 * year", "+4 pp vs last year", or "New" where last year had nothing. Null when
 * there is nothing to compare with.
 */
export function useChangeLabel() {
  const { t, format } = useTranslation();
  return (change: Change): { text: string; direction: 'up' | 'down' | 'flat' | 'new' } | null => {
    switch (change.kind) {
      case 'none':
        return null;
      case 'new':
        return { text: t('analytics.change.new'), direction: 'new' };
      case 'ratio':
      case 'points': {
        const amount =
          change.kind === 'ratio'
            ? format.signedPercent(change.value)
            : t('analytics.change.points', { points: format.signedNumber(change.value) });
        // Rounded as shown: +0.3% is "0%", and a flat figure wears no colour.
        const shown = change.kind === 'ratio' ? Math.round(change.value * 100) : change.value;
        return {
          text: t('analytics.change.vsLastYear', { change: amount }),
          direction: shown > 0 ? 'up' : shown < 0 ? 'down' : 'flat',
        };
      }
    }
  };
}

/**
 * A headline figure with its change against last year and its trend
 * (dataviz stat tile). Every figure here is one where up is good, so up is
 * green and down red; the arrow and the sign say it too, for whoever cannot
 * tell the two apart.
 */
export function KpiTile({
  label,
  value,
  change,
  trend,
  hint,
}: {
  label: string;
  value: string;
  change?: { text: string; direction: 'up' | 'down' | 'flat' | 'new' } | null;
  /** One value a month, oldest first. */
  trend?: number[];
  hint?: string;
}) {
  const c = useColors();
  const tone =
    change?.direction === 'up'
      ? c.successText
      : change?.direction === 'down'
        ? c.dangerText
        : c.textMuted;
  return (
    <div style={{ flex: '1 1 180px', minWidth: 0 }}>
      <div style={{ fontSize: '0.8rem', color: c.textMuted, marginBottom: 6 }}>{label}</div>
      <div
        style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 }}
      >
        {/* Proportional figures: tabular ones space a large number loosely. */}
        <div style={{ fontSize: '1.6rem', fontWeight: 600, color: c.text, lineHeight: 1.1 }}>
          {value}
        </div>
        {trend && <Sparkline values={trend} />}
      </div>
      {change && (
        <div style={{ fontSize: '0.78rem', color: tone, marginTop: 6 }}>
          {change.direction === 'up' && <span aria-hidden="true">▲ </span>}
          {change.direction === 'down' && <span aria-hidden="true">▼ </span>}
          {change.text}
        </div>
      )}
      {hint && <div style={{ fontSize: '0.78rem', color: c.textSubtle, marginTop: 4 }}>{hint}</div>}
    </div>
  );
}

/** A figure that needs no comparison: the money row beneath the monthly chart. */
export function StatTile({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: string;
}) {
  const c = useColors();
  return (
    <div style={{ flex: '1 1 150px', minWidth: 0 }}>
      <div style={{ fontSize: '0.78rem', color: c.textMuted, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: '1.1rem', fontWeight: 600, color: tone ?? c.text, lineHeight: 1.2 }}>
        {value}
      </div>
      {hint && <div style={{ fontSize: '0.75rem', color: c.textSubtle, marginTop: 3 }}>{hint}</div>}
    </div>
  );
}

/**
 * Which series a chart shows, as a row of toggle buttons. Each is pressed or
 * not, which is all a screen reader needs to say; the group names the choice.
 */
export function SeriesSwitch<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (_value: T) => void;
}) {
  const c = useColors();
  return (
    <div role="group" aria-label={label} style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            className="ui-press"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            style={{
              padding: '5px 12px',
              borderRadius: 999,
              border: `1px solid ${active ? c.border : 'transparent'}`,
              background: active ? c.surfaceActive : 'transparent',
              color: active ? c.text : c.textMuted,
              fontSize: '0.8rem',
              fontWeight: 600,
              fontFamily: 'inherit',
              cursor: 'pointer',
            }}
          >
            {o.label}
          </button>
        );
      })}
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
