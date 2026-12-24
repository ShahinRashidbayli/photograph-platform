package com.photographplatform.api.portfolio.config;

import jakarta.annotation.PostConstruct;
import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;

@Configuration
@ConditionalOnProperty(name = "app.r2.endpoint")
public class R2Config {

    private final R2Properties props;

    public R2Config(R2Properties props) {
        this.props = props;
    }

    /**
     * Refuse to start without object storage instead of booting into runtime
     * failures. Production config declares {@code app.r2.endpoint} with a blank
     * default, so this config is always active outside the test suite (whose
     * config omits the key, leaving storage absent there on purpose).
     *
     * <p>This used to warn and carry on when the values were placeholders, and
     * the placeholder endpoint resolved to a real Cloudflare host: presign
     * answered 200 for uploads that could never land, and issuing an invoice
     * sent its PDF — customer data — to a third party before failing with a
     * generic 500. The message names the environment variables, not their
     * values, so it is safe in a log.
     */
    @PostConstruct
    void requireStorageConfigured() {
        List<String> missing = new ArrayList<>();
        if (isBlank(props.getEndpoint())) {
            missing.add("R2_ENDPOINT");
        }
        if (isBlank(props.getAccessKey())) {
            missing.add("R2_ACCESS_KEY");
        }
        if (isBlank(props.getSecretKey())) {
            missing.add("R2_SECRET_KEY");
        }
        if (isBlank(props.getBucket())) {
            missing.add("R2_BUCKET");
        }
        if (!missing.isEmpty()) {
            throw new IllegalStateException("Object storage is not configured: set "
                + String.join(", ", missing) + ". For local development, infra/.env.example "
                + "points them at the MinIO container from infra/docker-compose.yml.");
        }
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    @Bean
    public S3Client r2S3Client() {
        return S3Client.builder()
            .endpointOverride(URI.create(props.getEndpoint()))
            .credentialsProvider(credentials())
            .region(Region.of("auto"))
            .forcePathStyle(props.isPathStyle())
            .build();
    }

    /**
     * The presigner is the one that actually matters for addressing style: the
     * browser uploads and every gallery <img> hit a presigned URL directly, so
     * the signature must be computed over the same host form the browser will
     * request. S3Presigner has no forcePathStyle shortcut — it takes the same
     * setting through S3Configuration.
     */
    @Bean
    public S3Presigner r2S3Presigner() {
        return S3Presigner.builder()
            .endpointOverride(URI.create(props.getEndpoint()))
            .credentialsProvider(credentials())
            .region(Region.of("auto"))
            .serviceConfiguration(S3Configuration.builder()
                .pathStyleAccessEnabled(props.isPathStyle())
                .build())
            .build();
    }

    private StaticCredentialsProvider credentials() {
        return StaticCredentialsProvider.create(
            AwsBasicCredentials.create(props.getAccessKey(), props.getSecretKey())
        );
    }
}
