package com.photographplatform.api.payment.dto;

/**
 * Null {@code amountCents} defaults to the invoice's Outstanding amount. It may be less (a
 * part payment) or more: the rest settles the booking's other Live invoices, then is Credit.
 */
public record RecordManualPaymentRequest(Integer amountCents) {
}
