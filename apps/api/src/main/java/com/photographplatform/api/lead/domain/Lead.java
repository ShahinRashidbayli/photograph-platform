package com.photographplatform.api.lead.domain;

import com.photographplatform.api.common.domain.CustomerLanguage;
import com.photographplatform.api.common.domain.CustomerLanguageConverter;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;

@Entity
@Table(name = "leads")
public class Lead {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "tenant_id", nullable = false, updatable = false)
    private UUID tenantId;

    /**
     * Optimistic-lock counter (V30). Present so a lifecycle change is a
     * conditional write rather than a last-writer-wins overwrite — see the
     * migration for the interleavings this closes. Nothing reads it; Hibernate
     * owns it entirely, hence no setter.
     */
    @Version
    @Column(nullable = false)
    private long version;

    @Column(nullable = false, length = 200)
    private String name;

    /** Null only on an {@link EnquirySource#INSTAGRAM_DM} Enquiry, until the studio adds one (V45). */
    @Column(length = 320)
    private String email;

    @Column(length = 30)
    private String phone;

    @Column(name = "event_date")
    private LocalDate eventDate;

    @Column(name = "event_type", length = 50)
    private String eventType;

    @Column(name = "budget_range", length = 30)
    private String budgetRange;

    @Column(columnDefinition = "TEXT")
    private String message;

    @Column(name = "internal_notes", columnDefinition = "TEXT")
    private String internalNotes;

    @Column(nullable = false, length = 10)
    private String score = "LOW";

    /**
     * Stored as text (not {@code @Enumerated}) so the existing column and the
     * derived {@code findByStatus} queries keep working unchanged; the enum is
     * the API this class exposes. Same split {@code Payment} and {@code
     * Invoice} use for their own status columns.
     */
    @Column(nullable = false, length = 20)
    private String status = LeadStatus.NEW.name();

    @Column(name = "ip_address", length = 45)
    private String ipAddress;

    /** An {@link EnquirySource} name; a String like {@code status}, checked by {@code leads_source_check}. */
    @Column(length = 30, nullable = false)
    private String source = EnquirySource.FORM.name();

    @Column(name = "ig_message_id", length = 255)
    private String igMessageId;

    @Column(name = "ig_username", length = 100)
    private String igUsername;

    /** When the Automated reply into this Enquiry's DM conversation was queued (V46); null if none was. */
    @Column(name = "ig_automated_reply_at")
    private OffsetDateTime igAutomatedReplyAt;

    /** The language every Customer message about this record is written in (V40). */
    @Convert(converter = CustomerLanguageConverter.class)
    @Column(nullable = false, length = 2)
    private CustomerLanguage language = CustomerLanguage.DEFAULT;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    protected Lead() {
    }

    public Lead(String name, String email, String phone, LocalDate eventDate, String eventType,
                String budgetRange, String message, String ipAddress) {
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.eventDate = eventDate;
        this.eventType = eventType;
        this.budgetRange = budgetRange;
        this.message = message;
        this.ipAddress = ipAddress;
    }

    public UUID getId() {
        return id;
    }

    public UUID getTenantId() {
        return tenantId;
    }

    public void setTenantId(UUID tenantId) {
        this.tenantId = tenantId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public LocalDate getEventDate() {
        return eventDate;
    }

    public void setEventDate(LocalDate eventDate) {
        this.eventDate = eventDate;
    }

    public String getEventType() {
        return eventType;
    }

    public void setEventType(String eventType) {
        this.eventType = eventType;
    }

    public String getBudgetRange() {
        return budgetRange;
    }

    public void setBudgetRange(String budgetRange) {
        this.budgetRange = budgetRange;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getInternalNotes() {
        return internalNotes;
    }

    public void setInternalNotes(String internalNotes) {
        this.internalNotes = internalNotes;
    }

    public String getScore() {
        return score;
    }

    public void setScore(String score) {
        this.score = score;
    }

    public LeadStatus getStatus() {
        return LeadStatus.parse(status);
    }

    public void setStatus(LeadStatus status) {
        this.status = status.name();
    }

    public String getIpAddress() {
        return ipAddress;
    }

    public void setIpAddress(String ipAddress) {
        this.ipAddress = ipAddress;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public EnquirySource getSource() {
        return EnquirySource.valueOf(source);
    }

    public void setSource(EnquirySource source) {
        this.source = source.name();
    }

    public String getIgMessageId() {
        return igMessageId;
    }

    public void setIgMessageId(String igMessageId) {
        this.igMessageId = igMessageId;
    }

    public String getIgUsername() {
        return igUsername;
    }

    public void setIgUsername(String igUsername) {
        this.igUsername = igUsername;
    }

    public OffsetDateTime getIgAutomatedReplyAt() {
        return igAutomatedReplyAt;
    }

    public void setIgAutomatedReplyAt(OffsetDateTime igAutomatedReplyAt) {
        this.igAutomatedReplyAt = igAutomatedReplyAt;
    }

    public CustomerLanguage getLanguage() {
        return language;
    }

    public void setLanguage(CustomerLanguage language) {
        this.language = language;
    }
}
