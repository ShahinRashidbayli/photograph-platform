package com.photographplatform.api.auth;

import com.photographplatform.api.auth.repository.RefreshTokenRepository;
import com.photographplatform.api.auth.repository.UserRepository;
import com.photographplatform.api.auth.service.SessionRevocation;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * The per-session half of revocation: signing out on one device. The user-wide
 * half (sign out everywhere, password reset) is unchanged and covered through
 * its callers.
 */
class SessionRevocationTest {

    private static final Instant NOW = Instant.parse("2027-01-01T10:00:00Z");
    private static final long ACCESS_TOKEN_MS = Duration.ofHours(24).toMillis();
    private static final UUID SESSION = UUID.randomUUID();
    private static final String KEY = "session:ended:" + SESSION;

    private StringRedisTemplate redis;
    private ValueOperations<String, String> ops;
    private RefreshTokenRepository refreshTokens;
    private SessionRevocation revocation;

    @BeforeEach
    @SuppressWarnings("unchecked")
    void setUp() {
        redis = mock(StringRedisTemplate.class);
        ops = mock(ValueOperations.class);
        when(redis.opsForValue()).thenReturn(ops);
        refreshTokens = mock(RefreshTokenRepository.class);
        revocation = new SessionRevocation(redis, mock(UserRepository.class), refreshTokens,
            Clock.fixed(NOW, ZoneOffset.UTC), ACCESS_TOKEN_MS);
    }

    @Test
    void endingASessionWritesTheDatabaseAndTheCache() {
        revocation.endSession(SESSION);

        verify(refreshTokens).endSession(SESSION, OffsetDateTime.ofInstant(NOW, ZoneOffset.UTC));
        // Outlives every access token that can carry the id.
        verify(ops).set(KEY, "1", Duration.ofMillis(ACCESS_TOKEN_MS).plusHours(1));
    }

    @Test
    void theCacheAnswersWithoutTheDatabase() {
        when(ops.get(KEY)).thenReturn("1");
        assertThat(revocation.isSessionStillOpen(SESSION)).isFalse();

        when(ops.get(KEY)).thenReturn("0");
        assertThat(revocation.isSessionStillOpen(SESSION)).isTrue();

        verify(refreshTokens, never()).existsBySessionIdAndEndedAtIsNotNull(any());
    }

    /**
     * A sign-out can land between the query and the cache write; writing OPEN
     * over its ENDED would bring the session back. Only-if-absent cannot.
     */
    @Test
    void anOpenAnswerIsCachedOnlyIfNothingIsThere() {
        when(refreshTokens.existsBySessionIdAndEndedAtIsNotNull(SESSION)).thenReturn(false);

        assertThat(revocation.isSessionStillOpen(SESSION)).isTrue();

        verify(ops).setIfAbsent(anyString(), any(), any(Duration.class));
        verify(ops, never()).set(anyString(), any(), any(Duration.class));
    }

    @Test
    void anEndedAnswerIsCachedOutright() {
        when(refreshTokens.existsBySessionIdAndEndedAtIsNotNull(SESSION)).thenReturn(true);

        assertThat(revocation.isSessionStillOpen(SESSION)).isFalse();

        verify(ops).set(KEY, "1", Duration.ofMillis(ACCESS_TOKEN_MS).plusHours(1));
    }

    /** Redis down must fall back to the database, never to "allow". */
    @Test
    void anUnreachableCacheFallsBackToTheDatabase() {
        when(ops.get(KEY)).thenThrow(new IllegalStateException("redis down"));
        when(refreshTokens.existsBySessionIdAndEndedAtIsNotNull(SESSION)).thenReturn(true);

        assertThat(revocation.isSessionStillOpen(SESSION)).isFalse();
    }
}
