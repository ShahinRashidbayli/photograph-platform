package com.photographplatform.api.common.exception;

import com.fasterxml.jackson.databind.JsonMappingException;
import com.photographplatform.api.common.logging.RequestRoute;
import jakarta.servlet.http.HttpServletRequest;
import java.sql.SQLException;
import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.function.Consumer;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

/**
 * Every error this API answers, in one shape.
 *
 * <p>See {@link ErrorResponse} for why the shape was unified and
 * {@link ErrorCode} for why a machine-readable code is mandatory rather than
 * optional. The security filter chain runs before this advice can see anything,
 * so it produces the same shape independently — see
 * {@code common.security.RestAuthenticationEntryPoint}.
 *
 * <h2>Status codes</h2>
 * Invalid input is <em>always</em> 422. It used to be 422 when bean validation
 * caught it and 400 when a service did — the same class of problem answered two
 * ways depending on which layer happened to notice, which made the status
 * useless for deciding anything.
 *
 * <p>422 rather than 400 because that is the answer this API already gave, in
 * six tested places: the body parsed fine and was well-formed, it just asked
 * for something the rules do not allow. 400 stays what it should be — a request
 * the server could not parse at all ({@code MALFORMED_REQUEST}, see
 * {@link #handleUnreadableBody}). The two validation sources are told apart by
 * {@code VALIDATION_FAILED} vs {@code INVALID_REQUEST}, which is what a client
 * should branch on anyway.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger LOG = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    /** The constraint's name in a Postgres violation message: the name only, never the Detail line. */
    private static final Pattern CONSTRAINT_NAME = Pattern.compile("constraint \"([^\"]+)\"");

    private final Clock clock;

    public GlobalExceptionHandler(Clock clock) {
        this.clock = clock;
    }

    // ── 4xx: the caller can act on these ──────────────────────────────────────

    @ExceptionHandler(UnauthorizedException.class)
    public ResponseEntity<ErrorResponse> handleUnauthorized(
        UnauthorizedException ex, HttpServletRequest request) {
        return respond(HttpStatus.UNAUTHORIZED, ErrorCode.UNAUTHORIZED, ex.getMessage(), request);
    }

    @ExceptionHandler(ForbiddenException.class)
    public ResponseEntity<ErrorResponse> handleForbidden(
        ForbiddenException ex, HttpServletRequest request) {
        return respond(HttpStatus.FORBIDDEN, ErrorCode.FORBIDDEN, ex.getMessage(), request);
    }

    @ExceptionHandler(NotFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(
        NotFoundException ex, HttpServletRequest request) {
        return respond(HttpStatus.NOT_FOUND, ErrorCode.NOT_FOUND, ex.getMessage(), request);
    }

    /**
     * No controller claimed the path, so Spring handed it to the static
     * resource handler, which found no file either. That is a plain 404 — a
     * client asking for a route this build does not have — but without this
     * handler it fell through to the catch-all below and was logged as an
     * unhandled 500 with a full stack trace, which buries real failures and
     * tells the caller the server broke when it did not.
     */
    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ErrorResponse> handleNoResource(
        NoResourceFoundException ex, HttpServletRequest request) {
        return respond(HttpStatus.NOT_FOUND, ErrorCode.NOT_FOUND,
            "That endpoint does not exist.", request);
    }

    @ExceptionHandler(ConflictException.class)
    public ResponseEntity<ErrorResponse> handleConflict(
        ConflictException ex, HttpServletRequest request) {
        return respond(HttpStatus.CONFLICT, ErrorCode.CONFLICT, ex.getMessage(), request);
    }

    /**
     * Rate limit or lockout. When the exception knows how long the wait is, that
     * duration is answered twice: as the standard {@code Retry-After} header for
     * machine clients, and as a {@code retryAfterSeconds} detail so the UI can
     * say "try again in 12 minutes" instead of an unactionable "too many
     * requests". Without it the caller retries straight away and reads the
     * second failure as a broken product rather than as a wait.
     */
    @ExceptionHandler(TooManyRequestsException.class)
    public ResponseEntity<ErrorResponse> handleTooManyRequests(
        TooManyRequestsException ex, HttpServletRequest request) {
        Duration retryAfter = ex.getRetryAfter();
        if (retryAfter == null || retryAfter.isNegative() || retryAfter.isZero()) {
            return respond(
                HttpStatus.TOO_MANY_REQUESTS, ErrorCode.TOO_MANY_REQUESTS, ex.getMessage(),
                request);
        }
        // Round up: a 90-second wait reported as 1 minute invites a retry that
        // is still refused.
        long seconds = (long) Math.ceil(retryAfter.toMillis() / 1000.0);
        return respond(
            HttpStatus.TOO_MANY_REQUESTS, ErrorCode.TOO_MANY_REQUESTS, ex.getMessage(), request,
            Map.of("retryAfterSeconds", seconds),
            headers -> headers.set(HttpHeaders.RETRY_AFTER, String.valueOf(seconds)));
    }

    /**
     * Hand-rolled validation from a service — a reserved subdomain, a malformed
     * one, an empty name. Same status as bean validation below, because it is
     * the same kind of failure; the {@code code} is what tells the two apart.
     */
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponse> handleIllegalArgument(
        IllegalArgumentException ex, HttpServletRequest request) {
        return respond(
            HttpStatus.UNPROCESSABLE_ENTITY, ErrorCode.INVALID_REQUEST, ex.getMessage(), request);
    }

    /**
     * Bean validation. Carries the offending field in {@code details} rather
     * than only folding it into the message, so a form can highlight the input
     * that failed instead of showing a banner.
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(
        MethodArgumentNotValidException ex, HttpServletRequest request) {
        FieldError first = ex.getBindingResult().getFieldErrors().stream().findFirst().orElse(null);
        String message = first == null
            ? "Validation failed"
            : first.getField() + ": " + first.getDefaultMessage();

        Map<String, Object> details = new LinkedHashMap<>();
        if (first != null) {
            details.put("field", first.getField());
        }
        // Every failing field, so a form can mark all of them in one pass
        // instead of making the user resubmit to discover the next one.
        Map<String, Object> fields = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
            .forEach(e -> fields.putIfAbsent(e.getField(), e.getDefaultMessage()));
        if (!fields.isEmpty()) {
            details.put("fields", fields);
        }

        return respond(
            HttpStatus.UNPROCESSABLE_ENTITY, ErrorCode.VALIDATION_FAILED, message, request,
            details.isEmpty() ? null : details);
    }

    /**
     * The body could not be read: not JSON at all, or a value Jackson cannot
     * turn into its field's type (a date that is not a date, an unknown enum
     * constant).
     *
     * <p>Spring answers this and the three below with a 4xx on its own, but
     * only when no {@code @ExceptionHandler} claims them first, and the
     * catch-all at the bottom of this class does. Until these handlers existed,
     * every malformed request was a 500 and an ERROR line (QA pass #124, F-23).
     *
     * <p>The field is named, the value never: it is whatever the caller typed,
     * and Jackson's own message quotes it.
     */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleUnreadableBody(
        HttpMessageNotReadableException ex, HttpServletRequest request) {
        String field = ex.getCause() instanceof JsonMappingException mapping
            ? jsonPath(mapping)
            : null;
        return field == null
            ? malformed(null, "The request body could not be read.", request)
            : malformed(field, field + ": not a valid value.", request);
    }

    /** A path or query parameter of the wrong type: a non-UUID id, a date that is not a date. */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponse> handleTypeMismatch(
        MethodArgumentTypeMismatchException ex, HttpServletRequest request) {
        return malformed(ex.getName(), ex.getName() + ": not a valid value.", request);
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<ErrorResponse> handleMissingParameter(
        MissingServletRequestParameterException ex, HttpServletRequest request) {
        return malformed(ex.getParameterName(), ex.getParameterName() + ": is required.", request);
    }

    /** With {@code Accept} listing what the endpoint does read, as Spring's own 415 does. */
    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<ErrorResponse> handleUnsupportedMediaType(
        HttpMediaTypeNotSupportedException ex, HttpServletRequest request) {
        return respond(
            HttpStatus.UNSUPPORTED_MEDIA_TYPE, ErrorCode.MALFORMED_REQUEST,
            "This endpoint does not accept that content type.", request, null,
            headers -> headers.setAccept(ex.getSupportedMediaTypes()));
    }

    /**
     * Optimistic-lock failure (V30): the row moved under a check-then-act.
     *
     * <p>409 rather than 500 because nothing is broken and nothing about the
     * request was invalid — two people acted on the same booking, lead or
     * inquiry at once and this one lost. Its own code, because the right client
     * response is "reload and try again", which is not what the other 409s
     * mean.
     */
    @ExceptionHandler(OptimisticLockingFailureException.class)
    public ResponseEntity<ErrorResponse> handleOptimisticLock(
        OptimisticLockingFailureException ex, HttpServletRequest request) {
        LOG.info("Concurrent modification on {}", RequestRoute.of(request));
        return respond(
            HttpStatus.CONFLICT, ErrorCode.CONCURRENT_MODIFICATION,
            "Someone else changed this while you were editing it — reload and try again.",
            request);
    }

    /**
     * Likely a race on a unique constraint (subdomain / email). Answered as a
     * conflict without echoing the column or constraint name.
     *
     * <p>Logged without the exception. Postgres writes the offending value into
     * the message ({@code Key (email)=(anna@…) already exists}), so the message,
     * and every stack trace that carries it, would put a Customer's email in the
     * log. The constraint and SQL state say which rule fired, which is all a
     * diagnosis needs.
     */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> handleDataIntegrity(
        DataIntegrityViolationException ex, HttpServletRequest request) {
        Throwable cause = ex.getMostSpecificCause();
        LOG.warn("Data integrity violation on {} (constraint={}, sqlState={})",
            RequestRoute.of(request), constraintName(cause),
            cause instanceof SQLException sql ? sql.getSQLState() : null);
        return respond(
            HttpStatus.CONFLICT, ErrorCode.ALREADY_EXISTS, "Resource already exists", request);
    }

    // ── 4xx with product meaning ─────────────────────────────────────────────

    @ExceptionHandler(EmailNotVerifiedException.class)
    public ResponseEntity<ErrorResponse> handleEmailNotVerified(
        EmailNotVerifiedException ex, HttpServletRequest request) {
        return respond(
            HttpStatus.FORBIDDEN, ErrorCode.EMAIL_NOT_VERIFIED, ex.getMessage(), request);
    }

    /**
     * The tenant's plan does not include this feature. 402 with the capability
     * and the cheapest tier that grants it, so the UI can name the tier instead
     * of saying "upgrade" into the void.
     */
    @ExceptionHandler(PlanUpgradeRequiredException.class)
    public ResponseEntity<ErrorResponse> handlePlanUpgradeRequired(
        PlanUpgradeRequiredException ex, HttpServletRequest request) {
        // A quantity limit (seats) carries no capability — see the second
        // constructor. Omitted rather than sent as null, so the field's
        // presence is what tells the two kinds of upgrade prompt apart.
        Map<String, Object> details = ex.getCapability() == null
            ? Map.of("requiredPlan", ex.getRequiredPlan())
            : Map.of(
                "capability", ex.getCapability(),
                "requiredPlan", ex.getRequiredPlan());
        return respond(
            HttpStatus.PAYMENT_REQUIRED, ErrorCode.PLAN_UPGRADE_REQUIRED, ex.getMessage(), request,
            details);
    }

    /** Trial expired or subscription lapsed: reads still work, writes do not. */
    @ExceptionHandler(AccountReadOnlyException.class)
    public ResponseEntity<ErrorResponse> handleAccountReadOnly(
        AccountReadOnlyException ex, HttpServletRequest request) {
        return respond(
            HttpStatus.PAYMENT_REQUIRED, ErrorCode.ACCOUNT_READ_ONLY, ex.getMessage(), request);
    }

    // ── 5xx: ours ────────────────────────────────────────────────────────────

    /**
     * A dependency failed, not us. The response carries only the generic line
     * the exception was constructed with — the provider's own message went into
     * the cause and stays in the log, because it is written for an integrator
     * and routinely names account ids, capabilities and API versions that have
     * no business reaching a payer's browser.
     */
    @ExceptionHandler(UpstreamServiceException.class)
    public ResponseEntity<ErrorResponse> handleUpstream(
        UpstreamServiceException ex, HttpServletRequest request) {
        LOG.error("Upstream service {} failed", ex.getService(), ex);
        return respond(
            HttpStatus.BAD_GATEWAY, ErrorCode.UPSTREAM_UNAVAILABLE, ex.getMessage(), request);
    }

    /**
     * The catch-all for "this should not have happened". Logged in full;
     * answered with a fixed line, because an unplanned exception's message is by
     * definition not something anyone wrote for a user to read, and echoing it
     * has handed out connection strings and file paths in enough systems to be
     * worth refusing on principle.
     */
    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ErrorResponse> handleIllegalState(
        IllegalStateException ex, HttpServletRequest request) {
        LOG.error("Unexpected illegal state on {}", RequestRoute.of(request), ex);
        return respond(HttpStatus.INTERNAL_SERVER_ERROR, ErrorCode.INTERNAL_ERROR,
            "Something went wrong on our side. Please try again.", request);
    }

    /**
     * Last resort. Without this, an uncaught exception falls through to Spring's
     * default error mapping, which renders an HTML page the frontend cannot
     * consume.
     */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleUnexpected(
        Exception ex, HttpServletRequest request) {
        LOG.error("Unhandled exception on {}", RequestRoute.of(request), ex);
        return respond(HttpStatus.INTERNAL_SERVER_ERROR, ErrorCode.INTERNAL_ERROR,
            "Something went wrong on our side. Please try again.", request);
    }

    // ── helpers ──────────────────────────────────────────────────────────────

    private ResponseEntity<ErrorResponse> malformed(
        String field, String message, HttpServletRequest request) {
        return respond(HttpStatus.BAD_REQUEST, ErrorCode.MALFORMED_REQUEST, message, request,
            field == null ? null : Map.of("field", field));
    }

    /** In bean validation's property-path form ({@code items[0].price}), so a form treats both alike. */
    private static String jsonPath(JsonMappingException ex) {
        StringBuilder path = new StringBuilder();
        for (JsonMappingException.Reference ref : ex.getPath()) {
            if (ref.getFieldName() != null) {
                if (!path.isEmpty()) {
                    path.append('.');
                }
                path.append(ref.getFieldName());
            } else if (ref.getIndex() >= 0) {
                path.append('[').append(ref.getIndex()).append(']');
            }
        }
        return path.isEmpty() ? null : path.toString();
    }

    private static String constraintName(Throwable cause) {
        String message = cause.getMessage();
        if (message == null) {
            return null;
        }
        Matcher matcher = CONSTRAINT_NAME.matcher(message);
        return matcher.find() ? matcher.group(1) : null;
    }

    private ResponseEntity<ErrorResponse> respond(
        HttpStatus status, String code, String message, HttpServletRequest request) {
        return respond(status, code, message, request, null);
    }

    private ResponseEntity<ErrorResponse> respond(
        HttpStatus status, String code, String message, HttpServletRequest request,
        Map<String, Object> details) {
        return respond(status, code, message, request, details, null);
    }

    private ResponseEntity<ErrorResponse> respond(
        HttpStatus status, String code, String message, HttpServletRequest request,
        Map<String, Object> details, Consumer<HttpHeaders> headerCustomiser) {
        // A null message would serialise as a missing `error` field and leave
        // the frontend with nothing to show.
        String safeMessage = (message == null || message.isBlank())
            ? status.getReasonPhrase()
            : message;
        ResponseEntity.BodyBuilder builder = ResponseEntity.status(status);
        if (headerCustomiser != null) {
            builder = builder.headers(headerCustomiser::accept);
        }
        return builder.body(ErrorResponse.of(
            code, safeMessage, request.getRequestURI(), OffsetDateTime.now(clock), details));
    }
}
