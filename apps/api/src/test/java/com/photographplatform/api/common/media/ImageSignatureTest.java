package com.photographplatform.api.common.media;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Optional;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.assertThatNoException;

/**
 * The check a completed upload's bytes have to pass. The headers below are the
 * real first bytes of each format, padded to what a ranged read returns.
 */
class ImageSignatureTest {

    static Stream<Arguments> headers() {
        return Stream.of(
            Arguments.of("JPEG", bytes(0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 'J', 'F', 'I', 'F'), true),
            Arguments.of("PNG", bytes(0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0x0D), true),
            Arguments.of("WEBP", concat(ascii("RIFF"), bytes(0x24, 0x00, 0x00, 0x00), ascii("WEBPVP8 ")), true),
            Arguments.of("AVIF, major brand", ftyp("avif", "avif", "mif1", "miaf"), true),
            Arguments.of("AVIF sequence", ftyp("avis", "avis", "msf1"), true),
            // libavif writes this for some encoders: a generic major, AVIF among the compatibles.
            Arguments.of("AVIF, compatible brand", ftyp("mif1", "mif1", "avif"), true),
            // What an iPhone photo renamed .jpg starts with: the same container, other brands.
            Arguments.of("HEIC", ftyp("heic", "mif1", "heic"), false),
            Arguments.of("text file", ascii("hello, this is not a photo at all, just some text"), false),
            Arguments.of("RIFF that is not WEBP",
                concat(ascii("RIFF"), bytes(0x24, 0, 0, 0), ascii("WAVEfmt ")), false),
            Arguments.of("shorter than any signature", bytes(0xFF, 0xD8), false),
            Arguments.of("empty object", new byte[0], false));
    }

    @ParameterizedTest(name = "{0} → {2}")
    @MethodSource("headers")
    void tellsTheAcceptedFormatsFromEverythingElse(String what, byte[] head, boolean accepted) {
        assertThat(ImageSignature.isAcceptedImage(head)).isEqualTo(accepted);
    }

    /** A brand past the end of the ftyp box belongs to the next box, not to this file's type. */
    @Test
    void anAvifBrandOutsideTheFtypBoxDoesNotCount() {
        byte[] head = ftyp("heic", "mif1");
        byte[] withTrailingAvif = concat(head, ascii("avif"));

        assertThat(ImageSignature.isAcceptedImage(withTrailingAvif)).isFalse();
    }

    /** ISOBMFF size 0: the box extends to the end of the file, so its compatible brands still count. */
    @Test
    void anAvifCompatibleBrandCountsWhenTheFtypBoxRunsToTheEndOfTheFile() {
        byte[] head = ftyp("mif1", "mif1", "avif");
        head[3] = 0;

        assertThat(ImageSignature.isAcceptedImage(head)).isTrue();
    }

    /**
     * ISOBMFF size 1: a 64-bit size follows the type, so the brands start eight
     * bytes later than usual. Reading them at the usual offsets refused the file.
     */
    @Test
    void anAvifBrandCountsWhenTheFtypBoxHasALargeSize() {
        byte[] major = concat(bytes(0, 0, 0, 1), ascii("ftyp"), bytes(0, 0, 0, 0, 0, 0, 0, 28),
            ascii("avif"), bytes(0, 0, 0, 0), ascii("mif1"));
        byte[] compatible = concat(bytes(0, 0, 0, 1), ascii("ftyp"), bytes(0, 0, 0, 0, 0, 0, 0, 32),
            ascii("mif1"), bytes(0, 0, 0, 0), ascii("mif1"), ascii("avif"));
        byte[] heic = concat(bytes(0, 0, 0, 1), ascii("ftyp"), bytes(0, 0, 0, 0, 0, 0, 0, 28),
            ascii("heic"), bytes(0, 0, 0, 0), ascii("mif1"));

        assertThat(ImageSignature.isAcceptedImage(major)).isTrue();
        assertThat(ImageSignature.isAcceptedImage(compatible)).isTrue();
        assertThat(ImageSignature.isAcceptedImage(heic)).isFalse();
    }

    @Test
    void requireImageAcceptsAnImage() {
        assertThatNoException().isThrownBy(() ->
            ImageSignature.requireImage(Optional.of(bytes(0xFF, 0xD8, 0xFF, 0xE1))));
    }

    @Test
    void requireImageNamesTheAcceptedFormatsWhenTheBytesAreNotAnImage() {
        assertThatThrownBy(() -> ImageSignature.requireImage(Optional.of(ascii("plain text"))))
            .isInstanceOf(RejectedUploadException.class)
            .hasMessageContaining("JPEG, PNG, WEBP and AVIF");
    }

    @Test
    void requireImageSaysTheUploadDidNotArriveWhenThereIsNoObject() {
        assertThatThrownBy(() -> ImageSignature.requireImage(Optional.empty()))
            .isInstanceOf(RejectedUploadException.class)
            .hasMessageContaining("did not arrive");
    }

    /** An ISOBMFF ftyp box: size, "ftyp", major brand, minor version, compatible brands. */
    private static byte[] ftyp(String major, String... compatible) {
        int size = 16 + 4 * compatible.length;
        byte[] box = concat(bytes(0, 0, 0, size), ascii("ftyp"), ascii(major), bytes(0, 0, 0, 0));
        for (String brand : compatible) {
            box = concat(box, ascii(brand));
        }
        return box;
    }

    private static byte[] bytes(int... values) {
        byte[] out = new byte[values.length];
        for (int i = 0; i < values.length; i++) {
            out[i] = (byte) values[i];
        }
        return out;
    }

    private static byte[] ascii(String value) {
        return value.getBytes(StandardCharsets.US_ASCII);
    }

    private static byte[] concat(byte[]... parts) {
        byte[] out = new byte[0];
        for (byte[] part : parts) {
            int at = out.length;
            out = Arrays.copyOf(out, at + part.length);
            System.arraycopy(part, 0, out, at, part.length);
        }
        return out;
    }
}
