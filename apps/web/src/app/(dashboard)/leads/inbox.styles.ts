import type React from 'react';
import { fontSize, getColors, leading, radius, space } from '@/lib/design-tokens';

type Colors = ReturnType<typeof getColors>;

/**
 * The leads inbox: the list of requests and the one being read.
 *
 * <p>Three cards beside the list. The first is all a photographer needs to
 * answer — the message, the few facts that decide it, and the answer; who the
 * client is and what has happened so far sit under it, out of the way.
 */
export function getInboxStyles(c: Colors) {
  const card = {
    background: c.surface,
    border: `1px solid ${c.border}`,
    borderRadius: 14,
    boxShadow: c.overlayShadow,
    minWidth: 0,
  } satisfies React.CSSProperties;
  return {
    searchWrap: { padding: `${space.xl} ${space.xl} ${space.sm}` },
    search: {
      display: 'flex',
      alignItems: 'center',
      gap: space.sm,
      height: 42,
      padding: `0 ${space.md}`,
      border: `1px solid ${c.border}`,
      borderRadius: radius.control,
      background: c.surfaceAlt,
      color: c.textSubtle,
    },
    searchInput: {
      flex: 1,
      minWidth: 0,
      border: 0,
      background: 'transparent',
      font: 'inherit',
      fontSize: fontSize.md,
      color: c.text,
      outline: 'none',
    },
    tabs: {
      display: 'flex',
      gap: space.xl,
      padding: `0 ${space.xl}`,
      borderBottom: `1px solid ${c.border}`,
      overflowX: 'auto',
      scrollbarWidth: 'none',
      flexShrink: 0,
    },
    tab: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 7,
      minHeight: 42,
      padding: 0,
      // Per side, never `border` + `borderBottom…`: React warns when the
      // active tab swaps a longhand under a shorthand that covers it.
      borderTop: 0,
      borderLeft: 0,
      borderRight: 0,
      borderBottom: '2px solid transparent',
      background: 'transparent',
      color: c.textMuted,
      fontSize: fontSize.md,
      fontFamily: 'inherit',
      whiteSpace: 'nowrap',
      cursor: 'pointer',
      flexShrink: 0,
    },
    tabActive: { borderBottom: `2px solid ${c.chartAccent}`, color: c.text, fontWeight: 500 },
    tabCount: { fontVariantNumeric: 'tabular-nums' },
    tabCountActive: {
      padding: '1px 8px',
      borderRadius: radius.pill,
      background: c.surfaceActive,
    },
    rows: {
      display: 'flex',
      flexDirection: 'column',
      gap: space.sm,
      padding: space.md,
      overflowY: 'auto',
      flex: 1,
    },
    groupEmpty: {
      padding: `${space.xxl} ${space.md}`,
      textAlign: 'center',
      fontSize: fontSize.md,
      color: c.textSubtle,
    },
    row: {
      width: '100%',
      display: 'flex',
      flexDirection: 'column',
      gap: 5,
      textAlign: 'left',
      flexShrink: 0,
      padding: `14px ${space.lg}`,
      border: '1px solid transparent',
      borderRadius: 11,
      background: 'transparent',
      cursor: 'pointer',
      font: 'inherit',
      color: c.text,
      ['--ld-row-hover' as string]: c.surfaceHover,
    },
    rowActive: { background: c.surfaceActive, border: `1px solid ${c.chartAccent}` },
    rowTitle: { display: 'flex', alignItems: 'center', gap: space.sm, minWidth: 0 },
    rowTop: {
      display: 'flex',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      gap: space.sm,
    },
    rowName: {
      fontSize: fontSize.lg,
      fontWeight: 600,
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    },
    rowWhen: { fontSize: fontSize.sm, color: c.textSubtle, whiteSpace: 'nowrap' },
    rowWhenLate: {
      fontSize: fontSize.sm,
      color: c.warningText,
      fontWeight: 500,
      whiteSpace: 'nowrap',
    },
    rowSummary: {
      fontSize: fontSize.base,
      color: c.textMuted,
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    },
    rowPreview: {
      fontSize: fontSize.md,
      color: c.textSubtle,
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    },
    rowPreviewActive: { color: c.text },
    highTag: {
      flexShrink: 0,
      fontSize: fontSize.xs,
      fontWeight: 500,
      color: c.warningText,
      background: c.warningBg,
      borderRadius: radius.pill,
      padding: '0 9px',
      lineHeight: '20px',
    },

    // ── the request ──
    column: { display: 'flex', flexDirection: 'column', gap: space.lg, minWidth: 0 },
    main: {
      ...card,
      padding: space.xxl,
      display: 'flex',
      flexDirection: 'column',
      gap: space.xl,
    },
    pair: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: space.lg,
    },
    side: { ...card, padding: space.xl },
    sideTitle: { margin: `0 0 ${space.md}`, fontSize: fontSize.lg, fontWeight: 600, color: c.text },
    dl: { margin: 0, display: 'flex', flexDirection: 'column', gap: space.md },
    dt: { fontSize: fontSize.base, color: c.textSubtle },
    dd: { margin: '2px 0 0', fontSize: fontSize.md, color: c.text, overflowWrap: 'anywhere' },
    ddLink: { color: 'inherit', textDecoration: 'none' },
    events: {
      listStyle: 'none',
      margin: 0,
      padding: 0,
      display: 'flex',
      flexDirection: 'column',
      gap: space.md,
    },
    event: { display: 'flex', alignItems: 'flex-start', gap: space.md, fontSize: fontSize.md },
    // Nudged onto the first line's optical centre.
    eventDot: { width: 8, height: 8, marginTop: 6, borderRadius: '50%', flexShrink: 0 },
    eventAt: { marginTop: 2, fontSize: fontSize.base, color: c.textSubtle },
    // No wrap: the "…" menu stays top-right while the name and pills wrap.
    header: { display: 'flex', alignItems: 'flex-start', gap: space.md },
    titleRow: { display: 'flex', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
    title: {
      margin: 0,
      fontSize: '24px',
      fontWeight: 600,
      letterSpacing: '-0.015em',
      lineHeight: leading.tight,
      color: c.text,
    },
    meta: { margin: '6px 0 0', color: c.textSubtle, fontSize: fontSize.base },
    // The Customer's Instagram handle: ink, like the name above it, not a link colour.
    handle: { color: c.text, fontWeight: 500, textDecoration: 'none' },
    message: {
      margin: 0,
      padding: `${space.lg} 18px`,
      background: c.surfaceAlt,
      border: `1px solid ${c.border}`,
      borderRadius: radius.card,
      fontSize: fontSize.lg,
      lineHeight: 1.6,
      color: c.text,
      whiteSpace: 'pre-wrap',
      overflowWrap: 'anywhere',
    },
    facts: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: space.xl,
      padding: `${space.lg} 18px`,
      background: c.surfaceAlt,
      border: `1px solid ${c.border}`,
      borderRadius: radius.card,
    },
    factLabel: {
      display: 'flex',
      alignItems: 'center',
      gap: space.sm,
      fontSize: fontSize.base,
      color: c.textMuted,
    },
    factValue: {
      display: 'flex',
      alignItems: 'center',
      gap: space.sm,
      flexWrap: 'wrap',
      margin: '6px 0 4px',
      fontSize: fontSize.lg,
      fontWeight: 600,
      lineHeight: 1.4,
      color: c.text,
    },
    factSub: { margin: 0, fontSize: fontSize.base, color: c.textSubtle },
    actions: { display: 'flex', gap: space.sm, flexWrap: 'wrap', alignItems: 'center' },
    hint: { margin: 0, fontSize: fontSize.sm, color: c.textSubtle },
    links: {
      display: 'flex',
      gap: 18,
      flexWrap: 'wrap',
      fontSize: fontSize.base,
      borderTop: `1px solid ${c.borderSoft}`,
      paddingTop: space.lg,
    },
    linkButton: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 7,
      border: 0,
      background: 'none',
      padding: 0,
      font: 'inherit',
      fontSize: fontSize.base,
      color: c.textMuted,
      cursor: 'pointer',
      textDecoration: 'none',
    },
    declineLink: { marginLeft: 'auto', color: c.dangerText },
    closedNote: {
      margin: 0,
      padding: `14px ${space.lg}`,
      border: `1px solid ${c.borderSoft}`,
      borderRadius: radius.card,
      fontSize: fontSize.md,
      color: c.textMuted,
    },
    stickyBar: {
      position: 'sticky',
      bottom: space.sm,
      display: 'flex',
      gap: space.sm,
      padding: space.md,
      background: c.surface,
      border: `1px solid ${c.border}`,
      borderRadius: 14,
      boxShadow: c.shadowFloating,
    },
  } satisfies Record<string, React.CSSProperties>;
}

/** A link styled as a button — mail and WhatsApp drafts are real links. */
export function linkButton(c: Colors, variant: 'primary' | 'secondary'): React.CSSProperties {
  const base: React.CSSProperties = {
    // First: the shorthand resets the size and weight set below it.
    font: 'inherit',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 44,
    padding: '0 18px',
    borderRadius: 11,
    fontSize: fontSize.md,
    fontWeight: 500,
    textDecoration: 'none',
    cursor: 'pointer',
    boxSizing: 'border-box',
  };
  return variant === 'primary'
    ? {
        ...base,
        background: c.primarySolid,
        color: c.onPrimary,
        border: `1px solid ${c.primarySolid}`,
        ['--ui-btn-primary-hover' as string]: c.primarySolidHover,
      }
    : {
        ...base,
        background: c.surface,
        color: c.text,
        border: `1px solid ${c.border}`,
        ['--ui-btn-hover' as string]: c.surfaceHover,
      };
}

export function statusPill(fg: string, bg: string): React.CSSProperties {
  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    height: 22,
    padding: '0 9px',
    borderRadius: radius.pill,
    fontSize: fontSize.sm,
    fontWeight: 500,
    whiteSpace: 'nowrap',
    background: bg,
    color: fg,
  };
}
