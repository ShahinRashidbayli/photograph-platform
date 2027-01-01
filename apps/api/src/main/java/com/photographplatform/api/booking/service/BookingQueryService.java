package com.photographplatform.api.booking.service;

import com.photographplatform.api.auth.domain.User;
import com.photographplatform.api.auth.repository.UserRepository;
import com.photographplatform.api.booking.domain.Booking;
import com.photographplatform.api.booking.domain.BookingStatus;
import com.photographplatform.api.booking.dto.BillableBookings;
import com.photographplatform.api.booking.dto.BillableBookingsFor;
import com.photographplatform.api.booking.dto.BookingConflictResponse;
import com.photographplatform.api.booking.dto.BookingCustomer;
import com.photographplatform.api.booking.dto.BookingResponse;
import com.photographplatform.api.booking.dto.CustomerBookingResponse;
import com.photographplatform.api.booking.repository.BookingRepository;
import com.photographplatform.api.booking.service.BookingMapper.PageLookups;
import com.photographplatform.api.common.domain.CustomerLanguage;
import com.photographplatform.api.common.exception.NotFoundException;
import com.photographplatform.api.common.exception.UnauthorizedException;
import com.photographplatform.api.common.repository.QueryLimits;
import com.photographplatform.api.common.security.SecurityUtils;
import com.photographplatform.api.common.util.Normalize;
import com.photographplatform.api.common.util.Paging;
import com.photographplatform.api.invoice.domain.BookingSettlement;
import com.photographplatform.api.invoice.service.Settlement;
import com.photographplatform.api.pricing.service.PackageService;
import com.photographplatform.api.resource.repository.StudioResourceRepository;
import java.time.LocalDate;
import java.time.Month;
import java.time.Year;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Everything the booking module answers without changing anything.
 *
 * <p>Split from the write side because the two share almost nothing: reads care
 * about paging, filters and batching lookups so a page costs a fixed number of
 * queries, while writes care about validation, the lifecycle and audit. Held
 * together they made one class where the interesting question — "can this be
 * written, and by whom" — was buried among mapping and pagination.
 */
@Service
@Transactional(readOnly = true)
public class BookingQueryService {

    /**
     * Ordered by {@code eventDate}, then by id.
     *
     * <p>The tie-breaker is not decoration. Postgres promises no order among
     * rows a sort cannot separate, and a studio's bookings cluster hard on a
     * date — a Saturday in June is not two bookings, it is twenty. Without a
     * second key the same row can appear on two pages and another on none,
     * which the clients here read as duplicated and missing bookings rather
     * than as an unstable sort.
     */
    private static final Sort BY_EVENT_DATE =
        Sort.by(Sort.Order.asc("eventDate"), Sort.Order.asc("id"));

    /** Most bookings first, then most Booked; the name only so ties come out the same every time. */
    private static final Comparator<BillableBookingsFor> BIGGEST_FIRST = Comparator
        .comparingInt(BillableBookingsFor::count).reversed()
        .thenComparing(Comparator.comparingLong(BillableBookingsFor::bookedCents).reversed())
        .thenComparing(BillableBookingsFor::name, Comparator.nullsLast(Comparator.naturalOrder()));

    private final BookingRepository bookingRepository;
    private final StudioResourceRepository studioResourceRepository;
    private final UserRepository userRepository;
    private final PackageService packageService;
    private final Settlement settlement;
    private final BookingMapper mapper;

    public BookingQueryService(
        BookingRepository bookingRepository,
        StudioResourceRepository studioResourceRepository,
        UserRepository userRepository,
        PackageService packageService,
        Settlement settlement,
        BookingMapper mapper
    ) {
        this.bookingRepository = bookingRepository;
        this.studioResourceRepository = studioResourceRepository;
        this.userRepository = userRepository;
        this.packageService = packageService;
        this.settlement = settlement;
        this.mapper = mapper;
    }

