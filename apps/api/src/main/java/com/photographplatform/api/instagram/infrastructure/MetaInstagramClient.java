package com.photographplatform.api.instagram.infrastructure;

import com.fasterxml.jackson.databind.JsonNode;
import com.photographplatform.api.instagram.config.InstagramProperties;
import java.util.Map;
import java.util.function.Supplier;
import org.apache.hc.client5.http.impl.classic.HttpClientBuilder;
import org.springframework.boot.http.client.ClientHttpRequestFactoryBuilder;
import org.springframework.boot.http.client.ClientHttpRequestFactorySettings;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * Fotolio's side of the Instagram API with Instagram Login: turning a sign-in
 * code into a long-lived token, and asking whether a stored token still works.
 *
 * <p>Every failure is translated here into one of two exceptions, {@link
 * MetaCredentialRejectedException} (Meta said no) or {@link
 * MetaUnavailableException} (Meta said nothing useful), so the application
 * layer never sees an HTTP client type and never holds an exception whose
 * message quotes a URL with a secret in it.
 *
 * <p>Retries off, for the reason {@code EmailHttpClientConfig} gives: Meta's
 * {@code Retry-After} must not park a request thread.
 */
@Component
public class MetaInstagramClient {

    /** Meta's code for "this access token is invalid, expired or revoked". */
    private static final int INVALID_TOKEN = 190;

    private final RestClient restClient;
    private final InstagramProperties props;

    public MetaInstagramClient(
        RestClient.Builder builder, ClientHttpRequestFactorySettings settings, InstagramProperties props) {
        this.restClient = builder
            .requestFactory(ClientHttpRequestFactoryBuilder.httpComponents()
                .withHttpClientCustomizer(HttpClientBuilder::disableAutomaticRetries)
                .build(settings))
            .build();
        this.props = props;
    }

    /**
     * Completes a sign-in: the one-time code for a short-lived token, that for
     * a long-lived one (60 days), and the token for the account id Meta's
     * webhooks will name.
     */
    public MetaCredential exchangeCode(String code, String redirectUri) {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("client_id", props.getAppId());
        form.add("client_secret", props.getAppSecret());
        form.add("grant_type", "authorization_code");
        form.add("redirect_uri", redirectUri);
        form.add("code", code);
        JsonNode shortLived = call("code exchange", () -> restClient.post()
            .uri(props.getTokenUrl())
            .contentType(MediaType.APPLICATION_FORM_URLENCODED)
            .body(form)
            .retrieve()
            .body(JsonNode.class));
        // Meta has answered both flat and wrapped in "data": [...]; accept either.
        JsonNode first = shortLived != null && shortLived.has("data") ? shortLived.path("data").path(0) : shortLived;
        String shortToken = text(first, "access_token");

        JsonNode longLived = call("long-lived token", () -> restClient.get()
            .uri(UriComponentsBuilder.fromUriString(props.getGraphUrl() + "/access_token")
                .queryParam("grant_type", "ig_exchange_token")
                .queryParam("client_secret", props.getAppSecret())
                .queryParam("access_token", shortToken)
                .build().toUri())
            .retrieve()
            .body(JsonNode.class));
        String token = text(longLived, "access_token");

        return new MetaCredential(accountIdFor(token), token);
    }

    /**
     * Whether Meta still accepts this token. Returns quietly if it does;
     * throws {@link MetaCredentialRejectedException} if it does not.
     */
    public void verifyToken(String accessToken) {
        accountIdFor(accessToken);
    }

    /**
     * The Instagram user who sent the studio a DM, by the sender id Meta's
     * webhook names (scoped to the studio's account). Meta lets the studio's
     * token read it only because that user wrote first.
     */
    public MetaProfile profileOf(String senderId, String accessToken) {
        JsonNode profile = call("sender profile", () -> restClient.get()
            .uri(UriComponentsBuilder.fromUriString(props.getGraphUrl() + "/{id}")
                .queryParam("fields", "name,username")
                .buildAndExpand(senderId).toUri())
            .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
            .retrieve()
            .body(JsonNode.class));
        String name = profile == null ? null : profile.path("name").asText(null);
        return new MetaProfile(text(profile, "username"), name == null || name.isBlank() ? null : name);
    }

    /**
     * Sends a text message into the DM conversation with {@code recipientId}
     * (the sender id a webhook named), from the studio's account. Meta accepts
     * it only within its messaging window; outside it the call fails and the
     * caller decides whether trying again can help.
     */
    public void sendText(String recipientId, String text, String accessToken) {
        Map<String, Object> body = Map.of(
            "recipient", Map.of("id", recipientId),
            "message", Map.of("text", text));
        call("send message", () -> restClient.post()
            .uri(props.getGraphUrl() + "/me/messages")
            .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
            .contentType(MediaType.APPLICATION_JSON)
            .body(body)
            .retrieve()
            .body(JsonNode.class));
    }

    private String accountIdFor(String accessToken) {
        JsonNode me = call("account lookup", () -> restClient.get()
            .uri(props.getGraphUrl() + "/me?fields=user_id")
            // A header, not ?access_token=: a query string ends up in URLs,
            // and URLs end up in exception messages and proxy logs.
            .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
            .retrieve()
            .body(JsonNode.class));
        return text(me, "user_id");
    }

    private JsonNode call(String step, Supplier<JsonNode> request) {
        try {
            return request.get();
        } catch (RestClientResponseException ex) {
            int status = ex.getStatusCode().value();
            int metaCode = metaErrorCode(ex);
            // A spent or wrong sign-in code is a 400 from the token endpoint; a
            // revoked or expired token is code 190 (sometimes as a 401).
            if (metaCode == INVALID_TOKEN || status == 401
                || (status == 400 && "code exchange".equals(step))) {
                throw new MetaCredentialRejectedException(
                    "Meta rejected the credential at " + step + " (status " + status + ", code " + metaCode + ")");
            }
            throw new MetaUnavailableException(
                "Meta failed at " + step + " (status " + status + ", code " + metaCode + ")");
        } catch (RestClientException ex) {
            throw new MetaUnavailableException("Meta did not answer at " + step);
        }
    }

    private static int metaErrorCode(RestClientResponseException ex) {
        try {
            JsonNode body = ex.getResponseBodyAs(JsonNode.class);
            return body == null ? -1 : body.path("error").path("code").asInt(-1);
        } catch (RuntimeException unreadable) {
            return -1;
        }
    }

    private static String text(JsonNode node, String field) {
        String value = node == null ? null : node.path(field).asText(null);
        if (value == null || value.isBlank()) {
            throw new MetaUnavailableException("Meta's answer had no " + field);
        }
        return value;
    }
}
