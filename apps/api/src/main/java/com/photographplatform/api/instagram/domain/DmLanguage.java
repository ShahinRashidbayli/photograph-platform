package com.photographplatform.api.instagram.domain;

import com.photographplatform.api.common.domain.CustomerLanguage;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * The language a Customer wrote their DM in, so the Automated reply and every
 * later Customer message about the Enquiry are written in it.
 *
 * <p>A DM carries no locale, so the words decide: English when more of them
 * are common English words than common German ones, German otherwise. A tie,
 * or a DM of emoji and names only, stays at {@link CustomerLanguage#DEFAULT},
 * because the studios and almost all their Customers are German. The word
 * lists include the trigger words of {@code ROADMAP.md} §4.5.4 for both
 * languages (ADR-006, open point 3).
 */
public final class DmLanguage {

    private static final Pattern WORD_SEPARATOR = Pattern.compile("[^\\p{L}']+");

    private static final Set<String> ENGLISH = Set.of(
        "the", "and", "you", "your", "is", "are", "i", "i'm", "my", "we", "our", "us", "me",
        "hi", "hello", "hey", "do", "have", "can", "would", "could", "like", "love",
        "what", "how", "much", "when", "please", "thanks", "thank", "for", "with", "of",
        "wedding", "price", "prices", "booking", "book", "available", "availability",
        "photographer", "photoshoot", "shoot", "session", "cost", "interested", "date");

    private static final Set<String> GERMAN = Set.of(
        "der", "die", "das", "und", "ich", "sie", "ihr", "wir", "ist", "sind", "mein", "meine",
        "unser", "unsere", "mich", "uns", "hallo", "hi", "habt", "haben", "hast", "kann", "könnt",
        "können", "würde", "würden", "möchte", "möchten", "gerne", "gern", "was", "wie", "viel",
        "wann", "bitte", "danke", "für", "mit", "noch", "ein", "eine", "einen", "frei",
        "hochzeit", "termin", "termine", "verfügbar", "anfrage", "preis", "preise", "kosten",
        "kostet", "paket", "angebot", "fotograf", "fotografin", "shooting");

    private DmLanguage() {
    }

    public static CustomerLanguage of(String text) {
        if (text == null || text.isBlank()) {
            return CustomerLanguage.DEFAULT;
        }
        int english = 0;
        int german = 0;
        for (String word : WORD_SEPARATOR.split(text.toLowerCase(Locale.ROOT))) {
            if (ENGLISH.contains(word)) {
                english++;
            }
            if (GERMAN.contains(word)) {
                german++;
            }
        }
        return english > german ? CustomerLanguage.EN : CustomerLanguage.DEFAULT;
    }
}
