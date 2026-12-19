package com.photographplatform.api.instagram;

import static com.photographplatform.api.common.CsrfTestSupport.xsrf;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.photographplatform.api.auth.repository.UserRepository;
import com.photographplatform.api.common.cache.GateCache;
import com.photographplatform.api.common.config.ClockConfig;
import com.photographplatform.api.common.config.SecurityConfig;
import com.photographplatform.api.common.security.JwtAuthFilter;
import com.photographplatform.api.common.security.JwtService;
import com.photographplatform.api.common.security.RestAuthEntryPoints;
import com.photographplatform.api.common.security.TenantContextFilter;
import com.photographplatform.api.common.security.TokenRevocationCheck;
import com.photographplatform.api.entitlement.service.EntitlementService;
import com.photographplatform.api.instagram.api.InstagramConnectionController;
import com.photographplatform.api.instagram.application.InstagramConnectionService;
import com.photographplatform.api.instagram.application.InstagramConnectionSummary;
import com.photographplatform.api.instagram.domain.InstagramConnectionStatus;
import com.photographplatform.api.tenant.repository.TenantRepository;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/**
 * The studio's own staff reach every Instagram connection route. The other
 * direction, a CUSTOMER refused, is {@code EndpointRoleMatrixIT}'s job.
 */
@WebMvcTest(InstagramConnectionController.class)
@Import({
    SecurityConfig.class, RestAuthEntryPoints.class, ClockConfig.class,
    JwtAuthFilter.class, TenantContextFilter.class, JwtService.class
})
class InstagramSecurityRuleTest {

    private static final UUID TENANT_ID = UUID.randomUUID();
    private static final InstagramConnectionSummary CONNECTED = new InstagramConnectionSummary(
        true, InstagramConnectionStatus.CONNECTED, "1784001", null, null);

    @Autowired private MockMvc mvc;
    @Autowired private JwtService jwtService;

    @MockitoBean private InstagramConnectionService connectionService;
    /** Needed by WebMvcConfig's interceptors, not by this controller. */
    @MockitoBean private UserRepository userRepository;
    @MockitoBean private TenantRepository tenantRepository;
    @MockitoBean private EntitlementService entitlementService;
    @MockitoBean private GateCache gateCache;
    @MockitoBean private TokenRevocationCheck tokenRevocationCheck;

    @BeforeEach
    void stubs() {
        when(tokenRevocationCheck.isTokenStillValid(any(), any())).thenReturn(true);
        when(connectionService.status()).thenReturn(CONNECTED);
        when(connectionService.startConnection()).thenReturn("https://www.instagram.com/oauth/authorize?x=1");
        when(connectionService.completeConnection(anyString(), anyString(), nullable(String.class)))
            .thenReturn(CONNECTED);
        when(connectionService.disconnect(nullable(String.class))).thenReturn(new InstagramConnectionSummary(
            true, InstagramConnectionStatus.DISCONNECTED, "1784001", null, null));
    }

    @ParameterizedTest
    @ValueSource(strings = {"PHOTOGRAPHER", "ADMIN"})
    void staffCanReadTheStatus(String role) throws Exception {
        mvc.perform(get("/api/instagram/connection").header("Authorization", bearer(role)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("CONNECTED"))
            .andExpect(jsonPath("$.accessToken").doesNotExist());
    }

    @ParameterizedTest
    @ValueSource(strings = {"PHOTOGRAPHER", "ADMIN"})
    void staffCanStartTheSignIn(String role) throws Exception {
        mvc.perform(post("/api/instagram/connection/start").header("Authorization", bearer(role)).with(xsrf()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.authorizationUrl").isNotEmpty());
    }

    @ParameterizedTest
    @ValueSource(strings = {"PHOTOGRAPHER", "ADMIN"})
    void staffCanFinishTheSignIn(String role) throws Exception {
        mvc.perform(post("/api/instagram/connection/callback").header("Authorization", bearer(role))
                .contentType(MediaType.APPLICATION_JSON).content("{\"code\":\"c\",\"state\":\"s\"}").with(xsrf()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("CONNECTED"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"PHOTOGRAPHER", "ADMIN"})
    void staffCanDisconnect(String role) throws Exception {
        mvc.perform(delete("/api/instagram/connection").header("Authorization", bearer(role)).with(xsrf()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("DISCONNECTED"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"{\"code\":\"\",\"state\":\"s\"}", "{\"code\":\"c\"}"})
    void aCallbackWithoutCodeOrStateIsRejectedBeforeTheServiceRuns(String body) throws Exception {
        mvc.perform(post("/api/instagram/connection/callback").header("Authorization", bearer("PHOTOGRAPHER"))
                .contentType(MediaType.APPLICATION_JSON).content(body).with(xsrf()))
            .andExpect(status().is4xxClientError());
        verify(connectionService, never()).completeConnection(anyString(), anyString(), nullable(String.class));
    }

    private String bearer(String role) {
        return "Bearer " + jwtService.generateToken(UUID.randomUUID(), TENANT_ID, role);
    }
}
