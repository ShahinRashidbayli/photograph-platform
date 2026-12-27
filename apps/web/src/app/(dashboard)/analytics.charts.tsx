'use client';

import React, { useId, useState } from 'react';
import { useColors } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';

/**
 * The chart forms the Reports screen needs, and nothing else.
 *
 * <p>A line over the months for the figure being charted: the question is how
 * the year is going against the last one, and a line shows a shape across
 * twelve months where twelve pairs of columns showed twenty-four separate
 * heights. Bars for the ranked lists (packages, photographers), because those
 * are magnitudes across a handful of named things. No pie: a photographer
 * does not ask what share of a whole a month was.
 *
 * <p>This year in `chartAccent`, last year dashed in `chartPrevious`
 * (lib/design-tokens.ts, where the pair is justified).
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

/**
 * A smooth path through the points that never bends past them (monotone
 * cubic, Fritsch–Carlson). A plain spline overshoots: a month of 0 between
 * two busy ones would dip the line below the axis, and a figure that never
 * went negative would look as if it had.
 */
export function monotonePath(points: [number, number][]): string {
  const n = points.length;
  if (n === 0) return '';
  if (n === 1) return `M${points[0][0]},${points[0][1]}`;
  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(points[i + 1][0] - points[i][0]);
    slope.push((points[i + 1][1] - points[i][1]) / dx[i]);
  }
  // A tangent of zero wherever the line turns, so a peak stays a peak.
  const tangent = [slope[0]];
  for (let i = 1; i < n - 1; i++) {
    const a = slope[i - 1];
    const b = slope[i];
    tangent.push(a * b <= 0 ? 0 : (2 * a * b) / (a + b));
  }
  tangent.push(slope[n - 2]);
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    d += ` C${x0 + h},${y0 + h * tangent[i]} ${x1 - h},${y1 - h * tangent[i + 1]} ${x1},${y1}`;
  }
  return d;
}

/** The width the paths are drawn at; the SVG stretches it to the panel. */
const VIEW_WIDTH = 1000;

/**
 * This year as a line over a flat fill, last year as a dashed line, with a
 * crosshair and a tooltip for the month under the pointer.
 *
 * <p>The paths sit in an SVG stretched to the panel (`preserveAspectRatio`
 * none, strokes that do not scale); the dots, the axis labels and the
 * tooltip are HTML, so they stay round and crisp at any width. An SVG with
 * its own text would need a viewBox that fights the responsive column.
 *
 * <p>The current year stops at today (`solidThrough` months). Where the months
 * after today hold shoots already booked (`showAhead`), they continue as a
 * dotted line under their own legend entry: they are bookings, not a trend.
 */
