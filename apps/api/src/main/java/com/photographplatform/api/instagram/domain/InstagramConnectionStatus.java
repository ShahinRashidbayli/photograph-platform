package com.photographplatform.api.instagram.domain;

/**
 * Whether Fotolio can currently act on a studio's Instagram account.
 *
 * <p>{@code NEEDS_RECONNECT} is distinct from {@code DISCONNECTED} because the
 * studio did not choose it: Meta stopped accepting the token (revoked app,
 * expired token, changed password), and the studio has to be told.
 */
public enum InstagramConnectionStatus {

    /** The token works, as far as Fotolio last knew. */
    CONNECTED,

    /** Meta rejected the token. The account is still the studio's; it must sign in again. */
    NEEDS_RECONNECT,

    /** The studio disconnected. The token is gone. */
    DISCONNECTED
}
