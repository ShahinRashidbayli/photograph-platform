package com.photographplatform.api.lead.domain;

import java.util.Locale;

/**
 * Where an Enquiry came from: the closed set {@code leads.source} holds, kept
 * in the database too by {@code leads_source_check} (V43, V45).
 *
 * <p>The public request form passes on the bio link's {@code ?ref=}. Only the
 * refs listed here mean anything; an unknown or missing one is the plain
 * {@link #FORM}. A ref is mapped, never stored as given, so the column cannot
 * collect whatever a Customer typed into a URL.
 */
public enum EnquirySource {

    /** Sent through the public request form, from anywhere but a known link. */
    FORM,

    /** Sent through the public request form from the studio's Instagram bio link ({@code ?ref=ig}). */
    INSTAGRAM_BIO,

    /**
     * A DM to the studio's connected Instagram account, imported by Fotolio
     * ({@code instagram/}). Never chosen by a ref: only the webhook sets it.
     * The one source whose Enquiry may have no email address (V45).
     */
    INSTAGRAM_DM,

    /** Entered by the studio itself, for an Enquiry that arrived off-platform. */
    MANUAL;

    /** The ref the bio link carries; see {@code /r/[subdomain]?ref=ig} in the web app. */
    static final String INSTAGRAM_BIO_REF = "ig";

    /**
     * The source of an Enquiry sent through the public form with the given
     * ref. Never fails: a ref is untrusted input from a URL, and a stale or
     * mistyped one must not cost the studio the Enquiry.
     */
    public static EnquirySource fromRef(String ref) {
        if (ref != null && INSTAGRAM_BIO_REF.equals(ref.trim().toLowerCase(Locale.ROOT))) {
            return INSTAGRAM_BIO;
        }
        return FORM;
    }
}
