package com.photographplatform.api.auth.dto;

import java.util.UUID;

/**
 * Public response body for /api/auth/register and /api/auth/login.
 * Tokens are NEVER included here — they live only in httpOnly cookies
 * to keep them out of reach of XSS / JavaScript.
 */
public record AuthResponse(
    UUID id,
    String email,
    String fullName,
    String role,
    boolean emailVerified,
    /**
     * Whether an unverified address actually locks anything on this
     * deployment ({@code app.email.verification-enforced}). Without it the
     * dashboard told every unverified photographer that features stay locked,
     * on deployments where none were.
     */
    boolean emailVerificationEnforced,
    TenantInfo tenant,
    String avatarUrl,
    /** As {@link MeResponse#language()}. */
    String language
) {
    public record TenantInfo(String subdomain, String plan) {
    }
}
