package com.photographplatform.api.auth;

import com.photographplatform.api.IntegrationTestBase;
import com.photographplatform.api.auth.domain.PasswordResetToken;
import com.photographplatform.api.auth.domain.StaffInvitation;
import com.photographplatform.api.auth.dto.AcceptInvitationRequest;
import com.photographplatform.api.auth.dto.AuthResponse;
import com.photographplatform.api.auth.dto.LoginRequest;
import com.photographplatform.api.auth.dto.MeResponse;
import com.photographplatform.api.auth.dto.RefreshRequest;
import com.photographplatform.api.auth.dto.RegisterRequest;
import com.photographplatform.api.auth.dto.ResetPasswordRequest;
import com.photographplatform.api.auth.repository.PasswordResetTokenRepository;
import com.photographplatform.api.auth.repository.StaffInvitationRepository;
import com.photographplatform.api.common.util.TokenUtils;
import com.photographplatform.api.tenant.repository.TenantRepository;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The two ways into a Studio account that used to end on the login form: a
 * password reset and an accepted invitation. Both now answer with a session,
 * and that session has to work on the very next request.
 */
class SessionOpeningIT extends IntegrationTestBase {

    // Test-only credentials — not real secrets. pragma: allowlist secret
    private static final String OLD_PASSWORD = "Password1234";
    private static final String NEW_PASSWORD = "Brandnew5678";

    @Autowired private TestRestTemplate rest;
    @Autowired private PasswordResetTokenRepository resetTokenRepository;
    @Autowired private StaffInvitationRepository invitationRepository;
    @Autowired private TenantRepository tenantRepository;

    @BeforeEach
    void setup() {
        mockRedisNoLock();
    }

