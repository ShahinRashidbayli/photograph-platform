package com.photographplatform.api.auth.repository;

import com.photographplatform.api.auth.domain.PasswordResetToken;
import jakarta.persistence.LockModeType;
import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, UUID> {

    /**
     * The token, locked until the caller's transaction ends. A reset now opens
     * a session, so two requests spending the same link at once must not both
     * see it unused: each would end the sessions it can see and open its own,
     * and neither could see the other's. The second waits here and then reads
     * the token as spent.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM PasswordResetToken t WHERE t.tokenHash = :tokenHash")
    Optional<PasswordResetToken> findByTokenHashForUpdate(@Param("tokenHash") String tokenHash);

    /**
     * Marks every still-active reset token for {@code userId} as used. The
     * timestamp is supplied by the caller because Hibernate refuses to
     * implicitly assign HQL {@code CURRENT_TIMESTAMP} (java.sql.Timestamp) to an
     * {@link OffsetDateTime} property.
     */
    @Modifying
    @Query("update PasswordResetToken t set t.usedAt = :now "
        + "where t.userId = :userId and t.usedAt is null")
    void invalidateAllForUser(@Param("userId") UUID userId,
                              @Param("now") OffsetDateTime now);
}
