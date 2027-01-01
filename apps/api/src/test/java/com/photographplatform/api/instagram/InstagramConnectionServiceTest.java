package com.photographplatform.api.instagram;

import com.photographplatform.api.audit.service.AuditService;
import com.photographplatform.api.common.config.TenantContext;
import com.photographplatform.api.common.exception.AccountReadOnlyException;
import com.photographplatform.api.common.exception.ConflictException;
import com.photographplatform.api.common.exception.PlanUpgradeRequiredException;
import com.photographplatform.api.common.exception.UpstreamServiceException;
import com.photographplatform.api.entitlement.config.EntitlementProperties;
import com.photographplatform.api.entitlement.domain.Capability;
import com.photographplatform.api.entitlement.service.EntitlementService;
import com.photographplatform.api.instagram.application.InstagramConnectionService;
import com.photographplatform.api.instagram.application.InstagramConnectionSummary;
import com.photographplatform.api.instagram.config.InstagramProperties;
import com.photographplatform.api.instagram.domain.InstagramConnection;
import com.photographplatform.api.instagram.domain.InstagramConnectionStatus;
import com.photographplatform.api.instagram.infrastructure.InstagramConnectionRepository;
import com.photographplatform.api.instagram.infrastructure.MetaCredential;
import com.photographplatform.api.instagram.infrastructure.MetaCredentialRejectedException;
import com.photographplatform.api.instagram.infrastructure.MetaInstagramClient;
import com.photographplatform.api.instagram.infrastructure.MetaUnavailableException;
import com.photographplatform.api.payment.config.PaymentProperties;
import com.photographplatform.api.tenant.domain.Plan;
import com.photographplatform.api.tenant.domain.Tenant;
import com.photographplatform.api.tenant.repository.TenantRepository;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.web.util.UriComponentsBuilder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * {@link InstagramConnectionService} with Meta and the database mocked out and
 * the real plan gate, over a studio whose plan each test chooses.
 */
class InstagramConnectionServiceTest {

    private static final UUID TENANT_ID = UUID.randomUUID();
    private static final UUID USER_ID = UUID.randomUUID();
    private static final String IP = "203.0.113.9";
    private static final Instant NOW = Instant.parse("2026-12-04T10:00:00Z");
    private static final OffsetDateTime NOW_UTC = OffsetDateTime.ofInstant(NOW, ZoneOffset.UTC);

    private InstagramConnectionRepository connections;
    private MetaInstagramClient meta;
    private AuditService auditService;
    private InstagramProperties props;
    private Tenant studio;
    private MutableClock clock;
    private InstagramConnectionService service;

