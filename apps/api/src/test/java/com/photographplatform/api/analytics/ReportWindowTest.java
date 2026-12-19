package com.photographplatform.api.analytics;

import com.photographplatform.api.analytics.service.ReportWindow;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Which days a report compares. A change against last year is only honest when
 * both sides had the same number of days to fill: six days of January against
 * last year's whole twelve months reads as a collapse.
 */
class ReportWindowTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 8, 14);

    @Test
    void theCurrentYearRunsToTodayAndIsComparedWithLastYearToTheSameDay() {
        ReportWindow window = ReportWindow.of(2026, TODAY);

        assertThat(window.from()).isEqualTo(LocalDate.of(2026, 1, 1));
        assertThat(window.to()).isEqualTo(TODAY);
        assertThat(window.previousFrom()).isEqualTo(LocalDate.of(2025, 1, 1));
        assertThat(window.previousTo()).isEqualTo(LocalDate.of(2025, 8, 14));
        assertThat(window.comparable()).isTrue();
    }

    @Test
    void aPastYearIsWholeAndIsComparedWithTheWholeYearBefore() {
        ReportWindow window = ReportWindow.of(2024, TODAY);

        assertThat(window.from()).isEqualTo(LocalDate.of(2024, 1, 1));
        assertThat(window.to()).isEqualTo(LocalDate.of(2024, 12, 31));
        assertThat(window.previousFrom()).isEqualTo(LocalDate.of(2023, 1, 1));
        assertThat(window.previousTo()).isEqualTo(LocalDate.of(2023, 12, 31));
    }

    /** Every shoot in it is still ahead, so no year before it is the same kind of year. */
    @Test
    void aLaterYearIsWholeAndComparedWithNothing() {
        ReportWindow window = ReportWindow.of(2027, TODAY);

        assertThat(window.from()).isEqualTo(LocalDate.of(2027, 1, 1));
        assertThat(window.to()).isEqualTo(LocalDate.of(2027, 12, 31));
        assertThat(window.previousFrom()).isNull();
        assertThat(window.previousTo()).isNull();
        assertThat(window.comparable()).isFalse();
    }

    /** Last year had no 29 February; its last day of February stands in for it. */
    @Test
    void aLeapDayIsComparedUpTo28FebruaryLastYear() {
        ReportWindow window = ReportWindow.of(2028, LocalDate.of(2028, 2, 29));

        assertThat(window.to()).isEqualTo(LocalDate.of(2028, 2, 29));
        assertThat(window.previousTo()).isEqualTo(LocalDate.of(2027, 2, 28));
    }

    /** The window decides this once; the report asks it rather than comparing years again. */
    @Test
    void onlyTheCurrentYearHasShootsStillAhead() {
        assertThat(ReportWindow.of(2026, TODAY).stillToShoot())
            .contains(new ReportWindow.Span(LocalDate.of(2026, 8, 15), LocalDate.of(2026, 12, 31)));
        assertThat(ReportWindow.of(2024, TODAY).stillToShoot()).isEmpty();
        assertThat(ReportWindow.of(2027, TODAY).stillToShoot()).isEmpty();
        // On 31 December the year is whole, and nothing is left to shoot in it.
        assertThat(ReportWindow.of(2026, LocalDate.of(2026, 12, 31)).stillToShoot()).isEmpty();
    }

    @Test
    void onlyAWindowEndingOn31DecemberCoversItsWholeYear() {
        assertThat(ReportWindow.wholeYear(LocalDate.of(2026, 12, 31))).isTrue();
        assertThat(ReportWindow.wholeYear(LocalDate.of(2026, 12, 30))).isFalse();
        assertThat(ReportWindow.wholeYear(TODAY)).isFalse();
    }
}
