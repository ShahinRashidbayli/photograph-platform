import { isNotHappening } from '@/lib/booking-status';
import type { Booking } from '@/types/api';

/**
 * Normalise the API's `LocalTime` ("15:00" / "15:00:00") into the `HH:mm:ss`
 * an ISO datetime needs.
 *
 * <p>Returns null for anything else, and the caller then renders the booking as
 * an all-day block. This matters because FullCalendar drops events whose start
 * it cannot parse *without warning*: one malformed time meant a booking that
 * exists, is counted in the stats and shows in the list simply was not on the
 * calendar. A shoot silently missing from a calendar is the worst failure this
 * screen can have, so an unreadable time degrades to "this day" instead.
 */
export function normaliseTime(value: string | undefined): string | null {
  if (!value) return null;
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(value.trim());
  if (!match) return null;
  const [, h, m, s] = match;
  const hours = Number(h);
  if (hours > 23 || Number(m) > 59) return null;
  return `${String(hours).padStart(2, '0')}:${m}:${s ?? '00'}`;
}

/**
 * Earlier shoot first: by day, then by start time with all-day first, as the
 * calendar orders a day. Once the lists showed the time, a day sorted by date
 * alone could put 16:00 above 09:00 and call it the next shoot.
 */
export function compareShootStart(
  a: Pick<Booking, 'eventDate' | 'eventTime'>,
  b: Pick<Booking, 'eventDate' | 'eventTime'>
): number {
  return (
    a.eventDate.slice(0, 10).localeCompare(b.eventDate.slice(0, 10)) ||
    (normaliseTime(a.eventTime) ?? '').localeCompare(normaliseTime(b.eventTime) ?? '')
  );
}

/**
 * How many marks a day carries in the year view before the rest collapse into
 * a "+". Twelve months share the width, so a day cell is ~35px wide: three
 * dots and the "+" are what fits.
 */
export const YEAR_MAX_MARKS = 3;

/**
 * Bookings grouped by the day they take place, for the year view.
 *
 * <p>Within a day, bookings that will happen come before Not happening ones,
 * then by start time with all-day first. The order decides which marks survive
 * {@link YEAR_MAX_MARKS}: three cancelled shoots must not hide the confirmed
 * one that actually holds the date.
 */
export function bookingsByDay(bookings: readonly Booking[]): Map<string, Booking[]> {
  const byDay = new Map<string, Booking[]>();
  for (const booking of bookings) {
    const day = booking.eventDate.slice(0, 10);
    const list = byDay.get(day);
    if (list) list.push(booking);
    else byDay.set(day, [booking]);
  }
  for (const list of byDay.values()) {
    list.sort(
      (a, b) =>
        Number(isNotHappening(a.status)) - Number(isNotHappening(b.status)) ||
        (normaliseTime(a.eventTime) ?? '').localeCompare(normaliseTime(b.eventTime) ?? '')
    );
  }
  return byDay;
}

export type DayClickAction = 'openDay' | 'create' | 'none';

/**
 * What a click on the free space of a day does, in any view.
 *
 * <p>In the year view a day with marks opens in the Day view (`opensDay`): the
 * marks are too small to click one by one, and whoever clicks a busy day wants
 * to see what is on it. Otherwise a day from today on takes a new booking ("this
 * Saturday is free, book it"). A past day does nothing: a booking is scheduled
 * work, so it cannot start in the past, and the form would only be rejected on
 * submit.
 */
export function dayClickAction({
  date,
  today,
  opensDay,
  canCreate,
}: {
  date: string;
  today: string;
  opensDay: boolean;
  canCreate: boolean;
}): DayClickAction {
  if (opensDay) return 'openDay';
  if (canCreate && date >= today) return 'create';
  return 'none';
}

/** One booking in a year-view day's tooltip: who, when, and where it stands. */
export function yearDayLine(booking: Booking, statusLabel: string): string {
  const time = normaliseTime(booking.eventTime)?.slice(0, 5);
  return [booking.clientName, time, statusLabel].filter(Boolean).join(' · ');
}
