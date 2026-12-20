package com.photographplatform.api.lead.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * Public lead capture payload.
 *
 * <p>The {@code website} field is a honeypot: legitimate users never see or
 * fill it (the form input is hidden via CSS / aria-hidden). Bots that auto-fill
 * every input will populate it, allowing the controller to silently reject the
 * request without burning a rate-limit slot for real users.
 *
 * <p>{@code eventType} and {@code budgetRange} are the lead vocabulary, not
 * free text, as on {@code CreateInquiryRequest}: the columns have no CHECK
 * constraint, and anything outside the set reached the inbox as the raw value
 * ("FOO · lots") and scored as a neutral 50. The sizes match
 * {@link UpdateLeadRequest}, so a lead can always be saved again as it came in.
 */
public record CreateLeadRequest(
    @NotBlank(message = "Name is required")
    @Size(max = 200, message = "Name must be at most 200 characters")
    String name,

    @NotBlank(message = "Email is required")
    @Email(message = "Email must be valid")
    @Size(max = 320, message = "Email must be at most 320 characters")
    String email,

    @Size(max = 30, message = "Phone must be at most 30 characters")
    String phone,

    // A request for a day already gone is a form mistake: nobody can shoot it.
    // Not on UpdateLeadRequest — correcting a lead after its day has passed
    // must still save.
    @NotNull(message = "Event date is required")
    @FutureOrPresent(message = "Event date cannot be in the past")
    LocalDate eventDate,

    @NotBlank(message = "Event type is required")
    @Pattern(regexp = EVENT_TYPES, message = "Unknown event type")
    String eventType,

    @NotBlank(message = "Budget range is required")
    @Pattern(regexp = BUDGET_RANGES, message = "Unknown budget range")
    String budgetRange,

    @Size(max = 4000, message = "Message must be at most 4000 characters")
    String message,

    /** Honeypot — must be empty. Non-empty value indicates a bot. */
    String website,

    /**
     * The language the Customer reads. The public request form sends its UI
     * language; a lead the photographer types in sends none. Absent means
     * {@code de}; see {@code CustomerLanguage#fromCodeOrDefault}.
     */
    @Pattern(regexp = "de|en", message = "Language must be de or en")
    String language,

    /**
     * The bio link's {@code ?ref=}, passed on by the public request form.
     * Optional and never validated: {@code EnquirySource#fromRef} maps it, and
     * anything it does not know is {@code FORM}. Ignored for a lead the
     * photographer types in, which is always {@code MANUAL}.
     */
    String ref
) {

    /** The occasions a lead may carry; {@link UpdateLeadRequest} holds edits to the same set. */
    public static final String EVENT_TYPES = "WEDDING|ENGAGEMENT|PORTRAIT|FAMILY|NEWBORN|CORPORATE|OTHER";

    /** The budget bands a lead may carry; shared with {@link UpdateLeadRequest}. */
    public static final String BUDGET_RANGES = "UNDER_200|200_500|500_1000|OVER_1000";

    public boolean isHoneypotTriggered() {
        return website != null && !website.isBlank();
    }
}
