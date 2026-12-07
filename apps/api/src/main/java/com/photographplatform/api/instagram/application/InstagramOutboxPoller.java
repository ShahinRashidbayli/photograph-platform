package com.photographplatform.api.instagram.application;

import com.photographplatform.api.common.outbox.OutboxWorker;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Drains the Instagram queue, on every replica, like {@code EmailOutboxPoller}
 * does the email one.
 *
 * <p>Its own queue so a slow Meta never holds up a sign-in code. Every five
 * seconds: the Customer has just written and may still be looking at the
 * conversation, but nobody is waiting on a code.
 *
 * <p>{@code app.outbox.enabled=false} turns it off, as it does the email poller.
 */
@Component
@ConditionalOnProperty(name = "app.outbox.enabled", havingValue = "true", matchIfMissing = true)
public class InstagramOutboxPoller {

    private final OutboxWorker worker;

    public InstagramOutboxPoller(OutboxWorker worker) {
        this.worker = worker;
    }

    @Scheduled(fixedDelayString = "${app.outbox.instagram-poll-ms:5000}")
    public void poll() {
        worker.drain(AutomatedReplyService.QUEUE);
    }
}
