package com.photographplatform.api.billing;

import com.photographplatform.api.IntegrationTestBase;
import com.photographplatform.api.audit.service.AuditService;
import com.photographplatform.api.billing.config.BillingProperties;
import com.photographplatform.api.billing.dto.StartCheckoutRequest;
import com.photographplatform.api.billing.service.BillingService;
import com.photographplatform.api.billing.service.BillingWebhookService;
import com.photographplatform.api.common.cache.GateCache;
import com.photographplatform.api.common.config.TenantContext;
import com.photographplatform.api.common.exception.ConflictException;
import com.photographplatform.api.common.exception.ErrorCode;
import com.photographplatform.api.entitlement.service.EntitlementService;
import com.photographplatform.api.payment.repository.ProcessedStripeEventRepository;
import com.photographplatform.api.tenant.domain.Plan;
import com.photographplatform.api.tenant.domain.SubscriptionStatus;
import com.photographplatform.api.tenant.domain.Tenant;
import com.photographplatform.api.tenant.repository.TenantRepository;
import com.stripe.StripeClient;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.EnumMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.catchThrowable;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

/**
 * One Studio, one subscription — against the real {@code tenants} row.
 *
 * <p>Checkout always opens a <em>new</em> Stripe subscription, and the webhook
 * keeps one per Studio. Before this, a subscribed Studio choosing another plan
 * paid twice, and the deletion of either subscription locked an account the
 * other was still paying for. These pin both halves of the fix: the API
 * refuses the second checkout, and the webhook refuses to let a stranger
 * subscription overwrite the live one.
 *
 * <p>The services are built by hand around the real repositories and
 * transaction manager so Stripe can be a mock and the webhook a signed secret
 * of our own; the test context configures neither.
 */
class BillingSubscriptionIT extends IntegrationTestBase {

    private static final String SECRET = "whsec_it_secret";
    private static final String PRICE_PRO = "price_pro_monthly";
    private static final String PRICE_STUDIO = "price_studio_monthly";
    private static final long PERIOD_END = 1_790_000_000L;

    @Autowired private TenantRepository tenantRepository;
    @Autowired private ProcessedStripeEventRepository processedEvents;
    @Autowired private EntitlementService entitlementService;
    @Autowired private AuditService auditService;
    @Autowired private GateCache gateCache;
    @Autowired private PlatformTransactionManager transactionManager;

    private StripeClient stripe;
    private BillingService billingService;
    private BillingWebhookService webhookService;

