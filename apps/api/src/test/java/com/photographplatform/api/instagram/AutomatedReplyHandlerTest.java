package com.photographplatform.api.instagram;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.photographplatform.api.common.outbox.OutboxJob;
import com.photographplatform.api.entitlement.config.EntitlementProperties;
import com.photographplatform.api.entitlement.domain.Capability;
import com.photographplatform.api.entitlement.service.EntitlementService;
import com.photographplatform.api.instagram.application.AutomatedReplyHandler;
import com.photographplatform.api.instagram.application.AutomatedReplyService;
import com.photographplatform.api.instagram.domain.InstagramConnection;
import com.photographplatform.api.instagram.domain.InstagramConnectionStatus;
import com.photographplatform.api.instagram.infrastructure.InstagramConnectionRepository;
import com.photographplatform.api.instagram.infrastructure.MetaCredentialRejectedException;
import com.photographplatform.api.instagram.infrastructure.MetaInstagramClient;
import com.photographplatform.api.instagram.infrastructure.MetaUnavailableException;
import com.photographplatform.api.lead.service.LeadService;
import com.photographplatform.api.payment.config.PaymentProperties;
import com.photographplatform.api.tenant.domain.Plan;
import com.photographplatform.api.tenant.domain.Tenant;
import com.photographplatform.api.tenant.repository.TenantRepository;
import com.photographplatform.api.tenant.service.PublicTenantResolver;
import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.transaction.PlatformTransactionManager;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * {@link AutomatedReplyHandler}: a queued reply is rendered from the studio as
 * it is at send time, and dropped when what allowed it no longer holds.
 */
class AutomatedReplyHandlerTest {

    private static final Instant NOW = Instant.parse("2026-12-04T10:00:00Z");
    private static final UUID TENANT_ID = UUID.randomUUID();
    private static final UUID LEAD_ID = UUID.randomUUID();
    private static final String SENDER_ID = "998877";
    private static final String TOKEN = "studio-token";

    private InstagramConnectionRepository connections;
    private MetaInstagramClient meta;
    private LeadService leadService;
    private Tenant studio;
    private InstagramConnection connection;
    private AutomatedReplyHandler handler;

    @BeforeEach
    void setUp() {
        connections = mock(InstagramConnectionRepository.class);
        meta = mock(MetaInstagramClient.class);
        leadService = mock(LeadService.class);
        when(leadService.exists(LEAD_ID)).thenReturn(true);

        studio = new Tenant("anna-foto", "anna@example.de");
        studio.setPlan(Plan.PRO);
        studio.setBusinessName("Anna Fotografie");
        studio.setLegalName("Anna Beispiel");
        TenantRepository tenantRepository = mock(TenantRepository.class);
        when(tenantRepository.findById(TENANT_ID)).thenReturn(Optional.of(studio));
        when(tenantRepository.require(TENANT_ID)).thenReturn(studio);

        connection = new InstagramConnection(TENANT_ID, "17841400000001", TOKEN,
            OffsetDateTime.ofInstant(NOW, ZoneOffset.UTC));
        when(connections.findByTenantId(TENANT_ID)).thenReturn(Optional.of(connection));
        when(connections.findById(connection.getId())).thenReturn(Optional.of(connection));

        Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);
        EntitlementService entitlements = new EntitlementService(
            entitlementProperties(), new PaymentProperties(), tenantRepository, clock);
        handler = new AutomatedReplyHandler(connections, meta, new PublicTenantResolver(tenantRepository, null),
            entitlements, leadService, new ObjectMapper(), mock(PlatformTransactionManager.class), clock,
            "https://fotolio.example");
    }

    @Test
    void itSendsTheLabelledReplyInTheCustomersLanguage() throws Exception {
        handler.handle(job("de"));

        ArgumentCaptor<String> text = ArgumentCaptor.forClass(String.class);
        verify(meta).sendText(eq(SENDER_ID), text.capture(), eq(TOKEN));
        assertThat(text.getValue()).startsWith("Automatische Antwort von Anna Fotografie\n")
            .contains("https://fotolio.example/r/anna-foto?ref=ig")
            .contains("Datenschutz: Anna Beispiel verarbeitet")
            .endsWith("https://fotolio.example/p/anna-foto/datenschutz");
    }

    @Test
    void anEnglishCustomerGetsTheEnglishReply() throws Exception {
        handler.handle(job("en"));

        ArgumentCaptor<String> text = ArgumentCaptor.forClass(String.class);
        verify(meta).sendText(eq(SENDER_ID), text.capture(), eq(TOKEN));
        assertThat(text.getValue()).startsWith("Automated reply from Anna Fotografie\n");
    }

    @Test
    void withoutALegalNameThePrivacyLineNamesTheStudio() throws Exception {
        studio.setLegalName(null);

        handler.handle(job("de"));

        ArgumentCaptor<String> text = ArgumentCaptor.forClass(String.class);
        verify(meta).sendText(eq(SENDER_ID), text.capture(), eq(TOKEN));
        assertThat(text.getValue()).contains("Datenschutz: Anna Fotografie verarbeitet");
    }

    @Test
    void aStudioThatSwitchedItOffSinceSendsNothing() throws Exception {
        studio.setInstagramAutomatedReplyEnabled(false);

        handler.handle(job("de"));

        verify(meta, never()).sendText(anyString(), anyString(), anyString());
    }

    @Test
    void aDisconnectedStudioSendsNothing() throws Exception {
        connection.disconnect();

        handler.handle(job("de"));

        verify(meta, never()).sendText(anyString(), anyString(), anyString());
    }

    @Test
    void aStudioNoLongerOnAPlanWithInstagramSendsNothing() throws Exception {
        studio.setPlan(Plan.STARTER);

        handler.handle(job("de"));

        verify(meta, never()).sendText(anyString(), anyString(), anyString());
    }

    @Test
    void anErasedEnquiryGetsNoReply() throws Exception {
        when(leadService.exists(LEAD_ID)).thenReturn(false);

        handler.handle(job("de"));

        verify(meta, never()).sendText(anyString(), anyString(), anyString());
    }

    @Test
    void aRejectedCredentialFlagsTheConnectionAndIsNotRetried() throws Exception {
        doThrow(new MetaCredentialRejectedException("revoked"))
            .when(meta).sendText(anyString(), anyString(), anyString());

        handler.handle(job("de"));

        assertThat(connection.getStatus()).isEqualTo(InstagramConnectionStatus.NEEDS_RECONNECT);
        verify(connections).save(connection);
    }

    @Test
    void metaNotAnsweringIsRetried() {
        doThrow(new MetaUnavailableException("down"))
            .when(meta).sendText(anyString(), anyString(), anyString());

        assertThatThrownBy(() -> handler.handle(job("de"))).isInstanceOf(MetaUnavailableException.class);
    }

    private static OutboxJob job(String language) {
        return new OutboxJob(UUID.randomUUID(), AutomatedReplyService.KIND, TENANT_ID,
            "{\"leadId\":\"" + LEAD_ID + "\",\"recipientId\":\"" + SENDER_ID + "\",\"language\":\"" + language + "\"}",
            null, 5, 1, OffsetDateTime.ofInstant(NOW.plusSeconds(3600), ZoneOffset.UTC));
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