    /**
     * Photographer-facing list of every booking in the tenant, optionally
     * filtered by status.
     *
     * <p>An unrecognised {@code status} is rejected rather than filtered on:
     * passing it through meant {@code ?status=CONFIRMEDD} answered an empty
     * list, which is indistinguishable from "you have no confirmed bookings"
     * and sends whoever hits it looking for the bug in the wrong place.
     */
    public List<BookingResponse> listForPhotographer(String status, int page, int size) {
        Pageable pageable = Paging.of(page, size, BY_EVENT_DATE);
        List<Booking> bookings = (status != null && !status.isBlank())
            ? bookingRepository.findByStatus(BookingStatus.parse(status), pageable).getContent()
            : bookingRepository.findAllBy(pageable).getContent();

        PageLookups lookups = mapper.forPage(bookings);
        return bookings.stream().map(b -> mapper.toResponse(b, lookups)).toList();
    }

    /**
     * Every booking of one client of the current studio, in any status, latest
     * shoot first — for the client detail. {@code normalizedEmail} is the
     * directory's key ({@link Normalize#email}); bookings typed with other
     * casing or spacing are the same client. A fixed number of queries
     * however many bookings come back, as for a page of the list.
     */
    public List<BookingResponse> listForClient(String normalizedEmail) {
        List<Booking> bookings = bookingRepository.findForClient(
            SecurityUtils.requireCurrentTenantId(), normalizedEmail, QueryLimits.LIST);
        PageLookups lookups = mapper.forPage(bookings);
        return bookings.stream().map(b -> mapper.toResponse(b, lookups)).toList();
    }

    /**
     * The studios that have booked this address — for a client signing in by
     * email before any studio is known. Tenant ids only; see {@link
     * BookingRepository#findTenantsWithClientEmail}.
     */
    public List<UUID> tenantsWithClientEmail(String email) {
        return bookingRepository.findTenantsWithClientEmail(email);
    }

    /**
     * The name a studio booked this address under, for the Customer account
     * sign-in creates from that booking. Empty when the studio has no booking
     * for it, or when the booking only carries the address itself — a booking
     * made from the Enquiry of a Customer without a name does.
     */
    public Optional<String> clientNameForSignIn(UUID tenantId, String email) {
        return Optional.ofNullable(bookingRepository.findClientNameForSignIn(tenantId, email))
            .map(String::trim)
            .filter(name -> !name.isEmpty() && !name.equalsIgnoreCase(email.trim()));
    }

    /**
     * The Customer behind a booking, for a Customer message about something
     * hung off it. Tenant-scoped by RLS, so another studio's id resolves to
     * nothing.
     */
    public BookingCustomer customer(UUID bookingId) {
        return findCustomer(bookingId)
            .orElseThrow(() -> new NotFoundException("Booking not found: " + bookingId));
    }

    /**
     * {@link #customer} for a caller that must carry on without one: throwing
     * out of this transactional bean would mark the caller's transaction
     * rollback-only (the retention sweep records reminders in it).
     */
    public Optional<BookingCustomer> findCustomer(UUID bookingId) {
        return bookingRepository.findById(bookingId)
            .map(b -> new BookingCustomer(b.getClientEmail(), b.getClientName(), b.getLanguage()));
    }

    /**
     * Booked (GLOSSARY.md): the quoted value of the tenant's Billable bookings
     * with an event in {@code year}. Booking owns this figure because it owns
     * which statuses are Billable (ADR-004 §4); the dashboard used to add it
     * up in the browser from its own status list.
     */
    public long bookedCents(UUID tenantId, int year) {
        Year y = Year.of(year);
        return billableBetween(tenantId, y.atDay(1), y.atMonth(Month.DECEMBER).atEndOfMonth()).bookedCents();
    }

    /**
     * The tenant's Billable bookings with a shoot between {@code from} and
     * {@code to}, both inclusive: how many, and what they are Booked at. The
     * report's window and its "still to shoot" are both this, so they count
     * by the same rule as the dashboard's {@link #bookedCents}.
     */
    public BillableBookings billableBetween(UUID tenantId, LocalDate from, LocalDate to) {
        return billable(bookingRepository.totalsBetween(tenantId, BookingStatus.BILLABLE, from, to));
    }

    /*
     * ── Counted for the report ──────────────────────────────────────────────
     *
     * Every figure the report takes from bookings is asked here, so the rule
     * for which bookings count is booking's alone and the splits below add up
     * to billableBetween over the same days.
     */

