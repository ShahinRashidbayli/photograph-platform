package com.photographplatform.api.analytics.service;

import com.photographplatform.api.analytics.dto.AnalyticsResponse;
import com.photographplatform.api.analytics.dto.AnalyticsResponse.BookedCount;
import com.photographplatform.api.analytics.dto.AnalyticsResponse.BookedShare;
import com.photographplatform.api.analytics.dto.AnalyticsResponse.BookingSummary;
import com.photographplatform.api.analytics.dto.AnalyticsResponse.EnquirySourceFigures;
import com.photographplatform.api.analytics.dto.AnalyticsResponse.Figures;
import com.photographplatform.api.analytics.dto.AnalyticsResponse.Money;
import com.photographplatform.api.analytics.dto.AnalyticsResponse.MonthFigures;
import com.photographplatform.api.analytics.dto.AnalyticsResponse.MonthlyAmount;
import com.photographplatform.api.analytics.dto.AnalyticsResponse.MonthlyCount;
import com.photographplatform.api.analytics.dto.AnalyticsResponse.PackageCount;
import com.photographplatform.api.analytics.dto.AnalyticsResponse.PhotographerCount;
import com.photographplatform.api.analytics.dto.AnalyticsResponse.RevenueSummary;
import com.photographplatform.api.analytics.dto.AnalyticsResponse.StatusCount;
import com.photographplatform.api.analytics.dto.AnalyticsResponse.Window;
import com.photographplatform.api.booking.domain.BookingStatus;
import com.photographplatform.api.booking.dto.BillableBookings;
import com.photographplatform.api.booking.service.BookingQueryService;
import com.photographplatform.api.common.security.SecurityUtils;
import com.photographplatform.api.common.util.BusinessZone;
import com.photographplatform.api.entitlement.domain.Capability;
import com.photographplatform.api.entitlement.service.EntitlementService;
import com.photographplatform.api.invoice.domain.YearSettlement;
import com.photographplatform.api.invoice.service.SettlementPeriods;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.SortedSet;
import java.util.TreeSet;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The studio's own numbers, for one fiscal year.
 *
 * <p>Plan-gated on {@link Capability#ANALYTICS}. The gate is the first thing
 * this does, because everything after it reads the whole tenant's history.
 *
 * <p>Invoiced and Collected are not worked out here. Invoice owns which period
 * money counts in (ADR-004), so this asks {@link SettlementPeriods} and reads
 * neither the invoices nor the payments table; the SQL below is bookings and
 * Enquiries only ({@code leads} and {@code inquiry_requests}). Booked and the
 * Billable count of a window come from booking's own query, so the report and
 * the dashboard count them by one rule.
 *
 * <p>Written as aggregate SQL rather than by loading entities and summing them
 * in Java. A studio with three years of bookings is a few thousand rows, which
 * is small enough that either would work today and large enough that the
 * loading version would quietly become the slowest screen in the product.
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
 * RLS is genuinely exercised there. The belt-and-braces here is kept because
 * these are hand-written aggregates rather than derived queries, and because
 * this screen is the one that reads a tenant's entire financial history.
 */
@Service
public class AnalyticsService {

    /**
     * Bound as a list parameter, so the queries below take Billable from
     * {@link BookingStatus#BILLABLE} instead of spelling their own list.
     */
    private static final List<String> BILLABLE = BookingStatus.namesOf(BookingStatus.BILLABLE);
    private static final List<String> NOT_HAPPENING = BookingStatus.namesOf(BookingStatus.NOT_HAPPENING);
    /** Enquiries arrive at an instant; the studio's day is the Berlin one. */
    private static final String ZONE = BusinessZone.ID.getId();
    private static final int FIRST_YEAR = 1;
    private static final int LAST_YEAR = 9999;

    private final JdbcTemplate jdbc;
    /** Same connection; only for the queries that bind a status list. */
    private final NamedParameterJdbcTemplate namedJdbc;
    private final SettlementPeriods settlementPeriods;
    private final BookingQueryService bookingQueryService;
    private final EntitlementService entitlementService;
    private final Clock clock;

    public AnalyticsService(
        JdbcTemplate jdbc,
        SettlementPeriods settlementPeriods,
        BookingQueryService bookingQueryService,
        EntitlementService entitlementService,
        Clock clock) {
        this.jdbc = jdbc;
        this.namedJdbc = new NamedParameterJdbcTemplate(jdbc);
        this.settlementPeriods = settlementPeriods;
        this.bookingQueryService = bookingQueryService;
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
        YearSettlement lastYear = window.comparable() ? settlementPeriods.ofYear(tenantId, year - 1) : null;
        List<EnquirySourceFigures> enquiries = enquirySources(tenantId, window.from(), window.to());

        return new AnalyticsResponse(
            year,
            years,
            invoicedAndCollected(thisYear),
            bookings(tenantId, year),
            new Window(window.from(), window.to(), window.previousFrom(), window.previousTo()),
            figures(tenantId, window.from(), window.to(), thisYear, enquiries),
            window.comparable()
                ? figures(tenantId, window.previousFrom(), window.previousTo(), lastYear,
                    enquirySources(tenantId, window.previousFrom(), window.previousTo()))
                : null,
            year == today.getYear() ? stillToShoot(tenantId, today) : null,
            months(tenantId, year, thisYear),
            window.comparable() ? months(tenantId, year - 1, lastYear) : null,
            money(thisYear),
            enquiries,
            packages(tenantId, window.from(), window.to()),
            photographers(tenantId, window.from(), window.to()));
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
     * in, newest first. The money years come from invoice, which owns which
     * period money counts in; bookings and Enquiries are read here. A year
     * whose only entry is an Enquiry still has a Win rate to show.
     */
    private List<Integer> availableYears(UUID tenantId) {
        SortedSet<Integer> years = new TreeSet<>(Comparator.reverseOrder());
        years.addAll(settlementPeriods.years(tenantId));
        years.addAll(jdbc.queryForList("""
            SELECT DISTINCT EXTRACT(YEAR FROM event_date)::int AS y
            FROM bookings
            WHERE tenant_id = ? AND event_date IS NOT NULL
            """, Integer.class, tenantId));
        years.addAll(jdbc.queryForList("""
            SELECT EXTRACT(YEAR FROM created_at AT TIME ZONE ?)::int FROM leads WHERE tenant_id = ?
            UNION
            SELECT EXTRACT(YEAR FROM created_at AT TIME ZONE ?)::int FROM inquiry_requests WHERE tenant_id = ?
            """, Integer.class, ZONE, tenantId, ZONE, tenantId));
        return List.copyOf(years);
    }

    /**
     * Invoiced and Collected, as invoice's {@link SettlementPeriods} counts
     * them (ADR-004 §3). This screen holds none of those rules: it used to sum
     * invoice and payment rows itself, and so counted a payment in the month of
     * the invoice it paid, which put January money into last year's report.
     */
    private RevenueSummary invoicedAndCollected(YearSettlement settled) {
        List<MonthlyAmount> months = settled.months().stream()
            .map(m -> new MonthlyAmount(m.month(), m.invoicedCents(), m.collectedCents()))
            .toList();
        return new RevenueSummary(
            settled.invoicedCents(),
            settled.collectedCents(),
            settled.outstandingCents(),
            settled.liveInvoiceCount(),
            settled.averageLiveInvoiceCents(),
            months);
    }

    private BookingSummary bookings(UUID tenantId, int year) {
        List<Map<String, Object>> statusRows = jdbc.queryForList("""
            SELECT status, COUNT(*) AS cnt
            FROM bookings
            WHERE tenant_id = ? AND EXTRACT(YEAR FROM event_date) = ?
            GROUP BY status
            ORDER BY cnt DESC
            """, tenantId, year);
        List<StatusCount> byStatus = statusRows.stream()
            .map(r -> new StatusCount((String) r.get("status"), (int) num(r.get("cnt"))))
            .toList();
        int total = byStatus.stream().mapToInt(StatusCount::count).sum();

        List<Map<String, Object>> monthRows = jdbc.queryForList("""
            SELECT EXTRACT(MONTH FROM event_date)::int AS m, COUNT(*) AS cnt
            FROM bookings
            WHERE tenant_id = ? AND EXTRACT(YEAR FROM event_date) = ?
            GROUP BY 1
            """, tenantId, year);
        Map<Integer, Integer> counts = new LinkedHashMap<>();
        for (Map<String, Object> r : monthRows) {
            counts.put((int) num(r.get("m")), (int) num(r.get("cnt")));
        }
        List<MonthlyCount> months = new ArrayList<>(12);
        for (int m = 1; m <= 12; m++) {
            months.add(new MonthlyCount(m, counts.getOrDefault(m, 0)));
        }

        // Only Billable bookings count in the package mix: the question this
        // answers is "what sells", and neither an enquiry nobody has agreed to
        // nor a package someone backed out of has sold.
        Map<String, Object> billableInYear = Map.of("tenantId", tenantId, "year", year, "billable", BILLABLE);
        List<PackageCount> topPackages = namedJdbc.queryForList("""
            SELECT COALESCE(p.name, '—')                    AS name,
                   COUNT(*)                                 AS cnt,
                   COALESCE(SUM(b.total_amount_cents), 0)   AS revenue
            FROM bookings b
            LEFT JOIN packages p ON p.id = b.package_id AND p.tenant_id = b.tenant_id
            WHERE b.tenant_id = :tenantId
              AND EXTRACT(YEAR FROM b.event_date) = :year
              AND b.status IN (:billable)
            GROUP BY 1
            ORDER BY cnt DESC, revenue DESC
            LIMIT 5
            """, billableInYear).stream()
            .map(r -> new PackageCount(
                (String) r.get("name"), (int) num(r.get("cnt")), num(r.get("revenue"))))
            .toList();

        // COUNT never returns NULL, but queryForObject's signature is nullable
        // and unboxing it directly is an NPE waiting for a schema change.
        int leadsReceived = (int) num(jdbc.queryForObject("""
            SELECT COUNT(*) FROM leads
            WHERE tenant_id = ? AND EXTRACT(YEAR FROM created_at) = ?
            """, Long.class, tenantId, year));
        // Through the foreign key, not by matching addresses: the same person
        // may enquire twice, and counting emails would credit one booking to
        // both enquiries.
        int leadsConverted = (int) num(jdbc.queryForObject("""
            SELECT COUNT(DISTINCT l.id)
            FROM leads l
            JOIN bookings b ON b.lead_id = l.id AND b.tenant_id = l.tenant_id
            WHERE l.tenant_id = ? AND EXTRACT(YEAR FROM l.created_at) = ?
            """, Long.class, tenantId, year));

        // Only Billable bookings, for the same reason as the package mix: this
        // answers "who did the work", and work that was never agreed or was
        // backed out of was not done. Unassigned bookings keep their own row so
        // the split still reconciles against the year.
        List<PhotographerCount> byPhotographer = namedJdbc.queryForList("""
            SELECT u.full_name                              AS name,
                   u.email                                  AS email,
                   COUNT(*)                                 AS cnt,
                   COALESCE(SUM(b.total_amount_cents), 0)   AS revenue
            FROM bookings b
            LEFT JOIN users u ON u.id = b.assigned_user_id AND u.tenant_id = b.tenant_id
            WHERE b.tenant_id = :tenantId
              AND EXTRACT(YEAR FROM b.event_date) = :year
              AND b.status IN (:billable)
            GROUP BY u.full_name, u.email
            ORDER BY cnt DESC, revenue DESC
            """, billableInYear).stream()
            .map(r -> {
                String name = (String) r.get("name");
                if (name == null || name.isBlank()) {
                    name = (String) r.get("email");
                }
                return new PhotographerCount(name, (int) num(r.get("cnt")), num(r.get("revenue")));
            })
            .toList();

        return new BookingSummary(
            total, byStatus, months, topPackages, leadsReceived, leadsConverted, byPhotographer);
    }

    // ── the merged report ───────────────────────────────────────────────

    /**
     * One window's figures. Booked and the Billable count are booking's
     * (ADR-004 §4), Invoiced and Collected invoice's; the window always
     * starts on 1 January, so the year cut off at {@code to} is the window.
     */
    private Figures figures(
        UUID tenantId, LocalDate from, LocalDate to, YearSettlement wholeYear, List<EnquirySourceFigures> enquiries) {
        BillableBookings billable = bookingQueryService.billableBetween(tenantId, from, to);
        YearSettlement settled = ReportWindow.wholeYear(to) ? wholeYear : settlementPeriods.ofYearThrough(tenantId, to);
        int notHappening = (int) num(namedJdbc.queryForObject("""
            SELECT COUNT(*) FROM bookings
            WHERE tenant_id = :tenantId AND event_date BETWEEN :from AND :to AND status IN (:notHappening)
            """, Map.of("tenantId", tenantId, "from", from, "to", to, "notHappening", NOT_HAPPENING), Long.class));
        return new Figures(
            billable.bookedCents(),
            settled.invoicedCents(),
            settled.collectedCents(),
            billable.count(),
            notHappening,
            enquiries.stream().mapToInt(EnquirySourceFigures::enquiries).sum(),
            enquiries.stream().mapToInt(EnquirySourceFigures::wonEnquiries).sum());
    }

    /** The current year's Billable bookings after today: booked, not yet shot. */
    private BookedCount stillToShoot(UUID tenantId, LocalDate today) {
        BillableBookings ahead = bookingQueryService.billableBetween(
            tenantId, today.plusDays(1), LocalDate.of(today.getYear(), 12, 31));
        return new BookedCount(ahead.count(), ahead.bookedCents());
    }

    /**
     * Enquiries per source. Two kinds of Enquiry are counted together: the
     * anonymous ones ({@code leads}, from the public form or typed in) and a
     * signed-in Customer's portal request ({@code inquiry_requests}), which
     * the old Leads figure left out. An Enquiry is won through its foreign
     * key to a Billable booking, never by matching addresses: the same person
     * may enquire twice. A booking that was cancelled or declined wins
     * nothing.
     */
    private List<EnquirySourceFigures> enquirySources(UUID tenantId, LocalDate from, LocalDate to) {
        Map<String, Object> params = Map.of(
            "tenantId", tenantId, "zone", ZONE, "from", from, "to", to, "billable", BILLABLE);
        return namedJdbc.queryForList("""
            SELECT source, COUNT(*) AS enquiries, COUNT(*) FILTER (WHERE won) AS won
            FROM (
                SELECT l.source AS source,
                       EXISTS (SELECT 1 FROM bookings b
                               WHERE b.tenant_id = l.tenant_id AND b.lead_id = l.id
                                 AND b.status IN (:billable)) AS won
                FROM leads l
                WHERE l.tenant_id = :tenantId
                  AND CAST(l.created_at AT TIME ZONE :zone AS date) BETWEEN :from AND :to
                UNION ALL
                SELECT CAST('PORTAL' AS varchar),
                       EXISTS (SELECT 1 FROM bookings b
                               WHERE b.tenant_id = i.tenant_id AND b.inquiry_id = i.id
                                 AND b.status IN (:billable))
                FROM inquiry_requests i
                WHERE i.tenant_id = :tenantId
                  AND CAST(i.created_at AT TIME ZONE :zone AS date) BETWEEN :from AND :to
            ) e
            GROUP BY source
            ORDER BY enquiries DESC, source
            """, params).stream()
            .map(r -> new EnquirySourceFigures(
                (String) r.get("source"), (int) num(r.get("enquiries")), (int) num(r.get("won"))))
            .toList();
    }

    /**
     * Twelve months of one year: Billable bookings and Booked by shoot month,
     * Enquiries by arrival month, Invoiced and Collected as invoice puts them.
     */
    private List<MonthFigures> months(UUID tenantId, int year, YearSettlement settled) {
        Map<String, Object> params = Map.of(
            "tenantId", tenantId, "zone", ZONE, "billable", BILLABLE,
            "from", LocalDate.of(year, 1, 1), "to", LocalDate.of(year, 12, 31));
        Map<Integer, Map<String, Object>> bookingsByMonth = new LinkedHashMap<>();
        namedJdbc.queryForList("""
            SELECT EXTRACT(MONTH FROM event_date)::int AS m,
                   COUNT(*) AS cnt,
                   COALESCE(SUM(total_amount_cents), 0) AS booked
            FROM bookings
            WHERE tenant_id = :tenantId AND event_date BETWEEN :from AND :to AND status IN (:billable)
            GROUP BY 1
            """, params).forEach(r -> bookingsByMonth.put((int) num(r.get("m")), r));
        Map<Integer, Integer> enquiriesByMonth = new LinkedHashMap<>();
        namedJdbc.queryForList("""
            SELECT EXTRACT(MONTH FROM created_at AT TIME ZONE :zone)::int AS m, COUNT(*) AS cnt
            FROM (
                SELECT created_at FROM leads
                WHERE tenant_id = :tenantId AND CAST(created_at AT TIME ZONE :zone AS date) BETWEEN :from AND :to
                UNION ALL
                SELECT created_at FROM inquiry_requests
                WHERE tenant_id = :tenantId AND CAST(created_at AT TIME ZONE :zone AS date) BETWEEN :from AND :to
            ) e
            GROUP BY 1
            """, params).forEach(r -> enquiriesByMonth.put((int) num(r.get("m")), (int) num(r.get("cnt"))));

        List<MonthFigures> months = new ArrayList<>(12);
        for (YearSettlement.Month money : settled.months()) {
            Map<String, Object> booked = bookingsByMonth.getOrDefault(money.month(), Map.of());
            months.add(new MonthFigures(
                money.month(),
                num(booked.get("booked")),
                money.invoicedCents(),
                money.collectedCents(),
                (int) num(booked.get("cnt")),
                enquiriesByMonth.getOrDefault(money.month(), 0)));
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
     * Billable bookings per package, biggest first. A booking without a
     * package is one row with a null name, for the screen to name: the old
     * figure sent the string "—", which no language reads.
     */
    private List<BookedShare> packages(UUID tenantId, LocalDate from, LocalDate to) {
        return namedJdbc.queryForList("""
            SELECT p.name AS name, COUNT(*) AS cnt, COALESCE(SUM(b.total_amount_cents), 0) AS booked
            FROM bookings b
            LEFT JOIN packages p ON p.id = b.package_id AND p.tenant_id = b.tenant_id
            WHERE b.tenant_id = :tenantId AND b.event_date BETWEEN :from AND :to AND b.status IN (:billable)
            GROUP BY p.id, p.name
            ORDER BY cnt DESC, booked DESC
            """, Map.of("tenantId", tenantId, "from", from, "to", to, "billable", BILLABLE)).stream()
            .map(r -> new BookedShare((String) r.get("name"), (int) num(r.get("cnt")), num(r.get("booked"))))
            .toList();
    }

    /**
     * Billable bookings per photographer, biggest first. Unassigned bookings
     * are one row with a null name, so the split adds up to the window; a
     * photographer without a name is shown by their email, which is data and
     * reads the same in any language.
     */
    private List<BookedShare> photographers(UUID tenantId, LocalDate from, LocalDate to) {
        return namedJdbc.queryForList("""
            SELECT u.full_name AS name, u.email AS email,
                   COUNT(*) AS cnt, COALESCE(SUM(b.total_amount_cents), 0) AS booked
            FROM bookings b
            LEFT JOIN users u ON u.id = b.assigned_user_id AND u.tenant_id = b.tenant_id
            WHERE b.tenant_id = :tenantId AND b.event_date BETWEEN :from AND :to AND b.status IN (:billable)
            GROUP BY u.id, u.full_name, u.email
            ORDER BY cnt DESC, booked DESC
            """, Map.of("tenantId", tenantId, "from", from, "to", to, "billable", BILLABLE)).stream()
            .map(r -> {
                String name = (String) r.get("name");
                if (name == null || name.isBlank()) {
                    name = (String) r.get("email");
                }
                return new BookedShare(name, (int) num(r.get("cnt")), num(r.get("booked")));
            })
            .toList();
    }

    /** Postgres hands back Long, Integer or BigDecimal depending on the aggregate. */
    private static long num(Object value) {
        return value == null ? 0L : ((Number) value).longValue();
    }
}
