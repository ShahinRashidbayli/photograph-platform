package com.photographplatform.api.instagram;

import com.photographplatform.api.IntegrationTestBase;
import com.photographplatform.api.common.outbox.OutboxWorker;
import com.photographplatform.api.instagram.application.AutomatedReplyService;
import com.photographplatform.api.tenant.domain.Plan;
import com.photographplatform.api.tenant.domain.Tenant;
import com.photographplatform.api.tenant.repository.TenantRepository;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The Automated reply's outbox job, end to end against a real Postgres: a DM
 * delivered through the webhook becomes an Enquiry and queues the reply in the
 * same transaction; draining the {@code instagram} queue sends it to a
 * stand-in for Meta's Send API and removes the row.
 */
class AutomatedReplyIT extends IntegrationTestBase {

    private static final String SECRET = "test-secret";
    private static final String ACCOUNT_ID = "17841400000003";
    private static final String SENDER_ID = "6677889900";
    private static final String TOKEN = "studio-token";
    private static final List<String> SENT = new CopyOnWriteArrayList<>();
    /** The status Meta's Send API answers with; 200 unless a test says otherwise. */
    private static final AtomicInteger SEND_STATUS = new AtomicInteger(200);
    private static final HttpServer META = startMeta();

    @DynamicPropertySource
    static void metaProperties(DynamicPropertyRegistry registry) {
        registry.add("app.instagram.app-id", () -> "test-app");
        registry.add("app.instagram.app-secret", () -> SECRET);
        registry.add("app.instagram.graph-url", () -> "http://127.0.0.1:" + META.getAddress().getPort());
        registry.add("app.web.base-url", () -> "https://fotolio.example");
    }

    @AfterAll
    static void stopMeta() {
        META.stop(0);
    }

    @Autowired private TestRestTemplate rest;
    @Autowired private TenantRepository tenantRepository;
    @Autowired private OutboxWorker outboxWorker;

    private UUID tenantId;

    @BeforeEach
    void connectedStudio() {
        SENT.clear();
        SEND_STATUS.set(200);
        // The account id is unique across studios (V44): the previous test's goes first.
        executeAcrossTenants("DELETE FROM instagram_connections WHERE instagram_account_id = ?", ACCOUNT_ID);
        executeAcrossTenants("DELETE FROM outbox_jobs WHERE queue = ?", AutomatedReplyService.QUEUE);
        Tenant tenant = new Tenant("ig-reply-" + UUID.randomUUID().toString().substring(0, 8),
            "owner@ig-reply.example");
        tenant.setPlan(Plan.PRO);
        tenant.setBusinessName("Anna Fotografie");
        tenant.setLegalName("Anna Beispiel");
        Tenant saved = tenantRepository.save(tenant);
        tenantId = saved.getId();
        executeAcrossTenants("INSERT INTO instagram_connections (tenant_id, instagram_account_id, access_token) "
            + "VALUES (?, ?, ?)", tenantId, ACCOUNT_ID, TOKEN);
    }

    @Test
    void theReplyIsQueuedWithTheEnquiryAndSentByTheOutbox() {
        assertThat(deliver(dm("m_first", "Hallo! Habt ihr im Juni noch Termine frei?", Instant.now()))
            .getStatusCode()).isEqualTo(HttpStatus.OK);

        // Queued, not sent: nothing reaches Meta inside the webhook's transaction.
        assertThat(SENT).isEmpty();
        assertThat(queuedReplies()).isEqualTo(1L);
        assertThat(valueAcrossTenants(
            "SELECT ig_automated_reply_at IS NOT NULL FROM leads WHERE tenant_id = ?", tenantId)).isEqualTo("t");
        // Ids and the language only: no rendered text, no studio name in the row.
        assertThat(valueAcrossTenants("SELECT payload::text FROM outbox_jobs WHERE tenant_id = ? AND queue = ?",
            tenantId, AutomatedReplyService.QUEUE)).doesNotContain("Anna").contains(SENDER_ID);

        outboxWorker.drain(AutomatedReplyService.QUEUE);

        assertThat(SENT).hasSize(1);
        String sent = SENT.get(0);
        assertThat(sent).contains("\"recipient\":{\"id\":\"" + SENDER_ID + "\"}");
        assertThat(sent).contains("Automatische Antwort von Anna Fotografie");
        assertThat(sent).contains("Datenschutz: Anna Beispiel verarbeitet");
        assertThat(sent).contains("/r/" + subdomain() + "?ref=ig");
        assertThat(sent).contains("/p/" + subdomain() + "/datenschutz");
        assertThat(queuedReplies()).isZero();
    }

    @Test
    void anEnglishDmIsAnsweredInEnglish() {
        deliver(dm("m_en", "Hi! Do you have availability for a wedding in June?", Instant.now()));

        outboxWorker.drain(AutomatedReplyService.QUEUE);

        assertThat(SENT).hasSize(1);
        assertThat(SENT.get(0)).contains("Automated reply from Anna Fotografie").contains("Privacy: Anna Beispiel");
        assertThat(valueAcrossTenants("SELECT language FROM leads WHERE tenant_id = ?", tenantId)).isEqualTo("en");
    }

