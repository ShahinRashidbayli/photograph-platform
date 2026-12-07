package com.photographplatform.api.analytics.service;

import com.photographplatform.api.analytics.dto.AnalyticsResponse;
import com.photographplatform.api.analytics.dto.AnalyticsResponse.BookedCount;
import com.photographplatform.api.analytics.dto.AnalyticsResponse.BookedShare;
import com.photographplatform.api.analytics.dto.AnalyticsResponse.EnquirySourceCode;
import com.photographplatform.api.analytics.dto.AnalyticsResponse.EnquirySourceFigures;
import com.photographplatform.api.analytics.dto.AnalyticsResponse.Figures;
import com.photographplatform.api.analytics.dto.AnalyticsResponse.Money;
import com.photographplatform.api.analytics.dto.AnalyticsResponse.MonthFigures;
import com.photographplatform.api.booking.dto.BillableBookings;
import com.photographplatform.api.booking.dto.BillableBookingsFor;
import com.photographplatform.api.booking.service.BookingQueryService;
import com.photographplatform.api.common.security.SecurityUtils;
import com.photographplatform.api.common.util.BusinessZone;
import com.photographplatform.api.entitlement.domain.Capability;
import com.photographplatform.api.entitlement.service.EntitlementService;
import com.photographplatform.api.inquiry.service.InquiryReportingService;
import com.photographplatform.api.invoice.domain.YearSettlement;
import com.photographplatform.api.invoice.service.SettlementPeriods;
import com.photographplatform.api.lead.domain.EnquirySource;
import com.photographplatform.api.lead.dto.LeadArrival;
import com.photographplatform.api.lead.service.LeadReportingService;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.SortedSet;
import java.util.TreeSet;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The studio's own numbers, for one fiscal year.
 *
 * <p>Plan-gated on {@link Capability#ANALYTICS}. The gate is the first thing
 * this does, because everything after it reads the whole tenant's history.
 *
 * <p>The report reads no table itself. Each figure is asked of the module that
 * owns its rows, and this class only puts the answers side by side: invoice
 * says which period money counts in ({@link SettlementPeriods}, ADR-004);
 * booking counts bookings, and so holds which are Billable and which Enquiries
 * a Billable booking won ({@link BookingQueryService}); lead and inquiry say
 * when their Enquiries arrived ({@link LeadReportingService}, {@link
 * InquiryReportingService}). The report and the dashboard therefore count by
 * one rule, and a split here cannot drift from the figure it splits.
 *
 * <p>The owners answer with aggregate queries rather than by loading entities.
 * A studio with three years of bookings is a few thousand rows, which is small
 * enough that either would work today and large enough that the loading
 * version would quietly become the slowest screen in the product. Only the ids
 * of one window's Enquiries cross over, for booking to say which were won.
 *
 * <h2>Every query filters on tenant_id explicitly</h2>
 * Not because RLS is absent — V11's policies cover these tables — but because
 * RLS is the second lock, not the only one. It is bypassed for any role with
 * BYPASSRLS, which is exactly what a local `DB_USERNAME=postgres` is: written
 * against RLS alone, this screen showed a brand-new studio five years of other
 * tenants' history on a developer machine, and would have kept doing so on any
 * environment that connects as an owning role.
 *
 * <p>This is <em>not</em> the convention elsewhere, contrary to what an earlier
 * version of this comment claimed: the repositories over RLS-protected tables
 * carry no tenant predicate at all and rely on the policy alone, which is a
 * coherent choice — the integration suite connects as {@code fotolio_app}, so
 * RLS is genuinely exercised there. The belt-and-braces is kept in every query
 * behind this screen, in whichever module it lives, because these are
 * hand-written aggregates rather than derived queries, and because this screen
 * is the one that reads a tenant's entire financial history.
 */
@Service
public class AnalyticsService {

    private static final int FIRST_YEAR = 1;
    private static final int LAST_YEAR = 9999;
    private static final BillableBookings NONE_BOOKED = new BillableBookings(0, 0);
    /** Most first; the code only so ties come out the same every time. */
    private static final Comparator<EnquirySourceFigures> MOST_ENQUIRIES_FIRST = Comparator
        .comparingInt(EnquirySourceFigures::enquiries).reversed()
        .thenComparing(f -> f.source().name());

    private final SettlementPeriods settlementPeriods;
    private final BookingQueryService bookingQueryService;
    private final LeadReportingService leadReportingService;
    private final InquiryReportingService inquiryReportingService;
    private final EntitlementService entitlementService;
    private final Clock clock;

    public AnalyticsService(
        SettlementPeriods settlementPeriods,
        BookingQueryService bookingQueryService,
        LeadReportingService leadReportingService,
        InquiryReportingService inquiryReportingService,
        EntitlementService entitlementService,
        Clock clock) {
        this.settlementPeriods = settlementPeriods;
        this.bookingQueryService = bookingQueryService;
        this.leadReportingService = leadReportingService;
        this.inquiryReportingService = inquiryReportingService;
        this.entitlementService = entitlementService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public AnalyticsResponse forYear(Integer requestedYear) {
        entitlementService.requireCapabilityForCurrentTenant(Capability.ANALYTICS);

        UUID tenantId = SecurityUtils.requireCurrentTenantId();
        // The studio's day, not the server's: at 00:30 on 1 January in Berlin
        // it is still last year in UTC.
        LocalDate today = LocalDate.now(clock.withZone(BusinessZone.ID));
        List<Integer> years = availableYears(tenantId);
        int year = requestedYear != null ? requestedYear : defaultYear(years, today.getYear());
        // The year comes from the request. One outside the four-digit calendar
        // is refused here rather than read: past this point it is turned into
        // dates and arithmetic that would fail as a server error.
        if (year < FIRST_YEAR || year > LAST_YEAR) {
            throw new IllegalArgumentException("year must be between " + FIRST_YEAR + " and " + LAST_YEAR);
        }
        ReportWindow window = ReportWindow.of(year, today);

        // Each year's invoices are loaded once and shared by the figures that
        // read them; a window that ends before 31 December is cut off anew.
        YearSettlement thisYear = settlementPeriods.ofYear(tenantId, year);
        List<EnquirySourceFigures> enquiries = enquirySources(tenantId, window.from(), window.to());
        LastYear lastYear = window.comparable() ? lastYear(tenantId, year - 1, window) : LastYear.NONE;

        return new AnalyticsResponse(
            year,
            years,
            window.toResponse(),
            figures(tenantId, window.from(), window.to(), thisYear, enquiries),
            lastYear.figures(),
            window.stillToShoot().map(span -> stillToShoot(tenantId, span)).orElse(null),
            months(tenantId, year, thisYear),
            lastYear.months(),
            money(thisYear),
            enquiries,
            shares(bookingQueryService.billableByPackage(tenantId, window.from(), window.to())),
            shares(bookingQueryService.billableByPhotographer(tenantId, window.from(), window.to())));
    }

    /** Last year's side of the report, read once; {@link #NONE} when nothing is compared. */
    private record LastYear(Figures figures, List<MonthFigures> months) {
        static final LastYear NONE = new LastYear(null, null);
    }

    private LastYear lastYear(UUID tenantId, int year, ReportWindow window) {
        YearSettlement settled = settlementPeriods.ofYear(tenantId, year);
        return new LastYear(
            figures(tenantId, window.previousFrom(), window.previousTo(), settled,
                enquirySources(tenantId, window.previousFrom(), window.previousTo())),
            months(tenantId, year, settled));
    }

    /**
     * The current year when it has anything in it, otherwise the latest year
     * before it that does. A later year only when there is nothing else: a
     * shoot already booked for next spring must not open the screen on a year
     * that has not started.
     */
    private static int defaultYear(List<Integer> newestFirst, int currentYear) {
        for (int year : newestFirst) {
            if (year <= currentYear) {
                return year;
            }
        }
        return newestFirst.isEmpty() ? currentYear : newestFirst.get(newestFirst.size() - 1);
    }

    /**
     * Years the studio has anything Invoiced, Collected, booked or enquired
     * in, newest first, each as its owner counts it. A year whose only entry
     * is an Enquiry still has a Win rate to show.
     */
    private List<Integer> availableYears(UUID tenantId) {
        SortedSet<Integer> years = new TreeSet<>(Comparator.reverseOrder());
        years.addAll(settlementPeriods.years(tenantId));
        years.addAll(bookingQueryService.shootYears(tenantId));
        years.addAll(leadReportingService.enquiryYears(tenantId));
        years.addAll(inquiryReportingService.enquiryYears(tenantId));
        return List.copyOf(years);
    }

    /**
     * One window's figures. Booked and the Billable count are booking's
     * (ADR-004 §4), Invoiced and Collected invoice's; the window always
     * starts on 1 January, so the year cut off at {@code to} is the window.
     */
    private Figures figures(
        UUID tenantId, LocalDate from, LocalDate to, YearSettlement wholeYear, List<EnquirySourceFigures> enquiries) {
        BillableBookings billable = bookingQueryService.billableBetween(tenantId, from, to);
        YearSettlement settled = ReportWindow.wholeYear(to) ? wholeYear : settlementPeriods.ofYearThrough(tenantId, to);
        return new Figures(
            billable.bookedCents(),
            settled.invoicedCents(),
            settled.collectedCents(),
            billable.count(),
            bookingQueryService.notHappeningBetween(tenantId, from, to),
            enquiries.stream().mapToInt(EnquirySourceFigures::enquiries).sum(),
            enquiries.stream().mapToInt(EnquirySourceFigures::wonEnquiries).sum());
    }

    /** The current year's Billable bookings after today: booked, not yet shot. */
    private BookedCount stillToShoot(UUID tenantId, ReportWindow.Span rest) {
        BillableBookings ahead = bookingQueryService.billableBetween(tenantId, rest.from(), rest.to());
        return new BookedCount(ahead.count(), ahead.bookedCents());
    }

    /**
     * Enquiries per source, biggest first. Two kinds of Enquiry are counted
     * together: a lead (from the public form or typed in) and a signed-in
     * Customer's portal request, which the old Leads figure left out. Booking
     * says which were won: through the foreign key, by a Billable booking. A
     * booking that was cancelled or declined wins nothing.
     */
    private List<EnquirySourceFigures> enquirySources(UUID tenantId, LocalDate from, LocalDate to) {
        Map<EnquirySource, List<UUID>> leadsBySource = leadReportingService
            .enquiriesArrivedBetween(tenantId, from, to).stream()
            .collect(Collectors.groupingBy(
                LeadArrival::source, Collectors.mapping(LeadArrival::id, Collectors.toList())));
        Set<UUID> wonLeads = bookingQueryService.wonLeads(
            tenantId, leadsBySource.values().stream().flatMap(List::stream).toList());
        List<UUID> portal = inquiryReportingService.enquiriesArrivedBetween(tenantId, from, to);

        List<EnquirySourceFigures> sources = new ArrayList<>();
        leadsBySource.forEach((source, ids) -> sources.add(counted(EnquirySourceCode.of(source), ids, wonLeads)));
        if (!portal.isEmpty()) {
            sources.add(counted(EnquirySourceCode.PORTAL, portal, bookingQueryService.wonInquiries(tenantId, portal)));
        }
        sources.sort(MOST_ENQUIRIES_FIRST);
        return sources;
    }

    private static EnquirySourceFigures counted(EnquirySourceCode source, List<UUID> arrived, Set<UUID> won) {
        return new EnquirySourceFigures(source, arrived.size(), (int) arrived.stream().filter(won::contains).count());
    }

    /**
     * Twelve months of one year: Billable bookings and Booked by shoot month,
     * Enquiries by arrival month, Invoiced and Collected as invoice puts them.
     */
    private List<MonthFigures> months(UUID tenantId, int year, YearSettlement settled) {
        Map<Integer, BillableBookings> billable = bookingQueryService.billableByMonth(tenantId, year);
        Map<Integer, Integer> leads = leadReportingService.enquiriesPerMonth(tenantId, year);
        Map<Integer, Integer> portal = inquiryReportingService.enquiriesPerMonth(tenantId, year);

        List<MonthFigures> months = new ArrayList<>(12);
        for (YearSettlement.Month money : settled.months()) {
            BillableBookings booked = billable.getOrDefault(money.month(), NONE_BOOKED);
            months.add(new MonthFigures(
                money.month(),
                booked.bookedCents(),
                money.invoicedCents(),
                money.collectedCents(),
                booked.count(),
                leads.getOrDefault(money.month(), 0) + portal.getOrDefault(money.month(), 0)));
        }
        return months;
    }

    private static Money money(YearSettlement settled) {
        return new Money(
            settled.outstandingCents(),
            settled.overdueCents(),
            settled.overdueInvoiceCount(),
            settled.liveInvoiceCount(),
            settled.averageLiveInvoiceCents());
    }

    /**
     * The window's Billable bookings per package or per photographer, as
     * booking splits them. The bookings without one are a row with a null
     * name, for the screen to name: the old figure sent the string "—", which
     * no language reads. A photographer without a name is shown by their
     * email, which is data and reads the same in any language.
     */
    private static List<BookedShare> shares(List<BillableBookingsFor> split) {
        return split.stream().map(s -> new BookedShare(s.name(), s.count(), s.bookedCents())).toList();
    }
}
