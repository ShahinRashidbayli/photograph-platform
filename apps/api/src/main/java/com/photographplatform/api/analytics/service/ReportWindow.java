package com.photographplatform.api.analytics.service;

import com.photographplatform.api.analytics.dto.AnalyticsResponse.Window;
import java.time.LocalDate;
import java.time.Month;
import java.util.Optional;

/**
 * The days a report's figures cover, and the days they are compared with.
 *
 * <ul>
 *   <li>The current year runs from 1 January to today and is compared with
 *       last year up to the same day. Last year's whole December is no fair
 *       match for six days of this one.</li>
 *   <li>A past year is whole, and is compared with the whole year before.</li>
 *   <li>A later year is whole and compared with nothing. Every shoot in it is
 *       still ahead, so no year before it is the same kind of year.</li>
 * </ul>
 *
 * <p>Both spans start on 1 January: a report never compares part of one year
 * with the middle of another. 29 February has no match last year, and lands on
 * the 28th.
 *
 * @param previousFrom null when there is nothing to compare with
 * @param previousTo   null when there is nothing to compare with
 */
public record ReportWindow(LocalDate from, LocalDate to, LocalDate previousFrom, LocalDate previousTo) {

    public static ReportWindow of(int year, LocalDate today) {
        LocalDate from = LocalDate.of(year, Month.JANUARY, 1);
        if (year > today.getYear()) {
            return new ReportWindow(from, lastDayOf(year), null, null);
        }
        LocalDate to = year == today.getYear() ? today : lastDayOf(year);
        return new ReportWindow(from, to, from.minusYears(1), to.minusYears(1));
    }

    public boolean comparable() {
        return previousFrom != null;
    }

    /**
     * The rest of the year after the window: shoots booked but not yet shot.
     * Only the current year has one. A past or later year is whole, and so is
     * the current one on 31 December, when nothing is left.
     */
    public Optional<Span> stillToShoot() {
        return wholeYear(to) ? Optional.empty() : Optional.of(new Span(to.plusDays(1), lastDayOf(to.getYear())));
    }

    /**
     * The window as the API sends it. A separate type on purpose: this record
     * holds the rule, and {@link #comparable} and {@link #stillToShoot} are
     * the server's to answer, not for the screen to work out again from four
     * dates. The one place the two meet is here, next to the fields.
     */
    public Window toResponse() {
        return new Window(from, to, previousFrom, previousTo);
    }

    /** Whether the window covers its whole calendar year. */
    public static boolean wholeYear(LocalDate to) {
        return to.equals(lastDayOf(to.getYear()));
    }

    private static LocalDate lastDayOf(int year) {
        return LocalDate.of(year, Month.DECEMBER, 31);
    }

    /** A span of days, both ends inclusive. */
    public record Span(LocalDate from, LocalDate to) {
    }
}
