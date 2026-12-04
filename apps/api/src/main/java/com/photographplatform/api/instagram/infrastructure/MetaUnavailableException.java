package com.photographplatform.api.instagram.infrastructure;

/**
 * Meta could not be reached, or answered with something other than a verdict
 * on the credential.
 *
 * <p>Deliberately carries no cause. The HTTP client's exceptions quote the
 * request URL, and two of Meta's endpoints take the app secret and the token
 * as query parameters; a cause chain is exactly how those would reach the log.
 * The message holds the HTTP status and Meta's error code only.
 */
public class MetaUnavailableException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    public MetaUnavailableException(String message) {
        super(message);
    }
}
