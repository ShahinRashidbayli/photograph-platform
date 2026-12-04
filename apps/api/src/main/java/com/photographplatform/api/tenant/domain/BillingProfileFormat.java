package com.photographplatform.api.tenant.domain;

import java.util.Locale;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * The formats an invoice issuer's PLZ, Steuernummer and USt-IdNr. must have.
 *
 * <p>One set of rules for two callers: the settings write refuses a profile
 * that breaks them, and {@link Tenant#hasBillingProfile()} stops calling a
 * profile complete that breaks them. The second matters for profiles saved
 * before the rules existed — "ABCDE" as a PLZ would otherwise have kept
 * reporting complete and kept being printed on invoices.
 *
 * <p>Formats only: whether a number was actually issued is the tax office's
 * question, not ours.
 */
public final class BillingProfileFormat {

    private static final Pattern GERMAN_POSTAL_CODE = Pattern.compile("\\d{5}");
    private static final Pattern POSTAL_CODE = Pattern.compile("[A-Za-z0-9][A-Za-z0-9 -]{1,9}");
    private static final Pattern STEUERNUMMER = Pattern.compile("[0-9][0-9/ ]*[0-9]");
    private static final Pattern GERMAN_VAT_ID = Pattern.compile("DE\\d{9}");
    // Two letters, then 2–12 characters of which at least one is a digit:
    // every EU format has digits, and a word ("HELLO") has none.
    private static final Pattern FOREIGN_VAT_ID = Pattern.compile("[A-Z]{2}(?=[A-Z0-9+*]*\\d)[A-Z0-9+*]{2,12}");
    private static final Pattern WHITESPACE = Pattern.compile("\\s+");

    private BillingProfileFormat() {
    }

    /**
     * What is wrong with these values, as a message for the photographer, or
     * empty when nothing is. {@code taxId} and {@code vatId} may be null (each
     * is optional on its own); {@code vatId} is expected normalised.
     */
    public static Optional<String> problem(String country, String postalCode, String taxId, String vatId) {
        if (postalCode == null) {
            return Optional.of("Enter a postal code");
        }
        if ("DE".equals(country) && !GERMAN_POSTAL_CODE.matcher(postalCode).matches()) {
            return Optional.of("A German postal code (PLZ) has exactly five digits");
        }
        if (!POSTAL_CODE.matcher(postalCode).matches()) {
            return Optional.of("Enter a postal code of letters, digits and spaces only");
        }
        if (taxId != null && !isSteuernummer(taxId)) {
            return Optional.of(
                "A Steuernummer has 10 to 13 digits, optionally separated by slashes, e.g. 21/815/08150");
        }
        if (vatId != null && !isVatId(vatId)) {
            return Optional.of(
                "A USt-IdNr. starts with the country code, e.g. DE123456789 (DE followed by nine digits)");
        }
        return Optional.empty();
    }

    /** Upper-cased, without the spaces people type in to read it back; null when blank. */
    public static String normalizeVatId(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        return WHITESPACE.matcher(raw).replaceAll("").toUpperCase(Locale.ROOT);
    }

    /**
     * Digits with the separators the tax office prints ({@code 21/815/08150},
     * {@code 2181508150}, the 13-digit ELSTER form). The length range covers
     * every Land's format.
     */
    private static boolean isSteuernummer(String taxId) {
        if (!STEUERNUMMER.matcher(taxId).matches()) {
            return false;
        }
        long digits = taxId.chars().filter(Character::isDigit).count();
        return digits >= 10 && digits <= 13;
    }

    /**
     * A German USt-IdNr. is exactly {@code DE} and nine digits; for the other
     * member states the formats differ, so only the shape every one of them
     * shares is checked — a two-letter prefix, then a number.
     */
    private static boolean isVatId(String vatId) {
        if (vatId.startsWith("DE")) {
            return GERMAN_VAT_ID.matcher(vatId).matches();
        }
        return FOREIGN_VAT_ID.matcher(vatId).matches();
    }
}
