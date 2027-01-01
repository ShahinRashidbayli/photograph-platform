package com.photographplatform.api.billing;

import com.photographplatform.api.IntegrationTestBase;
import com.photographplatform.api.audit.service.AuditService;
import com.photographplatform.api.billing.config.BillingProperties;
import com.photographplatform.api.billing.service.BillingWebhookService;
import com.photographplatform.api.common.cache.GateCache;
import com.photographplatform.api.payment.repository.ProcessedStripeEventRepository;
import com.photographplatform.api.tenant.domain.Plan;
import com.photographplatform.api.tenant.domain.SubscriptionStatus;
import com.photographplatform.api.tenant.domain.Tenant;
import com.photographplatform.api.tenant.repository.TenantRepository;
import com.stripe.StripeClient;
import com.stripe.service.SubscriptionService;
import java.util.EnumMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.PlatformTransactionManager;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * Subscription events delivered out of order, against the real database.
 *
 * <p>Stripe does not promise delivery order, so the webhook applies the
 * subscription as Stripe holds it now rather than the copy inside the event.
 * The Stripe client is a stub whose {@code retrieve} returns that current
 * state; everything on our side of the wire (signature, claim, tenant row) is
 * real.
 *
 * <p>The service is assembled here from the shared context's beans rather
 * than by overriding the Stripe client and billing properties on the context:
 * an override would give this class its own cached Spring context, and with it
 * another connection pool against a Postgres container that has none to spare.
 */
class BillingWebhookIT extends IntegrationTestBase {

    private static final String SECRET = "whsec_billing_it_only";
    private static final String PRICE_STARTER = "price_it_starter_monthly";
    private static final String PRICE_PRO = "price_it_pro_monthly";
    private static final long PERIOD_END = 1_790_000_000L;

    @Autowired private TenantRepository tenantRepository;
    @Autowired private ProcessedStripeEventRepository processedEventRepository;
    @Autowired private AuditService auditService;
    @Autowired private GateCache gateCache;
    @Autowired private PlatformTransactionManager transactionManager;

    private StripeClient stripeClient;
    private BillingWebhookService webhookService;

    @BeforeEach
    void wireService() {
        BillingProperties properties = new BillingProperties();
        properties.setWebhookSecret(SECRET);
        Map<Plan, BillingProperties.PlanPrices> prices = new EnumMap<>(Plan.class);
        prices.put(Plan.STARTER, planPrices(PRICE_STARTER, "price_it_starter_yearly"));
        prices.put(Plan.PRO, planPrices(PRICE_PRO, "price_it_pro_yearly"));
        prices.put(Plan.STUDIO, planPrices("price_it_studio_monthly", "price_it_studio_yearly"));
        properties.setPrices(prices);

        stripeClient = mock(StripeClient.class);
        webhookService = new BillingWebhookService(
            tenantRepository, processedEventRepository, properties, auditService, gateCache,
            Optional.of(stripeClient), transactionManager);
    }

    @Test
    void anOlderUpdatedEventArrivingLastLeavesTheStudioActiveOnPro() throws Exception {
        Tenant created = new Tenant(
            "billing-it-" + UUID.randomUUID(), "billing-" + UUID.randomUUID() + "@example.test");
        created.setPlan(Plan.STARTER);
        UUID tenantId = tenantRepository.save(created).getId();
        String subscriptionId = "sub_it_" + UUID.randomUUID().toString().substring(0, 8);

        SubscriptionService subscriptions = mock(SubscriptionService.class);
        when(stripeClient.subscriptions()).thenReturn(subscriptions);
        when(subscriptions.retrieve(subscriptionId)).thenReturn(StripeEventFixture.subscription(
            subscriptionId, "cus_it", tenantId.toString(), PRICE_PRO, "active", PERIOD_END));

        // The newer event first, then the older one Stripe delivered late.
        deliver(StripeEventFixture.subscriptionEvent(
            "evt_it_newer_" + UUID.randomUUID(), "customer.subscription.updated", subscriptionId,
            "cus_it", tenantId.toString(), PRICE_PRO, "active", PERIOD_END));
        deliver(StripeEventFixture.subscriptionEvent(
            "evt_it_older_" + UUID.randomUUID(), "customer.subscription.updated", subscriptionId,
            "cus_it", tenantId.toString(), PRICE_STARTER, "incomplete", PERIOD_END));

        Tenant tenant = tenantRepository.findById(tenantId).orElseThrow();
        assertThat(tenant.plan()).isEqualTo(Plan.PRO);
        assertThat(tenant.getSubscriptionStatus()).isEqualTo(SubscriptionStatus.ACTIVE);
        assertThat(tenant.getStripeSubscriptionId()).isEqualTo(subscriptionId);
    }

    private static BillingProperties.PlanPrices planPrices(String monthly, String yearly) {
        BillingProperties.PlanPrices p = new BillingProperties.PlanPrices();
        p.setMonthly(monthly);
        p.setYearly(yearly);
        return p;
    }

    private void deliver(String payload) {
        webhookService.handle(payload, StripeEventFixture.signature(payload, SECRET));
    }
}
