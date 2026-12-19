package com.photographplatform.api.instagram;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.photographplatform.api.common.domain.CustomerLanguage;
import com.photographplatform.api.common.outbox.Outbox;
import com.photographplatform.api.common.outbox.OutboxEntry;
import com.photographplatform.api.instagram.application.AutomatedReplyService;
import com.photographplatform.api.lead.service.LeadService;
import com.photographplatform.api.tenant.domain.Tenant;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * {@link AutomatedReplyService}: when the reply to a DM that became an
 * Enquiry is queued, with the clock fixed and the outbox and {@code lead}
 * mocked out.
 */
class AutomatedReplyServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-04T10:00:00Z");
    private static final UUID LEAD_ID = UUID.randomUUID();
    private static final String SENDER_ID = "998877";

    private LeadService leadService;
    private Outbox outbox;
    private Tenant studio;
    private AutomatedReplyService service;

    @BeforeEach
    void setUp() {
        leadService = mock(LeadService.class);
        outbox = mock(Outbox.class);
        when(outbox.enqueue(any())).thenReturn(true);
        studio = new Tenant("anna-foto", "anna@example.de");
        studio.setBusinessName("Anna Fotografie");
        service = new AutomatedReplyService(leadService, outbox, new ObjectMapper(), Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    void aReplyInsideTheWindowIsQueued() {
        Instant sentAt = NOW.minus(Duration.ofHours(23).plusMinutes(59));

        assertThat(queue(sentAt)).isTrue();

        ArgumentCaptor<OutboxEntry> entry = ArgumentCaptor.forClass(OutboxEntry.class);
        verify(outbox).enqueue(entry.capture());
        assertThat(entry.getValue().queue()).isEqualTo(AutomatedReplyService.QUEUE);
        assertThat(entry.getValue().kind()).isEqualTo(AutomatedReplyService.KIND);
        assertThat(entry.getValue().tenantId()).isEqualTo(studio.getId());
        assertThat(entry.getValue().recipientEmail()).isNull();
        // Expires when Meta's window closes, so a reply that waited too long is dropped, not sent late.
        assertThat(entry.getValue().expiresAt())
            .isEqualTo(OffsetDateTime.ofInstant(sentAt.plus(Duration.ofHours(24)), ZoneOffset.UTC));
        // Per conversation, so two Enquiries from one Customer queue one reply.
        assertThat(entry.getValue().idempotencyKey())
            .isEqualTo(AutomatedReplyService.KIND + ":" + studio.getId() + ":" + SENDER_ID);
        // Inputs only (ADR-005 §3): no rendered text, no studio name.
        assertThat(entry.getValue().payloadJson())
            .contains(LEAD_ID.toString()).contains(SENDER_ID).contains("\"en\"")
            .doesNotContain("Anna");
        verify(leadService).markInstagramAutomatedReply(LEAD_ID, OffsetDateTime.ofInstant(NOW, ZoneOffset.UTC));
    }

    @Test
    void aReplyAtTheTwentyFourHourBoundaryIsNotQueued() {
        assertThat(queue(NOW.minus(Duration.ofHours(24)))).isFalse();

        verify(outbox, never()).enqueue(any());
        verify(leadService, never()).markInstagramAutomatedReply(any(), any());
    }

    @Test
    void aSecondDmInTheSameConversationQueuesNoSecondReply() {
        when(leadService.hasInstagramAutomatedReply("maria.k")).thenReturn(true);

        assertThat(queue(NOW)).isFalse();

        verify(outbox, never()).enqueue(any());
    }

    @Test
    void theSettingOffQueuesNothing() {
        studio.setInstagramAutomatedReplyEnabled(false);

        assertThat(queue(NOW)).isFalse();

        verify(outbox, never()).enqueue(any());
        verify(leadService, never()).markInstagramAutomatedReply(any(), any());
    }

    @Test
    void aDmWithoutATimestampQueuesNothing() {
        assertThat(queue(null)).isFalse();

        verify(outbox, never()).enqueue(any());
    }

    @Test
    void aStudioWithoutANameQueuesNothing() {
        studio.setBusinessName(null);

        assertThat(queue(NOW)).isFalse();

        verify(outbox, never()).enqueue(any());
    }

    @Test
    void aMessageStampedInTheFutureIsCountedFromNow() {
        assertThat(queue(NOW.plus(Duration.ofHours(2)))).isTrue();

        ArgumentCaptor<OutboxEntry> entry = ArgumentCaptor.forClass(OutboxEntry.class);
        verify(outbox).enqueue(entry.capture());
        assertThat(entry.getValue().expiresAt())
            .isEqualTo(OffsetDateTime.ofInstant(NOW.plus(Duration.ofHours(24)), ZoneOffset.UTC));
    }

    @Test
    void aReplyAlreadyQueuedIsNotMarkedAgain() {
        when(outbox.enqueue(any())).thenReturn(false);

        assertThat(queue(NOW)).isFalse();

        verify(leadService, never()).markInstagramAutomatedReply(any(), any());
    }

    private boolean queue(Instant sentAt) {
        return service.queueFor(studio, LEAD_ID, "maria.k", SENDER_ID, CustomerLanguage.EN, sentAt);
    }
}
