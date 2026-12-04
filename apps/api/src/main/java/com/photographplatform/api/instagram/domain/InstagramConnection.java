package com.photographplatform.api.instagram.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

/**
 * A studio's connection to its Instagram professional account (V44). At most
 * one per studio.
 *
 * <p>The access token is a secret held on the studio's behalf. It has no
 * {@code toString} of its own on purpose, so it cannot end up in a log line by
 * string concatenation, and it must never be mapped onto an API response.
 */
@Entity
@Table(name = "instagram_connections")
public class InstagramConnection {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "tenant_id", nullable = false, updatable = false)
    private UUID tenantId;

    @Column(name = "instagram_account_id", nullable = false, length = 64)
    private String instagramAccountId;

    @Column(name = "access_token", columnDefinition = "TEXT")
    private String accessToken;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private InstagramConnectionStatus status = InstagramConnectionStatus.CONNECTED;

    @Column(name = "connected_at", nullable = false)
    private OffsetDateTime connectedAt;

    @Column(name = "last_checked_at")
    private OffsetDateTime lastCheckedAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    protected InstagramConnection() {
        // JPA
    }

    public InstagramConnection(UUID tenantId, String instagramAccountId, String accessToken,
                               OffsetDateTime now) {
        this.tenantId = tenantId;
        this.instagramAccountId = instagramAccountId;
        this.accessToken = accessToken;
        this.status = InstagramConnectionStatus.CONNECTED;
        this.connectedAt = now;
        this.lastCheckedAt = now;
    }

    // ── lifecycle ─────────────────────────────────────────────────────────────

    /**
     * The studio signed in with Instagram again, after disconnecting or after
     * Meta stopped accepting the old token. The row is reused (one per studio,
     * V44); it may now name a different account.
     */
    public void reconnect(String instagramAccountId, String accessToken, OffsetDateTime now) {
        this.instagramAccountId = instagramAccountId;
        this.accessToken = accessToken;
        this.status = InstagramConnectionStatus.CONNECTED;
        this.connectedAt = now;
        this.lastCheckedAt = now;
    }

    /** Meta accepted the token just now. */
    public void markChecked(OffsetDateTime now) {
        this.lastCheckedAt = now;
    }

    /**
     * Meta rejected the token. Has no effect on a disconnected row: a studio
     * that chose to disconnect is not asked to reconnect.
     */
    public void markNeedsReconnect(OffsetDateTime now) {
        if (status == InstagramConnectionStatus.DISCONNECTED) {
            return;
        }
        this.status = InstagramConnectionStatus.NEEDS_RECONNECT;
        this.lastCheckedAt = now;
    }

    /** The studio disconnected. The token is dropped: Fotolio must not hold a secret it no longer uses. */
    public void disconnect() {
        this.status = InstagramConnectionStatus.DISCONNECTED;
        this.accessToken = null;
    }

    // ── accessors ─────────────────────────────────────────────────────────────

    public UUID getId() {
        return id;
    }

    public UUID getTenantId() {
        return tenantId;
    }

    public String getInstagramAccountId() {
        return instagramAccountId;
    }

    /** For calling Meta only. Never log it, never return it. */
    public String getAccessToken() {
        return accessToken;
    }

    public InstagramConnectionStatus getStatus() {
        return status;
    }

    public OffsetDateTime getConnectedAt() {
        return connectedAt;
    }

    public OffsetDateTime getLastCheckedAt() {
        return lastCheckedAt;
    }
}
