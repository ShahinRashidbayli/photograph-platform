package com.photographplatform.api.instagram.application;

import com.photographplatform.api.instagram.domain.InstagramConnection;
import com.photographplatform.api.instagram.domain.InstagramConnectionStatus;
import java.time.OffsetDateTime;

/**
 * A studio's Instagram connection as the settings screen needs it. Never the
 * token.
 *
 * @param platformConfigured whether this deployment has a Meta app at all
 * @param status             null if the studio has never connected
 */
public record InstagramConnectionSummary(
    boolean platformConfigured,
    InstagramConnectionStatus status,
    String instagramAccountId,
    OffsetDateTime connectedAt,
    OffsetDateTime lastCheckedAt
) {

    static InstagramConnectionSummary of(boolean platformConfigured, InstagramConnection connection) {
        if (connection == null) {
            return new InstagramConnectionSummary(platformConfigured, null, null, null, null);
        }
        return new InstagramConnectionSummary(
            platformConfigured,
            connection.getStatus(),
            connection.getInstagramAccountId(),
            connection.getConnectedAt(),
            connection.getLastCheckedAt());
    }
}
