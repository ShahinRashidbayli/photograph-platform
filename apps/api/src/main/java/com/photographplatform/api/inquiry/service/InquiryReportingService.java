package com.photographplatform.api.inquiry.service;

import com.photographplatform.api.common.util.BusinessZone;
import com.photographplatform.api.inquiry.repository.InquiryRequestRepository;
import java.time.LocalDate;
import java.time.Month;
import java.time.Year;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Read-only views derived from portal requests, for the Reports screen.
 *
 * <p>A signed-in Customer's portal request is one of the two kinds of Enquiry
 * (GLOSSARY.md); the other is lead's. The report asks each module for its own
 * rather than reading this one's table itself, as {@code LeadReportingService}
 * does for leads. An Enquiry arrives on the studio's day, the Berlin one.
 */
@Service
public class InquiryReportingService {

    private static final String ZONE = BusinessZone.ID.getId();

    private final InquiryRequestRepository inquiryRequestRepository;

    public InquiryReportingService(InquiryRequestRepository inquiryRequestRepository) {
        this.inquiryRequestRepository = inquiryRequestRepository;
    }

    /** The years a portal request arrived in, in no particular order. */
    @Transactional(readOnly = true)
    public List<Integer> enquiryYears(UUID tenantId) {
        return inquiryRequestRepository.findArrivalYears(tenantId, ZONE);
    }

    /**
     * The portal requests that arrived between {@code from} and {@code to},
     * both inclusive. Ids, for asking booking which were won.
     */
    @Transactional(readOnly = true)
    public List<UUID> enquiriesArrivedBetween(UUID tenantId, LocalDate from, LocalDate to) {
        return inquiryRequestRepository.findArrivalIds(tenantId, ZONE, from, to);
    }

    /** How many portal requests arrived in each month of {@code year}; a month without one is absent. */
    @Transactional(readOnly = true)
    public Map<Integer, Integer> enquiriesPerMonth(UUID tenantId, int year) {
        Year y = Year.of(year);
        return inquiryRequestRepository
            .countArrivalsByMonth(tenantId, ZONE, y.atDay(1), y.atMonth(Month.DECEMBER).atEndOfMonth())
            .stream()
            .collect(Collectors.toMap(
                InquiryRequestRepository.MonthArrivals::getMonth, m -> Math.toIntExact(m.getArrived())));
    }
}
