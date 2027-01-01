package com.photographplatform.api.lead;

import com.photographplatform.api.IntegrationTestBase;
import com.photographplatform.api.auth.dto.AuthResponse;
import com.photographplatform.api.auth.dto.RegisterRequest;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * What the public request form may submit. A request for a day already gone,
 * or an occasion and budget outside the lead vocabulary, used to be stored
 * (201) and shown in the inbox as the raw value — "FOO · lots".
 */
class PublicLeadValidationIT extends IntegrationTestBase {

    // Test-only credential — not a real secret. pragma: allowlist secret
    private static final String TEST_PASSWORD = "Password1234";
    private static final String SUBDOMAIN = "validation-studio";

    @Autowired
    private TestRestTemplate rest;

    @BeforeEach
    void setup() {
        mockRedisNoLock();
        ResponseEntity<AuthResponse> registered = rest.postForEntity("/api/auth/register",
            new RegisterRequest("Owner", "owner@validation-studio.test", TEST_PASSWORD, SUBDOMAIN,
                "PHOTOGRAPHER", "STARTER", null),
            AuthResponse.class);
        assertThat(registered.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    }

    @Test
    void aDateInThePastIsRefusedAndStoresNothing() {
        Map<String, Object> body = validLead();
        body.put("eventDate", LocalDate.now().minusDays(30).toString());

        assertRefused(submit(body), "eventDate");
    }

    @Test
    void aDateAheadIsAccepted() {
        Map<String, Object> body = validLead();
        body.put("eventDate", LocalDate.now().plusDays(1).toString());

        assertThat(submit(body).getStatusCode()).isEqualTo(HttpStatus.CREATED);
    }

    @Test
    void anEventTypeOutsideTheVocabularyIsRefused() {
        Map<String, Object> body = validLead();
        body.put("eventType", "FOO");

        assertRefused(submit(body), "eventType");
    }

    @Test
    void aBudgetRangeOutsideTheVocabularyIsRefused() {
        Map<String, Object> body = validLead();
        body.put("budgetRange", "lots");

        assertRefused(submit(body), "budgetRange");
    }

    @Test
    void aNameLongerThanALeadCanBeSavedWithIsRefused() {
        Map<String, Object> body = validLead();
        body.put("name", "x".repeat(201));

        assertRefused(submit(body), "name");
    }

    private void assertRefused(ResponseEntity<Map<String, Object>> resp, String field) {
        assertThat(resp.getStatusCode()).isEqualTo(HttpStatus.UNPROCESSABLE_ENTITY);
        assertThat(resp.getBody()).containsEntry("code", "VALIDATION_FAILED");
        assertThat(String.valueOf(resp.getBody().get("error"))).startsWith(field + ":");
        assertThat(countAcrossTenants("SELECT count(*) FROM leads")).isZero();
    }

    private static Map<String, Object> validLead() {
        Map<String, Object> body = new HashMap<>();
        body.put("name", "Emma Clarke");
        body.put("email", "emma@example.test");
        body.put("eventDate", LocalDate.now().plusDays(90).toString());
        body.put("eventType", "OTHER");
        body.put("budgetRange", "OVER_1000");
        return body;
    }

    private ResponseEntity<Map<String, Object>> submit(Map<String, Object> body) {
        return rest.exchange("/api/public/leads/" + SUBDOMAIN, HttpMethod.POST,
            new HttpEntity<>(body), new ParameterizedTypeReference<>() { });
    }
}
