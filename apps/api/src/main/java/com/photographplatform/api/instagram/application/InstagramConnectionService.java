package com.photographplatform.api.instagram.application;

import com.photographplatform.api.audit.service.AuditService;
import com.photographplatform.api.common.exception.ConflictException;
import com.photographplatform.api.common.exception.UpstreamServiceException;
import com.photographplatform.api.common.logging.LogFields;
import com.photographplatform.api.common.security.SecurityUtils;
import com.photographplatform.api.entitlement.domain.Capability;
import com.photographplatform.api.entitlement.service.EntitlementService;
import com.photographplatform.api.instagram.config.InstagramProperties;
import com.photographplatform.api.instagram.domain.InstagramConnection;
import com.photographplatform.api.instagram.domain.InstagramConnectionStatus;
import com.photographplatform.api.instagram.infrastructure.InstagramConnectionRepository;
import com.photographplatform.api.instagram.infrastructure.MetaCredential;
import com.photographplatform.api.instagram.infrastructure.MetaCredentialRejectedException;
import com.photographplatform.api.instagram.infrastructure.MetaInstagramClient;
import com.photographplatform.api.instagram.infrastructure.MetaUnavailableException;
import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Objects;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * A studio connects its Instagram professional account, sees whether the
 * connection still works, and disconnects it. Same shape as {@code
 * payment.service.StripeConnectService}: the provider hosts the sign-in, and
 * Fotolio keeps an account id and a token.
 *
 * <p>No method here holds a transaction across a call to Meta, for the reason
 * {@code StripeConnectService#refreshStatus} gives: a slow provider must not
 * hold a pooled connection the rest of the product is waiting for. Each method
 * reads, calls Meta with no transaction open, then re-reads and writes.
 */
@Service
public class InstagramConnectionService {

    private static final Logger LOG = LoggerFactory.getLogger(InstagramConnectionService.class);

    /** Reading the account's profile and receiving and answering its DMs. Nothing else. */
    static final String SCOPES = "instagram_business_basic,instagram_business_manage_messages";

    /** Long enough to sign in at Meta, short enough that a leaked link is soon useless. */
    private static final Duration STATE_TTL = Duration.ofMinutes(15);

    static final String ACTION_CONNECTED = "INSTAGRAM_CONNECTED";
    static final String ACTION_DISCONNECTED = "INSTAGRAM_DISCONNECTED";
    static final String ENTITY_TYPE = "INSTAGRAM_CONNECTION";

    private final InstagramConnectionRepository connections;
    private final MetaInstagramClient meta;
    private final InstagramProperties props;
    private final EntitlementService entitlementService;
    private final AuditService auditService;
    private final Clock clock;
    private final String webBaseUrl;
    private final TransactionTemplate transactionTemplate;

    public InstagramConnectionService(
        InstagramConnectionRepository connections,
        MetaInstagramClient meta,
        InstagramProperties props,
        EntitlementService entitlementService,
        AuditService auditService,
        Clock clock,
        @Value("${app.web.base-url:http://localhost:3000}") String webBaseUrl,
        PlatformTransactionManager transactionManager
    ) {
        this.connections = connections;
        this.meta = meta;
        this.props = props;
        this.entitlementService = entitlementService;
        this.auditService = auditService;
        this.clock = clock;
        this.webBaseUrl = webBaseUrl;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    /**
     * Where to send the browser to sign in with Instagram. Nothing is stored:
     * the connection is made in {@link #completeConnection} once Meta sends the
     * studio back.
     */
    public String startConnection() {
        requireCapabilityAndWritable();
        requireConfigured();
        UUID tenantId = SecurityUtils.requireCurrentTenantId();
        UUID userId = SecurityUtils.requireCurrentUserId();
        String state = ConnectState.issue(tenantId, userId, clock.instant().plus(STATE_TTL), props.getAppSecret());
        return UriComponentsBuilder.fromUriString(props.getAuthorizeUrl())
            .queryParam("client_id", props.getAppId())
            .queryParam("redirect_uri", redirectUri())
            .queryParam("response_type", "code")
            .queryParam("scope", SCOPES)
            .queryParam("state", state)
            .encode()
            .build()
            .toUriString();
    }

    /** Meta sent the studio back with a sign-in code: turn it into a stored connection. */
    public InstagramConnectionSummary completeConnection(String code, String state, String ipAddress) {
        requireCapabilityAndWritable();
        requireConfigured();
        UUID tenantId = SecurityUtils.requireCurrentTenantId();
        UUID userId = SecurityUtils.requireCurrentUserId();
        if (!ConnectState.isValid(state, tenantId, userId, clock.instant(), props.getAppSecret())) {
            throw new IllegalArgumentException(
                "This Instagram sign-in has expired or was not started here. Please connect again.");
        }

        MetaCredential credential;
        try {
            credential = meta.exchangeCode(code, redirectUri());
        } catch (MetaCredentialRejectedException ex) {
            throw new IllegalArgumentException(
                "Instagram did not accept this sign-in. Please connect again.", ex);
        } catch (MetaUnavailableException ex) {
            throw new UpstreamServiceException("instagram",
                "Instagram didn't answer just now. Please try connecting again in a moment.", ex);
        }

        OffsetDateTime now = OffsetDateTime.now(clock);
        InstagramConnection saved = Objects.requireNonNull(transactionTemplate.execute(status -> {
            InstagramConnection connection = connections.findByTenantId(tenantId)
                .map(existing -> {
                    existing.reconnect(credential.instagramAccountId(), credential.accessToken(), now);
                    return existing;
                })
                .orElseGet(() -> new InstagramConnection(
                    tenantId, credential.instagramAccountId(), credential.accessToken(), now));
            try {
                return connections.saveAndFlush(connection);
            } catch (DataIntegrityViolationException ex) {
                String cause = String.valueOf(ex.getMostSpecificCause().getMessage());
                if (cause.contains("uq_instagram_connections_live_account")) {
                    throw new ConflictException(
                        "This Instagram account is already connected to another studio.");
                }
                // Two first sign-ins of the same studio finishing at once (a
                // double-submitted callback, two tabs): both saw no row and
                // both inserted. The other one won; this is not a 500.
                if (cause.contains("uq_instagram_connections_tenant")) {
                    throw new ConflictException(
                        "Instagram was just connected for this studio. Please reload to see it.");
                }
                throw ex;
            }
        }));

        auditService.log(ACTION_CONNECTED, ENTITY_TYPE, saved.getId(), tenantId, userId, ipAddress);
        LOG.atInfo().addKeyValue(LogFields.INSTAGRAM_CONNECTION_ID, saved.getId())
            .log("Instagram connected");
        return InstagramConnectionSummary.of(true, saved);
    }

    /**
     * The connection as it stands, checked with Meta first when Fotolio
     * believes it works. A token Meta rejects marks the connection {@code
     * NEEDS_RECONNECT}; Meta not answering leaves it as it was, because an
     * outage says nothing about the studio's credential.
     */
    public InstagramConnectionSummary status() {
        entitlementService.requireCapabilityForCurrentTenant(Capability.INSTAGRAM_AUTOMATION);
        UUID tenantId = SecurityUtils.requireCurrentTenantId();
        boolean configured = props.isConfigured();

        InstagramConnection current = transactionTemplate.execute(
            status -> connections.findByTenantId(tenantId).orElse(null));
        if (!configured || current == null || current.getStatus() != InstagramConnectionStatus.CONNECTED
            || current.getAccessToken() == null) {
            return InstagramConnectionSummary.of(configured, current);
        }

        String checkedToken = current.getAccessToken();
        Verdict verdict = askMetaAbout(checkedToken);
        if (verdict == Verdict.NO_ANSWER) {
            LOG.atWarn().addKeyValue(LogFields.INSTAGRAM_CONNECTION_ID, current.getId())
                .log("Could not check the Instagram connection with Meta; showing the last known status");
            return InstagramConnectionSummary.of(true, current);
        }
        boolean accepted = verdict == Verdict.ACCEPTED;

        OffsetDateTime now = OffsetDateTime.now(clock);
        InstagramConnection updated = transactionTemplate.execute(status -> {
            InstagramConnection fresh = connections.findByTenantId(tenantId).orElse(null);
            // The studio may have disconnected or signed in again while Meta
            // was being asked; the verdict is about the token checked, not
            // about whatever the row holds now.
            if (fresh == null || !Objects.equals(fresh.getAccessToken(), checkedToken)) {
                return fresh;
            }
            if (accepted) {
                fresh.markChecked(now);
            } else {
                fresh.markNeedsReconnect(now);
            }
            return connections.save(fresh);
        });
        if (!accepted) {
            LOG.atInfo().addKeyValue(LogFields.INSTAGRAM_CONNECTION_ID, current.getId())
                .log("Meta rejected the stored Instagram credential; the connection needs a reconnect");
        }
        return InstagramConnectionSummary.of(true, updated);
    }

    /**
     * Ends the connection and drops the token. Idempotent.
     *
     * <p>Neither plan-gated nor blocked for a read-only studio, on purpose: a
     * studio that dropped to Starter, or whose subscription lapsed, must still
     * be able to make Fotolio stop holding a credential for its Instagram
     * account. Disconnecting only ever takes access away.
     */
    public InstagramConnectionSummary disconnect(String ipAddress) {
        UUID tenantId = SecurityUtils.requireCurrentTenantId();
        UUID userId = SecurityUtils.requireCurrentUserId();

        InstagramConnection connection = transactionTemplate.execute(status -> {
            InstagramConnection existing = connections.findByTenantId(tenantId).orElse(null);
            if (existing == null || existing.getStatus() == InstagramConnectionStatus.DISCONNECTED) {
                return existing;
            }
            existing.disconnect();
            InstagramConnection saved = connections.save(existing);
            auditService.log(ACTION_DISCONNECTED, ENTITY_TYPE, saved.getId(), tenantId, userId, ipAddress);
            LOG.atInfo().addKeyValue(LogFields.INSTAGRAM_CONNECTION_ID, saved.getId())
                .log("Instagram disconnected");
            return saved;
        });
        return InstagramConnectionSummary.of(props.isConfigured(), connection);
    }

    private enum Verdict { ACCEPTED, REJECTED, NO_ANSWER }

    private Verdict askMetaAbout(String accessToken) {
        try {
            meta.verifyToken(accessToken);
            return Verdict.ACCEPTED;
        } catch (MetaCredentialRejectedException ex) {
            return Verdict.REJECTED;
        } catch (MetaUnavailableException ex) {
            return Verdict.NO_ANSWER;
        }
    }

    private void requireCapabilityAndWritable() {
        entitlementService.requireCapabilityForCurrentTenant(Capability.INSTAGRAM_AUTOMATION);
        entitlementService.requireWritableCurrentTenant();
    }

    private void requireConfigured() {
        if (!props.isConfigured()) {
            throw new ConflictException(
                "Instagram is not available on this deployment — no Meta app is configured");
        }
    }

    private String redirectUri() {
        String configured = props.getRedirectUri();
        return configured != null && !configured.isBlank()
            ? configured
            : webBaseUrl + "/settings/instagram/callback";
    }
}
