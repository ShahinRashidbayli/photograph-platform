import {
  bookingsByDay,
  compareShootStart,
  dayClickAction,
  normaliseTime,
  yearDayLine,
} from './bookings.calendar';
import type { Booking } from '@/types/api';

/**
 * The decisions the calendar's year view makes: which day a booking marks, which
 * marks survive the per-day cap, and what a click on a day does.
 */

function booking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 'bk-1',
    clientName: 'Sophie & Luca Bauer',
    clientEmail: 'sophie@example.test',
    eventDate: '2027-06-12',
    totalAmountCents: 115_000,
    depositAmountCents: 45_000,
    status: 'CONFIRMED',
    paymentState: 'NOT_INVOICED',
    amountPaidCents: 0,
    uncollectedCents: 115_000,
    createdAt: '2026-10-01T10:00:00Z',
    ...overrides,
  };
}

describe('normaliseTime', () => {
  it.each([
    ['15:00', '15:00:00'],
    ['15:00:30', '15:00:30'],
    ['9:05', '09:05:00'],
  ])('reads %s as %s', (input, expected) => {
    expect(normaliseTime(input)).toBe(expected);
  });

  it.each([undefined, '', '25:00', '12:60', 'noon'])('has no time for %p', (input) => {
    expect(normaliseTime(input)).toBeNull();
  });
});

describe('bookingsByDay', () => {
  it('groups bookings under the day they take place', () => {
    const byDay = bookingsByDay([
      booking({ id: 'a', eventDate: '2027-06-12' }),
      booking({ id: 'b', eventDate: '2027-06-19' }),
      booking({ id: 'c', eventDate: '2027-06-12' }),
    ]);

    expect([...byDay.keys()].sort()).toEqual(['2027-06-12', '2027-06-19']);
    expect(byDay.get('2027-06-12')?.map((b) => b.id)).toEqual(['a', 'c']);
  });

  it('keeps the bookings that hold the date ahead of Not happening ones', () => {
    const day = bookingsByDay([
      booking({ id: 'cancelled-1', status: 'CANCELLED', eventTime: '09:00' }),
      booking({ id: 'declined', status: 'DECLINED', eventTime: '10:00' }),
      booking({ id: 'cancelled-2', status: 'CANCELLED', eventTime: '11:00' }),
      booking({ id: 'confirmed', status: 'CONFIRMED', eventTime: '15:00' }),
    ]).get('2027-06-12');

    // Only three marks fit: the confirmed shoot must be one of them.
    expect(day?.[0].id).toBe('confirmed');
  });

  it('orders a day by start time, all-day first', () => {
    const day = bookingsByDay([
      booking({ id: 'evening', eventTime: '18:00' }),
      booking({ id: 'all-day', eventTime: undefined }),
      booking({ id: 'morning', eventTime: '9:30' }),
    ]).get('2027-06-12');

    expect(day?.map((b) => b.id)).toEqual(['all-day', 'morning', 'evening']);
  });
});

describe('compareShootStart', () => {
  it('orders by day, then by start time with all-day first', () => {
    const sorted = [
      booking({ id: 'tomorrow', eventDate: '2027-06-13', eventTime: '08:00' }),
      booking({ id: 'afternoon', eventTime: '16:00' }),
      booking({ id: 'all-day', eventTime: undefined }),
      booking({ id: 'morning', eventTime: '9:00' }),
    ].sort(compareShootStart);

    expect(sorted.map((b) => b.id)).toEqual(['all-day', 'morning', 'afternoon', 'tomorrow']);
  });
});

describe('dayClickAction', () => {
  const TODAY = '2026-12-05';
  const click = (date: string, opensDay: boolean, canCreate = true) =>
    dayClickAction({ date, today: TODAY, opensDay, canCreate });

  it('opens a busy year-view day, past or future', () => {
    expect(click('2027-06-12', true)).toBe('openDay');
    expect(click('2026-03-14', true)).toBe('openDay');
  });

  it('starts a new booking on a day from today on', () => {
    expect(click('2027-06-12', false)).toBe('create');
    expect(click(TODAY, false)).toBe('create');
  });

  it('does nothing on a past day', () => {
    expect(click('2026-12-04', false)).toBe('none');
  });

  it('does nothing when the calendar cannot create', () => {
    expect(click('2027-06-12', false, false)).toBe('none');
  });
});

describe('yearDayLine', () => {
  it('names the client, the start time and the status', () => {
    expect(yearDayLine(booking({ eventTime: '14:00:00' }), 'Bestätigt')).toBe(
      'Sophie & Luca Bauer · 14:00 · Bestätigt'
    );
  });

  it('leaves the time out of an all-day booking', () => {
    expect(yearDayLine(booking({ eventTime: undefined }), 'Anfrage')).toBe(
      'Sophie & Luca Bauer · Anfrage'
    );
  });
});
