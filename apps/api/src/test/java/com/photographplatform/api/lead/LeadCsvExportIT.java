package com.photographplatform.api.lead;

import com.photographplatform.api.IntegrationTestBase;
import com.photographplatform.api.auth.dto.AuthResponse;
import com.photographplatform.api.auth.dto.LoginRequest;
import com.photographplatform.api.auth.dto.RegisterRequest;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.Map;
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
 * The export's {@code lang} parameter, end to end: the web app passes the
 * language on screen, and the file's labels follow it. {@code LeadCsvExporterTest}
 * covers the formatting; this pins the wiring from the request to it.
 */
class LeadCsvExportIT extends IntegrationTestBase {

    // Test-only credential — not a real secret. pragma: allowlist secret
    private static final String TEST_PASSWORD = "Password1234";
    private static final String SUBDOMAIN = "export-studio";
    private static final String EMAIL = "owner@export-studio.test";

    @Autowired
    private TestRestTemplate rest;

    private String token;

    @BeforeEach
    void setup() {
        mockRedisNoLock();
        rest.postForEntity("/api/auth/register",
            new RegisterRequest("Owner", EMAIL, TEST_PASSWORD, SUBDOMAIN, "PHOTOGRAPHER", "STARTER", null),
            AuthResponse.class);
        ResponseEntity<AuthResponse> login = rest.postForEntity("/api/auth/login",
            new LoginRequest(EMAIL, TEST_PASSWORD), AuthResponse.class);
        token = extractCookie(login, "access_token");
        assertThat(token).isNotBlank();

        ResponseEntity<String> created = rest.postForEntity("/api/public/leads/" + SUBDOMAIN,
            Map.of("name", "Jürgen Weber", "email", "juergen@example.test",
                "eventDate", LocalDate.now().plusDays(90).toString(),
                "eventType", "WEDDING", "budgetRange", "OVER_1000"),
            String.class);
        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    }

    @Test
    void withoutALanguageTheFileIsGerman() {
        ResponseEntity<byte[]> resp = export("");

        assertThat(resp.getStatusCode()).isEqualTo(HttpStatus.OK);
        String csv = new String(resp.getBody(), StandardCharsets.UTF_8);
        assertThat(csv).startsWith("﻿ID;Name;E-Mail;");
        assertThat(csv).contains("Jürgen Weber;", ";Hochzeit;");
    }

    @Test
    void inEnglishTheLabelsAreEnglish() {
        ResponseEntity<byte[]> resp = export("?lang=en");

        assertThat(resp.getStatusCode()).isEqualTo(HttpStatus.OK);
        String csv = new String(resp.getBody(), StandardCharsets.UTF_8);
        assertThat(csv).startsWith("﻿ID;Name;Email;Phone;Event date;");
        assertThat(csv).contains(";Wedding;");
    }

    @Test
    void anUnknownLanguageIsRefused() {
        assertThat(export("?lang=fr").getStatusCode()).isEqualTo(HttpStatus.UNPROCESSABLE_ENTITY);
    }

    private ResponseEntity<byte[]> export(String query) {
        HttpHeaders h = new HttpHeaders();
        h.setBearerAuth(token);
        return rest.exchange("/api/leads/export.csv" + query, HttpMethod.GET, new HttpEntity<>(h), byte[].class);
    }
}
