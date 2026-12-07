import type React from 'react';

// Layout only: colours come from useColors() where each piece is drawn, so the
// page follows the theme without a second palette here.

/** Two panels beside each other where there is room, stacked where there is not. */
export const sideBySide: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))',
  gap: 16,
  marginBottom: 16,
};

/** A panel inside {@link sideBySide}: the grid's gap spaces it, not its own margin. */
export const inGrid: React.CSSProperties = { marginBottom: 0 };

export const groupHeading: React.CSSProperties = {
  fontSize: '0.85rem',
  fontWeight: 600,
  margin: '0 0 16px',
};

export const tileRow: React.CSSProperties = {
  display: 'flex',
  gap: 24,
  flexWrap: 'wrap',
};
