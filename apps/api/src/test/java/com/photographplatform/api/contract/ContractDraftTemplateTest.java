package com.photographplatform.api.contract;

import static org.assertj.core.api.Assertions.assertThat;

import com.photographplatform.api.booking.domain.Booking;
import com.photographplatform.api.contract.service.ContractDraftTemplate;
import com.photographplatform.api.tenant.domain.Tenant;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/**
 * The draft names the occasion in words. It used to print the booking's
 * {@code eventType} raw, so a customer read "Fotografie-Vertrag — HOCHZEIT".
 */
class ContractDraftTemplateTest {

    @ParameterizedTest
    @CsvSource({
        "HOCHZEIT, Fotografie-Vertrag — Hochzeit",
        "WEDDING, Fotografie-Vertrag — Hochzeit",
        "FAMILIE, Fotografie-Vertrag — Familie",
        "NEWBORN, Fotografie-Vertrag — Neugeborene",
        "ANDERES, Fotografie-Vertrag — Sonstiges",
        "Taufe im Garten, Fotografie-Vertrag — Taufe im Garten",
    })
    void theTitleNamesTheOccasion(String eventType, String title) {
        assertThat(ContractDraftTemplate.defaultTitle(booking(eventType))).isEqualTo(title);
    }

    @Test
    void aBookingWithoutAnOccasionGetsThePlainTitle() {
        assertThat(ContractDraftTemplate.defaultTitle(booking("  "))).isEqualTo("Fotografie-Vertrag");
        assertThat(ContractDraftTemplate.defaultTitle(booking(null))).isEqualTo("Fotografie-Vertrag");
    }

    @Test
    void theBodyNamesTheOccasionToo() {
        String body = ContractDraftTemplate.render(booking("HOCHZEIT"), new Tenant("anna-foto", "anna@example.test"));

        assertThat(body).contains("Anlass: Hochzeit\n").doesNotContain("HOCHZEIT\n");
    }

    private static Booking booking(String eventType) {
        Booking booking = new Booking("Emma Clarke", "emma@example.test", LocalDate.of(2027, 6, 12));
        booking.setEventType(eventType);
        return booking;
    }
}
