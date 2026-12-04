package com.photographplatform.api.instagram.infrastructure;

import com.photographplatform.api.instagram.domain.ProcessedInstagramMessage;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProcessedInstagramMessageRepository
    extends JpaRepository<ProcessedInstagramMessage, ProcessedInstagramMessage.Key> {

    /**
     * Atomically claims a message id for a studio: inserts it and returns 1, or
     * does nothing and returns 0 if it was already claimed. The primary key is
     * the atomicity boundary, for the same reason as {@code
     * ProcessedStripeEventRepository#tryClaim}: two concurrent deliveries must
     * not both pass an existence check.
     */
    @Modifying
    @Query(value = """
        INSERT INTO processed_instagram_messages (tenant_id, message_id) VALUES (:tenantId, :messageId)
        ON CONFLICT (tenant_id, message_id) DO NOTHING
        """, nativeQuery = true)
    int tryClaim(@Param("tenantId") UUID tenantId, @Param("messageId") String messageId);
}