    @BeforeEach
    void setUp() {
        BillingProperties properties = new BillingProperties();
        properties.setWebhookSecret(SECRET);
        Map<Plan, BillingProperties.PlanPrices> prices = new EnumMap<>(Plan.class);
        prices.put(Plan.STARTER, prices("price_starter_monthly", "price_starter_yearly"));
        prices.put(Plan.PRO, prices(PRICE_PRO, "price_pro_yearly"));
        prices.put(Plan.STUDIO, prices(PRICE_STUDIO, "price_studio_yearly"));
        properties.setPrices(prices);

        stripe = mock(StripeClient.class);
        billingService = new BillingService(Optional.of(stripe), tenantRepository,
            entitlementService, properties, auditService, transactionManager, Clock.systemUTC());
        webhookService = new BillingWebhookService(
            tenantRepository, processedEvents, properties, auditService, gateCache);
    }

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
        TenantContext.clear();
    }

    // ── checkout ────────────────────────────────────────────────────────

    @ParameterizedTest
    @ValueSource(strings = {"TRIALING", "ACTIVE", "PAST_DUE", "UNPAID", "INCOMPLETE"})
    void checkoutWithALiveSubscriptionIs409AndNeverReachesStripe(String status) {
        UUID tenantId = tenantWith("sub_live", SubscriptionStatus.valueOf(status), Plan.PRO);
        actAs(tenantId);

        assertThatThrownBy(() -> billingService.startCheckout(
                new StartCheckoutRequest("STUDIO", "MONTHLY"), "203.0.113.5"))
            .isInstanceOfSatisfying(ConflictException.class, ex ->
                assertThat(ex.getCode()).isEqualTo(ErrorCode.SUBSCRIPTION_ALREADY_LIVE));

        verifyNoInteractions(stripe);
    }

    /**
     * Our own trial reads TRIALING too, and a lapsed or cancelled Studio must
     * be able to buy again — the trialled plan included. Reaching Stripe's
     * checkout is the proof the guard let the request through.
     */
    @Test
    void checkoutWithoutALiveSubscriptionGetsPastTheGuard() {
        UUID ownTrial = tenantWith(null, SubscriptionStatus.TRIALING, Plan.PRO);
        UUID cancelled = tenantWith("sub_old", SubscriptionStatus.CANCELED, Plan.PRO);

        for (UUID tenantId : new UUID[] {ownTrial, cancelled}) {
            actAs(tenantId);
            // The bare mock answers checkout() with null; what follows it fails.
            assertThat(catchThrowable(() -> billingService.startCheckout(
                    new StartCheckoutRequest("PRO", "MONTHLY"), "203.0.113.5")))
                .isNotInstanceOf(ConflictException.class);
        }
        verify(stripe, times(2)).checkout();
    }

    @Test
    void billingStatusReportsWhetherTheSubscriptionIsLive() {
        actAs(tenantWith(null, SubscriptionStatus.TRIALING, Plan.PRO));
        assertThat(billingService.getStatus().liveSubscription()).isFalse();

        actAs(tenantWith("sub_live", SubscriptionStatus.TRIALING, Plan.PRO));
        assertThat(billingService.getStatus().liveSubscription()).isTrue();
    }

    // ── webhook ─────────────────────────────────────────────────────────

    @ParameterizedTest
    @ValueSource(strings = {
        "customer.subscription.created",
        "customer.subscription.updated",
        "customer.subscription.deleted"})
    void anEventForAnotherSubscriptionChangesNothingWhileTheStoredOneIsLive(String type) {
        UUID tenantId = tenantWith("sub_live", SubscriptionStatus.ACTIVE, Plan.PRO);

        deliver(type, "sub_stranger", tenantId, PRICE_STUDIO, "active");

        Tenant tenant = tenantRepository.findById(tenantId).orElseThrow();
        assertThat(tenant.getStripeSubscriptionId()).isEqualTo("sub_live");
        assertThat(tenant.getSubscriptionStatus()).isEqualTo(SubscriptionStatus.ACTIVE);
        assertThat(tenant.plan()).isEqualTo(Plan.PRO);
    }

    @Test
    void anEventForTheStoredSubscriptionStillApplies() {
        UUID tenantId = tenantWith("sub_live", SubscriptionStatus.ACTIVE, Plan.PRO);

        deliver("customer.subscription.updated", "sub_live", tenantId, PRICE_STUDIO, "active");

        assertThat(tenantRepository.findById(tenantId).orElseThrow().plan())
            .isEqualTo(Plan.STUDIO);
    }

    @Test
    void aNewSubscriptionAfterACancelledOneIsAccepted() {
        UUID tenantId = tenantWith("sub_old", SubscriptionStatus.CANCELED, Plan.PRO);

        deliver("customer.subscription.created", "sub_new", tenantId, PRICE_STUDIO, "active");

        Tenant tenant = tenantRepository.findById(tenantId).orElseThrow();
        assertThat(tenant.getStripeSubscriptionId()).isEqualTo("sub_new");
        assertThat(tenant.getSubscriptionStatus()).isEqualTo(SubscriptionStatus.ACTIVE);
        assertThat(tenant.plan()).isEqualTo(Plan.STUDIO);
    }

    /**
     * A first payment that expired leaves a dead subscription. It used to be
     * stored as INCOMPLETE — live — and the Studio could never check out again.
     */
    @Test
    void anExpiredFirstPaymentLeavesTheStudioFreeToSubscribeAgain() {
        UUID tenantId = tenantWith(null, SubscriptionStatus.TRIALING, Plan.PRO);

        deliver("customer.subscription.updated", "sub_expired", tenantId, PRICE_PRO,
            "incomplete_expired");

        Tenant tenant = tenantRepository.findById(tenantId).orElseThrow();
        assertThat(tenant.getSubscriptionStatus()).isEqualTo(SubscriptionStatus.CANCELED);
        assertThat(tenant.hasLiveSubscription()).isFalse();
    }

    // ── helpers ─────────────────────────────────────────────────────────

    private static BillingProperties.PlanPrices prices(String monthly, String yearly) {
        BillingProperties.PlanPrices p = new BillingProperties.PlanPrices();
        p.setMonthly(monthly);
        p.setYearly(yearly);
        return p;
    }

    private UUID tenantWith(String subscriptionId, SubscriptionStatus status, Plan plan) {
        Tenant tenant = new Tenant(
            "billing-it-" + UUID.randomUUID(), "billing-" + UUID.randomUUID() + "@example.test");
        tenant.setPlan(plan);
        tenant.setStripeCustomerId("cus_" + UUID.randomUUID());
        tenant.applySubscription(subscriptionId, status,
            OffsetDateTime.now(ZoneOffset.UTC).plusDays(20));
        return tenantRepository.save(tenant).getId();
    }

    private void actAs(UUID tenantId) {
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(UUID.randomUUID().toString(), null));
        TenantContext.setTenant(tenantId.toString());
    }

    /** In one transaction, as the {@code @Transactional} bean would run it. */
    private void deliver(
        String type, String subscriptionId, UUID tenantId, String priceId, String status) {
        String payload = StripeEventFixture.subscriptionEvent(
            "evt_" + UUID.randomUUID(), type, subscriptionId, "cus_unknown",
            tenantId.toString(), priceId, status, PERIOD_END);
        new TransactionTemplate(transactionManager).executeWithoutResult(tx ->
            webhookService.handle(payload, StripeEventFixture.signature(payload, SECRET)));
    }
}
