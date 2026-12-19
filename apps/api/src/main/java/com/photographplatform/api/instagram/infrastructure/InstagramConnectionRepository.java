package com.photographplatform.api.instagram.infrastructure;

import com.photographplatform.api.instagram.domain.InstagramConnection;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface InstagramConnectionRepository extends JpaRepository<InstagramConnection, UUID> {

    /** The studio's connection, if it ever made one. At most one row per studio (V44). */
    Optional<InstagramConnection> findByTenantId(UUID tenantId);

    /**
     * The studio that connected this Instagram account, across tenants.
     *
     * <p>Like {@code BookingRepository#findTenantsWithClientEmail}, this looks
     * past the tenant the transaction is bound to, and does so through {@code
     * instagram_connection_tenant} (V44), which stays under RLS by binding each
     * studio in turn. It returns a tenant id only. Its caller is the incoming
     * webhook, which knows the account and nothing else.
     */
    @Query(value = "SELECT CAST(instagram_connection_tenant(:accountId) AS uuid)", nativeQuery = true)
    Optional<UUID> findTenantByInstagramAccountId(@Param("accountId") String instagramAccountId);
}
