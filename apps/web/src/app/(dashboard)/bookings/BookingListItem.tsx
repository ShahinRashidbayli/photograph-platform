'use client';

import React from 'react';
import { parseApiDate } from '@/lib/date';
import { getCustomerBookingStatusLabelKey } from '@/lib/booking-status';
import { useTranslation } from '@/lib/i18n';
import type { Booking } from '@/types/api';
import { getStatusVisual } from './bookings.filters';
import { uncollectedCents, type AttentionKey } from './bookings.insights';
import type { TranslationKey } from '@/lib/i18n';

const ATTENTION_LABEL: Record<AttentionKey, TranslationKey> = {
  reply: 'bookings.attention.reply',
  close: 'bookings.attention.close',
  overdue: 'bookings.attention.overdue',
  contractUnsigned: 'bookings.attention.contractUnsigned',
};
import type { getBookingsColors } from './bookings.styles';

/** One row in the bookings list. */

export type ListItemProps = {
  booking: Booking;
  isActive: boolean;
  onSelect: () => void;
  isPhotographer: boolean;
  styles: Record<string, React.CSSProperties>;
  colors: ReturnType<typeof getBookingsColors>;
  /** Roving tabindex — 0 on the selected row, -1 on the rest. */
  tabIndex: number;
  registerRef: (_el: HTMLButtonElement | null) => void;
  /** What waits on the photographer here, if anything (photographer only). */
  attention?: AttentionKey | null;
  isPast?: boolean;
};

export function BookingListItem({
  booking,
  isActive,
  onSelect,
  isPhotographer,
  styles,
  colors,
  tabIndex,
  registerRef,
  attention = null,
  isPast = false,
}: ListItemProps) {
  const { t, format } = useTranslation();
  const date = parseApiDate(booking.eventDate);
  const status = getStatusVisual(booking.status, colors, 'list');
  // The server's figure (ADR-004). A Customer's booking omits it, so a row in a
  // client's own list shows no amount due.
  const uncollected = uncollectedCents(booking);
  // The photographer's list is client-first (whose booking is it); the client's
  // own list is session-first (what/where), since every row is theirs.
  const title = isPhotographer
    ? booking.clientName
    : (booking.eventType ?? t('bookings.sessionFallback'));
  const deadlineDate =
    !isPhotographer && uncollected > 0 ? format.dayMonth(booking.eventDate) : null;
  const metaText = isPhotographer
    ? [booking.eventType ?? t('bookings.sessionFallback'), booking.location]
        .filter(Boolean)
        .join(' · ')
    : [
        booking.location,
        uncollected > 0 && deadlineDate
          ? t('bookings.balanceDue', { amount: format.eurExact(uncollected), date: deadlineDate })
          : null,
      ]
        .filter(Boolean)
        .join(' · ');
  // The photographer's row carries one signal on the right of its status, the
  // most pressing first: money past due, then whatever else waits on them
  // (reply, close, contract), then money still to come in. It was two lines —
  // the open amount beside the meta, the hint under it — which made every
  // row three lines of small grey text to read.
  const overdue = isPhotographer && booking.paymentState === 'OVERDUE' && uncollected > 0;
  const signal: React.ReactNode = !isPhotographer ? null : overdue ? (
    <span style={styles.listItemOverdue}>
      {t('bookings.list.overdue', { amount: format.eurExact(uncollected) })}
    </span>
  ) : attention ? (
    <span style={styles.listItemHint}>
      <span style={styles.listItemHintDot} aria-hidden />
      {t(ATTENTION_LABEL[attention])}
    </span>
  ) : uncollected > 0 ? (
    <span style={styles.listItemOpen}>
      {t('bookings.list.open', { amount: format.eurExact(uncollected) })}
    </span>
  ) : null;
  const statusLabel = isPhotographer
    ? t(status.labelKey)
    : t(getCustomerBookingStatusLabelKey(booking.status));

  return (
    <button
      type="button"
      ref={registerRef}
      tabIndex={tabIndex}
      onClick={onSelect}
      // Hover is a stylesheet rule (`.bk-row:hover`), not React state — so
      // hovering a row never re-renders the list.
      className="bk-row"
      style={{
        ...styles.listItem,
        ...(isActive ? styles.listItemActive : {}),
      }}
      aria-current={isActive ? 'true' : undefined}
    >
      <div style={{ ...styles.listItemDate, ...(isPast ? styles.listItemDatePast : {}) }}>
        <span style={styles.listItemDateMonth}>{format.weekdayShort(date)}</span>
        <span style={styles.listItemDateDay}>{date.getDate()}</span>
        <span style={styles.listItemDateMonth}>{format.monthAbbr(date)}</span>
      </div>
      <div style={styles.listItemContent}>
        <div style={styles.listItemTopRow}>
          <span style={styles.listItemName}>{title}</span>
          <span style={styles.listItemAmount}>{format.eurExact(booking.totalAmountCents)}</span>
        </div>
        {metaText && <span style={styles.listItemMeta}>{metaText}</span>}
        <div style={{ ...styles.listItemBottomRow, marginTop: 4 }}>
          <span
            style={{
              ...styles.badge,
              background: status.bg,
              color: status.color,
            }}
          >
            <span style={{ ...styles.badgeDot, background: status.dot }} />
            {statusLabel}
          </span>
          {signal}
        </div>
      </div>
    </button>
  );
}
