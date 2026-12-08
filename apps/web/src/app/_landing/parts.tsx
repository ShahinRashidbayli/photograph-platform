'use client';

import type { ReactNode } from 'react';
import type { ChipTone } from './mock';

/** A status pill inside a product preview, in the app's own status colours. */
export function Chip({ tone, children }: { tone: ChipTone; children: ReactNode }) {
  return <span className={`lp-chip lp-chip-${tone}`}>{children}</span>;
}

/**
 * The "download all" arrow: the landing's picture of the client gallery and the
 * real one (`app/g/` GalleryView) draw the same icon, so it is defined once.
 */
export function DownloadIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 4v12M6 11l6 6 6-6M5 20h14" />
    </svg>
  );
}
