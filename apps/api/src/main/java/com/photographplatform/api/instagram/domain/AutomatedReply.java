package com.photographplatform.api.instagram.domain;

import com.photographplatform.api.common.domain.CustomerLanguage;
import java.util.Objects;

/**
 * The text of the first Automated reply into a Customer's DM conversation,
 * fixed copy from ADR-006 (#193): not a studio setting, because a studio that
 * edits it could break either duty it carries.
 *
 * <ul>
 *   <li>The first line is the label, in words (§ 18(3) MStV): an Instagram DM
 *       is plain text, so nothing else could carry it.</li>
 *   <li>The last paragraph is the first layer of the privacy notice, with a
 *       link to the rest (Art. 14(3)(b) GDPR): this reply is the first
 *       communication, the latest point the Customer must get it.</li>
 * </ul>
 *
 * <p>Addressed with <em>Sie</em>, like the request form, and promising nothing
 * about when the studio answers.
 *
 * @param studioName   the name the Customer knows the studio by
 * @param legalName    the controller named in the privacy line
 * @param requestLink  the studio's request form, with the DM's {@code ref}
 * @param privacyLink  the studio's privacy notice
 */
public record AutomatedReply(CustomerLanguage language, String studioName, String legalName,
                             String requestLink, String privacyLink) {

    public AutomatedReply {
        Objects.requireNonNull(language, "language");
        Objects.requireNonNull(studioName, "studioName");
        Objects.requireNonNull(legalName, "legalName");
        Objects.requireNonNull(requestLink, "requestLink");
        Objects.requireNonNull(privacyLink, "privacyLink");
    }

    /** The label line, on its own: it opens every Automated reply. */
    public String label() {
        return (language == CustomerLanguage.EN ? "Automated reply from " : "Automatische Antwort von ")
            + studioName;
    }

    public String text() {
        if (language == CustomerLanguage.EN) {
            return label() + "\n"
                + "Thanks for your message! This reply was sent automatically, not written by "
                + studioName + " in person.\n"
                + "\n"
                + "To ask about a shoot, please use this form: " + requestLink + "\n"
                + "\n"
                + "Privacy: " + legalName + " uses your name, Instagram username and messages from Instagram "
                + "to answer your enquiry (Art. 6(1)(b) GDPR). More, including your rights: " + privacyLink;
        }
        return label() + "\n"
            + "Vielen Dank für Ihre Nachricht! Diese Antwort wurde automatisch gesendet und nicht von "
            + studioName + " persönlich geschrieben.\n"
            + "\n"
            + "Für eine Shooting-Anfrage nutzen Sie bitte dieses Formular: " + requestLink + "\n"
            + "\n"
            + "Datenschutz: " + legalName + " verarbeitet Ihren Namen, Ihren Instagram-Benutzernamen und Ihre "
            + "Nachrichten aus Instagram, um Ihre Anfrage zu beantworten (Art. 6 Abs. 1 lit. b DSGVO). "
            + "Mehr dazu und zu Ihren Rechten: " + privacyLink;
    }

    /** Never prints the text or the names; ids and language only belong in a log line. */
    @Override
    public String toString() {
        return "AutomatedReply[language=" + language + "]";
    }
}
