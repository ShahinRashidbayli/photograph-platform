import React from 'react';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test-utils/render';
import type { Booking } from '@/types/api';
import { BookingListItem } from './BookingListItem';
import { getBookingsColors, getBookingsStyles } from './bookings.styles';
import type { AttentionKey } from './bookings.insights';

/**
 * A photographer's row carries one signal beside its status, most pressing
 * first: money past due, then what waits on them, then money still to come in.
 */

function booking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 'bk-1',
    clientName: 'Sophie Bauer',
    clientEmail: 'sophie@example.test',
    eventDate: '2026-11-19',
    eventTime: '15:00:00',
    eventType: 'Family shoot',
    location: 'Nordpark',
    totalAmountCents: 115_000,
    depositAmountCents: 45_000,
    status: 'CONFIRMED',
    paymentState: 'PARTIALLY_PAID',
    amountPaidCents: 45_000,
    uncollectedCents: 70_000,
    createdAt: '2026-10-01T10:00:00Z',
    ...overrides,
  } as Booking;
}

function renderRow(b: Booking, attention: AttentionKey | null = null) {
  renderWithProviders(
    <BookingListItem
      booking={b}
      isActive={false}
      onSelect={jest.fn()}
      isPhotographer
      styles={getBookingsStyles('light')}
      colors={getBookingsColors('light')}
      tabIndex={0}
      registerRef={jest.fn()}
      attention={attention}
    />,
    { lang: 'en' }
  );
}

describe('BookingListItem', () => {
  it('shows money past due in place of the reason it waits', () => {
    renderRow(booking({ paymentState: 'OVERDUE' }), 'overdue');

    expect(screen.getByText('€700.00 overdue')).toBeInTheDocument();
    expect(screen.queryByText('Payment overdue')).toBeNull();
  });

  it('shows what waits on the photographer ahead of an open amount', () => {
    renderRow(booking(), 'contractUnsigned');

    expect(screen.getByText('Contract not signed')).toBeInTheDocument();
    expect(screen.queryByText('€700.00 open')).toBeNull();
  });

  it('shows the open amount when nothing else waits', () => {
    renderRow(booking());

    expect(screen.getByText('€700.00 open')).toBeInTheDocument();
  });
});
