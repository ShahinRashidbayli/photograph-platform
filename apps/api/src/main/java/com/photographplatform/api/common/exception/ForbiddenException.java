package com.photographplatform.api.common.exception;

/**
 * The caller is signed in, and who they are is not in doubt — they just may
 * not do this. Mapped to 403 {@code FORBIDDEN}.
 *
 * <p>Distinct from {@link UnauthorizedException} because the web client
 * treats a 401 as an expired session: it refreshes the token and replays the
 * request. Owner-only actions used to answer 401 to a member, so every click
 * cost a refresh and a retry before failing the same way.
 */
public class ForbiddenException extends RuntimeException {
    public ForbiddenException(String message) {
        super(message);
    }
}
