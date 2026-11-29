package com.photographplatform.api.common.media;

/**
 * A completed upload whose object is not an image this platform accepts, or is
 * not there at all.
 *
 * <p>An {@link IllegalArgumentException}, so {@code GlobalExceptionHandler}
 * answers it as 422 {@code INVALID_REQUEST} like every other refused upload. It
 * has a type of its own because the services that throw it have already
 * deleted the photo's row by then: they declare {@code noRollbackFor} on it so
 * that delete commits, and the client starts a fresh upload instead of
 * completing a row that points at nothing usable.
 */
public class RejectedUploadException extends IllegalArgumentException {

    private static final long serialVersionUID = 1L;

    RejectedUploadException(String message) {
        super(message);
    }
}
