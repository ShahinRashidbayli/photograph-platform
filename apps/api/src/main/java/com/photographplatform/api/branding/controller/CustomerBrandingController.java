package com.photographplatform.api.branding.controller;

import com.photographplatform.api.branding.dto.CustomerBrandingResponse;
import com.photographplatform.api.branding.service.BrandingService;
import com.photographplatform.api.common.security.SecurityUtils;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * The signed-in Customer's studio branding, for the portal's shell.
 *
 * <p>Under {@code /api/customer/**}, which {@code SecurityConfig} gates to
 * CUSTOMER; the studio is the caller's own tenant, so it takes no subdomain.
 * The staff read of the same data is {@code /api/settings/branding}.
 */
@RestController
@RequestMapping("/api/customer/branding")
public class CustomerBrandingController {

    private final BrandingService brandingService;

    public CustomerBrandingController(BrandingService brandingService) {
        this.brandingService = brandingService;
    }

    @GetMapping
    public ResponseEntity<CustomerBrandingResponse> get() {
        return ResponseEntity.ok(brandingService.forCustomerOf(SecurityUtils.requireCurrentTenantId()));
    }
}
