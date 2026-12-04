package com.photographplatform.api.payment.dto;

/**
 * Null {@code amountCents} defaults to the invoice's remaining outstanding balance. It may be
 * less (a part payment) or more: the surplus is the booking's Credit.
 */
public record RecordManualPaymentRequest(Integer amountCents) {
}
