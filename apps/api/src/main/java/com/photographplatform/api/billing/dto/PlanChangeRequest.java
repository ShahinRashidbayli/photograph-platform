package com.photographplatform.api.billing.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

/**
 * The plan a subscribed Studio wants to switch to. Like
 * {@link StartCheckoutRequest}, it names a price and grants nothing: the tier
 * moves when Stripe confirms the change by webhook.
 */
public record PlanChangeRequest(
    @NotNull @Pattern(regexp = "STARTER|PRO|STUDIO",
        message = "plan must be STARTER, PRO or STUDIO")
    String plan,

    @Pattern(regexp = "MONTHLY|YEARLY", message = "interval must be MONTHLY or YEARLY")
    String interval
) {}
