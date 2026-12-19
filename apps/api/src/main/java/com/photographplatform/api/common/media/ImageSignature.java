package com.photographplatform.api.common.media;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Optional;

/**
 * Decides from a file's first bytes whether it is one of the image types
 * {@link ImageUploadType} accepts.
 *
 * <h2>Why this exists</h2>
 * {@code ImageUploadType} settles the type a pre-signed PUT is issued for, but
 * that type is the browser's guess from the file extension. Object storage
 * stores whatever bytes arrive under it, so a text file renamed {@code .jpg}
 * used to be accepted, published, and shown as a broken image (QA, 2026-11-25).
 * This is the check the bytes themselves have to pass, made when the upload is
 * completed.
 *
 * <h2>Why a signature and not a decode</h2>
 * ImageIO cannot decode AVIF, even with TwelveMonkeys, so a decode would refuse
 * every AVIF upload; it also runs off the request thread, after the photographer
 * has been told the upload worked. The first {@value #HEADER_BYTES} bytes are
 * enough to tell the four formats apart from anything else.
 *
 * <h2>Any accepted type passes</h2>
 * Not only the type the URL was signed for: a PNG named {@code .jpg} arrives
 * declared as {@code image/jpeg}, is stored as such, and displays correctly in
 * every browser, which sniff images regardless of the declared type.
 */
public final class ImageSignature {

    /** How many leading bytes {@link #isAcceptedImage} needs to see. */
    public static final int HEADER_BYTES = 32;

    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF};
    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A};
    private static final byte[] RIFF = ascii("RIFF");
    private static final byte[] WEBP = ascii("WEBP");
    private static final byte[] FTYP = ascii("ftyp");

    /** The ISOBMFF brands that mean AVIF: a still image, or an image sequence. */
    private static final byte[][] AVIF_BRANDS = {ascii("avif"), ascii("avis")};

    private static final int BRAND_LENGTH = 4;
    /** Where the {@code ftyp} box's compatible brands start: size, "ftyp", major brand, minor version. */
    private static final int FIRST_COMPATIBLE_BRAND = 16;
    /** The 64-bit size that follows "ftyp" when the 32-bit size field holds 1. */
    private static final int LARGE_SIZE_LENGTH = 8;

    private ImageSignature() {
    }

    /**
     * Whether {@code head} starts like a JPEG, PNG, WEBP or AVIF file.
     *
     * @param head the object's leading bytes; fewer than {@link #HEADER_BYTES}
     *             when the object is shorter than that
     */
    public static boolean isAcceptedImage(byte[] head) {
        if (head == null) {
            return false;
        }
        return startsWith(head, 0, JPEG)
            || startsWith(head, 0, PNG)
            || startsWith(head, 0, RIFF) && startsWith(head, 8, WEBP)
            || isAvif(head);
    }

    /**
     * Checks what object storage holds for a just-completed upload.
     *
     * @param head the object's first {@link #HEADER_BYTES} bytes,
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
        if (!isAcceptedImage(head.get())) {
            throw new RejectedUploadException(
                "The uploaded file is not an image. Accepted types are JPEG, PNG, WEBP and AVIF.");
        }
    }

    /**
     * An ISOBMFF {@code ftyp} box whose major or one of whose compatible brands
     * is AVIF. HEIC uses the same container with its own brands, which is what
     * makes an iPhone photo renamed {@code .jpg} fail here rather than pass.
     */
    private static boolean isAvif(byte[] head) {
        if (!startsWith(head, 4, FTYP)) {
            return false;
        }
        // The box declares its own size; brands past it belong to the next box.
        // Size 0 means the box runs to the end of the file, so every brand read counts.
        // Size 1 means a 64-bit size follows the type, pushing the brands back by its length.
        long boxSize = readUnsigned(head, 0, 4);
        int shift = 0;
        if (boxSize == 1) {
            if (head.length < 8 + LARGE_SIZE_LENGTH) {
                return false;
            }
            boxSize = readUnsigned(head, 8, LARGE_SIZE_LENGTH);
            shift = LARGE_SIZE_LENGTH;
        }
        // Clamped to the bytes held, so it fits the int index; a negative size scans nothing.
        int end = boxSize == 0 ? head.length : (int) Math.max(0, Math.min(boxSize, head.length));
        if (isAvifBrand(head, shift + 8)) {
            return true;
        }
        for (int at = shift + FIRST_COMPATIBLE_BRAND; at + BRAND_LENGTH <= end; at += BRAND_LENGTH) {
            if (isAvifBrand(head, at)) {
                return true;
            }
        }
        return false;
    }

    /**
     * A big-endian unsigned integer of up to eight bytes. A 64-bit size past
     * {@code Long.MAX_VALUE} reads negative, which no real file has.
     */
    private static long readUnsigned(byte[] head, int offset, int length) {
        long value = 0;
        for (int i = offset; i < offset + length; i++) {
            value = (value << 8) | (head[i] & 0xFFL);
        }
        return value;
    }

    private static boolean isAvifBrand(byte[] head, int offset) {
        for (byte[] brand : AVIF_BRANDS) {
            if (startsWith(head, offset, brand)) {
                return true;
            }
        }
        return false;
    }

    private static boolean startsWith(byte[] head, int offset, byte[] expected) {
        return head.length >= offset + expected.length
            && Arrays.equals(head, offset, offset + expected.length, expected, 0, expected.length);
    }

    private static byte[] ascii(String value) {
        return value.getBytes(StandardCharsets.US_ASCII);
    }
}
