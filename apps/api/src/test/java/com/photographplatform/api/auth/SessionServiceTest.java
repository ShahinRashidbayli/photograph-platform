package com.photographplatform.api.auth;

import com.photographplatform.api.auth.domain.RefreshToken;
import com.photographplatform.api.auth.domain.User;
import com.photographplatform.api.auth.dto.AuthResult;
import com.photographplatform.api.auth.repository.RefreshTokenRepository;
import com.photographplatform.api.auth.service.AvatarUrlResolver;
import com.photographplatform.api.auth.service.SessionService;
import com.photographplatform.api.common.security.JwtService;
import com.photographplatform.api.tenant.domain.Tenant;
import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * What a session is made of, and the one timing rule it must get right.
 */
class SessionServiceTest {

    // Test-only key — not a real secret. pragma: allowlist secret
    private static final String SECRET = "test-only-signing-key-that-is-long-enough-0123456789";

    private final RefreshTokenRepository refreshTokenRepository = mock(RefreshTokenRepository.class);
    private final JwtService jwtService = new JwtService(SECRET, 60_000);
    private final Clock clock = Clock.fixed(Instant.parse("2026-03-01T12:00:00Z"), ZoneOffset.UTC);
    private SessionService sessions;

    private final UUID userId = UUID.randomUUID();
    private final UUID tenantId = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        sessions = new SessionService(
            refreshTokenRepository, jwtService, mock(AvatarUrlResolver.class), clock, 86_400_000);
    }

    private User user(OffsetDateTime tokensValidAfter) {
        User user = new User(tenantId, "anna@example.com", "hash", "Anna");
        user.setRole("PHOTOGRAPHER");
        user.setTokensValidAfter(tokensValidAfter);
        ReflectionTestUtils.setField(user, "id", userId);
        return user;
    }

    private Tenant tenant() {
        Tenant tenant = mock(Tenant.class);
        when(tenant.getId()).thenReturn(tenantId);
        when(tenant.getSubdomain()).thenReturn("anna-foto");
        return tenant;
    }

    @Test
    @DisplayName("a session is an access token, a stored refresh token and the account")
    void opensASession() {
        AuthResult result = sessions.open(user(null), tenant());

        assertThat(result.accessToken()).isNotBlank();
        assertThat(result.refreshToken()).isNotBlank();
        assertThat(result.response().id()).isEqualTo(userId);
        assertThat(result.response().tenant().subdomain()).isEqualTo("anna-foto");
        verify(refreshTokenRepository).save(any(RefreshToken.class));
    }

    @Test
    @DisplayName("a renewed session keeps its id on both tokens; a new one gets its own")
    void renewingKeepsTheSessionId() {
        UUID sessionId = UUID.randomUUID();

        AuthResult renewed = sessions.renew(user(null), tenant(), sessionId);
        AuthResult opened = sessions.open(user(null), tenant());

        ArgumentCaptor<RefreshToken> stored = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository, times(2)).save(stored.capture());
        assertThat(sid(renewed)).isEqualTo(sessionId.toString());
        assertThat(stored.getAllValues().get(0).getSessionId()).isEqualTo(sessionId);
        assertThat(sid(opened)).isNotEqualTo(sessionId.toString())
            .isEqualTo(stored.getAllValues().get(1).getSessionId().toString());
    }

    private String sid(AuthResult result) {
        return jwtService.validateToken(result.accessToken()).orElseThrow()
            .get(JwtService.SESSION_ID_CLAIM, String.class);
    }

    /**
     * A reset revokes and then signs in within the same request. The token
     * must land in a later whole second than the revocation, because the
     * revocation check refuses everything stamped in its own second.
     */
    @Test
    @DisplayName("a session opened right after a revocation is stamped past it")
    void stampsPastTheLastRevocation() {
        OffsetDateTime revokedAt = OffsetDateTime.now(ZoneOffset.UTC).plusSeconds(30).withNano(500_000_000);

        AuthResult result = sessions.open(user(revokedAt), tenant());

        Instant issuedAt = jwtService.validateToken(result.accessToken()).orElseThrow()
            .getIssuedAt().toInstant();
        assertThat(issuedAt).isAfter(revokedAt.toInstant());
        assertThat(issuedAt).isEqualTo(revokedAt.toInstant().plusMillis(500));
    }

    @Test
    @DisplayName("a revocation long past does not move the stamp")
    void anOldRevocationChangesNothing() {
        OffsetDateTime longAgo = OffsetDateTime.now(ZoneOffset.UTC).minusDays(3);
        Instant before = Instant.now().minusSeconds(1);

        AuthResult result = sessions.open(user(longAgo), tenant());

        Instant issuedAt = jwtService.validateToken(result.accessToken()).orElseThrow()
            .getIssuedAt().toInstant();
        assertThat(issuedAt).isAfter(before);
    }
}
