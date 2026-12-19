package com.photographplatform.api.instagram;

import com.photographplatform.api.common.domain.CustomerLanguage;
import com.photographplatform.api.instagram.domain.AutomatedReply;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** The fixed copy of ADR-006: label first, then the request link, then the privacy notice. */
class AutomatedReplyTest {

    private static final String REQUEST = "https://fotolio.example/r/anna-foto?ref=ig";
    private static final String PRIVACY = "https://fotolio.example/p/anna-foto/datenschutz";

    @Test
    void theGermanReplyOpensWithTheLabelAndCarriesTheNotice() {
        String text = reply(CustomerLanguage.DE).text();

        assertThat(text.lines().findFirst()).contains("Automatische Antwort von Anna Fotografie");
        assertThat(text).contains("Diese Antwort wurde automatisch gesendet");
        assertThat(text).contains("Formular: " + REQUEST);
        assertThat(text).contains("Datenschutz: Anna Beispiel verarbeitet Ihren Namen, Ihren Instagram-Benutzernamen")
            .contains("Art. 6 Abs. 1 lit. b DSGVO")
            .endsWith("Mehr dazu und zu Ihren Rechten: " + PRIVACY);
    }

    @Test
    void theEnglishReplyOpensWithTheLabelAndCarriesTheNotice() {
        String text = reply(CustomerLanguage.EN).text();

        assertThat(text.lines().findFirst()).contains("Automated reply from Anna Fotografie");
        assertThat(text).contains("This reply was sent automatically");
        assertThat(text).contains("please use this form: " + REQUEST);
        assertThat(text).contains("Privacy: Anna Beispiel uses your name, Instagram username")
            .contains("Art. 6(1)(b) GDPR")
            .endsWith("More, including your rights: " + PRIVACY);
    }

    @Test
    void itFitsInOneInstagramMessage() {
        // ADR-006: under 1,000 whether Meta counts characters or bytes.
        String longName = "Anna Beispiel Hochzeitsfotografie Köln";
        AutomatedReply reply = new AutomatedReply(CustomerLanguage.DE, longName, longName + " GmbH",
            REQUEST, PRIVACY);

        assertThat(reply.text().getBytes(StandardCharsets.UTF_8).length).isLessThan(1000);
    }

    @Test
    void itsToStringCarriesNoText() {
        assertThat(reply(CustomerLanguage.DE).toString()).doesNotContain("Anna");
    }

    private static AutomatedReply reply(CustomerLanguage language) {
        return new AutomatedReply(language, "Anna Fotografie", "Anna Beispiel", REQUEST, PRIVACY);
    }
}
