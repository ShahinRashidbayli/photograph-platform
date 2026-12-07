'use client';

import React, { useId, useState } from 'react';
import { useColors } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';

/**
 * The chart forms the Reports screen needs, and nothing else.
 *
 * <p>Bars, for the reason the form heuristic gives: every question here is a
 * magnitude across a small set of labelled things (months, packages,
 * photographers). No pie: a photographer does not ask what share of a whole
 * a month was, and a pie is unreadable past three slices.
 *
 * <p>Two inks, one hue: this year in `chartCurrent`, last year in the lighter
 * `chartPrevious` (lib/design-tokens.ts, where the pair is justified).
 */

/**
 * Round steps for an axis: 1, 2 or 5 times a power of ten, about `count` of
 * them, covering zero and every value. A month can be negative (a Storno
 * issued in it), so the axis reaches below zero when it has to.
 */
export function niceTicks(values: number[], count = 4): number[] {
  const lo = Math.min(0, ...values);
  const hi = Math.max(0, ...values);
  if (lo === hi) return [0];
  const rough = (hi - lo) / count;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? 10 * magnitude;
  // Counts are whole numbers: an axis of 0, 0.5, 1 bookings is nonsense.
  const whole = Math.max(step, Number.isInteger(lo) && Number.isInteger(hi) ? 1 : 0);
  const ticks: number[] = [];
  for (
    let t = Math.floor(lo / whole) * whole;
    t <= Math.ceil(hi / whole) * whole + whole / 2;
    t += whole
  ) {
    ticks.push(Math.round(t * 1e6) / 1e6);
  }
  return ticks;
}

export interface Column {
  /** Axis label — a month initial. */
  label: string;
  /** Full label for the tooltip. */
  title: string;
  value: number;
  /** The same month a year earlier; absent when there is nothing to compare with. */
  previous?: number;
}

/**
 * This year's months as columns, last year's beside them in the lighter ink.
 *
 * <p>Laid out in CSS rather than SVG. The columns are rectangles on a baseline
 * with text under them, which flexbox already describes; an SVG would need its
 * own text scaling and a viewBox that fights the responsive column the page
 * puts it in.
 */
