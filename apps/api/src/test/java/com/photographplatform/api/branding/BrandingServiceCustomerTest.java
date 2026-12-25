package com.photographplatform.api.branding;

import com.photographplatform.api.auth.service.AvatarUrlResolver;
import com.photographplatform.api.branding.dto.BrandingResponse;
import com.photographplatform.api.branding.dto.CustomerBrandingResponse;
import com.photographplatform.api.branding.service.BrandingService;
import com.photographplatform.api.entitlement.domain.Capability;
import com.photographplatform.api.entitlement.domain.Entitlements;
import com.photographplatform.api.entitlement.service.EntitlementService;
import com.photographplatform.api.tenant.domain.Plan;
import com.photographplatform.api.tenant.domain.Tenant;
import com.photographplatform.api.tenant.repository.TenantRepository;
import com.photographplatform.api.tenant.service.PublicTenantResolver;
import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * The branding the pages a Customer sees are given: the logo only on a plan
 * that sells it, and only this studio's own logo object.
 */
class BrandingServiceCustomerTest {

    private final TenantRepository tenantRepository = mock(TenantRepository.class);
    private final EntitlementService entitlementService = mock(EntitlementService.class);
    private final AvatarUrlResolver urlResolver = mock(AvatarUrlResolver.class);
    private final PublicTenantResolver tenantResolver = mock(PublicTenantResolver.class);
    private final BrandingService service = new BrandingService(
        tenantRepository, entitlementService, urlResolver, tenantResolver);

    private static final UUID STUDIO_ID = UUID.fromString("7d0c8a4e-2b1f-4c3a-9e6d-5f4a3b2c1d0e");
    private static final String LOGO_KEY = "logos/" + STUDIO_ID + "/0b6f1c2d-3e4f-4a5b-8c7d-9e0f1a2b3c4d.png";

    private Tenant studio(String logoKey, Plan plan, Capability... capabilities) {
        Tenant tenant = new Tenant("anna-foto", "anna@example.test");
        ReflectionTestUtils.setField(tenant, "id", STUDIO_ID);
        tenant.setLogoKey(logoKey);
        tenant.setBrandColor("#112233");
        when(tenantRepository.findById(STUDIO_ID)).thenReturn(Optional.of(tenant));
        EnumSet<Capability> granted = EnumSet.noneOf(Capability.class);
        granted.addAll(List.of(capabilities));
        when(entitlementService.forTenant(tenant))
            .thenReturn(new Entitlements(plan, granted, 60, 1, 200, 0L));
        when(urlResolver.resolve(LOGO_KEY)).thenReturn("https://r2.test/logo.png?sig=1");
        return tenant;
    }

    @Test
    void studioPlanWithALogoShowsIt() {
        studio(LOGO_KEY, Plan.STUDIO, Capability.WHITE_LABEL_BRANDING);

        assertThat(service.forCustomers(STUDIO_ID))
            .isEqualTo(new BrandingResponse("https://r2.test/logo.png?sig=1", "#112233", true));
    }

    /** The same stored logo on Pro: the page looks as it did before the logo shipped. */
    @Test
    void planWithoutWhiteLabelShowsNoLogo() {
        studio(LOGO_KEY, Plan.PRO);

        assertThat(service.forCustomers(STUDIO_ID).logoUrl()).isNull();
        assertThat(service.forCustomers(STUDIO_ID).whiteLabel()).isFalse();
        verify(urlResolver, never()).resolve(any());
    }

    @Test
    void studioPlanWithoutALogoShowsNone() {
        studio(null, Plan.STUDIO, Capability.WHITE_LABEL_BRANDING);

        assertThat(service.forCustomers(STUDIO_ID).logoUrl()).isNull();
        assertThat(service.forCustomers(STUDIO_ID).whiteLabel()).isTrue();
    }

    @Test
    void keyThatIsNotThisStudiosLogoObjectIsNotSigned() {
        studio("galleries/" + STUDIO_ID + "/originals/a.jpg", Plan.STUDIO, Capability.WHITE_LABEL_BRANDING);

        assertThat(service.forCustomers(STUDIO_ID).logoUrl()).isNull();
        verify(urlResolver, never()).resolve(any());
    }

    /** The owner's settings screen still previews what they stored. */
    @Test
    void ownersReadKeepsTheStoredLogoAfterADowngrade() {
        studio(LOGO_KEY, Plan.PRO);

        assertThat(service.forTenant(STUDIO_ID).logoUrl()).isEqualTo("https://r2.test/logo.png?sig=1");
    }

    @Test
    void portalGetsTheStudioNameTheLogoIsLabelledWith() {
        Tenant tenant = studio(LOGO_KEY, Plan.STUDIO, Capability.WHITE_LABEL_BRANDING);
        when(tenantResolver.requirePhotographer("anna-foto"))
            .thenReturn(new PublicTenantResolver.PublicPhotographer(tenant, "Anna Foto", null));

        CustomerBrandingResponse response = service.forCustomerOf(STUDIO_ID);

        assertThat(response.studioName()).isEqualTo("Anna Foto");
        assertThat(response.branding().logoUrl()).isEqualTo("https://r2.test/logo.png?sig=1");
    }
}