    @BeforeEach
    void setUp() {
        connections = mock(InstagramConnectionRepository.class);
        meta = mock(MetaInstagramClient.class);
        auditService = mock(AuditService.class);
        when(connections.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(connections.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));

        props = new InstagramProperties();
        props.setAppId("meta-app-id");
        props.setAppSecret("meta-app-secret");

        studio = new Tenant("anna-foto", "anna@example.de");
        studio.setPlan(Plan.PRO);
        TenantRepository tenantRepository = mock(TenantRepository.class);
        when(tenantRepository.findById(TENANT_ID)).thenReturn(Optional.of(studio));

        clock = new MutableClock(NOW);
        EntitlementService entitlements = new EntitlementService(
            entitlementProperties(), new PaymentProperties(), tenantRepository, clock);

        service = new InstagramConnectionService(connections, meta, props, entitlements, auditService,
            clock, "https://app.fotolio.test", mock(PlatformTransactionManager.class));

        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(USER_ID.toString(), null));
        TenantContext.setTenant(TENANT_ID.toString());
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        TenantContext.clear();
    }

    // ── connect ───────────────────────────────────────────────────────────────

    @Test
    void startingSendsTheStudioToInstagramWithItsOwnStateAndTheWebCallback() {
        Map<String, String> query = query(service.startConnection());

        assertThat(query).containsEntry("client_id", "meta-app-id")
            .containsEntry("response_type", "code")
            .containsEntry("redirect_uri", "https://app.fotolio.test/settings/instagram/callback");
        assertThat(query.get("scope")).contains("instagram_business_manage_messages");
        assertThat(query.get("state")).isNotBlank();
        verify(connections, never()).save(any());
    }

    @Test
    void theCallbackStoresTheConnectionAndAuditsIt() {
        String state = stateFromStart();
        when(meta.exchangeCode("the-code", "https://app.fotolio.test/settings/instagram/callback"))
            .thenReturn(new MetaCredential("1784001", "long-lived-token"));

        InstagramConnectionSummary summary = service.completeConnection("the-code", state, IP);

        assertThat(summary.status()).isEqualTo(InstagramConnectionStatus.CONNECTED);
        assertThat(summary.instagramAccountId()).isEqualTo("1784001");
        assertThat(summary.connectedAt()).isEqualTo(NOW_UTC);
        verify(connections).saveAndFlush(any(InstagramConnection.class));
        verify(auditService).log(eq("INSTAGRAM_CONNECTED"), eq("INSTAGRAM_CONNECTION"), any(),
            eq(TENANT_ID), eq(USER_ID), eq(IP));
    }

    @Test
    void connectingAgainReusesTheStudiosRow() {
        InstagramConnection old = new InstagramConnection(TENANT_ID, "1784001", "old-token", NOW_UTC.minusDays(30));
        old.markNeedsReconnect(NOW_UTC.minusDays(1));
        when(connections.findByTenantId(TENANT_ID)).thenReturn(Optional.of(old));
        when(meta.exchangeCode(anyString(), anyString())).thenReturn(new MetaCredential("1784001", "fresh-token"));

        service.completeConnection("code", stateFromStart(), IP);

        assertThat(old.getStatus()).isEqualTo(InstagramConnectionStatus.CONNECTED);
        assertThat(old.getAccessToken()).isEqualTo("fresh-token");
        verify(connections).saveAndFlush(old);
    }

    @Test
    void twoFirstCallbacksAtOnceAreAConflictNotAServerError() {
        when(meta.exchangeCode(anyString(), anyString())).thenReturn(new MetaCredential("1784001", "token"));
        when(connections.saveAndFlush(any())).thenThrow(new DataIntegrityViolationException("insert failed",
            new RuntimeException("duplicate key violates unique constraint \"uq_instagram_connections_tenant\"")));

        assertThatThrownBy(() -> service.completeConnection("code", stateFromStart(), IP))
            .isInstanceOf(ConflictException.class);
        verify(auditService, never()).log(anyString(), anyString(), any(), any(), any(), any());
    }

    @Test
    void aStateIssuedToAnotherUserIsRefusedBeforeMetaIsAsked() {
        String state = stateFromStart();
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(UUID.randomUUID().toString(), null));

        assertThatThrownBy(() -> service.completeConnection("code", state, IP))
            .isInstanceOf(IllegalArgumentException.class);
        verify(meta, never()).exchangeCode(anyString(), anyString());
    }

    @Test
    void anExpiredStateIsRefused() {
        String state = stateFromStart();
        clock.advance(Duration.ofMinutes(16));

        assertThatThrownBy(() -> service.completeConnection("code", state, IP))
            .isInstanceOf(IllegalArgumentException.class);
        verify(meta, never()).exchangeCode(anyString(), anyString());
    }

    @Test
    void aTamperedStateIsRefused() {
        String state = stateFromStart();
        String tampered = "x" + state.substring(1);

        assertThatThrownBy(() -> service.completeConnection("code", tampered, IP))
            .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void aCodeMetaRejectsIsTheStudiosToRetryNotAnOutage() {
        when(meta.exchangeCode(anyString(), anyString()))
            .thenThrow(new MetaCredentialRejectedException("rejected"));

        assertThatThrownBy(() -> service.completeConnection("spent-code", stateFromStart(), IP))
            .isInstanceOf(IllegalArgumentException.class);
        verify(connections, never()).saveAndFlush(any());
    }

    @Test
    void metaNotAnsweringTheCallbackIsAnUpstreamFailure() {
        when(meta.exchangeCode(anyString(), anyString())).thenThrow(new MetaUnavailableException("down"));

        assertThatThrownBy(() -> service.completeConnection("code", stateFromStart(), IP))
            .isInstanceOf(UpstreamServiceException.class);
        verify(auditService, never()).log(any(), any(), any(), any(), any(), any());
    }

    @Test
    void withoutAMetaAppConnectingIsRefused() {
        props.setAppSecret("");

        assertThatThrownBy(service::startConnection).isInstanceOf(ConflictException.class);
    }

    // ── plan gate and lock ────────────────────────────────────────────────────

    @Test
    void aStarterStudioIsAskedToUpgradeEverywhereButDisconnect() {
        studio.setPlan(Plan.STARTER);

        assertThatThrownBy(service::startConnection).isInstanceOf(PlanUpgradeRequiredException.class)
            .satisfies(ex -> assertThat(((PlanUpgradeRequiredException) ex).getCapability())
                .isEqualTo("INSTAGRAM_AUTOMATION"));
        assertThatThrownBy(() -> service.completeConnection("code", "state", IP))
            .isInstanceOf(PlanUpgradeRequiredException.class);
        assertThatThrownBy(service::status).isInstanceOf(PlanUpgradeRequiredException.class);
        verify(meta, never()).exchangeCode(anyString(), anyString());
    }

    @Test
    void aLockedStudioCannotConnect() {
        studio.setTrialEndsAt(NOW_UTC.minusDays(1));

        assertThatThrownBy(service::startConnection).isInstanceOf(AccountReadOnlyException.class);
    }

    // ── status ────────────────────────────────────────────────────────────────

    @Test
    void aStudioThatNeverConnectedHasNoStatus() {
        InstagramConnectionSummary summary = service.status();

        assertThat(summary.platformConfigured()).isTrue();
        assertThat(summary.status()).isNull();
        verify(meta, never()).verifyToken(anyString());
    }

    @Test
    void aWorkingTokenIsCheckedAndStaysConnected() {
        InstagramConnection connection = connected();
        clock.advance(Duration.ofHours(2));

        InstagramConnectionSummary summary = service.status();

        verify(meta).verifyToken("token");
        assertThat(summary.status()).isEqualTo(InstagramConnectionStatus.CONNECTED);
        assertThat(connection.getLastCheckedAt()).isEqualTo(NOW_UTC.plusHours(2));
    }

    @Test
    void aRevokedTokenMarksTheConnectionNeedsReconnect() {
        InstagramConnection connection = connected();
        doThrow(new MetaCredentialRejectedException("code 190")).when(meta).verifyToken("token");

        InstagramConnectionSummary summary = service.status();

        assertThat(summary.status()).isEqualTo(InstagramConnectionStatus.NEEDS_RECONNECT);
        assertThat(connection.getStatus()).isEqualTo(InstagramConnectionStatus.NEEDS_RECONNECT);
        verify(connections).save(connection);
    }

    @Test
    void metaBeingDownSaysNothingAboutTheToken() {
        InstagramConnection connection = connected();
        doThrow(new MetaUnavailableException("timeout")).when(meta).verifyToken("token");

        InstagramConnectionSummary summary = service.status();

        assertThat(summary.status()).isEqualTo(InstagramConnectionStatus.CONNECTED);
        verify(connections, never()).save(any());
        assertThat(connection.getLastCheckedAt()).isEqualTo(NOW_UTC);
    }

    @Test
    void aConnectionAlreadyNeedingReconnectIsNotCheckedAgain() {
        InstagramConnection connection = connected();
        connection.markNeedsReconnect(NOW_UTC);

        assertThat(service.status().status()).isEqualTo(InstagramConnectionStatus.NEEDS_RECONNECT);
        verify(meta, never()).verifyToken(anyString());
    }

    // ── disconnect ────────────────────────────────────────────────────────────

    @Test
    void disconnectingDropsTheTokenAndAuditsIt() {
        InstagramConnection connection = connected();

        InstagramConnectionSummary summary = service.disconnect(IP);

        assertThat(summary.status()).isEqualTo(InstagramConnectionStatus.DISCONNECTED);
        assertThat(connection.getAccessToken()).isNull();
        verify(connections).save(connection);
        verify(auditService).log(eq("INSTAGRAM_DISCONNECTED"), eq("INSTAGRAM_CONNECTION"), any(),
            eq(TENANT_ID), eq(USER_ID), eq(IP));
    }

    @Test
    void disconnectingTwiceAuditsOnce() {
        connected().disconnect();

        service.disconnect(IP);

        verify(connections, never()).save(any());
        verify(auditService, never()).log(any(), any(), any(), any(), any(), any());
    }

    @Test
    void aStudioThatDroppedToStarterCanStillDisconnect() {
        InstagramConnection connection = connected();
        studio.setPlan(Plan.STARTER);

        service.disconnect(IP);

        assertThat(connection.getStatus()).isEqualTo(InstagramConnectionStatus.DISCONNECTED);
    }

    // ── helpers ───────────────────────────────────────────────────────────────

    private InstagramConnection connected() {
        InstagramConnection connection = new InstagramConnection(TENANT_ID, "1784001", "token", NOW_UTC);
        when(connections.findByTenantId(TENANT_ID)).thenReturn(Optional.of(connection));
        return connection;
    }

    private String stateFromStart() {
        return query(service.startConnection()).get("state");
    }

    private static Map<String, String> query(String url) {
        return UriComponentsBuilder.fromUriString(url).build().getQueryParams().toSingleValueMap()
            .entrySet().stream()
            .collect(Collectors.toMap(Map.Entry::getKey,
                e -> URLDecoder.decode(e.getValue(), StandardCharsets.UTF_8)));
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

    /** A fixed clock a test can move forward, to expire a connect state. */
    private static final class MutableClock extends Clock {
        private Instant instant;

        MutableClock(Instant instant) {
            this.instant = instant;
        }

        void advance(Duration duration) {
            instant = instant.plus(duration);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return instant;
        }
    }
}
