import { redirect } from 'next/navigation';

/**
 * Invoiced and Collected used to have a page of their own. They are on the
 * Reports page now, next to Booked and the year's bookings, so links and
 * bookmarks to the old address land there.
 */
export default function RevenuePage() {
  redirect('/reports');
}
