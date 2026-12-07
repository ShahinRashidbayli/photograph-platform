package com.photographplatform.api.analytics.dto;

import com.photographplatform.api.lead.domain.EnquirySource;
import java.time.LocalDate;
import java.util.List;

/**
 * One fiscal year of the studio's numbers, for the Reports screen.
 *
 * <p>Money and bookings come in one response on purpose. They are the same
 * events counted two ways — an invoice exists because a booking happened — so
 * two endpoints would mean two round trips that can disagree with each other
 * whenever one is a month stale.
 *
 * <p>Every figure is derived from rows the studio already has. Nothing here is
 * estimated, projected or smoothed: a reporting screen that invents a trend is
 * worse than one that says the year is half empty. The values are raw, and
 * codes and nulls rather than words: the screen works out rates and changes,
 * and names everything in the language the user picked.
 *
 * @param year          the fiscal year these figures cover
 * @param availableYears years the studio has any data in, newest first, so the
 *                      picker offers real choices instead of a fixed range
 * @param window        the days {@code current} covers and {@code previous} is
 *                      compared with (see {@code ReportWindow})
 * @param current       the year's figures over its window
 * @param previous      the same figures over the comparison window; null for a
 *                      year after the current one, which has none
 * @param stillToShoot  the current year's Billable bookings with a shoot after
 *                      today; null for any other year, and on 31 December,
 *                      when none is left
 * @param months        the whole calendar year, twelve entries, January first,
 *                      zero-filled. Wider than the window on purpose: the
 *                      chart shows the shoots already booked for later months
 * @param previousMonths the year before, the same way; null when {@code
 *                      previous} is
 * @param money         where the year's invoices stand today
 * @param enquirySources the window's Enquiries by source, biggest first
 * @param packages      the window's Billable bookings by package, biggest first
 * @param photographers the window's Billable bookings by photographer, biggest
 *                      first
 */
public record AnalyticsResponse(
    int year,
    List<Integer> availableYears,
    Window window,
    Figures current,
    Figures previous,
    BookedCount stillToShoot,
    List<MonthFigures> months,
    List<MonthFigures> previousMonths,
    Money money,
    List<EnquirySourceFigures> enquirySources,
    List<BookedShare> packages,
    List<BookedShare> photographers
) {

    /**
     * @param from         1 January of the year
     * @param to           today for the current year, otherwise 31 December
     * @param previousFrom null when there is nothing to compare with
     * @param previousTo   the same day a year before {@code to}; 28 February
     *                     for a 29th
     */
    public record Window(LocalDate from, LocalDate to, LocalDate previousFrom, LocalDate previousTo) {
    }

    /**
     * One window's figures, as raw values: the screen works out the rates and
     * the change against the other window.
     *
     * @param bookedCents      Booked: the quoted value of the Billable bookings
     *                         with a shoot in the window
     * @param invoicedCents    Invoiced in the window, net of Storno
     * @param collectedCents   Collected in the window, by the day the money
     *                         arrived
     * @param billableBookings the Billable bookings with a shoot in the window
     * @param notHappening     the bookings with a shoot in the window that were
     *                         cancelled or declined
     * @param enquiries        Enquiries that arrived in the window, from every
     *                         source, the Customer portal included, by their
     *                         Europe/Berlin date
     * @param wonEnquiries     of those, the ones that became a Billable booking
     */
    public record Figures(
        long bookedCents,
        long invoicedCents,
        long collectedCents,
        int billableBookings,
        int notHappening,
        int enquiries,
        int wonEnquiries
    ) {
    }

    /** Billable bookings and their Booked value. */
    public record BookedCount(int billableBookings, long bookedCents) {
    }

    /**
     * One calendar month. Bookings by shoot date, Enquiries by arrival, money
     * by the period ADR-004 §3 sets for it.
     *
     * @param month 1-12
     */
    public record MonthFigures(
        int month,
        long bookedCents,
        long invoicedCents,
        long collectedCents,
        int billableBookings,
        int enquiries
    ) {
    }

    /**
     * Where the year's Live invoices stand today, wherever their payments
     * fell. A past year's figures move when an old invoice is paid.
     *
     * @param outstandingCents    what is still Outstanding on them
     * @param overdueCents        what is still Outstanding on the Overdue ones
     * @param overdueInvoices     how many are Overdue
     * @param liveInvoices        how many there are
     * @param averageInvoiceCents their mean total
     */
    public record Money(
        long outstandingCents,
        long overdueCents,
        int overdueInvoices,
        int liveInvoices,
        long averageInvoiceCents
    ) {
    }

    /**
     * @param source       where they came from
     * @param enquiries    how many arrived in the window
     * @param wonEnquiries of those, how many became a Billable booking
     */
    public record EnquirySourceFigures(EnquirySourceCode source, int enquiries, int wonEnquiries) {
    }

    /**
     * An Enquiry source (GLOSSARY.md) as the report sends it, a code the
     * screen names. A lead records its own source ({@link EnquirySource});
     * a signed-in Customer's portal request has no source column, and is
     * {@link #PORTAL}.
     */
    public enum EnquirySourceCode {
        /** The public request form. */
        FORM,
        /** The public request form, through the studio's Instagram bio link. */
        INSTAGRAM_BIO,
        /** A DM to the studio's connected Instagram account. */
        INSTAGRAM_DM,
        /** Typed in by the studio. */
        MANUAL,
        /** A signed-in Customer's request from the portal. */
        PORTAL;

        /**
         * A lead's source. A switch rather than {@code valueOf}: a source
         * added to leads stops the build here until the report knows it,
         * instead of failing the screen at run time.
         */
        public static EnquirySourceCode of(EnquirySource source) {
            return switch (source) {
                case FORM -> FORM;
                case INSTAGRAM_BIO -> INSTAGRAM_BIO;
                case INSTAGRAM_DM -> INSTAGRAM_DM;
                case MANUAL -> MANUAL;
            };
        }
    }

    /**
     * A slice of the window's Billable bookings.
     *
     * @param name a package or photographer name as the studio wrote it; null
     *             for bookings without a package or without a photographer,
     *             which the screen names in the user's language
     */
    public record BookedShare(String name, int billableBookings, long bookedCents) {
    }
}
