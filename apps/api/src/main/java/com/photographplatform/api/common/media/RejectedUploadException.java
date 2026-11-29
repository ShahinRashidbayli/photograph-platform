package com.photographplatform.api.common.media;

import java.util.Optional;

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

    /**
     * Checks what object storage holds for a just-completed upload.
     *
     * @param head the object's first {@link ImageSignature#HEADER_BYTES} bytes,
     *             or empty when there is no object under the key
     * @throws RejectedUploadException if the object is missing or is not a
     *                                 JPEG, PNG, WEBP or AVIF image
     */
    public static void requireImage(Optional<byte[]> head) {
        if (head.isEmpty()) {
            // Object storage is read-after-write consistent, so a missing object
            // is an upload that failed, not one that has yet to show up.
            throw new RejectedUploadException("The upload did not arrive. Please upload the file again.");
        }
        if (!ImageSignature.isAcceptedImage(head.get())) {
            throw new RejectedUploadException(
                "The uploaded file is not an image. Accepted types are JPEG, PNG, WEBP and AVIF.");
        }
    }
}
