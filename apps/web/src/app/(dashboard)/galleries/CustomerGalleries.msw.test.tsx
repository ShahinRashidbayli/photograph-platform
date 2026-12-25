import React from 'react';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test-utils/render';
import { http, HttpResponse, server } from '@/test-utils/msw';
import type { Booking } from '@/types/api';
import { CustomerGalleries } from './CustomerGalleries';

const confirmed = {
  id: 'bk-wedding',
  clientName: 'Anna Schneider',
  clientEmail: 'anna@example.test',
  // Far enough ahead that the test does not age into "past".
  eventDate: '2099-06-12',
  eventType: 'HOCHZEIT',
  totalAmountCents: 100_000,
  amountPaidCents: 0,
  paymentState: 'OPEN',
  status: 'CONFIRMED',
  createdAt: '2026-11-01T10:00:00Z',
} as Booking;

const enquiry = {
  ...confirmed,
  id: 'bk-portrait',
  eventDate: '2099-08-01',
  eventType: 'PORTRAIT',
  totalAmountCents: 39_000,
  status: 'ENQUIRY',
} as Booking;

function fakePortal(bookings: Booking[]) {
  server.use(
    http.get('/api/customerBookings', () => HttpResponse.json(bookings)),
    http.get('/api/customer/galleries', () => HttpResponse.json([]))
  );
}

/**
 * A shoot still ahead holds a place for its gallery. An Enquiry does not: the
 * studio has not said yes, and the page promised its photos "after the shoot".
 */
describe('CustomerGalleries placeholders', () => {
  it('holds a place for a confirmed shoot', async () => {
    fakePortal([confirmed]);
    renderWithProviders(<CustomerGalleries />, { lang: 'en' });

    expect(
      await screen.findByText('The gallery appears here after the shoot.')
    ).toBeInTheDocument();
  });

  it('holds none for an Enquiry', async () => {
    fakePortal([confirmed, enquiry]);
    renderWithProviders(<CustomerGalleries />, { lang: 'en' });

    expect(await screen.findAllByText('The gallery appears here after the shoot.')).toHaveLength(1);
    expect(screen.queryByRole('heading', { name: /Portrait/ })).toBeNull();
  });
});
