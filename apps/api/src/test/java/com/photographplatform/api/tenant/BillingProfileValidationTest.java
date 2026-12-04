package com.photographplatform.api.tenant;

import com.photographplatform.api.audit.service.AuditService;
import com.photographplatform.api.common.config.TenantContext;
import com.photographplatform.api.tenant.domain.TaxMode;
import com.photographplatform.api.tenant.domain.Tenant;
import com.photographplatform.api.tenant.dto.BillingProfileRequest;
import com.photographplatform.api.tenant.dto.BillingProfileResponse;
import com.photographplatform.api.tenant.repository.TenantRepository;
import com.photographplatform.api.tenant.service.TenantSettingsService;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * The formats the billing profile accepts.
 *
 * <p>Found in QA: PLZ "ABCDE" and USt-IdNr. "hello" were saved, the profile
 * reported itself complete, and both were printed on the studio's invoices.
 */
class BillingProfileValidationTest {

    private static final UUID TENANT_ID = UUID.randomUUID();
    private static final UUID ACTOR_ID = UUID.randomUUID();

    private final TenantRepository tenantRepository = mock(TenantRepository.class);
    private final AuditService auditService = mock(AuditService.class);
    private final TenantSettingsService service = new TenantSettingsService(tenantRepository, auditService);
    private final Tenant tenant = new Tenant("lichtblick", "anna@example.test");

    @BeforeEach
    void setUp() {
        TenantContext.setTenant(TENANT_ID.toString());
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(ACTOR_ID.toString(), null));
        when(tenantRepository.require(TENANT_ID)).thenReturn(tenant);
        when(tenantRepository.save(any(Tenant.class))).thenAnswer(i -> i.getArgument(0));
    }

    @AfterEach
    void tearDown() {
        TenantContext.clear();
        SecurityContextHolder.clearContext();
    }

    private static BillingProfileRequest profile(String country, String postalCode, String taxId, String vatId) {
        return new BillingProfileRequest("Anna Fotografie", "Musterstraße 1", null,
            postalCode, "Berlin", country, taxId, vatId, TaxMode.REGELBESTEUERUNG);
    }

    private void assertRejected(BillingProfileRequest request, String messagePart) {
        assertThatThrownBy(() -> service.updateBillingProfile(request, null))
            .isInstanceOf(IllegalArgumentException.class)
            .hasMessageContaining(messagePart);
        verify(tenantRepository, never()).save(any());
    }

    @Test
    void aValidGermanProfileIsSavedAndComplete() {
        BillingProfileResponse saved =
            service.updateBillingProfile(profile("de", "10115", "21/815/08150", "de 123 456 789"), null);

        assertThat(saved.complete()).isTrue();
        assertThat(saved.country()).isEqualTo("DE");
        // Stored the way it is printed: upper case, no reading spaces.
        assertThat(saved.vatId()).isEqualTo("DE123456789");
    }

    @ParameterizedTest
    @ValueSource(strings = {"ABCDE", "1011", "101155", "10 115"})
    void aGermanPostalCodeHasFiveDigits(String postalCode) {
        assertRejected(profile("DE", postalCode, "21/815/08150", null), "PLZ");
    }

    @Test
    void aForeignPostalCodeMayCarryLetters() {
        BillingProfileResponse saved =
            service.updateBillingProfile(profile("NL", "1012 AB", null, "NL123456789B01"), null);

        assertThat(saved.postalCode()).isEqualTo("1012 AB");
    }

    @Test
    void aPostalCodeOfPunctuationIsRejectedEverywhere() {
        assertRejected(profile("AT", "!!!", "21/815/08150", null), "postal code");
    }

    @ParameterizedTest
    @ValueSource(strings = {"hello", "DE12345678", "DE1234567890", "DEABCDEFGHI", "123456789"})
    void aVatIdThatCannotBeOneIsRejected(String vatId) {
        assertRejected(profile("DE", "10115", null, vatId), "USt-IdNr.");
    }

    @ParameterizedTest
    @ValueSource(strings = {"hello", "12/34", "21/815/08150/12345", "21-815-08150"})
    void aSteuernummerThatCannotBeOneIsRejected(String taxId) {
        assertRejected(profile("DE", "10115", taxId, null), "Steuernummer");
    }

    @ParameterizedTest
    @ValueSource(strings = {"21/815/08150", "2181508150", "2181508150123", "181 815 08155"})
    void theSteuernummerFormsTheTaxOfficePrintsAreAccepted(String taxId) {
        assertThat(service.updateBillingProfile(profile("DE", "10115", taxId, null), null).complete())
            .isTrue();
    }
}
