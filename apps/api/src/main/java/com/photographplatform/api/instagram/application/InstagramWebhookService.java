package com.photographplatform.api.instagram.application;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.photographplatform.api.common.config.TenantContext;
import com.photographplatform.api.common.domain.CustomerLanguage;
import com.photographplatform.api.common.exception.ConflictException;
import com.photographplatform.api.common.logging.LogFields;
import com.photographplatform.api.common.logging.MdcScope;
import com.photographplatform.api.entitlement.domain.Capability;
import com.photographplatform.api.entitlement.service.EntitlementService;
import com.photographplatform.api.instagram.config.InstagramProperties;
import com.photographplatform.api.instagram.domain.DmEnquiryRule;
import com.photographplatform.api.instagram.domain.DmLanguage;
import com.photographplatform.api.instagram.domain.IncomingDm;
import com.photographplatform.api.instagram.domain.InstagramConnection;
import com.photographplatform.api.instagram.domain.InstagramConnectionStatus;
import com.photographplatform.api.instagram.infrastructure.InstagramConnectionRepository;
import com.photographplatform.api.instagram.infrastructure.MetaCredentialRejectedException;
import com.photographplatform.api.instagram.infrastructure.MetaInstagramClient;
import com.photographplatform.api.instagram.infrastructure.MetaProfile;
import com.photographplatform.api.instagram.infrastructure.ProcessedInstagramMessageRepository;
import com.photographplatform.api.lead.service.LeadService;
import com.photographplatform.api.tenant.domain.Tenant;
import com.photographplatform.api.tenant.service.PublicTenantResolver;
import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Supplier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Inbound Instagram webhooks: a DM to a studio's connected account becomes an
 * Enquiry in its inbox, if {@link DmEnquiryRule} says it should. Same shape as
 * {@code payment.service.StripeWebhookService}: verify the signature, derive
 * the tenant from the delivery, then claim the message and act on it in one
 * transaction started only once the tenant is bound.
 *
 * <p>Everything about a DM that does not become an Enquiry is dropped (#176):
 * the text is never stored, and no log line here carries it, a username or a
 * sender id. Ids of Fotolio's own rows and Meta's message id only.
 */
@Service
public class InstagramWebhookService {

    private static final Logger LOG = LoggerFactory.getLogger(InstagramWebhookService.class);

    private final InstagramConnectionRepository connections;
    private final ProcessedInstagramMessageRepository processedMessages;
    private final MetaInstagramClient meta;
    private final InstagramProperties props;
    private final EntitlementService entitlementService;
    private final PublicTenantResolver tenants;
    private final LeadService leadService;
    private final AutomatedReplyService automatedReplies;
    private final ObjectMapper objectMapper;
    private final TransactionTemplate freshTransaction;
    private final Clock clock;

    @SuppressWarnings("checkstyle:ParameterNumber")
    public InstagramWebhookService(
        InstagramConnectionRepository connections,
        ProcessedInstagramMessageRepository processedMessages,
        MetaInstagramClient meta,
        InstagramProperties props,
        EntitlementService entitlementService,
        PublicTenantResolver tenants,
        LeadService leadService,
        AutomatedReplyService automatedReplies,
        ObjectMapper objectMapper,
        PlatformTransactionManager transactionManager,
        Clock clock
    ) {
        this.connections = connections;
        this.processedMessages = processedMessages;
        this.meta = meta;
        this.props = props;
        this.entitlementService = entitlementService;
        this.tenants = tenants;
        this.leadService = leadService;
        this.automatedReplies = automatedReplies;
        this.objectMapper = objectMapper;
        this.freshTransaction = new TransactionTemplate(transactionManager);
        this.clock = clock;
    }

    /**
     * Meta's subscription handshake: echo the challenge back if the verify
     * token is the one configured. Empty when it is not, or none is set.
     */
    public Optional<String> confirmSubscription(String mode, String verifyToken, String challenge) {
        String expected = props.getWebhookVerifyToken();
        if (expected == null || expected.isBlank() || !"subscribe".equals(mode)
            || !WebhookSignature.constantTimeEquals(expected, verifyToken) || challenge == null) {
            return Optional.empty();
        }
        return Optional.of(challenge);
    }

    /** Verifies Meta's signature, then handles each message in the delivery once. */
    public void handle(String payload, String signatureHeader) {
        if (!props.isConfigured()) {
            throw new IllegalStateException("Instagram app secret not configured");
        }
        if (!WebhookSignature.matches(payload, signatureHeader, props.getAppSecret())) {
            throw new ConflictException("Invalid Instagram webhook signature");
        }
        for (IncomingDm dm : parse(payload)) {
            process(dm);
        }
    }

    private void process(IncomingDm dm) {
        // The part of the rule the message alone decides goes first: an echo
        // or a reaction is dropped before Meta is asked who sent it.
        if (!DmEnquiryRule.isFromCustomer(dm)) {
            return;
        }
        UUID tenantId = freshTransaction.execute(
            status -> connections.findTenantByInstagramAccountId(dm.accountId()).orElse(null));
        if (tenantId == null) {
            // Not connected here, or disconnected: Meta still delivers until the
            // app's subscription is removed. Nothing of it is kept.
            LOG.debug("Ignoring an Instagram DM for an account no studio has connected");
            return;
        }
        try (MdcScope scope = MdcScope.open().with(LogFields.TENANT_ID, tenantId)) {
            inTenant(tenantId, () -> {
                processForStudio(dm, tenantId);
                return null;
            });
        }
    }

    private void processForStudio(IncomingDm dm, UUID tenantId) {
        Studio studio = freshTransaction.execute(status -> activeStudio(tenantId));
        if (studio == null) {
            return;
        }

        // Asked of Meta with no transaction open, for the reason
        // InstagramConnectionService gives: a slow Meta must not hold a pooled
        // connection. Unavailable propagates, so Meta redelivers later.
        MetaProfile sender;
        try {
            sender = meta.profileOf(dm.senderId(), studio.accessToken());
        } catch (MetaCredentialRejectedException ex) {
            // The studio's token no longer works. Marked here, as the status
            // check would: otherwise every later DM is dropped the same way
            // until someone happens to open the settings page, and the studio
            // never learns it must reconnect. Without the sender there is no
            // Enquiry to record, and a retry would get the same answer.
            freshTransaction.executeWithoutResult(status -> connections.findById(studio.connectionId())
                .filter(c -> c.getStatus() == InstagramConnectionStatus.CONNECTED)
                .ifPresent(c -> {
                    c.markNeedsReconnect(OffsetDateTime.now(clock));
                    connections.save(c);
                }));
            LOG.atWarn().addKeyValue(LogFields.INSTAGRAM_CONNECTION_ID, studio.connectionId())
                .log("Meta rejected the studio's Instagram credential; a DM could not be imported");
            return;
        }

        freshTransaction.executeWithoutResult(status -> {
            boolean hasOpenEnquiry = leadService.hasOpenInstagramEnquiry(sender.username());
            if (!DmEnquiryRule.becomesEnquiry(dm, hasOpenEnquiry)) {
                return;
            }
            // Claimed only once the DM qualifies: one that does not leaves no
            // row at all (#176), and dropping it again on a redelivery is
            // harmless. The claim shares the Enquiry's transaction, so a
            // failure below rolls it back and Meta's redelivery gets another
            // go; a concurrent copy blocks on the key and then sees it taken.
            if (processedMessages.tryClaim(tenantId, dm.messageId()) == 0) {
                LOG.atInfo().addKeyValue(LogFields.INSTAGRAM_MESSAGE_ID, dm.messageId())
                    .log("Ignoring an Instagram DM already processed");
                return;
            }
            String name = sender.name() != null ? sender.name() : sender.username();
            CustomerLanguage language = DmLanguage.of(dm.text());
            UUID leadId = leadService.createFromInstagramDm(
                studio.tenant(), name, sender.username(), dm.messageId(), dm.text(), language);
            LOG.atInfo().addKeyValue(LogFields.LEAD_ID, leadId)
                .addKeyValue(LogFields.INSTAGRAM_MESSAGE_ID, dm.messageId())
                .log("An Instagram DM became an Enquiry");
            // Queued in this transaction, sent later by the outbox (ADR-005):
            // never a call to Meta while this one holds a connection.
            automatedReplies.queueFor(
                studio.tenant(), leadId, sender.username(), dm.senderId(), language, dm.sentAt());
        });
    }

    /**
     * The studio, if Fotolio should import its DMs right now: connected (not
     * needing a reconnect), on a plan with the Instagram feature, and able to
     * write. Null otherwise; the DM is then dropped like any other.
     */
    private Studio activeStudio(UUID tenantId) {
        InstagramConnection connection = connections.findByTenantId(tenantId).orElse(null);
        if (connection == null || connection.getStatus() != InstagramConnectionStatus.CONNECTED
            || connection.getAccessToken() == null) {
            LOG.debug("Ignoring an Instagram DM for a studio whose connection is not live");
            return null;
        }
        Tenant tenant = tenants.requireById(tenantId);
        if (!entitlementService.forTenant(tenant).has(Capability.INSTAGRAM_AUTOMATION)
            || !entitlementService.accessFor(tenant).writable()) {
            LOG.atInfo().addKeyValue(LogFields.INSTAGRAM_CONNECTION_ID, connection.getId())
                .log("Ignoring an Instagram DM for a studio whose plan does not import DMs right now");
            return null;
        }
        return new Studio(tenant, connection.getId(), connection.getAccessToken());
    }

    /** What processing one DM needs to know about its studio. The token goes to Meta only. */
    private record Studio(Tenant tenant, UUID connectionId, String accessToken) {
        @Override
        public String toString() {
            return "Studio[tenantId=" + tenant.getId() + ", connectionId=" + connectionId + "]";
        }
    }

    /**
     * The messages in a delivery, in Meta's shape: {@code entry[].messaging[]}
     * with {@code sender}, {@code recipient} and {@code message}. Anything else
     * in it (reads, reactions, postbacks) has no {@code message.mid} and is
     * skipped here.
     */
    private List<IncomingDm> parse(String payload) {
        JsonNode root;
        try {
            root = objectMapper.readTree(payload);
        } catch (JsonProcessingException ex) {
            // No cause: Jackson quotes the offending input, which is a DM.
            throw new IllegalArgumentException("Unreadable Instagram webhook payload");
        }
        List<IncomingDm> messages = new ArrayList<>();
        if (root == null || !"instagram".equals(root.path("object").asText())) {
            return messages;
        }
        for (JsonNode entry : root.path("entry")) {
            String accountId = entry.path("id").asText(null);
            for (JsonNode event : entry.path("messaging")) {
                JsonNode message = event.path("message");
                String messageId = message.path("mid").asText(null);
                if (accountId == null || messageId == null || messageId.isBlank()) {
                    continue;
                }
                messages.add(new IncomingDm(
                    accountId,
                    event.path("sender").path("id").asText(null),
                    messageId,
                    message.path("text").asText(null),
                    message.path("is_echo").asBoolean(false),
                    sentAt(event.path("timestamp"))));
            }
        }
        return messages;
    }

    /**
     * When the sender wrote the message. Meta's samples give {@code timestamp}
     * in milliseconds for some products and in seconds for others; a value
     * below 10^11 cannot be milliseconds of any date since 1973, so it is read
     * as seconds. Null when absent: the Automated reply's window then cannot
     * be known, and none is sent.
     */
    private static Instant sentAt(JsonNode timestamp) {
        if (!timestamp.canConvertToLong() || timestamp.asLong() <= 0) {
            return null;
        }
        long value = timestamp.asLong();
        return value < 100_000_000_000L ? Instant.ofEpochSecond(value) : Instant.ofEpochMilli(value);
    }

    /**
     * Binds the tenant for {@code action}, then clears it. Each transaction
     * inside is started after the binding, so {@code TenantRoutingDataSource}
     * sees it when the connection is acquired; see {@code StripeWebhookService}.
     */
    private static <T> T inTenant(UUID tenantId, Supplier<T> action) {
        TenantContext.setTenant(tenantId.toString());
        try {
            return action.get();
        } finally {
            TenantContext.clear();
        }
    }
}
