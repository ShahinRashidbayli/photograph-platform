package com.photographplatform.api.instagram.api;

import com.photographplatform.api.common.security.AllowedWhenReadOnly;
import com.photographplatform.api.common.security.ClientIp;
import com.photographplatform.api.instagram.application.InstagramConnectionService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * A studio's Instagram connection: start the sign-in, finish it, check it,
 * end it. Studio staff only ({@code SecurityConfig}); the plan gate is in the
 * service.
 *
 * <p>Meta sends the browser back to the web app, not here: the web app's
 * callback page forwards {@code code} and {@code state} to {@link #callback}
 * with the studio member's own session, which is what lets the state be
 * checked against the person who started the sign-in.
 */
@RestController
@RequestMapping("/api/instagram/connection")
public class InstagramConnectionController {

    private final InstagramConnectionService connectionService;

    public InstagramConnectionController(InstagramConnectionService connectionService) {
        this.connectionService = connectionService;
    }

    @GetMapping
    public InstagramConnectionResponse status() {
        return InstagramConnectionResponse.of(connectionService.status());
    }

    @PostMapping("/start")
    public InstagramAuthorizationResponse start() {
        return new InstagramAuthorizationResponse(connectionService.startConnection());
    }

    @PostMapping("/callback")
    public InstagramConnectionResponse callback(
        @Valid @RequestBody InstagramCallbackRequest request, HttpServletRequest http) {
        return InstagramConnectionResponse.of(
            connectionService.completeConnection(request.code(), request.state(), ClientIp.from(http)));
    }

    /** Allowed for a locked studio: see {@link InstagramConnectionService#disconnect}. */
    @DeleteMapping
    @AllowedWhenReadOnly
    public InstagramConnectionResponse disconnect(HttpServletRequest http) {
        return InstagramConnectionResponse.of(connectionService.disconnect(ClientIp.from(http)));
    }
}
