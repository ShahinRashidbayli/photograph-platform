package com.photographplatform.api.instagram;

import com.photographplatform.api.instagram.domain.InstagramConnection;
import com.photographplatform.api.instagram.domain.InstagramConnectionStatus;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.UUID;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class InstagramConnectionTest {

    private static final OffsetDateTime NOW = OffsetDateTime.of(2026, 12, 4, 10, 0, 0, 0, ZoneOffset.UTC);

    private final InstagramConnection connection =
        new InstagramConnection(UUID.randomUUID(), "1784001", "token", NOW);

    @Test
    void aNewConnectionIsConnectedAndCheckedNow() {
        assertThat(connection.getStatus()).isEqualTo(InstagramConnectionStatus.CONNECTED);
        assertThat(connection.getConnectedAt()).isEqualTo(NOW);
        assertThat(connection.getLastCheckedAt()).isEqualTo(NOW);
    }

    @Test
    void aSuccessfulCheckMovesOnlyTheCheckTime() {
        connection.markChecked(NOW.plusHours(1));

        assertThat(connection.getLastCheckedAt()).isEqualTo(NOW.plusHours(1));
        assertThat(connection.getConnectedAt()).isEqualTo(NOW);
        assertThat(connection.getStatus()).isEqualTo(InstagramConnectionStatus.CONNECTED);
    }

    @Test
    void aRejectedTokenAsksForReconnect() {
        connection.markNeedsReconnect(NOW.plusDays(1));

        assertThat(connection.getStatus()).isEqualTo(InstagramConnectionStatus.NEEDS_RECONNECT);
        assertThat(connection.getLastCheckedAt()).isEqualTo(NOW.plusDays(1));
    }

    @Test
    void disconnectingDropsTheToken() {
        connection.disconnect();

        assertThat(connection.getStatus()).isEqualTo(InstagramConnectionStatus.DISCONNECTED);
        assertThat(connection.getAccessToken()).isNull();
    }

    @Test
    void aDisconnectedConnectionIsNotAskedToReconnect() {
        connection.disconnect();
        connection.markNeedsReconnect(NOW.plusDays(1));

        assertThat(connection.getStatus()).isEqualTo(InstagramConnectionStatus.DISCONNECTED);
    }

    @Test
    void reconnectingAfterADisconnectRestoresTheConnectionWithTheNewAccountAndToken() {
        connection.disconnect();
        connection.reconnect("1784777", "new-token", NOW.plusDays(2));

        assertThat(connection.getStatus()).isEqualTo(InstagramConnectionStatus.CONNECTED);
        assertThat(connection.getInstagramAccountId()).isEqualTo("1784777");
        assertThat(connection.getAccessToken()).isEqualTo("new-token");
        assertThat(connection.getConnectedAt()).isEqualTo(NOW.plusDays(2));
        assertThat(connection.getLastCheckedAt()).isEqualTo(NOW.plusDays(2));
    }
}
