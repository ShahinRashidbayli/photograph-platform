package com.photographplatform.api.instagram;

import com.photographplatform.api.IntegrationTestBase;
import com.photographplatform.api.auth.domain.User;
import com.photographplatform.api.auth.repository.UserRepository;
import com.photographplatform.api.common.config.TenantContext;
import com.photographplatform.api.common.exception.ConflictException;
import com.photographplatform.api.instagram.application.InstagramConnectionService;
import com.photographplatform.api.instagram.application.InstagramConnectionSummary;
import com.photographplatform.api.instagram.domain.InstagramConnectionStatus;
import com.photographplatform.api.tenant.domain.Plan;
import com.photographplatform.api.tenant.domain.Tenant;
import com.photographplatform.api.tenant.repository.TenantRepository;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.function.Supplier;
import java.util.stream.Collectors;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Connect, check, revoke, disconnect: the whole round trip against a real
 * Postgres (as the application role, so RLS applies) and a stand-in for Meta
 * on a local port, so the HTTP side of {@code MetaInstagramClient} runs too.
 */
class InstagramConnectionServiceIT extends IntegrationTestBase {

    private static final String ACCOUNT_ID = "17841400000001";
    private static final String LONG_TOKEN = "long-lived-token";

    /** Whether the stand-in Meta still accepts {@link #LONG_TOKEN}. */
    private static volatile boolean revoked;
    /** Every request line the stand-in received, for asserting where the token went. */
    private static final List<String> REQUESTS = new CopyOnWriteArrayList<>();
    private static final HttpServer META = startMeta();

    @DynamicPropertySource
    static void metaProperties(DynamicPropertyRegistry registry) {
        String base = "http://127.0.0.1:" + META.getAddress().getPort();
        registry.add("app.instagram.app-id", () -> "test-app");
        registry.add("app.instagram.app-secret", () -> "test-secret");
        registry.add("app.instagram.authorize-url", () -> base + "/oauth/authorize");
        registry.add("app.instagram.token-url", () -> base + "/oauth/access_token");
        registry.add("app.instagram.graph-url", () -> base);
    }

    @AfterAll
    static void stopMeta() {
        META.stop(0);
    }

    @Autowired private InstagramConnectionService service;
    @Autowired private TenantRepository tenantRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private PlatformTransactionManager txManager;

    @BeforeEach
    void metaAcceptsTheToken() {
        revoked = false;
        REQUESTS.clear();
    }

    @Test
    void connectCheckRevokeAndDisconnect() {
        Studio studio = studio("ig-round-trip", Plan.PRO);

        // Connect: start, Meta sends the studio back with a code, callback.
        String state = stateOf(as(studio, service::startConnection));
        InstagramConnectionSummary connected = as(studio, () -> service.completeConnection("good-code", state, "ip"));
        assertThat(connected.status()).isEqualTo(InstagramConnectionStatus.CONNECTED);
        assertThat(connected.instagramAccountId()).isEqualTo(ACCOUNT_ID);
        assertThat(storedToken(studio)).isEqualTo(LONG_TOKEN);

        // Check: Meta still accepts it.
        assertThat(as(studio, service::status).status()).isEqualTo(InstagramConnectionStatus.CONNECTED);

        // Meta revokes it: the next check says the studio has to reconnect.
        revoked = true;
        assertThat(as(studio, service::status).status()).isEqualTo(InstagramConnectionStatus.NEEDS_RECONNECT);
        assertThat(storedStatus(studio)).isEqualTo("NEEDS_RECONNECT");

        // Reconnecting reuses the row.
        revoked = false;
        String again = stateOf(as(studio, service::startConnection));
        as(studio, () -> service.completeConnection("good-code", again, "ip"));
        assertThat(storedStatus(studio)).isEqualTo("CONNECTED");
        assertThat(countAcrossTenants("SELECT count(*) FROM instagram_connections WHERE tenant_id = ?",
            studio.tenantId())).isEqualTo(1L);

        // Disconnect: the token is gone from the database.
        InstagramConnectionSummary disconnected = as(studio, () -> service.disconnect("ip"));
        assertThat(disconnected.status()).isEqualTo(InstagramConnectionStatus.DISCONNECTED);
        assertThat(storedStatus(studio)).isEqualTo("DISCONNECTED");
        assertThat(storedToken(studio)).isNull();

        // The token went to Meta in a header, never in a URL.
        assertThat(REQUESTS).filteredOn(line -> line.startsWith("GET /me")).isNotEmpty()
            .noneMatch(line -> line.contains(LONG_TOKEN));
    }