export function ColumnChart({
  columns,
  seriesLabel,
  previousLabel,
  format,
  tickFormat,
  height = 176,
}: {
  columns: Column[];
  /** Names this year's columns: the year itself. */
  seriesLabel: string;
  /** Names last year's columns; absent when there is nothing to compare with. */
  previousLabel?: string;
  /** A value in full, for the tooltip. */
  format: (_value: number) => string;
  /** A value in short, for the axis. */
  tickFormat: (_value: number) => string;
  height?: number;
}) {
  const c = useColors();
  const { t } = useTranslation();
  const [hover, setHover] = useState<number | null>(null);
  const labelId = useId();
  const compare = previousLabel !== undefined;

  const ticks = niceTicks(columns.flatMap((col) => [col.value, col.previous ?? 0]));
  const lo = ticks[0];
  const hi = Math.max(ticks[ticks.length - 1], lo + 1);
  const y = (v: number) => ((v - lo) / (hi - lo)) * height;
  const zero = y(0);

  const bar = (value: number, color: string) => {
    // A small month keeps 2px beside a big one rather than vanishing; only
    // a month with nothing in it draws nothing.
    const size = value === 0 ? 0 : Math.max(2, Math.abs(y(value) - zero));
    return (
      <span
        style={{
          position: 'relative',
          width: compare ? 'min(14px, 40%)' : 'min(24px, 60%)',
          height: '100%',
        }}
      >
        <span
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: value < 0 ? zero - size : zero,
            height: size,
            background: color,
            // The data end is rounded, the baseline end square.
            borderRadius: value < 0 ? '0 0 4px 4px' : '4px 4px 0 0',
            transition: 'height 0.25s ease, bottom 0.25s ease',
          }}
        />
      </span>
    );
  };

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 10 }}>
        <div style={{ position: 'relative', height }} aria-hidden="true">
          {/* Sizes the column to its widest label; the visible ones are placed absolutely. */}
          <div style={{ visibility: 'hidden', height: 0, overflow: 'hidden', fontSize: '0.68rem' }}>
            {ticks.map((t) => (
              <div key={t}>{tickFormat(t)}</div>
            ))}
          </div>
          {ticks.map((t) => (
            <span
              key={t}
              style={{
                position: 'absolute',
                right: 0,
                bottom: y(t),
                transform: 'translateY(50%)',
                fontSize: '0.68rem',
                lineHeight: 1,
                color: c.textSubtle,
                fontVariantNumeric: 'tabular-nums',
                whiteSpace: 'nowrap',
              }}
            >
              {tickFormat(t)}
            </span>
          ))}
        </div>

        <div style={{ position: 'relative', height }} role="img" aria-labelledby={labelId}>
          {ticks.map((t) => (
            <span
              key={t}
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: y(t),
                height: 1,
                // The zero line is the baseline the columns grow from; the
                // others only help the eye across.
                background: t === 0 ? c.border : c.borderSoft,
              }}
            />
          ))}
          <div style={{ position: 'absolute', inset: 0, display: 'flex', gap: 6 }}>
            {columns.map((col, i) => (
              <div
                key={col.title}
                // The handlers only pick the month the tooltip names; the
                // highlight itself is globals.css's, as web.md asks.
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                className="ui-row-hover"
                style={{
                  flex: 1,
                  display: 'flex',
                  justifyContent: 'center',
                  // The 2px surface gap between a month's two columns.
                  gap: 2,
                  borderRadius: 4,
                  ['--ui-row-hover' as string]: c.surfaceHover,
                }}
              >
                {compare && bar(col.previous ?? 0, c.chartPrevious)}
                {bar(col.value, c.chartCurrent)}
              </div>
            ))}
          </div>

          {/* A tooltip rather than a number on every column: twelve labelled
              values are noise, and the table below carries all of them. */}
          {hover !== null && (
            <div
              style={{
                position: 'absolute',
                top: -6,
                left: `${((hover + 0.5) / columns.length) * 100}%`,
                transform: 'translate(-50%, -100%)',
                background: c.surface,
                border: `1px solid ${c.border}`,
                borderRadius: 8,
                boxShadow: c.overlayShadow,
                padding: '8px 10px',
                fontSize: '0.78rem',
                whiteSpace: 'nowrap',
                pointerEvents: 'none',
                zIndex: 2,
              }}
            >
              <div style={{ fontWeight: 600, color: c.text, marginBottom: 4 }}>
                {columns[hover].title}
              </div>
              <TooltipRow
                color={c.chartCurrent}
                label={seriesLabel}
                value={format(columns[hover].value)}
              />
              {compare && (
                <TooltipRow
                  color={c.chartPrevious}
                  label={previousLabel}
                  value={format(columns[hover].previous ?? 0)}
                />
              )}
            </div>
          )}
        </div>

        <div />
        <div style={{ display: 'flex', gap: 6, marginTop: 6 }} aria-hidden="true">
          {columns.map((col, i) => (
            <div
              key={col.title}
              style={{
                flex: 1,
                textAlign: 'center',
                fontSize: '0.68rem',
                color: hover === i ? c.text : c.textSubtle,
              }}
            >
              {col.label}
            </div>
          ))}
        </div>
      </div>

      <span id={labelId} style={SR_ONLY}>
        {compare
          ? t('analytics.seriesAgainst', { current: seriesLabel, previous: previousLabel })
          : seriesLabel}
      </span>
    </div>
  );
}

function TooltipRow({ color, label, value }: { color: string; label: string; value: string }) {
  const c = useColors();
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: c.textMuted }}>
      {/* A line key, not a box: at tooltip density a filled box is ink doing a label's job. */}
      <span
        style={{ width: 10, height: 3, borderRadius: 2, background: color, flexShrink: 0 }}
        aria-hidden="true"
      />
      {label}
      {/* The value in text ink, never the series colour. */}
      <span style={{ marginLeft: 'auto', paddingLeft: 12, color: c.text, fontWeight: 600 }}>
        {value}
      </span>
    </div>
  );
}

