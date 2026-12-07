package com.photographplatform.api.instagram.domain;

import java.time.Duration;
import java.time.Instant;

/**
 * When Fotolio may send the Automated reply to a DM that became an Enquiry
 * (#175, #197):
 *
 * <ul>
 *   <li>only within 24 hours of the Customer's last message. Meta lets
 *       software answer inside that window and nowhere else; at the 24-hour
 *       mark itself the window is closed;</li>
 *   <li>only while the studio leaves the Automated reply on;</li>
 *   <li>once per Customer conversation: a second Enquiry from the same
 *       Instagram user, after the first was closed, gets none.</li>
 * </ul>
 */
public final class AutomatedReplyRule {

    /** Meta's standard messaging window. */
    public static final Duration WINDOW = Duration.ofHours(24);

    private AutomatedReplyRule() {
    }

    /**
     * The instant the window closes, counted from the Customer's message. A
     * message stamped later than {@code now} (Meta's clock ahead of ours) is
     * counted from {@code now}, so the window never runs past 24 hours of real
     * time.
     */
    public static Instant windowClosesAt(Instant customerMessageAt, Instant now) {
        Instant from = customerMessageAt.isAfter(now) ? now : customerMessageAt;
        return from.plus(WINDOW);
    }

    /** Whether a reply sent at {@code now} is still inside the window. */
    public static boolean isWithinWindow(Instant customerMessageAt, Instant now) {
        return now.isBefore(windowClosesAt(customerMessageAt, now));
    }

    /**
     * The whole rule.
     *
     * @param customerMessageAt when the Customer wrote; null if Meta did not
     *                          say, in which case the window cannot be known
     *                          and nothing is sent
     */
    public static boolean shouldReply(boolean studioEnabled, boolean conversationAlreadyReplied,
                                      Instant customerMessageAt, Instant now) {
        return studioEnabled
            && !conversationAlreadyReplied
            && customerMessageAt != null
            && isWithinWindow(customerMessageAt, now);
    }
}
