package com.photographplatform.api.auth;

import com.photographplatform.api.auth.domain.User;
import com.photographplatform.api.auth.repository.UserRepository;
import com.photographplatform.api.auth.service.SessionRevocation;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * The read-through in {@link SessionRevocation#isTokenStillValid}: what a cold
 * cache answers, and what it leaves behind for the next request.
 */
class SessionRevocationTest {

    private static final UUID USER_ID = UUID.randomUUID();
    private static final Instant NOW = Instant.parse("2026-12-01T10:00:00Z");

    private UserRepository userRepository;
    private ValueOperations<String, String> cache;
    private SessionRevocation revocation;

    @BeforeEach
    @SuppressWarnings("unchecked")
    void setUp() {
        userRepository = mock(UserRepository.class);
        cache = mock(ValueOperations.class);
        StringRedisTemplate redis = mock(StringRedisTemplate.class);
        when(redis.opsForValue()).thenReturn(cache);
        revocation = new SessionRevocation(redis, userRepository, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    void aTokenWhoseAccountIsGoneIsRefusedAndNothingIsCached() {
        when(userRepository.findById(USER_ID)).thenReturn(Optional.empty());

        assertThat(revocation.isTokenStillValid(USER_ID, NOW)).isFalse();
        // A cached answer would be read before the database on every later
        // request; for an account that does not exist there is none to keep.
        verify(cache, never()).set(anyString(), anyString(), any(Duration.class));
    }

    @Test
    void anAccountThatNeverRevokedIsAcceptedAndRemembered() {
        User user = mock(User.class);
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(user));

        assertThat(revocation.isTokenStillValid(USER_ID, NOW)).isTrue();
        verify(cache).set(eq("session:revoked-before:" + USER_ID), eq("0"), any(Duration.class));
    }

    @Test
    void aTokenIssuedInTheSecondOfTheRevocationLoses() {
        when(cache.get("session:revoked-before:" + USER_ID))
            .thenReturn(String.valueOf(NOW.toEpochMilli()));

        assertThat(revocation.isTokenStillValid(USER_ID, NOW)).isFalse();
        assertThat(revocation.isTokenStillValid(USER_ID, NOW.plusSeconds(1))).isTrue();
        verify(userRepository, never()).findById(any());
    }
}
