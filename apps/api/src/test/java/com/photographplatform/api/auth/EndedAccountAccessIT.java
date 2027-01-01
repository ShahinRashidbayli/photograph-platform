package com.photographplatform.api.auth;

import com.photographplatform.api.IntegrationTestBase;
import com.photographplatform.api.auth.dto.AcceptInvitationRequest;
import com.photographplatform.api.auth.dto.AuthResponse;
import com.photographplatform.api.auth.dto.CustomerMagicLinkRequest;
import com.photographplatform.api.auth.dto.LoginRequest;
import com.photographplatform.api.auth.dto.RegisterRequest;
import com.photographplatform.api.common.security.JwtService;
import com.photographplatform.api.common.util.TokenUtils;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.when;

/**
 * An account's sessions end with the account, whichever way it goes.
 *
 * <p>Redis is a map here rather than the base class's empty mock: the
 * revocation cache remembers a user for weeks, so the case that matters is the
 * one where it already holds an answer when the account is removed.
 */
class EndedAccountAccessIT extends IntegrationTestBase {

    // Test-only credential — not a real secret. pragma: allowlist secret
    private static final String TEST_PASSWORD = "Password1234";
    private static final String INVITATION_TOKEN = "invitation-token";

    private final Map<String, String> cache = new ConcurrentHashMap<>();

    @Autowired
    private TestRestTemplate rest;

    @Autowired
    private JwtService jwtService;

    private String ownerToken;

    @BeforeEach
    void setup() {
        mockRedisNoLock();
        ValueOperations<String, String> ops = redisTemplate.opsForValue();
        when(ops.get(anyString())).thenAnswer(call -> cache.get(call.<String>getArgument(0)));
        doAnswer(call -> cache.put(call.getArgument(0), call.getArgument(1)))
            .when(ops).set(anyString(), anyString(), any(Duration.class));

        ResponseEntity<AuthResponse> owner = rest.postForEntity("/api/auth/register",
            new RegisterRequest("Owner", "owner@test.com", TEST_PASSWORD, "owner-foto",
                "PHOTOGRAPHER", "STUDIO", null), AuthResponse.class);
        ownerToken = extractCookie(owner, "access_token");
    }

    @Test
    void aRemovedColleagueIsSignedOut() {
        String memberToken = joinStudioAndSignIn();
        assertThat(get("/api/clients", memberToken)).isEqualTo(HttpStatus.OK);

        String memberId = userId("member@test.com");
        assertThat(send(HttpMethod.DELETE, "/api/team/members/" + memberId, null, ownerToken))
            .isEqualTo(HttpStatus.NO_CONTENT);

        assertThat(get("/api/clients", memberToken)).isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(get("/api/clients", ownerToken)).isEqualTo(HttpStatus.OK);
    }

    @Test
    void aColleagueWhoLeavesIsSignedOut() {
        String memberToken = joinStudioAndSignIn();
        assertThat(get("/api/clients", memberToken)).isEqualTo(HttpStatus.OK);

        assertThat(send(HttpMethod.POST, "/api/team/leave", null, memberToken).is2xxSuccessful())
            .isTrue();

        assertThat(get("/api/clients", memberToken)).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void anErasedCustomerIsSignedOut() {
        rest.postForEntity("/api/auth/customer/login-code/request",
            new CustomerMagicLinkRequest("maria@example.com", "owner-foto", null, null), Void.class);
        String customerToken = jwtService.generateToken(
            UUID.fromString(userId("maria@example.com")),
            UUID.fromString(valueAcrossTenants(
                "SELECT id::text FROM tenants WHERE subdomain = 'owner-foto'")),
            "CUSTOMER");
        assertThat(get("/api/entitlements", customerToken)).isEqualTo(HttpStatus.OK);

        assertThat(send(HttpMethod.POST, "/api/privacy/erasure",
            Map.of("email", "maria@example.com"), ownerToken)).isEqualTo(HttpStatus.OK);

        assertThat(get("/api/entitlements", customerToken)).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    /** Nothing cached and no row: the account is gone, however it went. */
    @Test
    void aTokenWithoutAnAccountIsRefused() {
        String memberToken = joinStudioAndSignIn();
        executeAcrossTenants("DELETE FROM users WHERE email = ?", "member@test.com");
        cache.clear();

        assertThat(get("/api/clients", memberToken)).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    // ── helpers ───────────────────────────────────────────────────────────────

    /** The raw token only ever leaves by email, so the invitation is arranged with a known one. */
    private String joinStudioAndSignIn() {
        executeAcrossTenants("""
            INSERT INTO staff_invitations (tenant_id, email, token_hash, expires_at)
            SELECT id, 'member@test.com', ?, now() + interval '1 day'
            FROM tenants WHERE subdomain = 'owner-foto'
            """, TokenUtils.sha256(INVITATION_TOKEN));
        ResponseEntity<Void> accepted = rest.postForEntity("/api/public/invitations/accept",
            new AcceptInvitationRequest(INVITATION_TOKEN, "Member", TEST_PASSWORD), Void.class);
        assertThat(accepted.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        return extractCookie(rest.postForEntity("/api/auth/login",
            new LoginRequest("member@test.com", TEST_PASSWORD), AuthResponse.class), "access_token");
    }

    private String userId(String email) {
        return valueAcrossTenants("SELECT id::text FROM users WHERE email = ?", email);
    }

    private HttpStatusCode get(String path, String token) {
        return send(HttpMethod.GET, path, null, token);
    }

    private HttpStatusCode send(HttpMethod method, String path, Object body, String token) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        headers.add(HttpHeaders.COOKIE, "XSRF-TOKEN=test-csrf-token");
        headers.add("X-XSRF-TOKEN", "test-csrf-token");
        return rest.exchange(path, method, new HttpEntity<>(body, headers), String.class).getStatusCode();
    }
}