    @Test
    void aLiveAccountCannotBeConnectedToASecondStudio() {
        Studio first = studio("ig-first", Plan.PRO);
        Studio second = studio("ig-second", Plan.STUDIO);
        String firstState = stateOf(as(first, service::startConnection));
        as(first, () -> service.completeConnection("good-code", firstState, "ip"));

        String secondState = stateOf(as(second, service::startConnection));
        assertThatThrownBy(() -> as(second, () -> service.completeConnection("good-code", secondState, "ip")))
            .isInstanceOf(ConflictException.class);
        assertThat(countAcrossTenants("SELECT count(*) FROM instagram_connections WHERE tenant_id = ?",
            second.tenantId())).isZero();
    }

    @Test
    void aCodeMetaRejectsStoresNothing() {
        Studio studio = studio("ig-bad-code", Plan.PRO);
        String state = stateOf(as(studio, service::startConnection));

        assertThatThrownBy(() -> as(studio, () -> service.completeConnection("spent-code", state, "ip")))
            .isInstanceOf(IllegalArgumentException.class);
        assertThat(countAcrossTenants("SELECT count(*) FROM instagram_connections")).isZero();
    }

    // ── fixtures ──────────────────────────────────────────────────────────────

    private record Studio(UUID tenantId, UUID userId) {
    }

    private Studio studio(String subdomain, Plan plan) {
        UUID tenantId = new TransactionTemplate(txManager).execute(status -> {
            Tenant tenant = new Tenant(subdomain, subdomain + "@ig-test.example");
            tenant.setPlan(plan);
            return tenantRepository.save(tenant).getId();
        });
        TenantContext.setTenant(tenantId.toString());
        try {
            UUID userId = new TransactionTemplate(txManager).execute(status -> userRepository.save(
                new User(tenantId, "owner@" + subdomain + ".example", "hash", "Anna")).getId());
            return new Studio(tenantId, userId);
        } finally {
            TenantContext.clear();
        }
    }

    /** As the studio's photographer, with no transaction around it: the service opens its own. */
    private static <T> T as(Studio studio, Supplier<T> action) {
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(studio.userId().toString(), null));
        TenantContext.setTenant(studio.tenantId().toString());
        try {
            return action.get();
        } finally {
            TenantContext.clear();
            SecurityContextHolder.clearContext();
        }
    }

    private String storedToken(Studio studio) {
        return valueAcrossTenants("SELECT access_token FROM instagram_connections WHERE tenant_id = ?",
            studio.tenantId());
    }

    private String storedStatus(Studio studio) {
        return valueAcrossTenants("SELECT status FROM instagram_connections WHERE tenant_id = ?",
            studio.tenantId());
    }

    private static String stateOf(String authorizationUrl) {
        String state = UriComponentsBuilder.fromUriString(authorizationUrl).build()
            .getQueryParams().getFirst("state");
        return URLDecoder.decode(state, StandardCharsets.UTF_8);
    }

    // ── a stand-in for Meta ───────────────────────────────────────────────────

    private static HttpServer startMeta() {
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            server.createContext("/oauth/access_token", exchange -> {
                record(exchange);
                String form = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                Map<String, String> fields = Arrays.stream(form.split("&"))
                    .map(pair -> pair.split("=", 2))
                    .collect(Collectors.toMap(p -> p[0], p -> p.length > 1 ? p[1] : ""));
                if ("good-code".equals(fields.get("code")) && "test-secret".equals(fields.get("client_secret"))) {
                    respond(exchange, 200, "{\"data\":[{\"access_token\":\"short-token\",\"user_id\":\"42\"}]}");
                } else {
                    respond(exchange, 400, "{\"error_type\":\"OAuthException\",\"code\":400}");
                }
            });
            server.createContext("/access_token", exchange -> {
                record(exchange);
                respond(exchange, 200, "{\"access_token\":\"" + LONG_TOKEN + "\",\"expires_in\":5184000}");
            });
            server.createContext("/me", exchange -> {
                record(exchange);
                String auth = exchange.getRequestHeaders().getFirst("Authorization");
                if (!revoked && ("Bearer " + LONG_TOKEN).equals(auth)) {
                    respond(exchange, 200, "{\"user_id\":\"" + ACCOUNT_ID + "\"}");
                } else {
                    respond(exchange, 400, "{\"error\":{\"message\":\"Error validating access token\","
                        + "\"type\":\"OAuthException\",\"code\":190}}");
                }
            });
            server.start();
            return server;
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    private static void record(HttpExchange exchange) {
        REQUESTS.add(exchange.getRequestMethod() + " " + exchange.getRequestURI());
    }

    private static void respond(HttpExchange exchange, int status, String json) throws IOException {
        byte[] body = json.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, body.length);
        exchange.getResponseBody().write(body);
        exchange.close();
    }
}
