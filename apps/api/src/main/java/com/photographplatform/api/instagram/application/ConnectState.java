package com.photographplatform.api.instagram.application;

import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/**
 * The {@code state} carried through Meta's sign-in and back.
 *
 * <p>It ties the code Meta returns to the studio member who started the
 * sign-in. Without it, anyone could send a signed-in photographer a callback
 * link carrying a code for <em>their own</em> Instagram account, and the
 * photographer's studio would then receive that stranger's DMs. Signed rather
 * than stored, so the API stays stateless: an HMAC over studio, user and
 * expiry, with Fotolio's Meta app secret as the key.
 */
final class ConnectState {

    private static final String ALGORITHM = "HmacSHA256";
    private static final Base64.Encoder ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder DECODER = Base64.getUrlDecoder();

    private ConnectState() {
    }

    static String issue(UUID tenantId, UUID userId, Instant expiresAt, String secret) {
        String payload = tenantId + ":" + userId + ":" + expiresAt.getEpochSecond();
        return ENCODER.encodeToString(payload.getBytes(StandardCharsets.UTF_8))
            + "." + ENCODER.encodeToString(sign(payload, secret));
    }

    /** True only for a state this deployment issued, to this user of this studio, not yet expired. */
    static boolean isValid(String state, UUID tenantId, UUID userId, Instant now, String secret) {
        if (state == null) {
            return false;
        }
        int dot = state.indexOf('.');
        if (dot <= 0) {
            return false;
        }
        String payload;
        byte[] signature;
        try {
            payload = new String(DECODER.decode(state.substring(0, dot)), StandardCharsets.UTF_8);
            signature = DECODER.decode(state.substring(dot + 1));
        } catch (IllegalArgumentException notBase64) {
            return false;
        }
        if (!MessageDigest.isEqual(sign(payload, secret), signature)) {
            return false;
        }
        String[] parts = payload.split(":");
        if (parts.length != 3 || !parts[0].equals(tenantId.toString()) || !parts[1].equals(userId.toString())) {
            return false;
        }
        try {
            return now.isBefore(Instant.ofEpochSecond(Long.parseLong(parts[2])));
        } catch (NumberFormatException malformed) {
            return false;
        }
    }

    private static byte[] sign(String payload, String secret) {
        try {
            Mac mac = Mac.getInstance(ALGORITHM);
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), ALGORITHM));
            return mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException | InvalidKeyException ex) {
            throw new IllegalStateException("HmacSHA256 is always available", ex);
        }
    }
}
