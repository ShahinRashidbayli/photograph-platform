import React from 'react';
import { fonts, getColors, pageTitle, type Theme } from '@/lib/design-tokens';

export type DashboardTheme = Theme;

export const getDashboardColors = getColors;

export const getDashboardStyles = (theme: DashboardTheme): Record<string, React.CSSProperties> => {
  const c = getDashboardColors(theme);

  return {
    main: {
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      width: '100%',
      maxWidth: '1400px',
      margin: '0 auto',
      padding: '28px 28px 40px',
      fontFamily: "var(--font-sans), -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      color: c.text,
    },
    pageHeader: {
      display: 'flex',
      justifyContent: 'space-between',
      gap: '20px',
      alignItems: 'flex-end',
      marginBottom: '28px',
      flexWrap: 'wrap',
    },
    // The studio's own voice: an editorial serif, set large and light. It is
    // the one place on the screen that is about the photographer rather than
    // the data, which is why it is the one place the serif appears.
    pageTitle: { ...pageTitle, fontSize: '2.125rem', color: c.text },
    pageSubtitle: {
      margin: 0,
      fontSize: '0.875rem',
      color: c.textMuted,
      lineHeight: 1.5,
      display: 'inline-flex',
      alignItems: 'center',
      gap: '8px',
      flexWrap: 'wrap',
    },
    subdomainChip: {
      display: 'inline-flex',
      alignItems: 'center',
      color: c.textMuted,
      fontSize: '0.8125rem',
      fontWeight: 450,
      fontFamily: fonts.mono,
    },
    headerActions: {
      display: 'flex',
      gap: '8px',
      flexWrap: 'wrap',
      justifyContent: 'flex-end',
    },
    // The headline figures as one band with hairline dividers, not floating
    // cards: they are one reading, left to right, and none of them is a thing
    // you can click. Three across: the year's money (Booked, Invoiced,
    // Collected) on one row, the studio's activity on the next.
    metricGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
      marginBottom: '24px',
      background: c.surface,
      border: `1px solid ${c.border}`,
      borderRadius: '12px',
      boxShadow: c.shadowRaised,
      overflow: 'hidden',
    },
    metricCell: {
      padding: '18px 20px',
      display: 'flex',
      flexDirection: 'column',
      gap: '6px',
      minWidth: 0,
    },
    metricLabel: {
      fontSize: '0.8125rem',
      color: c.textMuted,
      fontWeight: 450,
    },
    metricValue: {
      fontSize: '1.75rem',
      fontWeight: 550,
      color: c.text,
      letterSpacing: '-0.025em',
      lineHeight: 1.1,
      fontVariantNumeric: 'tabular-nums',
    },
    metricTrend: {
      fontSize: '0.8125rem',
      fontWeight: 450,
      color: c.textMuted,
      lineHeight: 1.35,
    },
    sectionGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: '16px',
    },
    sectionCard: {
      padding: '18px 20px 8px',
      backgroundColor: c.surface,
      borderRadius: '12px',
      border: `1px solid ${c.border}`,
      boxShadow: c.shadowRaised,
      display: 'flex',
      flexDirection: 'column',
      gap: '4px',
    },
    cardHeader: {
      display: 'flex',
      justifyContent: 'space-between',
      gap: '16px',
      alignItems: 'center',
      marginBottom: '6px',
    },
    cardTitle: {
      fontSize: '0.9375rem',
      fontWeight: 600,
      color: c.text,
      letterSpacing: '-0.01em',
      margin: 0,
    },
    cardLink: {
      fontSize: '0.8125rem',
      fontWeight: 500,
      color: c.textMuted,
      textDecoration: 'none',
      display: 'inline-flex',
      alignItems: 'center',
      gap: '4px',
    },
    listContainer: {
      display: 'flex',
      flexDirection: 'column',
    },
    listRow: {
      display: 'flex',
      gap: '14px',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '12px 12px',
      margin: '0 -12px',
      borderRadius: '8px',
      color: 'inherit',
      textDecoration: 'none',
      transition: 'background-color 120ms ease-out',
    },
    listRowDivider: {
      borderTop: `1px solid ${c.divider}`,
    },
    listRowLeft: {
      display: 'flex',
      gap: '14px',
      alignItems: 'center',
      flex: 1,
      minWidth: 0,
    },
    bookingDatePill: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: '8px',
      padding: '6px 0',
      width: '44px',
      flexShrink: 0,
      background: c.surfaceAlt,
      border: `1px solid ${c.border}`,
    },
    // A calendar leaf: the month is the one small-caps label that earns its
    // capitals, because that is how a printed date block reads.
    bookingDateMonth: {
      fontSize: '10px',
      fontWeight: 600,
      color: c.textSubtle,
      letterSpacing: '0.04em',
      lineHeight: 1.1,
    },
    bookingDateDay: {
      fontSize: '17px',
      fontWeight: 600,
      color: c.text,
      lineHeight: 1.1,
      marginTop: '1px',
      fontVariantNumeric: 'tabular-nums',
    },
    rowName: {
      fontSize: '0.875rem',
      fontWeight: 550,
      color: c.text,
      lineHeight: 1.3,
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    },
    rowMeta: {
      fontSize: '0.8125rem',
      color: c.textMuted,
      marginTop: '2px',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    },
    rowMetaInfo: {
      minWidth: 0,
      flex: 1,
    },
    badge: {
      padding: '2px 8px',
      borderRadius: '999px',
      fontSize: '0.75rem',
      fontWeight: 550,
      lineHeight: 1.4,
      whiteSpace: 'nowrap',
      display: 'inline-flex',
      alignItems: 'center',
      gap: '5px',
    },
    badgeDot: {
      width: '6px',
      height: '6px',
      borderRadius: '50%',
      flexShrink: 0,
    },
    // A lead's priority: signal bars and its word, with no pill (see the page).
    leadPriority: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '7px',
      flexShrink: 0,
      fontSize: '0.75rem',
      fontWeight: 500,
      whiteSpace: 'nowrap',
    },
    avatarBubble: {
      width: '34px',
      height: '34px',
      borderRadius: '50%',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '0.75rem',
      fontWeight: 600,
      flexShrink: 0,
    },
    emptyState: {
      padding: '28px 0 32px',
      color: c.textMuted,
      fontSize: '0.875rem',
      lineHeight: 1.5,
    },
    skeleton: {
      padding: '14px 0',
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
    },
    skeletonRow: {
      display: 'flex',
      gap: '14px',
      alignItems: 'center',
    },
    skeletonBlock: {
      background: c.surfaceAlt,
      border: `1px solid ${c.borderSoft}`,
      borderRadius: '10px',
      animation: 'pulse 1.6s ease-in-out infinite',
    },
  };
};
