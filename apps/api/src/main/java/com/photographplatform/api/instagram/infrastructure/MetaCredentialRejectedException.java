package com.photographplatform.api.instagram.infrastructure;

/**
 * Meta answered and said no: the sign-in code is spent or invalid, or the
 * stored token was revoked or has expired. Expected, and the studio's to fix by
 * connecting again; not an outage.
 */
public class MetaCredentialRejectedException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    public MetaCredentialRejectedException(String message) {
        super(message);
    }
}
