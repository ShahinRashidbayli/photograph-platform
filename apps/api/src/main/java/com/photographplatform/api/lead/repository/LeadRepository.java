package com.photographplatform.api.lead.repository;

import com.photographplatform.api.lead.domain.Lead;
import jakarta.persistence.QueryHint;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.QueryHints;
import org.springframework.data.repository.query.Param;

public interface LeadRepository extends JpaRepository<Lead, UUID> {

    /*
     * Slice, not Page: the endpoint answers a JSON array and never carried the
     * totals a Page pays a second COUNT query to produce. See
     * BookingRepository for the same reasoning.
     */

    Slice<Lead> findAllBy(Pageable pageable);

    Slice<Lead> findByScore(String score, Pageable pageable);

    Slice<Lead> findByStatus(String status, Pageable pageable);

    Slice<Lead> findByScoreAndStatus(String score, String status, Pageable pageable);

    /**
     * Cursor-backed stream of every lead in the tenant, for the CSV export.
     *
     * <p>{@code HINT_FETCH_SIZE} is what actually makes it stream: without it
     * the PostgreSQL JDBC driver buffers the entire result set client-side
     * before returning the first row, which would defeat the point. The stream
     * must be closed (and consumed inside the read transaction) — it holds the
     * cursor open.
     */
    @QueryHints(@QueryHint(name = org.hibernate.jpa.AvailableHints.HINT_FETCH_SIZE, value = "200"))
    Stream<Lead> streamAllByOrderByCreatedAtDesc();

    /** Whether a lead from this Instagram user, of this source, is in one of these statuses. */
    boolean existsByIgUsernameAndSourceAndStatusIn(String igUsername, String source, Collection<String> statuses);

    /** Whether any lead from this Instagram user, of this source, has had an Automated reply queued. */
    boolean existsByIgUsernameAndSourceAndIgAutomatedReplyAtIsNotNull(String igUsername, String source);

    /** Every lead from one address, for Art. 17 erasure. */
    List<Lead> findByEmailIgnoreCase(String email);

    /**
     * The newest phone number each address gave on a lead. An address whose
     * leads gave none is absent. Filtered on the tenant as well as RLS: the
     * same address can be a lead of two studios.
     */
    @Query(value = """
        SELECT DISTINCT ON (lower(btrim(l.email)))
               lower(btrim(l.email)) AS email, btrim(l.phone) AS phone
        FROM leads l
        WHERE l.tenant_id = :tenantId
          AND lower(btrim(l.email)) IN (:emails)
          AND btrim(l.phone) <> ''
        ORDER BY lower(btrim(l.email)), l.created_at DESC
        """, nativeQuery = true)
    List<LatestPhone> findLatestPhones(@Param("tenantId") UUID tenantId, @Param("emails") Collection<String> emails);

    interface LatestPhone {
        String getEmail();
        String getPhone();
    }

    /*
     * ── When Enquiries arrived, for a report ───────────────────────────────
     *
     * By the day the lead was created in {@code zone}, the studio's: at 00:30
     * on 1 January in Berlin it is still last year in UTC. Filtered on the
     * tenant as well as RLS, as every query behind the report is.
     */

    /** The years a lead arrived in. */
    @Query(value = """
        SELECT DISTINCT EXTRACT(YEAR FROM created_at AT TIME ZONE :zone)::int
        FROM leads
        WHERE tenant_id = :tenantId
        """, nativeQuery = true)
    List<Integer> findArrivalYears(@Param("tenantId") UUID tenantId, @Param("zone") String zone);

    /** Each lead that arrived between {@code from} and {@code to}, both inclusive, with its source. */
    @Query(value = """
        SELECT id AS id, source AS source
        FROM leads
        WHERE tenant_id = :tenantId
          AND CAST(created_at AT TIME ZONE :zone AS date) BETWEEN :from AND :to
        """, nativeQuery = true)
    List<Arrival> findArrivals(
        @Param("tenantId") UUID tenantId,
        @Param("zone") String zone,
        @Param("from") LocalDate from,
        @Param("to") LocalDate to);

    /** How many leads arrived in each month between {@code from} and {@code to}; a month without one is absent. */
    @Query(value = """
        SELECT EXTRACT(MONTH FROM created_at AT TIME ZONE :zone)::int AS month, COUNT(*) AS arrived
        FROM leads
        WHERE tenant_id = :tenantId
          AND CAST(created_at AT TIME ZONE :zone AS date) BETWEEN :from AND :to
        GROUP BY 1
        """, nativeQuery = true)
    List<MonthArrivals> countArrivalsByMonth(
        @Param("tenantId") UUID tenantId,
        @Param("zone") String zone,
        @Param("from") LocalDate from,
        @Param("to") LocalDate to);

    interface Arrival {
        UUID getId();
        String getSource();
    }

    interface MonthArrivals {
        int getMonth();
        long getArrived();
    }
}
