'use client';

import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/components/Icon';
import { getInitials } from '@/lib/avatar';
import type { ChipTone } from './mock';

/** A status pill inside a product preview, in the app's own status colours. */
export function Chip({ tone, children }: { tone: ChipTone; children: ReactNode }) {
  return <span className={`lp-chip lp-chip-${tone}`}>{children}</span>;
}

/**
 * A client's initials, as the app writes them. `lead` marks the client the step
 * is about; the rest stay grey, so the page keeps its one colour.
 */
export function Avatar({ name, lead }: { name: string; lead?: boolean }) {
  return (
    <span className="lp-avatar" data-lead={lead || undefined} aria-hidden="true">
      {getInitials(name)}
    </span>
  );
}

/** An icon on its own small square, beside the words it stands for. */
export function IconTile({ name }: { name: IconName }) {
  return (
    <span className="lp-tile" aria-hidden="true">
      <Icon name={name} size={22} />
    </span>
  );
}

/**
 * The arrow inside an `.lp-ask` pill, drawn once so the hero's, the
 * recommended plan's and the closing band's asks cannot drift apart.
 */
export function AskArrow() {
  return (
    <span>
      <Icon name="arrow-right" size={17} strokeWidth={2} />
    </span>
  );
}
