import type React from 'react';
import { fontSize, getColors, leading, radius, space } from '@/lib/design-tokens';

type Colors = ReturnType<typeof getColors>;

/**
 * The booking detail pane and the sections inside it (progress, session,
 * payment, invoices, contract, gallery, notes).
 *
 * <p>One file so the sections share one rhythm: the same card, the same
 * heading, the same padding. The pane used to be four components each with
 * its own idea of a section title (0.72rem uppercase in one, 0.75rem in
 * another), which is most of why it read as assembled rather than designed.
 *
 * <p>Each section is a card of its own. They were hairline bands down one
 * column until 2026-12, which read as one long form: the session facts, the
 * client and the money ran into each other, and the eye had no edge to find
 * them by. As cards they sit side by side where the pane is wide enough.
 */
export function getDetailStyles(c: Colors) {
  const cardPad = `${space.lg} ${space.xl}`;
  const card = {
    background: c.surface,
    border: `1px solid ${c.border}`,
    borderRadius: radius.card,
    minWidth: 0,
  } satisfies React.CSSProperties;
  return {
    // The pane scrolls as one; the header (with the actions) stays pinned so
    // the lead action is reachable from the notes at the bottom.
    scroll: { flex: 1, minHeight: 0, overflowY: 'auto', position: 'relative' },
    header: {
      position: 'sticky',
      top: 0,
      zIndex: 3,
      background: c.surface,
      borderBottom: `1px solid ${c.borderSoft}`,
      marginBottom: space.xl,
      padding: `${space.xl} ${space.xxl}`,
      display: 'flex',
      gap: space.lg,
      alignItems: 'flex-start',
      flexWrap: 'wrap',
    },
    avatar: {
      width: 48,
      height: 48,
      borderRadius: '50%',
      background: c.primaryBg,
      color: c.text,
      display: 'grid',
      placeItems: 'center',
      fontWeight: 600,
      fontSize: fontSize.md,
      flexShrink: 0,
    },
    // Wide enough that a narrow pane moves the actions to a row of their own
    // rather than squeezing the name and date into a column of fragments.
    identity: { flex: '1 1 300px', minWidth: 0 },
    titleRow: { display: 'flex', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
    title: {
      margin: 0,
      fontSize: '22px',
      fontWeight: 600,
      letterSpacing: '-0.015em',
      lineHeight: leading.tight,
      color: c.text,
    },
    metaRow: {
      marginTop: 6,
      color: c.textMuted,
      fontSize: fontSize.md,
      display: 'flex',
      gap: space.sm,
      flexWrap: 'wrap',
      alignItems: 'center',
    },
    metaDot: { color: c.borderActive },
    relChip: {
      fontSize: fontSize.sm,
      fontWeight: 500,
      color: c.text,
      background: c.primaryBg,
      borderRadius: radius.pill,
      padding: '1px 9px',
    },
    relChipMuted: {
      fontSize: fontSize.sm,
      color: c.textMuted,
      background: c.surfaceHover,
      borderRadius: radius.pill,
      padding: '1px 9px',
    },
    actions: { display: 'flex', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
    // Phones: the actions leave the header and sit pinned to the bottom of the
    // pane, under the thumb, the way the mockup on the canvas has them.
    stickyBar: {
      position: 'sticky',
      bottom: 0,
      zIndex: 2,
      display: 'flex',
      gap: space.sm,
      padding: `${space.md} ${space.lg}`,
      background: c.surface,
      borderTop: `1px solid ${c.border}`,
    },

    // Everything under the header: the cards, with one gap between them.
    pane: {
      padding: `0 ${space.xxl} ${space.xxl}`,
      display: 'flex',
      flexDirection: 'column',
      gap: space.lg,
    },
    // Session on the left; payment and client stacked on the right. The page's
    // stylesheet folds it to one column when the pane is narrow.
    cols: {
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1.15fr) minmax(0, 1fr)',
      gap: space.lg,
      alignItems: 'start',
    },
    colStack: { display: 'flex', flexDirection: 'column', gap: space.lg, minWidth: 0 },
    card,
    cardPadded: { ...card, padding: cardPad },
    cardHead: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.md,
      padding: cardPad,
      flexWrap: 'wrap',
    },
    cardHeadAside: { fontSize: fontSize.base, color: c.textSubtle },
    cardBody: { padding: `0 ${space.xl} ${space.lg}` },
    // The one thing that cannot wait, under the header. Not the `Alert`
    // primitive: that announces itself (role="alert") and this is not news —
    // it would interrupt a screen reader every time the booking is opened.
    banner: {
      display: 'flex',
      alignItems: 'center',
      gap: space.md,
      padding: `${space.md} ${space.lg}`,
      borderRadius: radius.card,
      background: c.dangerBg,
      border: `1px solid ${c.dangerBorder}`,
      color: c.dangerText,
      fontSize: fontSize.md,
      lineHeight: leading.snug,
      flexWrap: 'wrap',
    },
    bannerText: { flex: '1 1 220px', minWidth: 0 },
    // A link (mailto:) dressed as the small secondary `Button`.
    bannerAction: {
      display: 'inline-flex',
      alignItems: 'center',
      minHeight: 32,
      padding: '6px 12px',
      borderRadius: radius.control,
      background: c.surface,
      color: c.text,
      border: `1px solid ${c.border}`,
      fontSize: '0.8125rem',
      fontWeight: 550,
      textDecoration: 'none',
      whiteSpace: 'nowrap',
      ['--ui-btn-hover' as string]: c.surfaceHover,
    },

    progressBox: { ...card, padding: cardPad },
    stepList: {
      listStyle: 'none',
      margin: 0,
      padding: 0,
      display: 'grid',
      gap: 0,
    },
    stepTrack: { display: 'flex', alignItems: 'center' },
    stepDotDone: {
      width: 22,
      height: 22,
      borderRadius: '50%',
      background: c.primarySolid,
      color: c.onPrimary,
      display: 'grid',
      placeItems: 'center',
      flexShrink: 0,
    },
    stepDotCurrent: {
      width: 22,
      height: 22,
      borderRadius: '50%',
      background: c.surface,
      border: `2px solid ${c.primarySolid}`,
      boxSizing: 'border-box',
      display: 'grid',
      placeItems: 'center',
      flexShrink: 0,
    },
    stepDotCurrentInner: {
      width: 8,
      height: 8,
      borderRadius: '50%',
      background: c.primarySolid,
    },
    stepDotTodo: {
      width: 22,
      height: 22,
      borderRadius: '50%',
      background: c.surface,
      border: `1.5px solid ${c.primaryBorder}`,
      boxSizing: 'border-box',
      flexShrink: 0,
    },
    stepLine: { flex: 1, height: 2, margin: `0 ${space.sm}`, borderRadius: 2 },
    stepLabel: {
      marginTop: 10,
      fontSize: fontSize.base,
      fontWeight: 500,
      paddingRight: space.sm,
      color: c.text,
    },
    stepSub: {
      fontSize: fontSize.sm,
      color: c.textSubtle,
      paddingRight: space.sm,
      fontVariantNumeric: 'tabular-nums',
    },

    dl: { margin: 0, display: 'flex', flexDirection: 'column' },
    // One fact per row, a hairline above each: label left, value right, so the
    // eye runs down the labels and across to the one it wants.
    dlRow: {
      display: 'grid',
      gridTemplateColumns: '124px minmax(0, 1fr)',
      gap: space.md,
      alignItems: 'baseline',
      padding: `${space.md} ${space.xl}`,
      borderTop: `1px solid ${c.borderSoft}`,
    },
    dt: { color: c.textSubtle, fontSize: fontSize.base },
    dd: {
      margin: 0,
      color: c.text,
      fontWeight: 500,
      fontSize: fontSize.md,
      lineHeight: leading.snug,
      minWidth: 0,
    },
    ddMuted: { margin: 0, color: c.textSubtle, fontSize: fontSize.md },
    inlineLink: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      marginTop: space.xs,
      fontSize: fontSize.base,
      fontWeight: 400,
      color: c.textMuted,
    },
    textLink: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      fontSize: fontSize.base,
      fontWeight: 500,
      color: c.text,
    },

    section: { ...card, padding: cardPad },
    sectionHead: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.md,
      marginBottom: space.lg,
      flexWrap: 'wrap',
    },
    sectionTitleRow: { display: 'flex', alignItems: 'center', gap: space.sm },
    h3: { margin: 0, fontSize: fontSize.lg, fontWeight: 600, color: c.text },
    body: { margin: 0, fontSize: fontSize.md, color: c.textMuted, lineHeight: leading.normal },
    bodyStrong: { margin: 0, fontSize: fontSize.md, fontWeight: 500, color: c.text },

    figures: {
      display: 'grid',
      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
      gap: space.md,
    },
    figureLabel: { fontSize: fontSize.base, color: c.textSubtle },
    figureValue: {
      fontSize: '19px',
      fontWeight: 600,
      letterSpacing: '-0.01em',
      fontVariantNumeric: 'tabular-nums',
      whiteSpace: 'nowrap',
      color: c.text,
    },
    payActions: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
      gap: space.sm,
      marginTop: space.lg,
    },
    payNote: {
      display: 'flex',
      justifyContent: 'space-between',
      gap: space.md,
      marginTop: space.md,
      fontSize: fontSize.base,
      color: c.textSubtle,
      fontVariantNumeric: 'tabular-nums',
    },
    barTrack: {
      marginTop: space.md,
      height: 6,
      borderRadius: radius.pill,
      background: c.borderSoft,
      overflow: 'hidden',
    },
    barFill: { height: '100%', borderRadius: radius.pill, background: c.success },

    table: {
      border: `1px solid ${c.borderSoft}`,
      borderRadius: radius.card,
      overflow: 'hidden',
    },
    invoiceRow: {
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1fr) auto auto auto',
      gap: space.md,
      alignItems: 'center',
      padding: `${space.md} ${space.lg}`,
    },
    invoiceNumber: {
      whiteSpace: 'nowrap',
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      fontSize: fontSize.base,
      color: c.text,
      fontWeight: 500,
    },
    invoiceMeta: { fontSize: fontSize.sm, color: c.textSubtle, marginTop: 2 },
    amount: { fontVariantNumeric: 'tabular-nums', fontWeight: 500, color: c.text },
    iconLink: {
      display: 'inline-grid',
      placeItems: 'center',
      width: 32,
      height: 32,
      borderRadius: radius.control,
      color: c.textMuted,
    },
    emptyNote: {
      margin: 0,
      padding: `${space.md} ${space.lg}`,
      border: `1px dashed ${c.primaryBorder}`,
      borderRadius: radius.card,
      color: c.textMuted,
      fontSize: fontSize.md,
      lineHeight: leading.normal,
    },
    quietError: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.md,
      padding: `${space.md} ${space.lg}`,
      border: `1px solid ${c.borderSoft}`,
      borderRadius: radius.card,
      color: c.textMuted,
      fontSize: fontSize.md,
    },

    docs: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: space.lg,
      alignItems: 'start',
    },

    notesLabel: {
      display: 'flex',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      gap: space.sm,
      marginBottom: space.md,
      flexWrap: 'wrap',
    },
    notesHint: { fontSize: fontSize.sm, color: c.textSubtle },
    notesArea: {
      width: '100%',
      boxSizing: 'border-box',
      resize: 'vertical',
      minHeight: 72,
      border: `1px solid ${c.border}`,
      borderRadius: radius.card,
      padding: `${space.md} ${space.lg}`,
      font: 'inherit',
      fontSize: fontSize.md,
      lineHeight: leading.normal,
      color: c.text,
      background: c.surfaceAlt,
    },
    notesActions: {
      display: 'flex',
      alignItems: 'center',
      gap: space.sm,
      marginTop: space.sm,
      minHeight: 32,
    },
    notesStatus: { fontSize: fontSize.sm, color: c.textSubtle },
  } satisfies Record<string, React.CSSProperties>;
}

/** A status pill in the given tone: tinted ground, coloured text and dot. */
export function pill(fg: string, bg: string): React.CSSProperties {
  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    height: 24,
    padding: '0 10px',
    borderRadius: radius.pill,
    fontSize: fontSize.sm,
    fontWeight: 500,
    whiteSpace: 'nowrap',
    background: bg,
    color: fg,
    flexShrink: 0,
  };
}

export function dot(color: string): React.CSSProperties {
  return { width: 6, height: 6, borderRadius: '50%', background: color, flexShrink: 0 };
}