    @Test
    void aNewEnquiryInAConversationThatHadItsReplyGetsNoSecond() {
        deliver(dm("m_first", "Hallo! Habt ihr im Juni noch Termine frei?", Instant.now()));
        outboxWorker.drain(AutomatedReplyService.QUEUE);
        // The studio closes the first Enquiry; the Customer writes again later.
        executeAcrossTenants("UPDATE leads SET status = 'REJECTED' WHERE tenant_id = ?", tenantId);

        deliver(dm("m_second", "Hallo nochmal, jetzt für ein Familienshooting", Instant.now()));

        assertThat(countAcrossTenants("SELECT count(*) FROM leads WHERE tenant_id = ?", tenantId)).isEqualTo(2L);
        assertThat(queuedReplies()).isZero();
        outboxWorker.drain(AutomatedReplyService.QUEUE);
        assertThat(SENT).hasSize(1);
    }

    @Test
    void aReplyStillQueuedForTheConversationKeepsOutASecondOneThatMissedTheMark() {
        deliver(dm("m_first", "Hallo! Habt ihr im Juni noch Termine frei?", Instant.now()));
        // Two DMs handled at once: the second transaction cannot see the first's
        // mark on its lead yet. Stood in for by clearing the mark (and closing
        // the Enquiry, so the second DM becomes one of its own).
        executeAcrossTenants("UPDATE leads SET ig_automated_reply_at = NULL, status = 'REJECTED' "
            + "WHERE tenant_id = ?", tenantId);

        deliver(dm("m_second", "Hallo nochmal, jetzt für ein Familienshooting", Instant.now()));

        assertThat(countAcrossTenants("SELECT count(*) FROM leads WHERE tenant_id = ?", tenantId)).isEqualTo(2L);
        assertThat(queuedReplies()).isEqualTo(1L);
        outboxWorker.drain(AutomatedReplyService.QUEUE);
        assertThat(SENT).hasSize(1);
    }

    @Test
    void aStudioThatSwitchedItOffGetsNoReplyQueued() {
        executeAcrossTenants("UPDATE tenants SET instagram_automated_reply_enabled = FALSE WHERE id = ?", tenantId);

        deliver(dm("m_first", "Hallo!", Instant.now()));

        assertThat(countAcrossTenants("SELECT count(*) FROM leads WHERE tenant_id = ?", tenantId)).isEqualTo(1L);
        assertThat(queuedReplies()).isZero();
    }

    @Test
    void aDmDeliveredAfterTheWindowClosedBecomesAnEnquiryWithoutAReply() {
        deliver(dm("m_late", "Hallo!", Instant.now().minus(Duration.ofHours(25))));

        assertThat(countAcrossTenants("SELECT count(*) FROM leads WHERE tenant_id = ?", tenantId)).isEqualTo(1L);
        assertThat(queuedReplies()).isZero();
    }

    @Test
    void metaFailingLeavesTheJobForARetry() {
        SEND_STATUS.set(503);
        deliver(dm("m_first", "Hallo!", Instant.now()));

        outboxWorker.drain(AutomatedReplyService.QUEUE);

        assertThat(valueAcrossTenants("SELECT status FROM outbox_jobs WHERE tenant_id = ? AND queue = ?",
            tenantId, AutomatedReplyService.QUEUE)).isEqualTo("PENDING");
        assertThat(valueAcrossTenants("SELECT last_error FROM outbox_jobs WHERE tenant_id = ? AND queue = ?",
            tenantId, AutomatedReplyService.QUEUE)).isEqualTo("MetaUnavailableException");
    }

    // ── fixtures ──────────────────────────────────────────────────────────────

    private long queuedReplies() {
        return countAcrossTenants("SELECT count(*) FROM outbox_jobs WHERE tenant_id = ? AND kind = ?",
            tenantId, AutomatedReplyService.KIND);
    }

    private String subdomain() {
        return valueAcrossTenants("SELECT subdomain FROM tenants WHERE id = ?", tenantId);
    }

    private org.springframework.http.ResponseEntity<String> deliver(String payload) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("X-Hub-Signature-256", InstagramWebhookServiceTest.sign(payload, SECRET));
        return rest.postForEntity("/api/public/webhooks/instagram", new HttpEntity<>(payload, headers), String.class);
    }

    private static String dm(String mid, String text, Instant sentAt) {
        return "{\"object\":\"instagram\",\"entry\":[{\"time\":" + sentAt.getEpochSecond() + ",\"id\":\""
            + ACCOUNT_ID + "\",\"messaging\":[{\"sender\":{\"id\":\"" + SENDER_ID + "\"},\"recipient\":{\"id\":\""
            + ACCOUNT_ID + "\"},\"timestamp\":" + sentAt.toEpochMilli() + ",\"message\":{\"mid\":\"" + mid
            + "\",\"text\":\"" + text + "\"}}]}]}";
    }

    private static HttpServer startMeta() {
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            server.createContext("/" + SENDER_ID, exchange -> respond(exchange, 200,
                "{\"name\":\"Maria Kellner\",\"username\":\"maria.k\",\"id\":\"" + SENDER_ID + "\"}"));
            server.createContext("/me/messages", exchange -> {
                if (!("Bearer " + TOKEN).equals(exchange.getRequestHeaders().getFirst("Authorization"))) {
                    respond(exchange, 400, "{\"error\":{\"code\":190}}");
                    return;
                }
                if (SEND_STATUS.get() != 200) {
                    respond(exchange, SEND_STATUS.get(), "{\"error\":{\"code\":2}}");
                    return;
                }
                SENT.add(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
                respond(exchange, 200, "{\"recipient_id\":\"" + SENDER_ID + "\",\"message_id\":\"m_reply\"}");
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