    /** Billable bookings per shoot month of {@code year}; a month without one is absent. */
    public Map<Integer, BillableBookings> billableByMonth(UUID tenantId, int year) {
        Year y = Year.of(year);
        Map<Integer, BillableBookings> months = new HashMap<>();
        for (BookingRepository.MonthTotals month : bookingRepository.totalsByMonth(
            tenantId, BookingStatus.BILLABLE, y.atDay(1), y.atMonth(Month.DECEMBER).atEndOfMonth())) {
            months.put(month.getShootMonth(), billable(month));
        }
        return months;
    }

    /** How many bookings with a shoot between {@code from} and {@code to} are Not happening. */
    public int notHappeningBetween(UUID tenantId, LocalDate from, LocalDate to) {
        return Math.toIntExact(
            bookingRepository.totalsBetween(tenantId, BookingStatus.NOT_HAPPENING, from, to).getBookings());
    }

    /** Billable bookings per package, biggest first; see {@link #named} for the ones without. */
    public List<BillableBookingsFor> billableByPackage(UUID tenantId, LocalDate from, LocalDate to) {
        List<BookingRepository.KeyedTotals> groups =
            bookingRepository.totalsByPackage(tenantId, BookingStatus.BILLABLE, from, to);
        return named(groups, packageService.namesOf(tenantId, ids(groups)));
    }

    /**
     * Billable bookings per assigned photographer, biggest first, named as the
     * booking list names an assignee; see {@link #named} for the unassigned.
     */
    public List<BillableBookingsFor> billableByPhotographer(UUID tenantId, LocalDate from, LocalDate to) {
        List<BookingRepository.KeyedTotals> groups =
            bookingRepository.totalsByAssignee(tenantId, BookingStatus.BILLABLE, from, to);
        Set<UUID> ids = ids(groups);
        Map<UUID, String> names = ids.isEmpty() ? Map.of() : userRepository.findAllById(ids).stream()
            .filter(u -> tenantId.equals(u.getTenantId()))
            .collect(Collectors.toMap(User::getId, BookingMapper::displayName));
        return named(groups, names);
    }

    /** The years the tenant has a shoot in, in no particular order. */
    public List<Integer> shootYears(UUID tenantId) {
        return bookingRepository.findShootYears(tenantId);
    }

    /**
     * Which of these leads are Won enquiries (GLOSSARY.md): ones a Billable
     * booking came from. Through the foreign key, never by matching
     * addresses: the same person may enquire twice.
     */
    public Set<UUID> wonLeads(UUID tenantId, Collection<UUID> leadIds) {
        return leadIds.isEmpty()
            ? Set.of()
            : Set.copyOf(bookingRepository.findLeadIdsBookedIn(tenantId, leadIds, BookingStatus.BILLABLE));
    }

    /** {@link #wonLeads} for a signed-in Customer's portal requests. */
    public Set<UUID> wonInquiries(UUID tenantId, Collection<UUID> inquiryIds) {
        return inquiryIds.isEmpty()
            ? Set.of()
            : Set.copyOf(bookingRepository.findInquiryIdsBookedIn(tenantId, inquiryIds, BookingStatus.BILLABLE));
    }

    private static BillableBookings billable(BookingRepository.Totals totals) {
        return new BillableBookings(Math.toIntExact(totals.getBookings()), totals.getBooked());
    }

    private static Set<UUID> ids(List<BookingRepository.KeyedTotals> groups) {
        return groups.stream()
            .map(BookingRepository.KeyedTotals::getId)
            .filter(Objects::nonNull)
            .collect(Collectors.toSet());
    }

    /**
     * Groups by their name, biggest first. A null id and an id nothing is
     * named for any more (a package deleted since, a member who left) are one
     * row with a null name, for the screen to name, so the rows still add up
     * to the window. Two packages that share a name stay two rows.
     */
    private static List<BillableBookingsFor> named(
        List<BookingRepository.KeyedTotals> groups, Map<UUID, String> names) {
        List<BillableBookingsFor> rows = new ArrayList<>();
        long unnamedBookings = 0;
        long unnamedBooked = 0;
        for (BookingRepository.KeyedTotals group : groups) {
            String name = group.getId() == null ? null : names.get(group.getId());
            if (name == null) {
                unnamedBookings += group.getBookings();
                unnamedBooked += group.getBooked();
            } else {
                rows.add(new BillableBookingsFor(name, Math.toIntExact(group.getBookings()), group.getBooked()));
            }
        }
        if (unnamedBookings > 0) {
            rows.add(new BillableBookingsFor(null, Math.toIntExact(unnamedBookings), unnamedBooked));
        }
        rows.sort(BIGGEST_FIRST);
        return rows;
    }

