package com.photographplatform.api.auth.service;

import com.photographplatform.api.auth.domain.RefreshToken;
import com.photographplatform.api.auth.domain.User;
import com.photographplatform.api.auth.dto.AuthResponse;
import com.photographplatform.api.auth.dto.AuthResult;
import com.photographplatform.api.auth.repository.RefreshTokenRepository;
import com.photographplatform.api.common.security.JwtService;
import com.photographplatform.api.common.util.TokenUtils;
import com.photographplatform.api.tenant.domain.Tenant;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Opens a Studio user's session: the access token, the refresh token and the
 * account the client is told about.
 *
 * <p>Every way into a Studio account ends here — sign-up, sign-in, refresh, a
 * password reset and an accepted invitation. Keeping it to one place is what
 * lets a second factor be asked for later without finding, and missing, a
 * second copy of this code. The callers have already proven who the person
 * is; this class only decides what they walk away with.
 *
 * <p>Clients (CUSTOMER) sign in by code through {@code CustomerAuthService},
 * which mints its own session.
 */
@Service
public class SessionService {

    private final RefreshTokenRepository refreshTokenRepository;
    private final JwtService jwtService;
    private final AvatarUrlResolver avatarUrlResolver;
    private final Clock clock;
    private final long refreshTokenExpiryMs;

    public SessionService(
        RefreshTokenRepository refreshTokenRepository,
        JwtService jwtService,
        AvatarUrlResolver avatarUrlResolver,
        Clock clock,
        @Value("${app.jwt.refresh-token-expiry-ms}") long refreshTokenExpiryMs
    ) {
        this.refreshTokenRepository = refreshTokenRepository;
        this.jwtService = jwtService;
        this.avatarUrlResolver = avatarUrlResolver;
        this.clock = clock;
        this.refreshTokenExpiryMs = refreshTokenExpiryMs;
    }

    /**
     * Opens a new session for {@code user} in {@code tenant}.
     *
     * <p>Joins the caller's transaction, so the refresh token commits or rolls
     * back with whatever proved the person's identity — a reset link is not
     * spent by a request that then failed to sign anyone in.
     */
    @Transactional
    public AuthResult open(User user, Tenant tenant) {
        return mint(user, tenant, UUID.randomUUID());
    }

    /**
     * The next token pair of a session that is already open. It keeps the
     * session's id, so signing out on that device still finds it after any
     * number of refreshes.
     */
    @Transactional
    public AuthResult renew(User user, Tenant tenant, UUID sessionId) {
        return mint(user, tenant, sessionId);
    }

    private AuthResult mint(User user, Tenant tenant, UUID sessionId) {
        String accessToken = jwtService.generateToken(
            user.getId(), tenant.getId(), user.getRole(), sessionId, firstValidIssueInstant(user));
        String rawRefresh = TokenUtils.generateSecureToken();

        refreshTokenRepository.save(new RefreshToken(
            user.getId(),
            tenant.getId(),
            sessionId,
            TokenUtils.sha256(rawRefresh),
            OffsetDateTime.now(clock).plus(Duration.ofMillis(refreshTokenExpiryMs))
        ));

        AuthResponse response = new AuthResponse(
            user.getId(),
            user.getEmail(),
            user.getFullName(),
            user.getRole(),
            user.isEmailVerified(),
            new AuthResponse.TenantInfo(tenant.getSubdomain(), tenant.getPlan()),
            avatarUrlResolver.resolve(user.getAvatarUrl()),
            user.getLanguage().code()
        );
        return new AuthResult(response, accessToken, rawRefresh);
    }

    /**
     * The earliest {@code iat} that {@link SessionRevocation} accepts: the
     * whole second after the user's last revocation. A reset revokes and then
     * opens a session in the same request, and a token stamped in the
     * revocation's own second is refused by design.
     */
    private static Instant firstValidIssueInstant(User user) {
        OffsetDateTime revokedAt = user.getTokensValidAfter();
        if (revokedAt == null) {
            return Instant.EPOCH;
        }
        return revokedAt.toInstant().truncatedTo(ChronoUnit.SECONDS).plusSeconds(1);
    }
}