    /**
     * The reset revokes every token issued up to now, in the same request that
     * opens the new session. Its token is stamped past the revocation; without
     * that, a reset finishing within the same second as it began — nearly all
     * of them — would hand out a session refused on its first use.
     */
    @Test
    void aResetEndsEarlierSessionsAndOpensOneThatWorksAtOnce() {
        AuthResponse owner = register("Rita", "rita@test.com", "rita-foto", "STARTER");
        ResponseEntity<AuthResponse> earlier = rest.postForEntity("/api/auth/login",
            new LoginRequest("rita@test.com", OLD_PASSWORD), AuthResponse.class);
        String earlierAccess = extractCookie(earlier, "access_token");
        String earlierRefresh = extractCookie(earlier, "refresh_token");

        String rawToken = TokenUtils.generateSecureToken();
        resetTokenRepository.save(new PasswordResetToken(
            owner.id(), TokenUtils.sha256(rawToken), OffsetDateTime.now().plusMinutes(30)));

        ResponseEntity<AuthResponse> reset = rest.postForEntity("/api/auth/password/reset",
            new ResetPasswordRequest(rawToken, NEW_PASSWORD), AuthResponse.class);

        assertThat(reset.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(reset.getBody().email()).isEqualTo("rita@test.com");
        String access = extractCookie(reset, "access_token");
        String refresh = extractCookie(reset, "refresh_token");

        assertThat(me(access).getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(me(earlierAccess).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(rest.postForEntity("/api/auth/refresh",
            new RefreshRequest(earlierRefresh), String.class).getStatusCode())
            .isEqualTo(HttpStatus.UNAUTHORIZED);
        // The stale device above must not have tripped reuse detection, which
        // would have ended the session the reset opened as well.
        assertThat(rest.postForEntity("/api/auth/refresh",
            new RefreshRequest(refresh), String.class).getStatusCode())
            .isEqualTo(HttpStatus.OK);
    }

    @Test
    void aSpentResetLinkOpensNoSession() {
        AuthResponse owner = register("Sven", "sven@test.com", "sven-foto", "STARTER");
        String rawToken = TokenUtils.generateSecureToken();
        resetTokenRepository.save(new PasswordResetToken(
            owner.id(), TokenUtils.sha256(rawToken), OffsetDateTime.now().plusMinutes(30)));
        rest.postForEntity("/api/auth/password/reset",
            new ResetPasswordRequest(rawToken, NEW_PASSWORD), AuthResponse.class);

        ResponseEntity<String> again = rest.postForEntity("/api/auth/password/reset",
            new ResetPasswordRequest(rawToken, NEW_PASSWORD), String.class);

        assertThat(again.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(extractCookie(again, "access_token")).isNull();
    }

    /**
     * The same link sent twice at once — a double submit, or whoever else holds
     * the mailbox. Only one request may spend it: the other would open a second
     * session that the first one's "end every earlier session" never saw.
     */
    @Test
    void aResetLinkSpentTwiceAtOnceOpensOneSession() {
        AuthResponse owner = register("Tara", "tara@test.com", "tara-foto", "STARTER");
        String rawToken = TokenUtils.generateSecureToken();
        resetTokenRepository.save(new PasswordResetToken(
            owner.id(), TokenUtils.sha256(rawToken), OffsetDateTime.now().plusMinutes(30)));
        CountDownLatch start = new CountDownLatch(1);

        List<CompletableFuture<HttpStatus>> both = List.of(1, 2).stream()
            .map(i -> CompletableFuture.supplyAsync(() -> {
                try {
                    start.await();
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    throw new IllegalStateException(e);
                }
                return HttpStatus.valueOf(rest.postForEntity("/api/auth/password/reset",
                    new ResetPasswordRequest(rawToken, NEW_PASSWORD), String.class)
                    .getStatusCode().value());
            }))
            .toList();
        start.countDown();

        assertThat(both.stream().map(CompletableFuture::join).toList())
            .containsExactlyInAnyOrder(HttpStatus.OK, HttpStatus.UNAUTHORIZED);
    }

    @Test
    void acceptingAnInvitationSignsTheColleagueIn() {
        AuthResponse owner = register("Olga", "olga@test.com", "olga-foto", "STUDIO");
        String rawToken = TokenUtils.generateSecureToken();
        UUID tenantId = tenantRepository.findBySubdomain("olga-foto").orElseThrow().getId();
        invitationRepository.save(new StaffInvitation(tenantId, "colleague@test.com",
            TokenUtils.sha256(rawToken), owner.id(), OffsetDateTime.now().plusDays(7)));

        ResponseEntity<AuthResponse> accepted = rest.exchange(
            "/api/public/invitations/accept", HttpMethod.POST,
            new HttpEntity<>(
                new AcceptInvitationRequest(rawToken, "Carla Kollegin", NEW_PASSWORD), csrf()),
            AuthResponse.class);

        assertThat(accepted.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(accepted.getBody().email()).isEqualTo("colleague@test.com");
        assertThat(accepted.getBody().tenant().subdomain()).isEqualTo("olga-foto");
        ResponseEntity<MeResponse> me = me(extractCookie(accepted, "access_token"));
        assertThat(me.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(me.getBody().fullName()).isEqualTo("Carla Kollegin");
        assertThat(extractCookie(accepted, "refresh_token")).isNotBlank();
    }

    private AuthResponse register(String name, String email, String subdomain, String plan) {
        ResponseEntity<AuthResponse> resp = rest.postForEntity("/api/auth/register",
            new RegisterRequest(name, email, OLD_PASSWORD, subdomain, "PHOTOGRAPHER", plan, null),
            AuthResponse.class);
        assertThat(resp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        return resp.getBody();
    }

    private ResponseEntity<MeResponse> me(String accessToken) {
        HttpHeaders h = new HttpHeaders();
        h.setBearerAuth(accessToken);
        return rest.exchange("/api/auth/me", HttpMethod.GET, new HttpEntity<>(h), MeResponse.class);
    }

    /** The accept endpoint is not CSRF-exempt: it needs the double-submit pair. */
    private static HttpHeaders csrf() {
        HttpHeaders h = new HttpHeaders();
        h.add(HttpHeaders.COOKIE, "XSRF-TOKEN=test-csrf-token");
        h.add("X-XSRF-TOKEN", "test-csrf-token");
        return h;
    }
}
