package com.photographplatform.api.lead.dto;

import com.photographplatform.api.lead.domain.EnquirySource;
import java.util.UUID;

/**
 * A lead as a report counts it: which one, and where the Enquiry came from.
 * The id is for asking booking whether it was won.
 */
public record LeadArrival(UUID id, EnquirySource source) {
}
