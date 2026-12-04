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
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * The Enquiry source through the real public HTTP path into {@code leads.source},
 * and the CHECK constraint (V43) that keeps that column inside the closed set
 * even for a row written by SQL.
 */
class EnquirySourceIT extends IntegrationTestBase {

    // Test-only credential — not a real secret. pragma: allowlist secret
    private static final String TEST_PASSWORD = "Password1234";
    private static final String SUBDOMAIN = "source-studio";

    @Autowired
    private TestRestTemplate rest;

    @BeforeEach
    void setup() {
        mockRedisNoLock();
        ResponseEntity<AuthResponse> registered = rest.postForEntity("/api/auth/register",
            new RegisterRequest("Owner", "owner@source-studio.test", TEST_PASSWORD, SUBDOMAIN,
                "PHOTOGRAPHER", "STARTER", null),
            AuthResponse.class);
        assertThat(registered.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    }

    @Test
    void anEnquiryFromTheBioLinkIsStoredAsInstagramBio() {
        ResponseEntity<Map<String, Object>> resp = submitLead("ig");

        assertThat(resp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(resp.getBody()).containsEntry("source", "INSTAGRAM_BIO");
        assertThat(storedSource(resp)).isEqualTo("INSTAGRAM_BIO");
    }

    @Test
    void anUnknownRefIsAcceptedAndStoredAsForm() {
        ResponseEntity<Map<String, Object>> resp = submitLead("<script>");

        assertThat(resp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(storedSource(resp)).isEqualTo("FORM");
    }

    @Test
    void theDatabaseRejectsASourceOutsideTheSet() {
        ResponseEntity<Map<String, Object>> resp = submitLead(null);
        Object id = resp.getBody().get("id");

        assertThatThrownBy(() -> executeAcrossTenants(
                "UPDATE leads SET source = 'TIKTOK' WHERE id = ?::uuid", id))
            .hasStackTraceContaining("leads_source_check");
        assertThat(storedSource(resp)).isEqualTo("FORM");
    }

    @Test
    void theDatabaseRejectsAMissingSource() {
        ResponseEntity<Map<String, Object>> resp = submitLead(null);

        assertThatThrownBy(() -> executeAcrossTenants(
                "UPDATE leads SET source = NULL WHERE id = ?::uuid", resp.getBody().get("id")))
            .hasStackTraceContaining("column \"source\"")
            .hasStackTraceContaining("not-null");
    }

    private ResponseEntity<Map<String, Object>> submitLead(String ref) {
        Map<String, Object> body = new HashMap<>();
        body.put("name", "Emma Clarke");
        body.put("email", "emma@example.test");
        body.put("eventDate", LocalDate.now().plusDays(90).toString());
        body.put("eventType", "WEDDING");
        body.put("budgetRange", "1000_2000");
        body.put("ref", ref);
        return rest.exchange("/api/public/leads/" + SUBDOMAIN, HttpMethod.POST,
            new HttpEntity<>(body), new ParameterizedTypeReference<>() { });
    }

    private String storedSource(ResponseEntity<Map<String, Object>> created) {
        return valueAcrossTenants("SELECT source FROM leads WHERE id = ?::uuid",
            created.getBody().get("id"));
    }
}
