package com.photographplatform.api.billing;

import com.photographplatform.api.IntegrationTestBase;
import com.photographplatform.api.audit.service.AuditService;
import com.photographplatform.api.auth.domain.User;
import com.photographplatform.api.auth.repository.UserRepository;
import com.photographplatform.api.billing.config.BillingProperties;
import com.photographplatform.api.billing.dto.CheckoutSessionResponse;
import com.photographplatform.api.billing.dto.StartCheckoutRequest;
import com.photographplatform.api.billing.service.BillingService;
import com.photographplatform.api.common.config.TenantContext;
import com.photographplatform.api.entitlement.service.EntitlementService;
import com.photographplatform.api.tenant.domain.Plan;
import com.photographplatform.api.tenant.domain.Tenant;
import com.photographplatform.api.tenant.repository.TenantRepository;
import com.stripe.StripeClient;
import com.stripe.model.checkout.Session;
import com.stripe.param.checkout.SessionCreateParams;
import com.stripe.service.CheckoutService;
import com.stripe.service.checkout.SessionService;
import java.time.Clock;
import java.util.EnumMap;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Supplier;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.PlatformTransactionManager;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * VAT on Fotolio's own subscription.
 *
 * <p>Plan prices are net and the product says so, so whether VAT is charged
 * rests entirely on the Checkout session asking Stripe Tax for it. Before this
 * the session carried a price and a quantity only, and VAT depended on how the
 * prices happened to be set up in the Stripe dashboard.
 *
 * <p>Asserted on {@code toMap()}, the form Stripe receives, rather than on the
 * builder's getters: a parameter set on the builder but dropped on the wire
 * would pass the latter.
 */
class BillingCheckoutIT extends IntegrationTestBase {

    @Autowired private TenantRepository tenantRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private EntitlementService entitlementService;
    @Autowired private AuditService auditService;
    @Autowired private PlatformTransactionManager transactionManager;
    @Autowired private Clock clock;

    private SessionService sessions;
    private BillingService billingService;

    /**
     * Built by hand around a stub Stripe client rather than through
     * {@code @MockitoBean} and {@code @DynamicPropertySource}: either one gives
     * this class a Spring context of its own, and one more context's pool was
     * enough to run the shared Postgres out of connections for the classes
     * after it.
     */
    @BeforeEach
    void stubCheckout() throws Exception {
        StripeClient stripeClient = mock(StripeClient.class);
        CheckoutService checkout = mock(CheckoutService.class);
        sessions = mock(SessionService.class);
        when(stripeClient.checkout()).thenReturn(checkout);
        when(checkout.sessions()).thenReturn(sessions);
        Session session = new Session();
        session.setUrl("https://checkout.stripe.test/c/pay/cs_test");
        when(sessions.create(any(SessionCreateParams.class))).thenReturn(session);

        billingService = new BillingService(
            Optional.of(stripeClient), tenantRepository, entitlementService,
            pricesForEveryPlan(), auditService, transactionManager, clock);
    }

    @Test
    void checkoutAsksStripeTaxForVatOnTheSubscription() throws Exception {
        Fixture fx = tenantWithCustomer();

        CheckoutSessionResponse response = asOwner(fx, () -> billingService.startCheckout(
            new StartCheckoutRequest("PRO", "MONTHLY"), "203.0.113.5"));

        assertThat(response.url()).isEqualTo("https://checkout.stripe.test/c/pay/cs_test");
        ArgumentCaptor<SessionCreateParams> sent = ArgumentCaptor.forClass(SessionCreateParams.class);
        verify(sessions).create(sent.capture());
        Map<String, Object> wire = sent.getValue().toMap();

        assertThat(wire).containsEntry("automatic_tax", Map.of("enabled", true));
        assertThat(wire).containsEntry("billing_address_collection", "required");
        assertThat(wire).containsEntry("tax_id_collection", Map.of("enabled", true));
        // Without these the address and VAT ID entered at checkout stay on the
        // session, and every renewal would be taxed without them.
        assertThat(wire).containsEntry("customer_update", Map.of("address", "auto", "name", "auto"));
        assertThat(wire).containsEntry("customer", fx.customerId());
    }

    // ── helpers ─────────────────────────────────────────────────────────────

    private static BillingProperties pricesForEveryPlan() {
        Map<Plan, BillingProperties.PlanPrices> prices = new EnumMap<>(Plan.class);
        for (Plan plan : Plan.values()) {
            String id = plan.name().toLowerCase(Locale.ROOT);
            BillingProperties.PlanPrices tier = new BillingProperties.PlanPrices();
            tier.setMonthly("price_" + id + "_m");
            tier.setYearly("price_" + id + "_y");
            prices.put(plan, tier);
        }
        BillingProperties props = new BillingProperties();
        props.setPrices(prices);
        return props;
    }

    private record Fixture(UUID tenantId, UUID userId, String customerId) {
    }

    /** An existing Stripe customer, so the test is about the session alone. */
    private Fixture tenantWithCustomer() {
        String customerId = "cus_" + UUID.randomUUID().toString().substring(0, 8);
        Tenant tenant = new Tenant(
            "billing-tax-" + UUID.randomUUID(), "billing-" + UUID.randomUUID() + "@example.test");
        tenant.setStripeCustomerId(customerId);
        UUID tenantId = tenantRepository.save(tenant).getId();
        TenantContext.setTenant(tenantId.toString());
        try {
            UUID userId = userRepository.save(
                new User(tenantId, "u-" + UUID.randomUUID() + "@example.test", "hash", "Anna")).getId();
            return new Fixture(tenantId, userId, customerId);
        } finally {
            TenantContext.clear();
        }
    }

    private <T> T asOwner(Fixture fx, Supplier<T> action) {
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(fx.userId().toString(), null));
        TenantContext.setTenant(fx.tenantId().toString());
        try {
            return action.get();
        } finally {
            SecurityContextHolder.clearContext();
            TenantContext.clear();
        }
    }
}
