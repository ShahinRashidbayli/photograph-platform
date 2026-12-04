package com.photographplatform.api.instagram.api;

import com.photographplatform.api.instagram.application.InstagramConnectionSummary;
import com.photographplatform.api.instagram.domain.InstagramConnectionStatus;
import java.time.OffsetDateTime;

/**
 * A studio's Instagram connection. Carries no token, by construction: it is
 * built from {@link InstagramConnectionSummary}, which has none.
 *
 * @param platformConfigured whether this deployment has a Meta app at all
 * @param status             null if the studio has never connected
 */
public record InstagramConnectionResponse(
    boolean platformConfigured,
    InstagramConnectionStatus status,
    String instagramAccountId,
    OffsetDateTime connectedAt,
    OffsetDateTime lastCheckedAt
) {

    static InstagramConnectionResponse of(InstagramConnectionSummary summary) {
        return new InstagramConnectionResponse(
            summary.platformConfigured(),
            summary.status(),
            summary.instagramAccountId(),
            summary.connectedAt(),
            summary.lastCheckedAt());
    }
}
