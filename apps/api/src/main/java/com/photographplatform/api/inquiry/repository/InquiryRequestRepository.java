package com.photographplatform.api.inquiry.repository;

import com.photographplatform.api.inquiry.domain.InquiryRequest;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * Tenant-scoped: {@code inquiry_requests} carries a {@code tenant_id} column
 * enforced by Postgres Row-Level Security (see {@code V11__tenant_rls.sql}),
 * so every query below is already confined to the caller's photographer at
 * the database layer. No explicit tenant filter is needed in the query
 * methods here, except the report's totals at the end (see there).
 */
public interface InquiryRequestRepository extends JpaRepository<InquiryRequest, UUID> {

    /*
     * Slice, not Page: the inbox endpoint answers a JSON array and never
     * carried the totals a Page pays a second COUNT query to produce. Same
     * reasoning as BookingRepository.
     */

    Slice<InquiryRequest> findAllBy(Pageable pageable);

    Slice<InquiryRequest> findByStatus(String status, Pageable pageable);

    /**
     * The customer's own inquiries. Scoped by customer id on top of the RLS
     * tenant isolation, so one customer can never read another's request even
     * though they share the same photographer.
     */
    Slice<InquiryRequest> findByCustomerId(UUID customerId, Pageable pageable);

    /** Every inquiry one customer account filed, unpaged — for Art. 17 erasure. */
    List<InquiryRequest> findByCustomerId(UUID customerId);

    /*
     * ── When portal Enquiries arrived, for a report ────────────────────────
     *
     * Unlike the queries above, these filter on the tenant explicitly: they
     * add up a tenant's whole year, and RLS alone does not hold for a role
     * with BYPASSRLS (see AnalyticsService). By the day the request was made
     * in {@code zone}, the studio's.
     */

    /** The years a portal request arrived in. */
    @Query(value = """
        SELECT DISTINCT EXTRACT(YEAR FROM created_at AT TIME ZONE :zone)::int
        FROM inquiry_requests
        WHERE tenant_id = :tenantId
        """, nativeQuery = true)
    List<Integer> findArrivalYears(@Param("tenantId") UUID tenantId, @Param("zone") String zone);

    /** The ids of the portal requests that arrived between {@code from} and {@code to}, both inclusive. */
    @Query(value = """
        SELECT id
        FROM inquiry_requests
        WHERE tenant_id = :tenantId
          AND CAST(created_at AT TIME ZONE :zone AS date) BETWEEN :from AND :to
        """, nativeQuery = true)
    List<UUID> findArrivalIds(
        @Param("tenantId") UUID tenantId,
        @Param("zone") String zone,
        @Param("from") LocalDate from,
        @Param("to") LocalDate to);

    /** Portal requests per month between {@code from} and {@code to}; a month with none is absent. */
    @Query(value = """
        SELECT EXTRACT(MONTH FROM created_at AT TIME ZONE :zone)::int AS month, COUNT(*) AS arrived
        FROM inquiry_requests
        WHERE tenant_id = :tenantId
          AND CAST(created_at AT TIME ZONE :zone AS date) BETWEEN :from AND :to
        GROUP BY 1
        """, nativeQuery = true)
    List<MonthArrivals> countArrivalsByMonth(
        @Param("tenantId") UUID tenantId,
        @Param("zone") String zone,
        @Param("from") LocalDate from,
        @Param("to") LocalDate to);

    interface MonthArrivals {
        int getMonth();
        long getArrived();
    }
}