    /**
     * The language every Customer message about this booking is written in.
     *
     * <p>For modules that write to the Customer about something hung off a
     * booking (a contract, a gallery): they ask here rather than reading the
     * booking row themselves. Tenant-scoped by RLS, so another studio's id
     * resolves to nothing.
     */
    public CustomerLanguage customerLanguage(UUID bookingId) {
        return bookingRepository.findById(bookingId)
            .map(Booking::getLanguage)
            .orElseThrow(() -> new NotFoundException("Booking not found: " + bookingId));
    }

    /**
     * List the bookings owned by the currently authenticated customer.
     *
     * <p>The caller's identity is resolved from the JWT, never from a request
     * parameter — that is what closes the IDOR where a customer could read
     * another customer's bookings by supplying an arbitrary {@code clientId}.
     * Ownership itself is {@code customer_user_id}, falling back to the email
     * match only for bookings that have no account linked yet; see {@code
     * BookingRepository#OWNED_BY_CALLER}. The result is mapped to {@link
     * CustomerBookingResponse}, which excludes the photographer's internal
     * notes.
     */
    public List<CustomerBookingResponse> getOwnBookings(String rawStatus, int page, int size) {
        User user = userRepository.findById(SecurityUtils.requireCurrentUserId())
            .orElseThrow(() -> new UnauthorizedException("Authentication required"));
        // Normalised on both sides. Bookings store the address through
        // Normalize.email on the way in; comparing a raw one against it would
        // answer an empty list rather than an error, which is the same failure
        // an unparsed status filter used to have.
        String email = Normalize.email(user.getEmail());

        Pageable pageable = Paging.of(page, size, BY_EVENT_DATE);
        List<Booking> bookings = (rawStatus != null && !rawStatus.isBlank())
            ? bookingRepository
                .findOwnedByAndStatus(
                    user.getId(), email, BookingStatus.parse(rawStatus), pageable)
                .getContent()
            : bookingRepository.findOwnedBy(user.getId(), email, pageable).getContent();

        Map<UUID, BookingSettlement> settlements = settlement.ofBookings(
            bookings.stream().map(Booking::getId).toList());
        return bookings.stream()
            .map(b -> mapper.toCustomerResponse(b, settlements.get(b.getId())))
            .toList();
    }

    /**
     * What else this photographer has on that day, and what else is holding the
     * rooms and kit they picked.
     *
     * <p>Answers a question the form asks while it is being filled in; it
     * changes nothing and refuses nothing. See {@link BookingConflictResponse}
     * for why this is a warning rather than a constraint, and why it is scoped
     * to the day instead of to overlapping hours.
     */
    public BookingConflictResponse findConflicts(
        UUID assignedUserId, LocalDate eventDate, UUID excludeBookingId,
        List<UUID> resourceIds) {
        if (eventDate == null) {
            // No date yet: nothing can clash.
            return new BookingConflictResponse(List.of(), List.of());
        }

        List<BookingConflictResponse.ResourceClash> resourceClashes =
            resourceIds == null || resourceIds.isEmpty()
                ? List.of()
                : studioResourceRepository
                    .findClashes(resourceIds, eventDate, excludeBookingId, BookingStatus.NOT_HAPPENING)
                    .stream()
                    .map(c -> new BookingConflictResponse.ResourceClash(
                        c.getResourceName(), c.getBookingId(), c.getClientName(),
                        c.getEventTime(), c.getStatus().name()))
                    .toList();

        if (assignedUserId == null) {
            // Nobody assigned: the photographer half has nothing to answer, but
            // the rooms and kit still do.
            return new BookingConflictResponse(List.of(), resourceClashes);
        }
        List<BookingConflictResponse.Conflict> conflicts = bookingRepository
            .findSameDayForPhotographer(
                assignedUserId, eventDate, excludeBookingId, BookingStatus.NOT_HAPPENING)
            .stream()
            .map(b -> new BookingConflictResponse.Conflict(
                b.getId(), b.getClientName(), b.getEventTime(), b.getStatus().name()))
            .toList();
        return new BookingConflictResponse(conflicts, resourceClashes);
    }
}
