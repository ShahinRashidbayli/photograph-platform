package com.photographplatform.api.instagram.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * What Meta appended to the redirect back to Fotolio, passed on by the web
 * app's callback page.
 */
public record InstagramCallbackRequest(
    @NotBlank @Size(max = 2048) String code,
    @NotBlank @Size(max = 512) String state
) {
}
