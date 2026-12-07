package com.photographplatform.api.instagram.application;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.photographplatform.api.common.domain.CustomerLanguage;
import com.photographplatform.api.common.logging.LogFields;
import com.photographplatform.api.common.outbox.OutboxHandler;
import com.photographplatform.api.common.outbox.OutboxJob;
import com.photographplatform.api.entitlement.domain.Capability;
import com.photographplatform.api.entitlement.service.EntitlementService;
import com.photographplatform.api.instagram.domain.AutomatedReply;
import com.photographplatform.api.instagram.domain.InstagramConnection;
import com.photographplatform.api.instagram.domain.InstagramConnectionStatus;
import com.photographplatform.api.instagram.infrastructure.InstagramConnectionRepository;
import com.photographplatform.api.instagram.infrastructure.MetaCredentialRejectedException;
import com.photographplatform.api.instagram.infrastructure.MetaInstagramClient;
import com.photographplatform.api.lead.service.LeadService;
import com.photographplatform.api.tenant.domain.Tenant;
import com.photographplatform.api.tenant.service.PublicTenantResolver;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.util.UriUtils;

/**
 * Sends a queued Automated reply into the Customer's DM conversation.
 *
 * <p>Rendered here, at send time, from the studio as it is now, like {@code
 * EmailDeliveryHandler}: the outbox holds ids, never the text. A reply past
 * Meta's 24-hour window never reaches this class; its job expires at the
 * window's end and the worker drops it.
 *
 * <p>Dropped without sending, and without a retry, when what allowed it at
 * queue time no longer holds: the studio switched the reply off, disconnected
 * Instagram, left the plan that has it, or erased the Enquiry.
 *
 * <p>At least once, as ADR-005 says of every job: a worker that dies after
 * Meta accepted the message but before the row is deleted sends it again.
 * Meta offers no idempotency key to stop that.
 */
@Component
public class AutomatedReplyHandler implements OutboxHandler {

    private static final Logger LOG = LoggerFactory.getLogger(AutomatedReplyHandler.class);

    private final InstagramConnectionRepository connections;
    private final MetaInstagramClient meta;
    private final PublicTenantResolver tenants;
    private final EntitlementService entitlementService;
    private final LeadService leadService;
    private final ObjectMapper objectMapper;
    private final TransactionTemplate freshTransaction;
    private final Clock clock;
    private final String webBaseUrl;

    @SuppressWarnings("checkstyle:ParameterNumber")
    public AutomatedReplyHandler(
        InstagramConnectionRepository connections,
        MetaInstagramClient meta,
        PublicTenantResolver tenants,
        EntitlementService entitlementService,
        LeadService leadService,
        ObjectMapper objectMapper,
        PlatformTransactionManager transactionManager,
        Clock clock,
        @Value("${app.web.base-url:http://localhost:3000}") String webBaseUrl
    ) {
        this.connections = connections;
        this.meta = meta;
        this.tenants = tenants;
        this.entitlementService = entitlementService;
        this.leadService = leadService;
        this.objectMapper = objectMapper;
        this.freshTransaction = new TransactionTemplate(transactionManager);
        this.clock = clock;
        this.webBaseUrl = webBaseUrl;
    }

    @Override
    public String kind() {
        return AutomatedReplyService.KIND;
    }

    @Override
    public void handle(OutboxJob job) throws Exception {
        AutomatedReplyService.Payload payload =
            objectMapper.readValue(job.payloadJson(), AutomatedReplyService.Payload.class);
        UUID tenantId = job.tenantId();

        // Read in a transaction of its own, started with the job's tenant
        // already bound, so RLS applies; closed again before Meta is called.
        Outgoing outgoing = freshTransaction.execute(status -> prepare(tenantId, payload));
        if (outgoing == null) {
            return;
        }

        try {
            meta.sendText(payload.recipientId(), outgoing.reply().text(), outgoing.accessToken());
        } catch (MetaCredentialRejectedException ex) {
            // A retry would get the same answer. Flagged for a reconnect, as
            // the webhook does, so the studio learns of it from its settings.
            freshTransaction.executeWithoutResult(status -> connections.findById(outgoing.connectionId())
                .filter(c -> c.getStatus() == InstagramConnectionStatus.CONNECTED)
                .ifPresent(c -> {
                    c.markNeedsReconnect(OffsetDateTime.now(clock));
                    connections.save(c);
                }));
            LOG.atWarn().addKeyValue(LogFields.INSTAGRAM_CONNECTION_ID, outgoing.connectionId())
                .addKeyValue(LogFields.LEAD_ID, payload.leadId())
                .log("Meta rejected the studio's Instagram credential; the Automated reply was not sent");
            return;
        }
        LOG.atInfo().addKeyValue(LogFields.LEAD_ID, payload.leadId())
            .log("Automated reply sent into an Instagram DM conversation");
    }

    /** The reply and how to send it, or null when it should be dropped. */
    private Outgoing prepare(UUID tenantId, AutomatedReplyService.Payload payload) {
        InstagramConnection connection = connections.findByTenantId(tenantId).orElse(null);
        if (connection == null || connection.getStatus() != InstagramConnectionStatus.CONNECTED
            || connection.getAccessToken() == null) {
            return drop(payload, "the studio's Instagram connection is not live");
        }
        Tenant tenant = tenants.requireById(tenantId);
        if (!tenant.isInstagramAutomatedReplyEnabled()) {
            return drop(payload, "the studio switched it off");
        }
        if (!entitlementService.forTenant(tenant).has(Capability.INSTAGRAM_AUTOMATION)
            || !entitlementService.accessFor(tenant).writable()) {
            return drop(payload, "the studio's plan does not include it right now");
        }
        if (!leadService.exists(payload.leadId())) {
            return drop(payload, "the Enquiry was erased");
        }
        String studioName = tenant.customerFacingName();
        if (studioName == null) {
            return drop(payload, "the studio has no name to sign it with");
        }
        String legalName = tenant.getLegalName() == null || tenant.getLegalName().isBlank()
            ? studioName : tenant.getLegalName().strip();
        String subdomain = UriUtils.encodePathSegment(tenant.getSubdomain(), StandardCharsets.UTF_8);
        AutomatedReply reply = new AutomatedReply(
            CustomerLanguage.fromCode(payload.language()),
            studioName,
            legalName,
            webBaseUrl + "/r/" + subdomain + "?ref=ig",
            webBaseUrl + "/p/" + subdomain + "/datenschutz");
        return new Outgoing(reply, connection.getId(), connection.getAccessToken());
    }

    private static Outgoing drop(AutomatedReplyService.Payload payload, String reason) {
        LOG.atInfo().addKeyValue(LogFields.LEAD_ID, payload.leadId())
            .log("Automated reply dropped: {}", reason);
        return null;
    }

    /** The token goes to Meta only. */
    private record Outgoing(AutomatedReply reply, UUID connectionId, String accessToken) {
        @Override
        public String toString() {
            return "Outgoing[connectionId=" + connectionId + "]";
        }
    }
}
