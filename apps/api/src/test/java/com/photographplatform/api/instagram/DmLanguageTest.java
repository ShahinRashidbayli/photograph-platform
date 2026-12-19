package com.photographplatform.api.instagram;

import com.photographplatform.api.common.domain.CustomerLanguage;
import com.photographplatform.api.instagram.domain.DmLanguage;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class DmLanguageTest {

    @Test
    void anEnglishDmIsEnglish() {
        assertThat(DmLanguage.of("Hi! Do you have availability for a wedding in June?"))
            .isEqualTo(CustomerLanguage.EN);
        assertThat(DmLanguage.of("What's the price for a photoshoot?")).isEqualTo(CustomerLanguage.EN);
    }

    @Test
    void aGermanDmIsGerman() {
        assertThat(DmLanguage.of("Hallo! Habt ihr im Juni noch Termine frei?")).isEqualTo(CustomerLanguage.DE);
        assertThat(DmLanguage.of("Was kostet ein Shooting für die Hochzeit?")).isEqualTo(CustomerLanguage.DE);
    }

    @Test
    void nothingToGoOnIsTheDefault() {
        assertThat(DmLanguage.of("😍📸")).isEqualTo(CustomerLanguage.DEFAULT);
        assertThat(DmLanguage.of("Hi")).isEqualTo(CustomerLanguage.DEFAULT);
        assertThat(DmLanguage.of(null)).isEqualTo(CustomerLanguage.DEFAULT);
    }
}
