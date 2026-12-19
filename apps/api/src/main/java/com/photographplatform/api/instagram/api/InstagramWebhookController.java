package com.photographplatform.api.instagram.api;

import com.photographplatform.api.instagram.application.InstagramWebhookService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Public: Meta calls this directly with no session. Under {@code
 * /api/public/**}, which {@code SecurityConfig} permits and the CSRF filter
 * exempts by prefix, like {@code StripeWebhookController}; the signature check
 * in {@link InstagramWebhookService#handle} is this endpoint's authentication.
 */
@RestController
public class InstagramWebhookController {

    static final String PATH = "/api/public/webhooks/instagram";

    private final InstagramWebhookService webhookService;

    public InstagramWebhookController(InstagramWebhookService webhookService) {
        this.webhookService = webhookService;
    }

    /**
     * Meta's one-time check, when the webhook is subscribed in the app
     * dashboard. A wrong token is a 400, not a 403: anything but 200 with the
     * challenge fails Meta's check, and a 403 on a public route would read as
     * Spring Security refusing it ({@code EndpointRoleMatrixIT}).
     */
    @GetMapping(value = PATH, produces = MediaType.TEXT_PLAIN_VALUE)
    public ResponseEntity<String> verify(
        @RequestParam(name = "hub.mode", required = false) String mode,
        @RequestParam(name = "hub.verify_token", required = false) String verifyToken,
        @RequestParam(name = "hub.challenge", required = false) String challenge
    ) {
        return webhookService.confirmSubscription(mode, verifyToken, challenge)
            .map(ResponseEntity::ok)
            .orElseGet(() -> ResponseEntity.status(HttpStatus.BAD_REQUEST).build());
    }

    @PostMapping(PATH)
    public ResponseEntity<Void> handle(
        @RequestBody String payload,
        @RequestHeader("X-Hub-Signature-256") String signature
    ) {
        webhookService.handle(payload, signature);
        return ResponseEntity.ok().build();
    }
}
