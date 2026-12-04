package com.photographplatform.api.instagram.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * Fotolio's own Meta app, bound from {@code app.instagram.*}.
 *
 * <p>Blank by default, like {@code app.stripe.secret-key}: a deployment without
 * a Meta app reports the Instagram connection as unavailable instead of
 * sending studios to a sign-in page that cannot succeed. The endpoint URLs are
 * properties only so a test can point them at a stub; nothing else should
 * change them.
 */
@Component
@ConfigurationProperties(prefix = "app.instagram")
public class InstagramProperties {

    private String appId;

    /** Signs Fotolio's requests to Meta and the connect state. Never logged. */
    private String appSecret;

    /**
     * Where Meta sends the browser back to. Must equal, character for
     * character, a redirect URI registered on the Meta app. Blank means the web
     * app's own callback page under {@code app.web.base-url}.
     */
    private String redirectUri;

    /**
     * The token Meta echoes back when the webhook is subscribed in the app
     * dashboard ({@code hub.verify_token}). Not a credential for deliveries:
     * those are signed with {@link #appSecret}. Blank refuses the handshake.
     */
    private String webhookVerifyToken;

    private String authorizeUrl = "https://www.instagram.com/oauth/authorize";
    private String tokenUrl = "https://api.instagram.com/oauth/access_token";
    private String graphUrl = "https://graph.instagram.com";

    public boolean isConfigured() {
        return appId != null && !appId.isBlank() && appSecret != null && !appSecret.isBlank();
    }

    public String getAppId() {
        return appId;
    }

    public void setAppId(String appId) {
        this.appId = appId;
    }

    public String getAppSecret() {
        return appSecret;
    }

    public void setAppSecret(String appSecret) {
        this.appSecret = appSecret;
    }

    public String getRedirectUri() {
        return redirectUri;
    }

    public void setRedirectUri(String redirectUri) {
        this.redirectUri = redirectUri;
    }

    public String getWebhookVerifyToken() {
        return webhookVerifyToken;
    }

    public void setWebhookVerifyToken(String webhookVerifyToken) {
        this.webhookVerifyToken = webhookVerifyToken;
    }

    public String getAuthorizeUrl() {
        return authorizeUrl;
    }

    public void setAuthorizeUrl(String authorizeUrl) {
        this.authorizeUrl = authorizeUrl;
    }

    public String getTokenUrl() {
        return tokenUrl;
    }

    public void setTokenUrl(String tokenUrl) {
        this.tokenUrl = tokenUrl;
    }

    public String getGraphUrl() {
        return graphUrl;
    }

    public void setGraphUrl(String graphUrl) {
        this.graphUrl = graphUrl;
    }
}