export function AreaChart({
  labels,
  titles,
  values,
  solidThrough = values.length,
  showAhead = false,
  previous,
  seriesLabel,
  previousLabel,
  aheadLabel,
  format,
  tickFormat,
  height = 240,
}: {
  /** Axis label for each month, short. */
  labels: string[];
  /** The month in full, for the tooltip. */
  titles: string[];
  /** This year, one value a month. */
  values: number[];
  /** How many months, from January, are behind us and drawn solid. */
  solidThrough?: number;
  /** Draws the months after `solidThrough` dotted instead of leaving them out. */
  showAhead?: boolean;
  /** Last year, one value a month; absent when there is nothing to compare with. */
  previous?: number[];
  /** Names this year's line: the figure and the year. */
  seriesLabel: string;
  /** Names last year's line; absent when there is nothing to compare with. */
  previousLabel?: string;
  /** Names the dotted months after today. */
  aheadLabel?: string;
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

  const n = labels.length;
  const solid = values.slice(0, solidThrough);
  const ahead = showAhead && solidThrough < n ? values.slice(Math.max(0, solidThrough - 1)) : [];
  const drawn = [...solid, ...ahead, ...(previous ?? [])];
  const ticks = niceTicks(drawn);
  const lo = ticks[0];
  const hi = Math.max(ticks[ticks.length - 1], lo + 1);
  // Column-centred, so a month's point sits over its label and its hit area.
  const x = (i: number) => ((i + 0.5) / n) * VIEW_WIDTH;
  const fromBottom = (v: number) => ((v - lo) / (hi - lo)) * height;
  const y = (v: number) => height - fromBottom(v);
  const left = (i: number) => `${((i + 0.5) / n) * 100}%`;
  const points = (vals: number[], offset = 0) =>
    vals.map((v, i) => [x(i + offset), y(v)] as [number, number]);

  const solidPath = monotonePath(points(solid));
  const base = y(Math.max(lo, 0));
  const fillPath =
    solid.length > 1 ? `${solidPath} L${x(solid.length - 1)},${base} L${x(0)},${base} Z` : '';

  const isAhead = (i: number) => i >= solidThrough;
  const shownValue = (i: number) => (!isAhead(i) || ahead.length > 0 ? values[i] : undefined);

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
                bottom: fromBottom(t),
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
                bottom: fromBottom(t),
                height: 1,
                // The zero line is the baseline; the others only help the eye across.
                background: t === 0 ? c.border : c.borderSoft,
              }}
            />
          ))}

          <svg
            viewBox={`0 0 ${VIEW_WIDTH} ${height}`}
            preserveAspectRatio="none"
            width="100%"
            height={height}
            style={{ position: 'absolute', inset: 0, overflow: 'visible' }}
            aria-hidden="true"
            focusable="false"
          >
            {fillPath && <path d={fillPath} fill={c.chartAccentFill} stroke="none" />}
            {previous && (
              <path
                d={monotonePath(points(previous))}
                fill="none"
                stroke={c.chartPrevious}
                strokeWidth={2}
                strokeDasharray="5 5"
                vectorEffect="non-scaling-stroke"
              />
            )}
            {ahead.length > 1 && (
              <path
                d={monotonePath(points(ahead, solidThrough - 1))}
                fill="none"
                stroke={c.chartAccent}
                strokeWidth={2}
                strokeDasharray="1 5"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            )}
            <path
              d={solidPath}
              fill="none"
              stroke={c.chartAccent}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          {/* Today's point, marked so "where are we now" needs no pointer. */}
          {hover === null && solid.length > 0 && (
            <ChartDot
              left={left(solid.length - 1)}
              bottom={fromBottom(solid[solid.length - 1])}
              color={c.chartAccent}
            />
          )}

          {hover !== null && (
            <>
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: left(hover),
                  width: 1,
                  background: c.borderActive,
                }}
              />
              {previous && (
                <ChartDot
                  left={left(hover)}
                  bottom={fromBottom(previous[hover])}
                  color={c.chartPrevious}
                />
              )}
              {shownValue(hover) !== undefined && (
                <ChartDot
                  left={left(hover)}
                  bottom={fromBottom(values[hover])}
                  color={c.chartAccent}
                />
              )}
            </>
          )}

          {/* One hit area a month, far wider than the line: the handlers only
              pick the month the tooltip names. */}
          <div style={{ position: 'absolute', inset: 0, display: 'flex' }}>
            {titles.map((title, i) => (
              <div
                key={title}
                style={{ flex: 1 }}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              />
            ))}
          </div>

          {/* A tooltip rather than a number on every point: twelve labelled
              values are noise, and the table below carries all of them. */}
          {hover !== null && (
            <div
              style={{
                position: 'absolute',
                top: -8,
                left: left(hover),
                // Kept inside the panel at either end of the year.
                transform: `translate(${hover >= n * 0.75 ? '-100%' : hover < n * 0.25 ? '0%' : '-50%'}, -100%)`,
                background: c.surface,
                border: `1px solid ${c.border}`,
                borderRadius: 8,
                boxShadow: c.shadowPopover,
                padding: '8px 10px',
                fontSize: '0.78rem',
                whiteSpace: 'nowrap',
                pointerEvents: 'none',
                zIndex: 3,
              }}
            >
              <div style={{ fontWeight: 600, color: c.text, marginBottom: 4 }}>{titles[hover]}</div>
              {shownValue(hover) !== undefined && (
                <TooltipRow
                  color={c.chartAccent}
                  dash={isAhead(hover) ? 'dotted' : 'solid'}
                  label={isAhead(hover) && aheadLabel ? aheadLabel : seriesLabel}
                  value={format(values[hover])}
                />
              )}
              {previous && previousLabel && (
                <TooltipRow
                  color={c.chartPrevious}
                  dash="dashed"
                  label={previousLabel}
                  value={format(previous[hover])}
                />
              )}
            </div>
          )}
        </div>

        <div />
        <div style={{ display: 'flex', marginTop: 6 }} aria-hidden="true">
          {labels.map((label, i) => (
            <div
              key={titles[i]}
              style={{
                flex: 1,
                textAlign: 'center',
                fontSize: '0.68rem',
                color: hover === i ? c.text : c.textSubtle,
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>

      <span id={labelId} style={SR_ONLY}>
        {previousLabel
          ? t('analytics.seriesAgainst', { current: seriesLabel, previous: previousLabel })
          : seriesLabel}
      </span>
    </div>
  );
}

function ChartDot({ left, bottom, color }: { left: string; bottom: number; color: string }) {
  const c = useColors();
  return (
    <span
      aria-hidden="true"
      style={{
        position: 'absolute',
        left,
        bottom,
        width: 10,
        height: 10,
        transform: 'translate(-50%, 50%)',
        borderRadius: 999,
        background: color,
        // The surface ring keeps the dot apart from the line it sits on.
        boxShadow: `0 0 0 2px ${c.surface}`,
        pointerEvents: 'none',
        zIndex: 2,
      }}
    />
  );
}

type Dash = 'solid' | 'dashed' | 'dotted';

/** A line key, not a box: the key draws the line the way the chart does. */
function LineKey({ color, dash }: { color: string; dash: Dash }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: 14, height: 0, borderTop: `2px ${dash} ${color}`, flexShrink: 0 }}
    />
  );
}

function TooltipRow({
  color,
  dash,
  label,
  value,
}: {
  color: string;
  dash: Dash;
  label: string;
  value: string;
}) {
  const c = useColors();
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: c.textMuted }}>
      <LineKey color={color} dash={dash} />
      {label}
      {/* The value in text ink, never the series colour. */}
      <span style={{ marginLeft: 'auto', paddingLeft: 14, color: c.text, fontWeight: 600 }}>
        {value}
      </span>
    </div>
  );
}

/**
 * Names the lines a chart draws. Always rendered when there is more than one:
 * identity is never colour alone, and here the dash says it too.
 */
export function LineLegend({
  current,
  previous,
  ahead,
}: {
  current: string;
  previous?: string;
  ahead?: string;
}) {
  const c = useColors();
  const entries: { label: string; color: string; dash: Dash }[] = [
    { label: current, color: c.chartAccent, dash: 'solid' },
    ...(ahead ? [{ label: ahead, color: c.chartAccent, dash: 'dotted' as const }] : []),
    ...(previous ? [{ label: previous, color: c.chartPrevious, dash: 'dashed' as const }] : []),
  ];
  if (entries.length < 2) return null;
  return (
    <div
      style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: '0.8rem', color: c.textMuted }}
    >
      {entries.map((e) => (
        <span key={e.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <LineKey color={e.color} dash={e.dash} />
          {e.label}
        </span>
      ))}
    </div>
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
