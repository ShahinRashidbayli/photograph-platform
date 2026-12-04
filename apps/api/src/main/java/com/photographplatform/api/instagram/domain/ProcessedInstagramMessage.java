package com.photographplatform.api.instagram.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.time.OffsetDateTime;
import java.util.Objects;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;

/**
 * Idempotency ledger for incoming Instagram messages (V44), the counterpart
 * of {@code payment.domain.ProcessedStripeEvent}. Meta retries a webhook
 * delivery it believes failed; recording the message id before acting on it is
 * how a retry is told apart from a new DM. Holds the id only, never the text.
 */
@Entity
@Table(name = "processed_instagram_messages")
@IdClass(ProcessedInstagramMessage.Key.class)
public class ProcessedInstagramMessage {

    @Id
    @Column(name = "tenant_id", nullable = false, updatable = false)
    private UUID tenantId;

    @Id
    @Column(name = "message_id", length = 255, nullable = false, updatable = false)
    private String messageId;

    @CreationTimestamp
    @Column(name = "processed_at", nullable = false, updatable = false)
    private OffsetDateTime processedAt;

    protected ProcessedInstagramMessage() {
    }

    public ProcessedInstagramMessage(UUID tenantId, String messageId) {
        this.tenantId = tenantId;
        this.messageId = messageId;
    }

    public UUID getTenantId() {
        return tenantId;
    }

    public String getMessageId() {
        return messageId;
    }

    public OffsetDateTime getProcessedAt() {
        return processedAt;
    }

    /** Composite primary key: a message id is claimed once per studio. */
    public static class Key implements Serializable {

        private static final long serialVersionUID = 1L;

        private UUID tenantId;
        private String messageId;

        protected Key() {
        }

        public Key(UUID tenantId, String messageId) {
            this.tenantId = tenantId;
            this.messageId = messageId;
        }

        @Override
        public boolean equals(Object o) {
            return o instanceof Key k
                && Objects.equals(tenantId, k.tenantId)
                && Objects.equals(messageId, k.messageId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(tenantId, messageId);
        }
    }
}
