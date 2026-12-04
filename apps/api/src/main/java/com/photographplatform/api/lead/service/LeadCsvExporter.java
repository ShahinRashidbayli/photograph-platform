package com.photographplatform.api.lead.service;

import com.photographplatform.api.common.domain.CustomerLanguage;
import com.photographplatform.api.common.util.BusinessZone;
import com.photographplatform.api.lead.domain.Lead;
import java.io.IOException;
import java.io.OutputStream;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;
import org.springframework.stereotype.Component;

/**
 * CSV rendering for the leads export, extracted from {@link LeadService} so the
 * service no longer owns row layout and escaping alongside its CRUD and
 * conversion logic. Pure formatting: the caller supplies the already-loaded
 * leads and the target stream, and owns the transaction.
 *
 * <p>Writes directly to the stream so the payload size is bounded by network
 * throughput rather than by buffering the whole document in memory. Header row
 * first, then one row per lead.
 *
 * <p>Written for the spreadsheet a German photographer opens it in, which is
 * Excel: it reads a CSV as Windows-1252 unless a UTF-8 byte order mark says
 * otherwise ("JÃ¼rgen"), and splits on {@code ;} under a German locale, so a
 * comma-separated file landed in one column. Hence the BOM and {@code ;} in
 * both languages. Occasion, budget, priority and status are words in the
 * photographer's language, not stored codes, and times are Berlin wall-clock
 * times, not UTC instants.
 *
 * <p>Quoting per RFC 4180, with {@code ;} as the separator: a field holding
 * a quote, separator or line break is wrapped in double quotes, inner quotes
 * doubled.
 */
@Component
public class LeadCsvExporter {

    private static final char SEPARATOR = ';';
    private static final String BOM = "﻿";

    /**
     * Writes the export as the leads arrive. Takes a {@link Stream} rather
     * than a {@code List} so the caller can hand over a cursor-backed result
     * set and neither side ever holds the whole export in memory.
     */
    public void write(OutputStream out, Stream<Lead> leads, CustomerLanguage language) throws IOException {
        Copy copy = language == CustomerLanguage.EN ? Copy.EN : Copy.DE;
        OutputStreamWriter w = new OutputStreamWriter(out, StandardCharsets.UTF_8);
        w.write(BOM);
        writeRow(w, copy.header);
        for (Lead lead : (Iterable<Lead>) leads::iterator) {
            writeRow(w, List.of(
                lead.getId() == null ? "" : lead.getId().toString(),
                nullToEmpty(lead.getName()),
                nullToEmpty(lead.getEmail()),
                nullToEmpty(lead.getPhone()),
                lead.getEventDate() == null ? "" : lead.getEventDate().format(copy.date),
                label(copy.eventTypes, lead.getEventType()),
                label(copy.budgets, lead.getBudgetRange()),
                label(copy.scores, lead.getScore()),
                label(copy.statuses, lead.getStatus().name()),
                nullToEmpty(lead.getMessage()),
                nullToEmpty(lead.getInternalNotes()),
                lead.getCreatedAt() == null ? ""
                    : lead.getCreatedAt().atZoneSameInstant(BusinessZone.ID).format(copy.dateTime)));
        }
        w.flush();
    }

    private static void writeRow(OutputStreamWriter w, List<String> fields) throws IOException {
        for (int i = 0; i < fields.size(); i++) {
            if (i > 0) {
                w.write(SEPARATOR);
            }
            w.write(csvEscape(fields.get(i)));
        }
        w.write('\n');
    }

    /** A value with no label — one stored before the vocabulary was enforced — is exported as itself. */
    private static String label(Map<String, String> labels, String value) {
        return value == null ? "" : labels.getOrDefault(value, value);
    }

    private static String nullToEmpty(String value) {
        return value == null ? "" : value;
    }

    /**
     * Quotes per RFC 4180, and neutralises a leading {@code = + - @} the way
     * {@code DatevInvoiceExporter#field} does: the name and the message come
     * from the public request form, and a spreadsheet would run
     * {@code =HYPERLINK(…)} as a formula on the photographer's machine.
     */
    static String csvEscape(String value) {
        if (value.isEmpty()) {
            return value;
        }
        String safe = "=+-@".indexOf(value.charAt(0)) >= 0 ? "\t" + value : value;
        boolean needsQuote = safe.indexOf(SEPARATOR) >= 0
            || safe.indexOf('"') >= 0
            || safe.indexOf('\n') >= 0
            || safe.indexOf('\r') >= 0;
        if (!needsQuote) {
            return safe;
        }
        return "\"" + safe.replace("\"", "\"\"") + "\"";
    }

    /**
     * Occasions match the web app's {@code leadEvent.*}. Budgets spell out the
     * range the request form offers ({@code addLead.budget.*}), not the inbox's
     * short {@code leadBudget.*} ("€500+"), which a spreadsheet reader cannot
     * tell from the band above; amounts and dates in each language's format.
     */
    private enum Copy {
        DE(
            List.of("ID", "Name", "E-Mail", "Telefon", "Termin", "Anlass", "Budget", "Priorität", "Status",
                "Nachricht", "Notizen", "Eingegangen"),
            Map.of("WEDDING", "Hochzeit", "ENGAGEMENT", "Verlobung", "PORTRAIT", "Portrait",
                "FAMILY", "Familie", "NEWBORN", "Neugeborene", "CORPORATE", "Business", "OTHER", "Sonstiges"),
            Map.of("UNDER_200", "unter 200 €", "200_500", "200–500 €", "500_1000", "500–1.000 €",
                "OVER_1000", "über 1.000 €"),
            Map.of("HIGH", "Hoch", "MED", "Mittel", "LOW", "Niedrig"),
            Map.of("NEW", "Neu", "REPLIED", "Beantwortet", "BOOKED", "Gebucht", "REJECTED", "Abgesagt"),
            DateTimeFormatter.ofPattern("dd.MM.yyyy"),
            DateTimeFormatter.ofPattern("dd.MM.yyyy HH:mm")),
        EN(
            List.of("ID", "Name", "Email", "Phone", "Event date", "Occasion", "Budget", "Priority", "Status",
                "Message", "Notes", "Received"),
            Map.of("WEDDING", "Wedding", "ENGAGEMENT", "Engagement", "PORTRAIT", "Portrait",
                "FAMILY", "Family", "NEWBORN", "Newborn", "CORPORATE", "Corporate", "OTHER", "Other"),
            Map.of("UNDER_200", "Under €200", "200_500", "€200–500", "500_1000", "€500–1,000",
                "OVER_1000", "Over €1,000"),
            Map.of("HIGH", "High", "MED", "Medium", "LOW", "Low"),
            Map.of("NEW", "New", "REPLIED", "Replied", "BOOKED", "Booked", "REJECTED", "Declined"),
            DateTimeFormatter.ofPattern("yyyy-MM-dd"),
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));

        private final List<String> header;
        private final Map<String, String> eventTypes;
        private final Map<String, String> budgets;
        private final Map<String, String> scores;
        private final Map<String, String> statuses;
        private final DateTimeFormatter date;
        private final DateTimeFormatter dateTime;

        Copy(List<String> header, Map<String, String> eventTypes, Map<String, String> budgets,
             Map<String, String> scores, Map<String, String> statuses, DateTimeFormatter date,
             DateTimeFormatter dateTime) {
            this.header = header;
            this.eventTypes = eventTypes;
            this.budgets = budgets;
            this.scores = scores;
            this.statuses = statuses;
            this.date = date;
            this.dateTime = dateTime;
        }
    }
}
