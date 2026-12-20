package com.photographplatform.api.tenant;

import com.photographplatform.api.audit.service.AuditService;
import com.photographplatform.api.common.config.TenantContext;
import com.photographplatform.api.tenant.domain.Tenant;
import com.photographplatform.api.tenant.dto.TenantLegalResponse;
import com.photographplatform.api.tenant.dto.UpdateTenantLegalRequest;
import com.photographplatform.api.tenant.repository.TenantRepository;
import com.photographplatform.api.tenant.service.TenantLegalService;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * Settings edits the stored values; the public pages publish the fallbacks
 * (#114). Mixing the two saved a fallback as a value, and the Impressum kept
 * naming the previous "Verantwortlich" after the legal name changed.
 */
class TenantLegalServiceTest {

    private static final UUID TENANT_ID = UUID.randomUUID();
    private static final UUID ACTOR_ID = UUID.randomUUID();

    private Tenant tenant;
    private TenantLegalService service;

    @BeforeEach
    void setUp() {
        tenant = new Tenant("anna-mueller", "anna@example.test");
        TenantRepository tenantRepository = mock(TenantRepository.class);
        when(tenantRepository.findById(TENANT_ID)).thenReturn(Optional.of(tenant));
        when(tenantRepository.save(any(Tenant.class))).thenAnswer(inv -> inv.getArgument(0));
        service = new TenantLegalService(tenantRepository, mock(AuditService.class));

        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(ACTOR_ID.toString(), null));
        TenantContext.setTenant(TENANT_ID.toString());
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        TenantContext.clear();
    }

    private static UpdateTenantLegalRequest details(String legalName, String legalEmail,
                                                    String responsible, String privacyContact) {
        return new UpdateTenantLegalRequest(legalName, "Hauptstraße 1", "10115", "Berlin",
            "Deutschland", legalEmail, "+49 30 1234567", null, null, responsible, privacyContact);
    }

    /** What the editor sends back: exactly what it loaded, with the given legal name/email. */
    private static UpdateTenantLegalRequest resave(TenantLegalResponse loaded, String legalName,
                                                   String legalEmail) {
        return details(legalName, legalEmail, loaded.legalResponsible(), loaded.privacyContactEmail());
    }

    @Test
    void settingsReceivesTheBlankFieldsAsBlankNotTheFallbacks() {
        TenantLegalResponse saved = service.updateOwn(
            details("Anna Müller", "anna@example.test", "  ", null), "127.0.0.1");

        assertThat(saved.legalResponsible()).isNull();
        assertThat(saved.privacyContactEmail()).isNull();
        assertThat(service.getOwn().legalResponsible()).isNull();
        assertThat(service.getOwn().privacyContactEmail()).isNull();
    }

    @Test
    void thePublicPageShowsTheFallbacksForBlankFields() {
        service.updateOwn(details("Anna Müller", "anna@example.test", null, null), "127.0.0.1");

        TenantLegalResponse published = service.forTenant(tenant);

        assertThat(published.legalResponsible()).isEqualTo("Anna Müller");
        assertThat(published.privacyContactEmail()).isEqualTo("anna@example.test");
    }

    @Test
    void verantwortlichFollowsALegalNameChangedAfterTheFirstSave() {
        TenantLegalResponse first = service.updateOwn(
            details("Anna Müller", "anna@example.test", null, null), "127.0.0.1");

        service.updateOwn(resave(first, "Anna Schmidt", "kontakt@schmidt.test"), "127.0.0.1");

        TenantLegalResponse published = service.forTenant(tenant);
        assertThat(published.legalResponsible()).isEqualTo("Anna Schmidt");
        assertThat(published.privacyContactEmail()).isEqualTo("kontakt@schmidt.test");
    }

    @Test
    void anExplicitResponsiblePersonAndContactStayAsTyped() {
        TenantLegalResponse first = service.updateOwn(
            details("Anna Müller", "anna@example.test", "Ben Weber", "datenschutz@example.test"),
            "127.0.0.1");

        service.updateOwn(resave(first, "Anna Schmidt", "kontakt@schmidt.test"), "127.0.0.1");

        TenantLegalResponse published = service.forTenant(tenant);
        assertThat(published.legalResponsible()).isEqualTo("Ben Weber");
        assertThat(published.privacyContactEmail()).isEqualTo("datenschutz@example.test");
    }
}
