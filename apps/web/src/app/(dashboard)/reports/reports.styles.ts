import type React from 'react';

// Layout only: colours come from useColors() where each piece is drawn, so the
// page follows the theme without a second palette here.

/**
 * The five figure tiles in one row where there is room. 170px is the
 * narrowest a tile can be and still hold "€123,456" on one line; below that
 * the row wraps rather than squeezing the figures.
 */
export const figureRow: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
  gap: 12,
  marginBottom: 16,
};

/** Two panels beside each other where there is room, stacked where there is not. */
export const sideBySide: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))',
  gap: 16,
  marginBottom: 16,
};

/** A panel inside {@link sideBySide}: the grid's gap spaces it, not its own margin. */
export const inGrid: React.CSSProperties = { marginBottom: 0 };

export const tileRow: React.CSSProperties = {
  display: 'flex',
  gap: 24,
  flexWrap: 'wrap',
};
