package com.photographplatform.api.branding.service;

import com.photographplatform.api.auth.service.AvatarUrlResolver;
import com.photographplatform.api.branding.dto.BrandingResponse;
import com.photographplatform.api.branding.dto.CustomerBrandingResponse;
import com.photographplatform.api.branding.dto.UpdateBrandingRequest;
import com.photographplatform.api.common.exception.NotFoundException;
import com.photographplatform.api.entitlement.domain.Capability;
import com.photographplatform.api.entitlement.service.EntitlementService;
import com.photographplatform.api.tenant.domain.Tenant;
import com.photographplatform.api.tenant.repository.TenantRepository;
import com.photographplatform.api.tenant.service.PublicTenantResolver;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The studio's own logo and colour on the pages its clients see.
 *
 * <p>Studio's {@code WHITE_LABEL_BRANDING} capability — the last row of the
 * pricing table that was sold and not built.
 *
 * <h2>What the capability gates, and what it does not</h2>
 * Setting a logo and a colour is gated: it is the feature being paid for.
 * <em>Reading</em> them is not, and cannot be — a client opening a gallery is
 * anonymous, has no plan of their own, and the studio's plan is not something
 * to disclose on a public page.
 *
 * <p>So the owner's read ({@link #forTenant}) answers with whatever the tenant
 * has stored plus a {@code whiteLabel} flag saying whether the platform's name
 * comes off.
 *
 * <p>What a Customer sees ({@link #forCustomers}, {@link #logoUrlForSubdomain})
 * carries the logo only while the plan has the capability: the logo on client
 * pages is what Studio sells, so a studio that downgrades gets its pages and
 * the "Powered by" line back as they were. The decision is made here, not by
 * the web, so the four Customer surfaces and the Customer messages cannot
 * disagree about it.
 */
@Service
public class BrandingService {

    private final TenantRepository tenantRepository;
    private final EntitlementService entitlementService;
    private final AvatarUrlResolver urlResolver;
    private final PublicTenantResolver publicTenantResolver;

    public BrandingService(
        TenantRepository tenantRepository,
        EntitlementService entitlementService,
        AvatarUrlResolver urlResolver,
        PublicTenantResolver publicTenantResolver
    ) {
        this.tenantRepository = tenantRepository;
        this.entitlementService = entitlementService;
        this.urlResolver = urlResolver;
        this.publicTenantResolver = publicTenantResolver;
    }

    /** The stored logo and colour, for the owner's settings screen. */
    @Transactional(readOnly = true)
    public BrandingResponse forTenant(UUID tenantId) {
        Tenant tenant = tenantRepository.findById(tenantId)
            .orElseThrow(() -> new NotFoundException("Studio not found"));
        return toResponse(tenant);
    }

    /**
     * What the pages a Customer sees should wear: the public portfolio, the
     * request form, the gallery and the Customer portal.
     *
     * <p>{@code logoUrl} is null unless the plan has {@code WHITE_LABEL_BRANDING}
     * and the stored key is a logo object this studio's presign could have
     * minted: the same rule as {@link #logoUrlForSubdomain}, so a page never
     * shows a logo that the Customer's emails would not.
     */
    @Transactional(readOnly = true)
    public BrandingResponse forCustomers(UUID tenantId) {
        return customerBranding(tenantRepository.findById(tenantId)
            .orElseThrow(() -> new NotFoundException("Studio not found")));
    }

    /**
     * The signed-in Customer's studio, for the portal's heading: the name the
     * public pages print and {@link #forCustomers}.
     */
    @Transactional(readOnly = true)
    public CustomerBrandingResponse forCustomerOf(UUID tenantId) {
        Tenant tenant = tenantRepository.findById(tenantId)
            .orElseThrow(() -> new NotFoundException("Studio not found"));
        String studioName = publicTenantResolver.requirePhotographer(tenant.getSubdomain()).displayName();
        return new CustomerBrandingResponse(studioName, customerBranding(tenant));
    }

    /**
     * A freshly signed URL for the studio's logo, for a link that has to
     * outlive any one signature.
     *
     * <p>Customer messages are opened days after they are sent, and a signed
     * URL dies after {@code app.r2.presigned-expiry-minutes}. The email points
     * at the stable public route instead, which lands here on every open.
     *
     * <p>Unlike {@link #forTenant}, this read <em>is</em> gated: the only
     * caller is the white-label email layout, and a logo outside that plan
     * has no reason to be served from a URL anyone can enumerate by
     * subdomain. A missing logo and a missing capability answer the same
     * 404, so the route says nothing about a studio's plan.
     *
     * <p>Only a key the logo presign endpoint could have minted for this
     * studio is signed. {@code logoKey} is stored as the owner sent it, and
     * the resolver passes absolute URLs through: without this check the
     * route was an open redirect on the platform's own domain, and would
     * sign any object in the bucket, another studio's gallery originals
     * included, for anyone who asked.
     *
     * @throws NotFoundException when there is no logo this route may serve
     */
    @Transactional(readOnly = true)
    public String logoUrlForSubdomain(String subdomain) {
        Tenant tenant = publicTenantResolver.requireBySubdomain(subdomain);
        String url = customerLogoUrl(tenant, isWhiteLabel(tenant));
        if (url == null) {
            throw new NotFoundException("Logo not found");
        }
        return url;
    }

    /**
     * Updates the logo and colour.
     *
     * @throws com.photographplatform.api.common.exception.PlanUpgradeRequiredException
     *         when the plan does not include white-label branding
     */
    @Transactional
    public BrandingResponse update(UUID tenantId, UpdateBrandingRequest request) {
        Tenant tenant = tenantRepository.findById(tenantId)
            .orElseThrow(() -> new NotFoundException("Studio not found"));
        entitlementService.requireCapability(tenant, Capability.WHITE_LABEL_BRANDING);
        entitlementService.requireWritable(tenant);

        // Absent leaves the field alone; empty clears it. Treating absent as
        // "clear" meant saving a colour deleted the logo, because the two are
        // saved by different controls — see UpdateBrandingRequest.
        if (request.logoKey() != null) {
            tenant.setLogoKey(blankToNull(request.logoKey()));
        }
        if (request.brandColor() != null) {
            tenant.setBrandColor(blankToNull(request.brandColor()));
        }
        tenantRepository.save(tenant);
        return toResponse(tenant);
    }

    private BrandingResponse customerBranding(Tenant tenant) {
        boolean whiteLabel = isWhiteLabel(tenant);
        return new BrandingResponse(customerLogoUrl(tenant, whiteLabel), tenant.getBrandColor(), whiteLabel);
    }

    private boolean isWhiteLabel(Tenant tenant) {
        return entitlementService.forTenant(tenant).has(Capability.WHITE_LABEL_BRANDING);
    }

    /** The one rule for a logo in front of a Customer; null when there is none to show. */
    private String customerLogoUrl(Tenant tenant, boolean whiteLabel) {
        return whiteLabel && tenant.hasOwnLogoObject() ? urlResolver.resolve(tenant.getLogoKey()) : null;
    }

    private BrandingResponse toResponse(Tenant tenant) {
        return new BrandingResponse(
            // Re-signed on every read, never stored: these URLs expire.
            urlResolver.resolve(tenant.getLogoKey()),
            tenant.getBrandColor(),
            isWhiteLabel(tenant));
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }
}
