package com.photographplatform.api.instagram.domain;

import java.time.Instant;

/**
 * One message out of a Meta webhook delivery, as Fotolio reads it. Held in
 * memory only: nothing here is stored unless the DM becomes an Enquiry.
 *
 * @param accountId the studio's professional account that received it
 * @param senderId  Meta's id for the sender, scoped to that account
 * @param messageId Meta's id for the message, the key retries are told apart by
 * @param text      the message text; null for a reaction, sticker, share or attachment
 * @param echo      true when the studio's own account sent it (Meta echoes those back)
 * @param sentAt    when the sender wrote it, by Meta's clock; null if the delivery did not say
 */
public record IncomingDm(String accountId, String senderId, String messageId, String text, boolean echo,
                         Instant sentAt) {

    /** Never prints the text: a record's own toString would, into any log line it reached. */
    @Override
    public String toString() {
        return "IncomingDm[accountId=" + accountId + ", messageId=" + messageId + ", echo=" + echo + "]";
    }
}
