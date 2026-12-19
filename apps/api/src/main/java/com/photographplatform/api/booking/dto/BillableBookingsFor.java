package com.photographplatform.api.booking.dto;

/**
 * {@link BillableBookings} for one package or one photographer, as {@code
 * BookingQueryService} splits a span of shoot dates.
 *
 * @param name the package's or photographer's name; null for the bookings
 *             without one, which the screen names in its own language
 * @param count how many
 * @param bookedCents their quoted value: Booked
 */
public record BillableBookingsFor(String name, int count, long bookedCents) {
}
