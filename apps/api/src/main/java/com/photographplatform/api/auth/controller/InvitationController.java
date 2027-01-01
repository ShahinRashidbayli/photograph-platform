package com.photographplatform.api.auth.controller;

import com.photographplatform.api.auth.dto.AcceptInvitationRequest;
import com.photographplatform.api.auth.dto.AuthResponse;
import com.photographplatform.api.auth.dto.AuthResult;
import com.photographplatform.api.auth.dto.InvitationPreviewResponse;
import com.photographplatform.api.auth.service.AuthCookieWriter;
import com.photographplatform.api.auth.service.StaffInvitationService;
import com.photographplatform.api.common.security.ClientIp;
import com.photographplatform.api.tenant.domain.Tenant;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Claiming a seat, from outside the product.
 *
 * <p>Unauthenticated by necessity: the person holding the invitation has no
 * account yet — creating one, and signing it in, is the whole point of the
 * call. The token is the only credential, which is why it is a one-time
 * SHA-256-hashed secret with a seven-day life, and why both endpoints answer
 * expired, spent and unknown tokens identically. Distinguishing them would
 * turn this into an oracle for which addresses have been invited to which
 * studio.
 */
@RestController
@RequestMapping("/api/public/invitations")
public class InvitationController {

    private final StaffInvitationService invitationService;
    private final AuthCookieWriter cookies;

    public InvitationController(
        StaffInvitationService invitationService, AuthCookieWriter cookies) {
        this.invitationService = invitationService;
        this.cookies = cookies;
    }

    /**
     * What the acceptance screen shows before the visitor fills anything in:
     * which studio invited them, and to which address.
     */
    @GetMapping
    public InvitationPreviewResponse preview(@RequestParam @NotBlank String token) {
        StaffInvitationService.Preview preview = invitationService.peek(token);
        Tenant tenant = preview.studio();
        String studio = tenant.getBusinessName() != null && !tenant.getBusinessName().isBlank()
            ? tenant.getBusinessName()
            : tenant.getSubdomain();
        return new InvitationPreviewResponse(studio, preview.email());
    }

    /**
     * Creates the colleague's account, spends the invitation and signs the
     * colleague in, so they land on the dashboard rather than the login form.
     */
    @PostMapping("/accept")
    public AuthResponse accept(
        @Valid @RequestBody AcceptInvitationRequest request,
        HttpServletRequest httpRequest,
        HttpServletResponse response
    ) {
        AuthResult result = invitationService.accept(
            request.token(),
            request.password(),
            request.fullName(),
            ClientIp.from(httpRequest));
        cookies.setAuthCookies(response, result.accessToken(), result.refreshToken());
        return result.response();
    }
}
