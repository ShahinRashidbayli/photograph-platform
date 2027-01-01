package com.photographplatform.api.inquiry;

import com.photographplatform.api.IntegrationTestBase;
import com.photographplatform.api.auth.domain.User;
import com.photographplatform.api.auth.repository.UserRepository;
import com.photographplatform.api.common.config.TenantContext;
import com.photographplatform.api.common.security.JwtService;
import com.photographplatform.api.tenant.domain.Tenant;
import com.photographplatform.api.tenant.repository.TenantRepository;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Sign-in asks for no name, so a Customer may send their first Enquiry without
 * one on their account. That Enquiry asks for it and the account keeps it.
 * Through the real HTTP path with a CUSTOMER token, as {@code
 * CustomerInquiryLanguageIT}.
 */
class CustomerInquiryNameIT extends IntegrationTestBase {

    private static final String CSRF_TOKEN = "customer-inquiry-name-csrf";

    @Autowired private TestRestTemplate rest;
    @Autowired private JwtService jwtService;
    @Autowired private TenantRepository tenantRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private PlatformTransactionManager txManager;

    private UUID tenantId;

    @BeforeEach
    void setup() {
        mockRedisNoLock();
        tenantId = new TransactionTemplate(txManager).execute(s -> tenantRepository.save(
            new Tenant("inquiry-name-" + UUID.randomUUID(),
                "owner-" + UUID.randomUUID() + "@example.test")).getId());
    }

    @Test
    void aNamelessCustomerIsAskedForTheirNameAndNothingIsStoredWithoutIt() {
        UUID customerId = customer(null);

        ResponseEntity<Map<String, Object>> resp = submitInquiry(customerId, null);

        assertThat(resp.getStatusCode()).isEqualTo(HttpStatus.UNPROCESSABLE_ENTITY);
        assertThat(resp.getBody()).containsEntry("code", "INVALID_REQUEST");
        assertThat(String.valueOf(resp.getBody().get("error"))).startsWith("fullName:");
        assertThat(countAcrossTenants("SELECT count(*) FROM inquiry_requests")).isZero();
    }

    @Test
    void theNameGivenWithTheFirstEnquiryStaysOnTheAccount() {
        UUID customerId = customer(null);

        ResponseEntity<Map<String, Object>> resp = submitInquiry(customerId, "  Maria Klein ");

        assertThat(resp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(resp.getBody()).containsEntry("customerName", "Maria Klein");
        assertThat(storedName(customerId)).isEqualTo("Maria Klein");
        // The next Enquiry need not ask again.
        assertThat(submitInquiry(customerId, null).getStatusCode()).isEqualTo(HttpStatus.CREATED);
    }

    @Test
    void aCustomerWithANameKeepsIt() {
        UUID customerId = customer("Emma Clarke");

        ResponseEntity<Map<String, Object>> resp = submitInquiry(customerId, "Someone Else");

        assertThat(resp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(storedName(customerId)).isEqualTo("Emma Clarke");
    }

    private UUID customer(String fullName) {
        TenantContext.setTenant(tenantId.toString());
        try {
            return new TransactionTemplate(txManager).execute(s -> {
                User customer = new User(tenantId, "c-" + UUID.randomUUID() + "@example.test",
                    "hash", fullName);
                customer.setRole("CUSTOMER");
                return userRepository.save(customer).getId();
            });
        } finally {
            TenantContext.clear();
        }
    }

    private ResponseEntity<Map<String, Object>> submitInquiry(UUID customerId, String fullName) {
        Map<String, Object> body = new HashMap<>();
        body.put("eventType", "PORTRAIT");
        body.put("budgetRange", "500_1000");
        body.put("proposedDate", LocalDate.now().plusDays(60).toString());
        body.put("fullName", fullName);

        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(jwtService.generateToken(customerId, tenantId, "CUSTOMER"));
        headers.add(HttpHeaders.COOKIE, "XSRF-TOKEN=" + CSRF_TOKEN);
        headers.add("X-XSRF-TOKEN", CSRF_TOKEN);
        return rest.exchange("/api/customer/inquiry-requests", HttpMethod.POST,
            new HttpEntity<>(body, headers), new ParameterizedTypeReference<>() { });
    }

    private String storedName(UUID customerId) {
        return valueAcrossTenants("SELECT full_name FROM users WHERE id = ?", customerId);
    }
}
