package com.photographplatform.api.instagram.infrastructure;

/**
 * What a completed Instagram sign-in yields: the professional account's id
 * (the one Meta's webhooks name) and a long-lived token for it.
 *
 * <p>{@link #toString()} leaves the token out, so a record printed into a log
 * line or an assertion message does not carry the secret with it.
 */
public record MetaCredential(String instagramAccountId, String accessToken) {

    @Override
    public String toString() {
        return "MetaCredential[instagramAccountId=" + instagramAccountId + ", accessToken=<redacted>]";
    }
}
