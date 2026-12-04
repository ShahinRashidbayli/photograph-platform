package com.photographplatform.api.contract;

import static org.assertj.core.api.Assertions.assertThat;

import com.photographplatform.api.contract.domain.Contract;
import com.photographplatform.api.contract.service.ContractPdfRenderer;
import com.photographplatform.api.contract.service.ContractPdfTemplate;
import java.io.IOException;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.pdfbox.text.TextPosition;
import org.junit.jupiter.api.Test;

/**
 * The signature block of a signed contract, read back out of the rendered PDF.
 *
 * <p>Asserted on the PDF rather than the HTML because both defects this guards
 * were invisible in the HTML: the hash was all there, the page just clipped it.
 */
class ContractPdfTemplateTest {

    /** 13:08 UTC on a winter day is 14:08 in Berlin (CET, +01:00). */
    private static final OffsetDateTime SIGNED_AT_UTC = OffsetDateTime.parse("2026-11-25T13:08:00Z");

    private final ContractPdfRenderer renderer = new ContractPdfRenderer();

    @Test
    void theSignatureTimeIsBerlinTimeAndSaysSo() {
        String html = ContractPdfTemplate.render(signed(SIGNED_AT_UTC));

        assertThat(html).contains("25.11.2026 14:08 Uhr (Europe/Berlin)");
        assertThat(html).doesNotContain("13:08");
    }

    @Test
    void summerTimeIsCountedToo() {
        String html = ContractPdfTemplate.render(signed(OffsetDateTime.parse("2026-07-01T12:00:00Z")));

        assertThat(html).contains("01.07.2026 14:00 Uhr (Europe/Berlin)");
    }

    @Test
    void theWholeHashIsOnThePage() throws IOException {
        Contract contract = signed(SIGNED_AT_UTC);
        String hash = contract.getBodySha256();

        try (PDDocument doc = Loader.loadPDF(renderer.render(ContractPdfTemplate.render(contract)))) {
            HashGlyphs glyphs = new HashGlyphs(hash);
            glyphs.getText(doc);

            assertThat(glyphs.found).as("the hash should be printed as one unbroken run").hasSize(64);
            PDPage page = doc.getPage(glyphs.pageIndex);
            float pageWidth = page.getMediaBox().getWidth();
            for (TextPosition glyph : glyphs.found) {
                assertThat(glyph.getFont().getName())
                    .as("glyph '%s' of the hash is set monospaced", glyph.getUnicode())
                    .contains("DejaVuSansMono");
                // Inside the page, and inside the 18mm right margin it was
                // laid out against — a clipped glyph is still in the text layer.
                assertThat(glyph.getXDirAdj() + glyph.getWidthDirAdj())
                    .as("glyph '%s' of the hash", glyph.getUnicode())
                    .isLessThanOrEqualTo(pageWidth - mm(18));
            }
        }
    }

    private static Contract signed(OffsetDateTime at) {
        Contract contract = new Contract(UUID.randomUUID(), UUID.randomUUID(), "Fotografie-Vertrag",
            "Zwischen Anna Müller und Emma Clarke.", "Emma Clarke", "emma@example.test");
        contract.send(at.minusDays(1), "Anna Müller", null, null);
        contract.sign("Emma Clarke", UUID.randomUUID(), "203.0.113.5", "test", at);
        return contract;
    }

    private static float mm(int millimetres) {
        return millimetres * 72f / 25.4f;
    }

    /** Collects the glyphs of the line that carries the hash. */
    private static final class HashGlyphs extends PDFTextStripper {
        private final String hash;
        private List<TextPosition> found = List.of();
        private int pageIndex;

        HashGlyphs(String hash) throws IOException {
            this.hash = hash;
        }

        @Override
        protected void writeString(String text, List<TextPosition> positions) throws IOException {
            int at = text.indexOf(hash);
            if (at >= 0 && found.isEmpty()) {
                found = new ArrayList<>(positions.subList(at, at + hash.length()));
                pageIndex = getCurrentPageNo() - 1;
            }
            super.writeString(text, positions);
        }
    }
}
