package com.photographplatform.api.common.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
/*
 * Final because the constructor validates the signing key and throws. A
 * throwing constructor on a subclassable type leaves a partially built object
 * that a crafted subclass can still get hold of — irrelevant in practice here,
 * and free to close.
 */
public final class JwtService {

    /**
     * The sign-in this token belongs to — see {@code auth.service.SessionRevocation}.
     * Absent only on tokens minted before sessions existed, which the filter
     * still accepts until they expire (at most one access-token lifetime).
     */
    public static final String SESSION_ID_CLAIM = "sid";

    private final SecretKey key;
    private final long accessTokenExpiryMs;

    public JwtService(
        @Value("${app.jwt.secret}") String secret,
        @Value("${app.jwt.access-token-expiry-ms}") long accessTokenExpiryMs
    ) {
        byte[] keyBytes = secret.getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < 32) {
            throw new IllegalArgumentException(
                "JWT_SECRET must be at least 32 bytes (256 bits). Generate one with: openssl rand -base64 64");
        }
        this.key = Keys.hmacShaKeyFor(keyBytes);
        this.accessTokenExpiryMs = accessTokenExpiryMs;
    }

    public String generateToken(UUID userId, UUID tenantId, String role) {
        return generateToken(userId, tenantId, role, null);
    }

    /** A token for one session, so signing that session out revokes this token too. */
    public String generateToken(UUID userId, UUID tenantId, String role, UUID sessionId) {
        return generateToken(userId, tenantId, role, sessionId, Instant.EPOCH);
    }

    /**
     * A session's token whose {@code iat} is no earlier than {@code notBefore}.
     *
     * <p>{@code iat} has whole-second resolution and the revocation check lets
     * a token through only if it was issued <em>after</em> the user's last
     * revocation. A session opened in the same second as a revocation — a
     * password reset signs its user in straight away — would be refused on its
     * first request. Stamping it at the next whole second is what lets the new
     * session live while every token from that second stays dead. The parser
     * does not check {@code iat} against the clock, so a stamp up to a second
     * ahead changes nothing else.
     */
    public String generateToken(UUID userId, UUID tenantId, String role, UUID sessionId, Instant notBefore) {
        long now = Math.max(System.currentTimeMillis(), notBefore.toEpochMilli());
        return Jwts.builder()
            .subject(userId.toString())
            .claim("tenant_id", tenantId.toString())
            .claim("role", role)
            .claim(SESSION_ID_CLAIM, sessionId == null ? null : sessionId.toString())
            .issuedAt(new Date(now))
            .expiration(new Date(now + accessTokenExpiryMs))
            .signWith(key)
            .compact();
    }

    public Optional<Claims> validateToken(String token) {
        try {
            return Optional.of(Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload());
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }
}
