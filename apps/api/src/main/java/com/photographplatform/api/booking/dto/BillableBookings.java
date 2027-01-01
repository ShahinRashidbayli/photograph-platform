package com.photographplatform.api.booking.dto;

/**
 * Billable bookings (GLOSSARY.md) in a span of shoot dates, as {@code
 * BookingQueryService} counts them.
 *
 * @param count how many
 * @param bookedCents their quoted value: Booked
 */
public record BillableBookings(int count, long bookedCents) {
}
