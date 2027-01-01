package com.photographplatform.api.instagram.application;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.photographplatform.api.common.domain.CustomerLanguage;
import com.photographplatform.api.common.logging.LogFields;
import com.photographplatform.api.common.outbox.Outbox;
import com.photographplatform.api.common.outbox.OutboxEntry;
import com.photographplatform.api.instagram.domain.AutomatedReplyRule;
import com.photographplatform.api.lead.service.LeadService;
import com.photographplatform.api.tenant.domain.Tenant;
import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Queues the Automated reply to a DM that just became an Enquiry (#197,
 * ADR-006), if {@link AutomatedReplyRule} allows one.
 *
 * <p>Called inside the Enquiry's transaction, and only queues there: the
 * outbox row, and the mark on the lead that this conversation has had its
 * reply, commit with the Enquiry or not at all (ADR-005). Meta is called later
 * by {@link AutomatedReplyHandler}, never while the webhook holds a
 * connection.
 */
@Service
public class AutomatedReplyService {

    /** The outbox queue Instagram work runs on, drained by {@link InstagramOutboxPoller}. */
    public static final String QUEUE = "instagram";

    /** Stored in queued rows; must not change. */
    public static final String KIND = "instagram.automated-reply";

    /** Same as lead and inquiry mail: behind sign-in codes, not urgent to the second. */
    static final int PRIORITY = 5;

    static final String LEAD_ID = "leadId";
    static final String RECIPIENT_ID = "recipientId";
    static final String LANGUAGE = "language";

    private static final Logger LOG = LoggerFactory.getLogger(AutomatedReplyService.class);

    private final LeadService leadService;
    private final Outbox outbox;
    private final ObjectMapper objectMapper;
    private final Clock clock;

    public AutomatedReplyService(LeadService leadService, Outbox outbox, ObjectMapper objectMapper, Clock clock) {
        this.leadService = leadService;
        this.outbox = outbox;
        this.objectMapper = objectMapper;
        this.clock = clock;
    }

    /**
     * @param tenant            the studio, bound as the current tenant
     * @param leadId            the Enquiry the DM became
     * @param igUsername        the Customer's Instagram username: their conversation
     * @param recipientId       Meta's id for the Customer, scoped to the studio's account
     * @param language          the language the DM is written in
     * @param customerMessageAt when the Customer wrote it, by Meta; null if unknown
     * @return whether a reply was queued
     */
    @SuppressWarnings("checkstyle:ParameterNumber")
    public boolean queueFor(Tenant tenant, UUID leadId, String igUsername, String recipientId,
                            CustomerLanguage language, Instant customerMessageAt) {
        Instant now = clock.instant();
        boolean alreadyReplied = leadService.hasInstagramAutomatedReply(igUsername);
        if (!AutomatedReplyRule.shouldReply(
                tenant.isInstagramAutomatedReplyEnabled(), alreadyReplied, customerMessageAt, now)) {
            LOG.atInfo().addKeyValue(LogFields.LEAD_ID, leadId)
                .log("No Automated reply for this Enquiry: switched off, already sent, or outside the window");
            return false;
        }
        if (tenant.customerFacingName() == null) {
            // The label says who the reply is from (ADR-006); a studio with no
            // name the Customer would know gets none until it sets one.
            LOG.atInfo().addKeyValue(LogFields.LEAD_ID, leadId)
                .log("No Automated reply for this Enquiry: the studio has no name to sign it with");
            return false;
        }

        Instant closesAt = AutomatedReplyRule.windowClosesAt(customerMessageAt, now);
        boolean queued = outbox.enqueue(new OutboxEntry(
            QUEUE,
            KIND,
            tenant.getId(),
            payload(leadId, recipientId, language),
            null,
            PRIORITY,
            // Past the window Meta refuses the message, so a reply still queued
            // then is dropped rather than retried (OutboxWorker).
            OffsetDateTime.ofInstant(closesAt, ZoneOffset.UTC),
            // Keyed by conversation, not by Enquiry: two DMs from one Customer
            // handled at once both pass the check above, and the key's unique
            // constraint is what keeps the second reply out.
            KIND + ":" + tenant.getId() + ":" + recipientId));
        if (queued) {
            leadService.markInstagramAutomatedReply(leadId, OffsetDateTime.ofInstant(now, ZoneOffset.UTC));
        }
        return queued;
    }

    /** Ids and the language only; the text is rendered when it is sent (ADR-005 §3). */
    private String payload(UUID leadId, String recipientId, CustomerLanguage language) {
        try {
            return objectMapper.writeValueAsString(new Payload(leadId, recipientId, language.code()));
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Could not write the Automated reply job", ex);
        }
    }

    /** What a queued reply stores. Field names are the stored JSON; rename only after the queue drains. */
    record Payload(UUID leadId, String recipientId, String language) {}
}
