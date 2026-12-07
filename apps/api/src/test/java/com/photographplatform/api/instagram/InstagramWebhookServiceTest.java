package com.photographplatform.api.instagram;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.photographplatform.api.common.config.TenantContext;
import com.photographplatform.api.common.domain.CustomerLanguage;
import com.photographplatform.api.common.exception.ConflictException;
import com.photographplatform.api.entitlement.config.EntitlementProperties;
import com.photographplatform.api.entitlement.domain.Capability;
import com.photographplatform.api.entitlement.service.EntitlementService;
import com.photographplatform.api.instagram.application.AutomatedReplyService;
import com.photographplatform.api.instagram.application.InstagramWebhookService;
import com.photographplatform.api.instagram.config.InstagramProperties;
import com.photographplatform.api.instagram.domain.InstagramConnection;
import com.photographplatform.api.instagram.domain.InstagramConnectionStatus;
import com.photographplatform.api.instagram.infrastructure.InstagramConnectionRepository;
import com.photographplatform.api.instagram.infrastructure.MetaCredentialRejectedException;
import com.photographplatform.api.instagram.infrastructure.MetaInstagramClient;
import com.photographplatform.api.instagram.infrastructure.MetaProfile;
import com.photographplatform.api.instagram.infrastructure.MetaUnavailableException;
import com.photographplatform.api.instagram.infrastructure.ProcessedInstagramMessageRepository;
import com.photographplatform.api.lead.service.LeadService;
import com.photographplatform.api.payment.config.PaymentProperties;
import com.photographplatform.api.tenant.domain.Plan;
import com.photographplatform.api.tenant.domain.Tenant;
import com.photographplatform.api.tenant.repository.TenantRepository;
import com.photographplatform.api.tenant.service.PublicTenantResolver;
import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.HexFormat;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.PlatformTransactionManager;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * {@link InstagramWebhookService} with Meta, the database and {@code lead}
 * mocked out, and the real plan gate and signature check.
 */
class InstagramWebhookServiceTest {

    private static final String SECRET = "meta-app-secret";
    private static final String ACCOUNT_ID = "17841400000001";
    private static final String SENDER_ID = "998877";
    private static final String MID = "aWdfZAG1faXRlbToxOklHTWVzc2FnZAUlEOjE3";
    private static final String TOKEN = "studio-token";
    private static final UUID TENANT_ID = UUID.randomUUID();
    private static final Instant NOW = Instant.parse("2026-12-04T10:00:00Z");
    /** The {@code timestamp} {@link #dm} carries, in seconds. */
    private static final Instant SENT_AT = Instant.ofEpochSecond(1764842400);
    private static final UUID LEAD_ID = UUID.randomUUID();

    private InstagramConnectionRepository connections;
    private ProcessedInstagramMessageRepository processed;
    private MetaInstagramClient meta;
    private LeadService leadService;
    private AutomatedReplyService automatedReplies;
    private Tenant studio;
    private InstagramConnection connection;
    private InstagramProperties props;
    private InstagramWebhookService service;

