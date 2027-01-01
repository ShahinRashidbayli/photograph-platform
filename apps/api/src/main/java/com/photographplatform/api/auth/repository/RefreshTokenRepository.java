package com.photographplatform.api.auth.repository;

import com.photographplatform.api.auth.domain.RefreshToken;
import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {
    Optional<RefreshToken> findByTokenHash(String tokenHash);

    @Modifying
    @Query("UPDATE RefreshToken r SET r.used = true WHERE r.userId = :userId")
    void invalidateAllForUser(UUID userId);

    /** Signs one session out: its refresh tokens stop working, and say why. */
    @Modifying
    @Query("UPDATE RefreshToken r SET r.used = true, r.endedAt = :endedAt "
        + "WHERE r.sessionId = :sessionId AND r.endedAt IS NULL")
    int endSession(UUID sessionId, OffsetDateTime endedAt);

    /**
     * Signs every session of the user out. Unlike {@link #invalidateAllForUser}
     * it records why, so a device that later presents its old token hits the
     * "session ended" branch of refresh instead of reuse detection, which would
     * also kill the sessions the user opened after signing out everywhere.
     */
    @Modifying
    @Query("UPDATE RefreshToken r SET r.used = true, r.endedAt = :endedAt "
        + "WHERE r.userId = :userId AND r.endedAt IS NULL")
    int endAllForUser(UUID userId, OffsetDateTime endedAt);

    boolean existsBySessionIdAndEndedAtIsNotNull(UUID sessionId);
}
