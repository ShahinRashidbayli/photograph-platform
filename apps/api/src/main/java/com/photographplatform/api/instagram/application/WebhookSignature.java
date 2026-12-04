package com.photographplatform.api.instagram.application;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

/**
 * Meta's proof that a webhook delivery is genuine: {@code X-Hub-Signature-256:
 * sha256=<hex>}, an HMAC-SHA256 of the raw body keyed with the app secret.
 * This is the endpoint's only authentication, as {@code Webhook.constructEvent}
 * is for Stripe's.
 */
final class WebhookSignature {

    private static final String PREFIX = "sha256=";

    private WebhookSignature() {
    }

    static boolean matches(String payload, String header, String appSecret) {
        if (payload == null || header == null || !header.startsWith(PREFIX)) {
            return false;
        }
        byte[] given;
        try {
            given = HexFormat.of().parseHex(header.substring(PREFIX.length()));
        } catch (IllegalArgumentException notHex) {
            return false;
        }
        return MessageDigest.isEqual(HmacSha256.sign(payload, appSecret), given);
    }

    static boolean constantTimeEquals(String expected, String given) {
        return given != null && MessageDigest.isEqual(
            expected.getBytes(StandardCharsets.UTF_8), given.getBytes(StandardCharsets.UTF_8));
    }
}
