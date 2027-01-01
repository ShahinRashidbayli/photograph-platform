package com.photographplatform.api.lead;

import com.photographplatform.api.common.domain.CustomerLanguage;
import com.photographplatform.api.lead.domain.Lead;
import com.photographplatform.api.lead.domain.LeadStatus;
import com.photographplatform.api.lead.service.LeadCsvExporter;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The leads export as German Excel opens it: umlauts came out as "JÃ¼rgen"
 * (no byte order mark), every row landed in one column (commas, where German
 * Excel splits on {@code ;}), and the cells held enums and UTC instants.
 */
class LeadCsvExporterTest {

    private static final UUID ID = UUID.fromString("44444444-0000-4000-a000-000000000001");

    private final LeadCsvExporter exporter = new LeadCsvExporter();

    @Test
    void startsWithAByteOrderMarkSoExcelReadsUtf8() throws IOException {
        byte[] bytes = export(CustomerLanguage.DE, lead()).getBytes(StandardCharsets.UTF_8);

        assertThat(bytes).startsWith((byte) 0xEF, (byte) 0xBB, (byte) 0xBF);
    }

    @Test
    void writesGermanLabelsSemicolonsAndBerlinTime() throws IOException {
        String[] lines = export(CustomerLanguage.DE, lead()).substring(1).split("\n");

        assertThat(lines[0]).isEqualTo(
            "ID;Name;E-Mail;Telefon;Termin;Anlass;Budget;Priorität;Status;Nachricht;Notizen;Eingegangen");
        // 2026-07-01 22:30 UTC is 2 July, 00:30 in Berlin (CEST).
        assertThat(lines[1]).isEqualTo(ID + ";Jürgen Weiß;j@example.test;\t+49 170 1;12.06.2027;Hochzeit;"
            + "über 1.000 €;Hoch;Beantwortet;\"Im Park; gern draußen\";Rückruf Montag;02.07.2026 00:30");
    }

    @Test
    void writesEnglishLabelsWhenAskedInEnglish() throws IOException {
        String[] lines = export(CustomerLanguage.EN, lead()).substring(1).split("\n");

        assertThat(lines[0]).startsWith("ID;Name;Email;Phone;Event date;Occasion;Budget;Priority;Status;Message");
        assertThat(lines[1]).contains(";2027-06-12;Wedding;Over €1,000;High;Replied;")
            .endsWith(";2026-07-02 00:30");
    }

    @Test
    void exportsAValueWithoutALabelAsItself() throws IOException {
        Lead legacy = lead();
        legacy.setEventType("Hochzeit im Schloss");

        assertThat(export(CustomerLanguage.DE, legacy)).contains(";Hochzeit im Schloss;");
    }

    @Test
    void keepsAFormulaFromTheRequestFormFromRunning() throws IOException {
        Lead lead = lead();
        lead.setName("=HYPERLINK(\"http://x\")");

        assertThat(export(CustomerLanguage.DE, lead)).contains(";\"\t=HYPERLINK(\"\"http://x\"\")\";");
    }

    private String export(CustomerLanguage language, Lead lead) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        exporter.write(out, Stream.of(lead), language);
        return out.toString(StandardCharsets.UTF_8);
    }

    private static Lead lead() {
        Lead lead = new Lead("Jürgen Weiß", "j@example.test", "+49 170 1", LocalDate.of(2027, 6, 12),
            "WEDDING", "OVER_1000", "Im Park; gern draußen", null);
        lead.setScore("HIGH");
        lead.setStatus(LeadStatus.REPLIED);
        lead.setInternalNotes("Rückruf Montag");
        ReflectionTestUtils.setField(lead, "id", ID);
        ReflectionTestUtils.setField(lead, "createdAt", OffsetDateTime.parse("2026-07-01T22:30:00Z"));
        return lead;
    }
}
