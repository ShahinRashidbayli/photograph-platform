package com.photographplatform.api.instagram;

import com.photographplatform.api.IntegrationTestBase;
import com.photographplatform.api.tenant.domain.Plan;
import com.photographplatform.api.tenant.domain.Tenant;
import com.photographplatform.api.tenant.repository.TenantRepository;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * A DM delivered through the public webhook, end to end: the real route, the
 * signature check, the studio lookup across tenants (V44), the claim and the
 * Enquiry, against a real Postgres as the application role and a stand-in for
 * Meta's profile endpoint.
 */
class InstagramWebhookIT extends IntegrationTestBase {

    private static final String SECRET = "test-secret";
    private static final String ACCOUNT_ID = "17841400000002";
    private static final String SENDER_ID = "5566778899";
    private static final String TOKEN = "studio-token";
    private static final HttpServer META = startMeta();

    @DynamicPropertySource
    static void metaProperties(DynamicPropertyRegistry registry) {
        registry.add("app.instagram.app-id", () -> "test-app");
        registry.add("app.instagram.app-secret", () -> SECRET);
        registry.add("app.instagram.graph-url", () -> "http://127.0.0.1:" + META.getAddress().getPort());
    }

    @AfterAll
    static void stopMeta() {
        META.stop(0);
    }

    @Autowired private TestRestTemplate rest;
    @Autowired private TenantRepository tenantRepository;

    private UUID tenantId;

    @BeforeEach
    void connectedStudio() {
        Tenant tenant = new Tenant("ig-webhook", "owner@ig-webhook.example");
        tenant.setPlan(Plan.PRO);
        tenantId = tenantRepository.save(tenant).getId();
        executeAcrossTenants("INSERT INTO instagram_connections (tenant_id, instagram_account_id, access_token) "
            + "VALUES (?, ?, ?)", tenantId, ACCOUNT_ID, TOKEN);
    }

    @Test
    void theSameMessageDeliveredTwiceCreatesOneEnquiry() {
        String payload = dm("m_first", "Hallo! Habt ihr im Juni noch Termine frei?");

        assertThat(deliver(payload).getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(deliver(payload).getStatusCode()).isEqualTo(HttpStatus.OK);

        assertThat(countAcrossTenants("SELECT count(*) FROM leads WHERE tenant_id = ?", tenantId)).isEqualTo(1L);
        assertThat(countAcrossTenants(
            "SELECT count(*) FROM processed_instagram_messages WHERE tenant_id = ?", tenantId)).isEqualTo(1L);
        assertThat(valueAcrossTenants("SELECT source FROM leads WHERE tenant_id = ?", tenantId))
            .isEqualTo("INSTAGRAM_DM");
        assertThat(valueAcrossTenants("SELECT ig_username FROM leads WHERE tenant_id = ?", tenantId))
            .isEqualTo("maria.k");
        assertThat(valueAcrossTenants("SELECT ig_message_id FROM leads WHERE tenant_id = ?", tenantId))
            .isEqualTo("m_first");
        assertThat(valueAcrossTenants("SELECT name FROM leads WHERE tenant_id = ?", tenantId))
            .isEqualTo("Maria Kellner");
        assertThat(valueAcrossTenants("SELECT email FROM leads WHERE tenant_id = ?", tenantId)).isNull();
        // The studio's "New lead" Notification, once.
        assertThat(countAcrossTenants("SELECT count(*) FROM outbox_jobs WHERE tenant_id = ? "
            + "AND idempotency_key LIKE 'LEAD_NOTIFICATION:%'", tenantId)).isEqualTo(1L);
    }

    @Test
    void aFollowUpWhileTheEnquiryIsOpenStoresNoSecondEnquiry() {
        deliver(dm("m_first", "Hallo! Habt ihr im Juni noch Termine frei?"));
        deliver(dm("m_second", "Und was kostet das?"));

        assertThat(countAcrossTenants("SELECT count(*) FROM leads WHERE tenant_id = ?", tenantId)).isEqualTo(1L);
        assertThat(countAcrossTenants(
            "SELECT count(*) FROM leads WHERE message LIKE '%kostet%'")).isZero();
    }

    @Test
    void aDeliveryWithAForgedSignatureIsRefused() {
        String payload = dm("m_forged", "Hallo!");
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("X-Hub-Signature-256", InstagramWebhookServiceTest.sign(payload, "not-the-secret"));

        ResponseEntity<String> response = rest.postForEntity(
            "/api/public/webhooks/instagram", new HttpEntity<>(payload, headers), String.class);

        assertThat(response.getStatusCode().is2xxSuccessful()).isFalse();
        assertThat(countAcrossTenants("SELECT count(*) FROM leads WHERE tenant_id = ?", tenantId)).isZero();
    }

    // ── fixtures ──────────────────────────────────────────────────────────────

    private ResponseEntity<String> deliver(String payload) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("X-Hub-Signature-256", InstagramWebhookServiceTest.sign(payload, SECRET));
        return rest.postForEntity("/api/public/webhooks/instagram", new HttpEntity<>(payload, headers), String.class);
    }

    private static String dm(String mid, String text) {
        return "{\"object\":\"instagram\",\"entry\":[{\"time\":1764842400,\"id\":\"" + ACCOUNT_ID + "\","
            + "\"messaging\":[{\"sender\":{\"id\":\"" + SENDER_ID + "\"},\"recipient\":{\"id\":\"" + ACCOUNT_ID
            + "\"},\"timestamp\":1764842400,\"message\":{\"mid\":\"" + mid + "\",\"text\":\"" + text + "\"}}]}]}";
    }

    private static HttpServer startMeta() {
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            server.createContext("/" + SENDER_ID, exchange -> {
                if (("Bearer " + TOKEN).equals(exchange.getRequestHeaders().getFirst("Authorization"))) {
                    respond(exchange, 200, "{\"name\":\"Maria Kellner\",\"username\":\"maria.k\",\"id\":\""
                        + SENDER_ID + "\"}");
                } else {
                    respond(exchange, 400, "{\"error\":{\"code\":190}}");
                }
            });
            server.start();
            return server;
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    private static void respond(HttpExchange exchange, int status, String json) throws IOException {
        byte[] body = json.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, body.length);
        exchange.getResponseBody().write(body);
        exchange.close();
    }
}
