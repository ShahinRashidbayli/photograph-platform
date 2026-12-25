package com.photographplatform.api.billing.service;

import com.stripe.model.Subscription;
import com.stripe.model.SubscriptionItem;
import java.util.List;
import java.util.Optional;

/**
 * The one item of our single-price subscriptions — where Stripe keeps the
 * price, the period end and the id a plan change reprices.
 */
final class SubscriptionItems {

    private SubscriptionItems() {
    }

    static Optional<SubscriptionItem> first(Subscription subscription) {
        if (subscription == null || subscription.getItems() == null) {
            return Optional.empty();
        }
        List<SubscriptionItem> items = subscription.getItems().getData();
        return items == null || items.isEmpty() ? Optional.empty() : Optional.of(items.get(0));
    }
}
