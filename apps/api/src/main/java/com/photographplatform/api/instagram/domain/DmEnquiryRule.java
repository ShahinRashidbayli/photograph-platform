package com.photographplatform.api.instagram.domain;

/**
 * Which DMs become an Enquiry (#190): the first message a Customer writes to
 * the studio, so that every Customer who reaches out on Instagram lands in the
 * inbox once.
 *
 * <ul>
 *   <li>Only text a Customer wrote. The studio's own messages (Meta echoes
 *       them), and reactions, stickers or shares with no text, are not a
 *       request to photograph anyone.</li>
 *   <li>Only from someone with no open Enquiry here. A follow-up in the same
 *       conversation is part of the Enquiry it follows, not a second one. An
 *       Enquiry the studio closed (booked or rejected) no longer counts, so a
 *       Customer coming back later for a new shoot is a new Enquiry.</li>
 * </ul>
 *
 * <p>Nothing else from the DM is kept (#176): Fotolio may import Enquiries
 * and nothing more.
 */
public final class DmEnquiryRule {

    private DmEnquiryRule() {
    }

    /** The part of the rule the message alone decides, before anyone is asked who sent it. */
    public static boolean isFromCustomer(IncomingDm dm) {
        return !dm.echo()
            && dm.text() != null && !dm.text().isBlank()
            && dm.senderId() != null && !dm.senderId().equals(dm.accountId());
    }

    /** The whole rule. */
    public static boolean becomesEnquiry(IncomingDm dm, boolean senderHasOpenEnquiry) {
        return isFromCustomer(dm) && !senderHasOpenEnquiry;
    }
}
