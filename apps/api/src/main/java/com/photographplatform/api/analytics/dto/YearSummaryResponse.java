package com.photographplatform.api.analytics.dto;

/**
 * The dashboard's three money figures for the current Europe/Berlin calendar
 * year, in cents, and the current month's Billable bookings (GLOSSARY.md).
 * Each is named for what it counts: "revenue" has meant all three money
 * figures at different times (ADR-004 §4).
 *
 * @param year           the calendar year these figures cover
 * @param bookedCents    Booked: the quoted value of the Billable bookings with
 *                       an event this year, whether or not it has passed yet
 * @param invoicedCents  Invoiced so far this year, net of Storno; the same
 *                       figure as the analytics report's year total
 * @param collectedCents Collected so far this year, by the month the money
 *                       arrived; the same figure as the analytics report's
 *                       year total
 * @param billableBookingsThisMonth the Billable bookings with an event in the
 *                       current Europe/Berlin month, whether or not it has
 *                       passed yet. Counted here rather than in the browser:
 *                       the dashboard once counted every booking from the
 *                       first of the month on, next year's and cancelled ones
 *                       included
 */
public record YearSummaryResponse(
    int year,
    long bookedCents,
    long invoicedCents,
    long collectedCents,
    int billableBookingsThisMonth
) {
}
