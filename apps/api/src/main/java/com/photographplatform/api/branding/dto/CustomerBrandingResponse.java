package com.photographplatform.api.branding.dto;

/**
 * What heads the Customer portal: the studio's name and its branding.
 *
 * <p>The name rides along because the portal, unlike the public pages, has no
 * other response that carries it, and the logo needs it as its alt text.
 *
 * @param studioName the name the public portfolio prints for the studio
 * @param branding   as on the public pages; {@code logoUrl} is null unless the
 *                   studio's plan puts its logo on Customer pages
 */
public record CustomerBrandingResponse(
    String studioName,
    BrandingResponse branding
) {
}
