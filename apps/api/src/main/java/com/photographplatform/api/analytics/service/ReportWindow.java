package com.photographplatform.api.analytics.service;

import java.time.LocalDate;
import java.time.Month;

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

    /** Whether the window covers its whole calendar year. */
    public static boolean wholeYear(LocalDate to) {
        return to.equals(lastDayOf(to.getYear()));
    }

    private static LocalDate lastDayOf(int year) {
        return LocalDate.of(year, Month.DECEMBER, 31);
    }
}
