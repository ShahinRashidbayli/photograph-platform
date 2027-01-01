package com.photographplatform.api.auth.service;

import com.photographplatform.api.auth.repository.RefreshTokenRepository;
import com.photographplatform.api.auth.repository.UserRepository;
import com.photographplatform.api.common.logging.LogFields;
import com.photographplatform.api.common.security.TokenRevocationCheck;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Immediate revocation for access tokens, which are otherwise unrevocable.
 *
 * <h2>The problem</h2>
 * A JWT is self-contained: the filter checks the signature and the expiry and
 * asks nothing else. So {@code logout()} could invalidate refresh tokens and
 * still leave the access token working until it aged out — and the same was
 * true of a password reset, whose entire purpose is to eject someone who is
 * already inside the account.
 *
 * <p>Every token carries {@code iat}. Recording an instant per user and
 * refusing anything issued before it revokes every outstanding token for that
 * user in one write.
 *
 * <h2>Why Redis is in front of the database</h2>
 * This is consulted on <em>every authenticated request</em>, so a plain
 * {@code SELECT} would add a round-trip to the hot path — the same cost
 * {@code EmailVerificationInterceptor} explicitly declined to pay for its own
 * check.
 *
 * <p>The cache is <b>write-through, not expiry-based</b>, and that distinction
 * is the whole design. A short TTL would mean a revoked session stays usable
 * until the entry lapses, which is exactly the window being closed. Instead
 * {@link #revokeAllFor} writes Redis and the database together, so a revocation
 * is visible on the next request. The TTL below only bounds how long an
 * untouched entry lingers; it is longer than any token can live, so it never
 * decides anything.
 *
 * <h2>Failure behaviour: closed, via the database</h2>
 * Redis being unavailable falls back to the database rather than to "allow".
 * This is the opposite of {@code RateLimiter}, and deliberately so: a rate
 * limiter failing open costs some spam, whereas this failing open would let a
 * revoked session — possibly an attacker's — keep working for a day. The
 * fallback is a primary-key lookup, so a Redis outage degrades latency here
 * rather than correctness.
 *
 * <h2>Two scopes: the user, and one session</h2>
 * The instant above revokes everything a user holds — signing out on all
 * devices, and a password reset. Signing out on one device must leave the
 * others alone, so every sign-in is also a <em>session</em>: an id its refresh
 * tokens carry through rotation and its access tokens carry as {@code sid}.
 * {@link #endSession} marks that session's refresh tokens ended, and the check
 * asks for the session as well as the user. Same write-through cache, same
 * closed failure; the truth is {@code refresh_tokens.ended_at}.
 */
@Component
public class SessionRevocation implements TokenRevocationCheck {

    private static final Logger LOG = LoggerFactory.getLogger(SessionRevocation.class);

    /** Comfortably longer than the refresh-token lifetime, so it never expires mid-session. */
    private static final Duration CACHE_TTL = Duration.ofDays(45);

    /** Cached marker for "this user has never revoked anything", so misses are not re-queried. */
    private static final String NEVER = "0";

    /** Cached markers for a session: signed out, or still open. */
    private static final String ENDED = "1";
    private static final String OPEN = "0";

    private final StringRedisTemplate redis;
    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final Clock clock;
    /**
     * A session's entry only has to outlive the access tokens that carry its
     * id; past that, nothing can ask about it.
     */
    private final Duration sessionCacheTtl;

    public SessionRevocation(
        StringRedisTemplate redis,
        UserRepository userRepository,
        RefreshTokenRepository refreshTokenRepository,
        Clock clock,
        @Value("${app.jwt.access-token-expiry-ms}") long accessTokenExpiryMs
    ) {
        this.redis = redis;
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.clock = clock;
        this.sessionCacheTtl = Duration.ofMillis(accessTokenExpiryMs).plusHours(1);
    }

    /**
     * Whether a token issued at {@code issuedAt} is still acceptable for this
     * user.
     *
     * @param issuedAt the JWT's {@code iat} claim
     */
    @Override
    public boolean isTokenStillValid(UUID userId, Instant issuedAt) {
        Instant revokedAt = revokedAtFor(userId);
        if (revokedAt == null) {
            return true;
        }
        // Not isAfter: a token minted in the same second as the revocation must
        // lose. Second-resolution `iat` means a token issued moments before a
        // logout can carry the identical timestamp, and letting it through
        // would leave the exact session being revoked alive.
        return issuedAt.isAfter(revokedAt);
    }

    /**
     * Revokes every access token this user currently holds.
     *
     * <p>Writes the database first: Redis is a cache and losing it must not
     * lose a revocation. The cache write follows so the next request sees the
     * change without waiting for a read-through.
     */
    @Transactional
    public void revokeAllFor(UUID userId) {
        OffsetDateTime now = OffsetDateTime.now(clock);
        userRepository.findById(userId).ifPresent(user -> {
            user.setTokensValidAfter(now);
            userRepository.save(user);
        });
        cache(userId, now.toInstant());
        LOG.info("Revoked all access tokens for user {}", userId);
    }

    @Override
    public boolean isSessionStillOpen(UUID sessionId) {
        String cached = read(sessionKey(sessionId));
        if (cached != null) {
            return OPEN.equals(cached);
        }
        boolean ended = refreshTokenRepository.existsBySessionIdAndEndedAtIsNotNull(sessionId);
        if (ended) {
            write(sessionKey(sessionId), ENDED, sessionCacheTtl);
        } else {
            // Only if absent: a sign-out landing between the query above and
            // this write has already cached ENDED, and a blind write of OPEN
            // would bring the session back for the rest of the TTL.
            writeIfAbsent(sessionKey(sessionId), OPEN);
        }
        return !ended;
    }

    /**
     * Signs one session out — the device in hand — and leaves the user's other
     * sessions alone. Its refresh tokens stop working and every access token
     * carrying its id is refused from the next request. Database first, for
     * the same reason as {@link #revokeAllFor}.
     */
    @Transactional
    public void endSession(UUID sessionId) {
        refreshTokenRepository.endSession(sessionId, OffsetDateTime.now(clock));
        write(sessionKey(sessionId), ENDED, sessionCacheTtl);
        LOG.atInfo().addKeyValue(LogFields.SESSION_ID, sessionId).log("Ended a session");
    }

    private Instant revokedAtFor(UUID userId) {
        String cached = read(key(userId));
        if (cached != null) {
            return NEVER.equals(cached) ? null : Instant.ofEpochMilli(Long.parseLong(cached));
        }

        OffsetDateTime stored = userRepository.findById(userId)
            .map(u -> u.getTokensValidAfter())
            .orElse(null);
        if (stored == null) {
            cacheNever(userId);
            return null;
        }
        cache(userId, stored.toInstant());
        return stored.toInstant();
    }

    private String read(String key) {
        try {
            return redis.opsForValue().get(key);
        } catch (RuntimeException ex) {
            // Fall through to the database — see the class javadoc on why this
            // must not become "allow".
            LOG.warn("Revocation cache unavailable; falling back to the database", ex);
            return null;
        }
    }

    private void cache(UUID userId, Instant revokedAt) {
        write(userId, String.valueOf(revokedAt.toEpochMilli()));
    }

    private void cacheNever(UUID userId) {
        write(userId, NEVER);
    }

    private void write(UUID userId, String value) {
        write(key(userId), value, CACHE_TTL);
    }

    private void write(String key, String value, Duration ttl) {
        try {
            redis.opsForValue().set(key, value, ttl);
        } catch (RuntimeException ex) {
            // The database already holds the truth; a cold cache only costs a
            // lookup on the next request.
            LOG.warn("Could not update the revocation cache", ex);
        }
    }

    private void writeIfAbsent(String key, String value) {
        try {
            redis.opsForValue().setIfAbsent(key, value, sessionCacheTtl);
        } catch (RuntimeException ex) {
            LOG.warn("Could not update the revocation cache", ex);
        }
    }

    private String key(UUID userId) {
        return "session:revoked-before:" + userId;
    }

    private String sessionKey(UUID sessionId) {
        return "session:ended:" + sessionId;
    }
}