/** Names this year and last year. Always rendered when both are drawn: identity is never colour alone. */
export function CompareLegend({ current, previous }: { current: string; previous?: string }) {
  const c = useColors();
  if (previous === undefined) return null;
  return (
    <div style={{ display: 'flex', gap: 16, fontSize: '0.8rem', color: c.textMuted }}>
      {[
        { label: previous, color: c.chartPrevious },
        { label: current, color: c.chartCurrent },
      ].map((s) => (
        <span key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span
            style={{ width: 10, height: 10, borderRadius: 3, background: s.color }}
            aria-hidden="true"
          />
          {s.label}
        </span>
      ))}
    </div>
  );
}

/**
 * A tile's trend: one value a month, in last year's lighter ink, with the
 * latest month marked in this year's. Decoration beside a figure that already
 * says everything, so screen readers skip it; the months are in the tables.
 */
export function Sparkline({
  values,
  width = 96,
  height = 28,
}: {
  values: number[];
  width?: number;
  height?: number;
}) {
  const c = useColors();
  if (values.length < 2) return null;
  // Room for the end dot and its ring.
  const pad = 6;
  const lo = Math.min(0, ...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const x = (i: number) => pad + (i * (width - 2 * pad)) / (values.length - 1);
  const y = (v: number) => height - pad - ((v - lo) / span) * (height - 2 * pad);
  const last = values.length - 1;
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      focusable="false"
    >
      <polyline
        points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
        fill="none"
        stroke={c.chartPrevious}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle
        cx={x(last)}
        cy={y(values[last])}
        r={4}
        fill={c.chartCurrent}
        stroke={c.surface}
        strokeWidth={2}
      />
    </svg>
  );
}

/**
 * Horizontal bars for a ranked list — packages, photographers.
 *
 * <p>Horizontal because the labels are words, and words under a vertical bar
 * either truncate or tilt. Ranked biggest-first, and every row carries its own
 * value: there are only a handful, so a direct label costs nothing and removes
 * the need to hover.
 *
 * <p>Also the outcome panel's rows, which are states rather than a ranking:
 * a row with a `color` wears it on its bar and on a dot before its label,
 * and `total` measures every bar as a share of the whole instead of against
 * the longest one.
 */
export function RankedBars({
  rows,
  format,
  total,
}: {
  rows: { key: string; label: string; value: number; hint?: string; color?: string }[];
  format: (_value: number) => string;
  total?: number;
}) {
  const c = useColors();
  const max = total ?? Math.max(1, ...rows.map((r) => r.value));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {rows.map((row) => (
        <div key={row.key}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
              fontSize: '0.85rem',
              marginBottom: 5,
            }}
          >
            <span
              style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, color: c.text }}
            >
              {row.color && (
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 2,
                    background: row.color,
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                />
              )}
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.label}</span>
            </span>
            <span style={{ color: c.textMuted, whiteSpace: 'nowrap' }}>
              {format(row.value)}
              {row.hint && <span style={{ color: c.textSubtle }}> · {row.hint}</span>}
            </span>
          </div>
          <div style={{ height: 8, background: c.borderSoft, borderRadius: 999 }}>
            <div
              style={{
                // As in ColumnChart: a small value keeps 2px, nothing draws nothing.
                width: `${row.value === 0 ? 0 : Math.max(2, (row.value / max) * 100)}%`,
                height: '100%',
                background: row.color ?? c.chartCurrent,
                borderRadius: 999,
                transition: 'width 0.25s ease',
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export const SR_ONLY: React.CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: 'hidden',
  clip: 'rect(0,0,0,0)',
  whiteSpace: 'nowrap',
  border: 0,
};