    @BeforeEach
    void setUp() {
        connections = mock(InstagramConnectionRepository.class);
        processed = mock(ProcessedInstagramMessageRepository.class);
        meta = mock(MetaInstagramClient.class);
        leadService = mock(LeadService.class);
        automatedReplies = mock(AutomatedReplyService.class);
        when(leadService.createFromInstagramDm(any(), anyString(), anyString(), anyString(), anyString(), any()))
            .thenReturn(LEAD_ID);

        props = new InstagramProperties();
        props.setAppId("meta-app-id");
        props.setAppSecret(SECRET);
        props.setWebhookVerifyToken("verify-me");

        studio = new Tenant("anna-foto", "anna@example.de");
        studio.setPlan(Plan.PRO);
        TenantRepository tenantRepository = mock(TenantRepository.class);
        when(tenantRepository.findById(TENANT_ID)).thenReturn(Optional.of(studio));
        when(tenantRepository.require(TENANT_ID)).thenReturn(studio);

        connection = new InstagramConnection(
            TENANT_ID, ACCOUNT_ID, TOKEN, OffsetDateTime.ofInstant(NOW, ZoneOffset.UTC));
        when(connections.findTenantByInstagramAccountId(ACCOUNT_ID)).thenReturn(Optional.of(TENANT_ID));
        when(connections.findByTenantId(TENANT_ID)).thenReturn(Optional.of(connection));
        when(connections.findById(connection.getId())).thenReturn(Optional.of(connection));
        when(processed.tryClaim(TENANT_ID, MID)).thenReturn(1);
        when(meta.profileOf(SENDER_ID, TOKEN)).thenReturn(new MetaProfile("maria.k", "Maria Kellner"));

        Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);
        EntitlementService entitlements = new EntitlementService(
            entitlementProperties(), new PaymentProperties(), tenantRepository, clock);
        service = new InstagramWebhookService(connections, processed, meta, props, entitlements,
            new PublicTenantResolver(tenantRepository, null), leadService, automatedReplies, new ObjectMapper(),
            mock(PlatformTransactionManager.class), clock);
    }

    @AfterEach
    void tearDown() {
        TenantContext.clear();
    }

    @Test
    void aQualifyingDmCreatesExactlyOneEnquiry() {
        deliver(dm("Hallo! Habt ihr im Juni noch Termine frei?", false));

        verify(leadService, times(1)).createFromInstagramDm(
            studio, "Maria Kellner", "maria.k", MID, "Hallo! Habt ihr im Juni noch Termine frei?",
            CustomerLanguage.DE);
        verify(processed).tryClaim(TENANT_ID, MID);
        assertThat(TenantContext.getTenant()).isNull();
    }

    @Test
    void anEnquiryFromADmQueuesTheAutomatedReplyInTheDmsLanguage() {
        deliver(dm("Hi! Do you have availability for a wedding in June?", false));

        verify(leadService).createFromInstagramDm(studio, "Maria Kellner", "maria.k", MID,
            "Hi! Do you have availability for a wedding in June?", CustomerLanguage.EN);
        verify(automatedReplies).queueFor(studio, LEAD_ID, "maria.k", SENDER_ID, CustomerLanguage.EN, SENT_AT);
    }

    @Test
    void aTimestampInMillisecondsIsReadAsMilliseconds() {
        deliver(dm("Hallo!", false).replace("\"timestamp\":1764842400", "\"timestamp\":1764842400123"));

        verify(automatedReplies).queueFor(studio, LEAD_ID, "maria.k", SENDER_ID, CustomerLanguage.DE,
            Instant.ofEpochMilli(1764842400123L));
    }

    @Test
    void aFollowUpQueuesNoSecondReply() {
        when(leadService.hasOpenInstagramEnquiry("maria.k")).thenReturn(true);

        deliver(dm("Und noch eine Frage", false));

        verifyNoInteractions(automatedReplies);
    }

    @Test
    void theUsernameStandsInForAMissingDisplayName() {
        when(meta.profileOf(SENDER_ID, TOKEN)).thenReturn(new MetaProfile("maria.k", null));

        deliver(dm("Preis für ein Portrait?", false));

        verify(leadService).createFromInstagramDm(
            studio, "maria.k", "maria.k", MID, "Preis für ein Portrait?", CustomerLanguage.DE);
    }

    @Test
    void aFollowUpFromSomeoneWithAnOpenEnquiryStoresNothing() {
        when(leadService.hasOpenInstagramEnquiry("maria.k")).thenReturn(true);

        deliver(dm("Und noch eine Frage", false));

        verify(leadService, never())
            .createFromInstagramDm(any(), anyString(), anyString(), anyString(), anyString(), any());
        // #176: not even the message id is kept for a DM that is not an Enquiry.
        verifyNoInteractions(processed);
    }

    @Test
    void theStudiosOwnMessageStoresNothing() {
        deliver(dm("Danke, wir melden uns!", true));

        verifyNoInteractions(leadService, meta, processed);
    }

    @Test
    void aDmWithoutTextStoresNothing() {
        deliver("{\"object\":\"instagram\",\"entry\":[{\"id\":\"" + ACCOUNT_ID + "\",\"messaging\":[{"
            + "\"sender\":{\"id\":\"" + SENDER_ID + "\"},\"recipient\":{\"id\":\"" + ACCOUNT_ID + "\"},"
            + "\"message\":{\"mid\":\"" + MID + "\",\"attachments\":[{\"type\":\"image\"}]}}]}]}");

        verifyNoInteractions(leadService, meta, processed);
    }

    @Test
    void anUnknownAccountIsIgnored() {
        when(connections.findTenantByInstagramAccountId(ACCOUNT_ID)).thenReturn(Optional.empty());

        deliver(dm("Hallo!", false));

        verifyNoInteractions(leadService, meta, processed);
    }

    @Test
    void aDisconnectedStudioIsIgnored() {
        connection.disconnect();

        deliver(dm("Hallo!", false));

        verifyNoInteractions(leadService, meta, processed);
    }

    @Test
    void aStudioThatMustReconnectIsIgnored() {
        connection.markNeedsReconnect(OffsetDateTime.ofInstant(NOW, ZoneOffset.UTC));

        deliver(dm("Hallo!", false));

        verifyNoInteractions(leadService, meta, processed);
    }

    @Test
    void aStudioOnStarterIsIgnored() {
        studio.setPlan(Plan.STARTER);

        deliver(dm("Hallo!", false));

        verifyNoInteractions(leadService, meta, processed);
    }

    @Test
    void aMessageAlreadyClaimedIsNotImportedAgain() {
        when(processed.tryClaim(TENANT_ID, MID)).thenReturn(0);

        deliver(dm("Hallo!", false));

        verify(leadService, never())
            .createFromInstagramDm(any(), anyString(), anyString(), anyString(), anyString(), any());
    }

    @Test
    void aRejectedCredentialDropsTheDmWithoutAClaim() {
        when(meta.profileOf(SENDER_ID, TOKEN)).thenThrow(new MetaCredentialRejectedException("revoked"));

        deliver(dm("Hallo!", false));

        verifyNoInteractions(leadService, processed);
        assertThat(connection.getStatus()).isEqualTo(InstagramConnectionStatus.NEEDS_RECONNECT);
        verify(connections).save(connection);
    }

    @Test
    void metaNotAnsweringFailsTheDeliverySoMetaRetries() {
        when(meta.profileOf(SENDER_ID, TOKEN)).thenThrow(new MetaUnavailableException("down"));

        assertThatThrownBy(() -> deliver(dm("Hallo!", false))).isInstanceOf(MetaUnavailableException.class);
        verifyNoInteractions(leadService, processed);
        assertThat(TenantContext.getTenant()).isNull();
    }

    @Test
    void aForgedSignatureIsRefusedBeforeAnythingIsRead() {
        String payload = dm("Hallo!", false);

        assertThatThrownBy(() -> service.handle(payload, sign(payload, "someone-elses-secret")))
            .isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> service.handle(payload, "sha256=not-hex"))
            .isInstanceOf(ConflictException.class);
        verifyNoInteractions(connections, leadService, meta, processed);
    }

    @Test
    void theSubscriptionHandshakeEchoesTheChallengeOnlyForTheRightToken() {
        assertThat(service.confirmSubscription("subscribe", "verify-me", "1158201444")).contains("1158201444");
        assertThat(service.confirmSubscription("subscribe", "wrong", "1158201444")).isEmpty();
        assertThat(service.confirmSubscription("unsubscribe", "verify-me", "1158201444")).isEmpty();

        props.setWebhookVerifyToken("");
        assertThat(service.confirmSubscription("subscribe", "", "1158201444")).isEmpty();
    }

    // ── fixtures ──────────────────────────────────────────────────────────────

    private void deliver(String payload) {
        service.handle(payload, sign(payload, SECRET));
    }

    private static String dm(String text, boolean echo) {
        String sender = echo ? ACCOUNT_ID : SENDER_ID;
        String recipient = echo ? SENDER_ID : ACCOUNT_ID;
        return "{\"object\":\"instagram\",\"entry\":[{\"time\":1764842400,\"id\":\"" + ACCOUNT_ID + "\","
            + "\"messaging\":[{\"sender\":{\"id\":\"" + sender + "\"},\"recipient\":{\"id\":\"" + recipient + "\"},"
            + "\"timestamp\":1764842400,\"message\":{\"mid\":\"" + MID + "\",\"text\":\"" + text + "\""
            + (echo ? ",\"is_echo\":true" : "") + "}}]}]}";
    }

    /** Signed the way Meta signs, written out here rather than borrowed from the code under test. */
    static String sign(String payload, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return "sha256=" + HexFormat.of().formatHex(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException | InvalidKeyException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private static EntitlementProperties entitlementProperties() {
        EntitlementProperties props = new EntitlementProperties();
        Map<Plan, EntitlementProperties.PlanConfig> tiers = new EnumMap<>(Plan.class);
        for (Plan plan : Plan.values()) {
            EntitlementProperties.PlanConfig config = new EntitlementProperties.PlanConfig();
            config.setCapabilities(plan == Plan.STARTER
                ? EnumSet.noneOf(Capability.class)
                : EnumSet.of(Capability.INSTAGRAM_AUTOMATION));
            tiers.put(plan, config);
        }
        props.setTiers(tiers);
        return props;
    }
}
