package com.photographplatform.api.portfolio.config;

import com.photographplatform.api.portfolio.service.R2StorageService;
import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Object storage is validated at startup rather than discovered missing at the
 * first presign or invoice. Without it, presign answered 200 for uploads that
 * could never land and issuing an invoice failed with a generic 500 — after
 * sending the PDF to whatever host the default endpoint resolved to.
 */
class R2ConfigTest {

    /** Production config declares every key, with blank defaults. */
    private static final String[] UNCONFIGURED = {
        "app.r2.endpoint=",
        "app.r2.access-key=",
        "app.r2.secret-key=",
        "app.r2.bucket=fotolio-media-dev",
    };

    private final ApplicationContextRunner runner = new ApplicationContextRunner()
        .withUserConfiguration(StorageWiring.class);

    /**
     * A blank endpoint still counts as present for {@code @ConditionalOnProperty},
     * which is what makes the check run at all: if it switched the config off
     * instead, the API would boot without storage and fail as before.
     */
    @Test
    void refusesToStartWithoutStorageAndNamesEveryMissingVariable() {
        runner.withPropertyValues(UNCONFIGURED).run(context -> {
            assertThat(context).hasFailed();
            assertThat(context.getStartupFailure())
                .rootCause()
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("R2_ENDPOINT")
                .hasMessageContaining("R2_ACCESS_KEY")
                .hasMessageContaining("R2_SECRET_KEY")
                .hasMessageNotContaining("R2_BUCKET");
        });
    }

    /** The deploy that sets the endpoint and forgets the keys. */
    @Test
    void anEndpointWithoutKeysNamesOnlyTheKeys() {
        runner.withPropertyValues(UNCONFIGURED)
            .withPropertyValues("app.r2.endpoint=https://storage.example.test")
            .run(context -> assertThat(context.getStartupFailure())
                .rootCause()
                .hasMessageContaining("R2_ACCESS_KEY")
                .hasMessageContaining("R2_SECRET_KEY")
                .hasMessageNotContaining("R2_ENDPOINT"));
    }

    @Test
    void aBlankBucketIsNamedToo() {
        runner.withPropertyValues(
                "app.r2.endpoint=http://localhost:9000",
                "app.r2.access-key=key",
                "app.r2.secret-key=secret",
                "app.r2.bucket= ")
            .run(context -> assertThat(context.getStartupFailure())
                .rootCause()
                .hasMessageContaining("R2_BUCKET"));
    }

    @Test
    void startsWithStorageConfigured() {
        runner.withPropertyValues(
                "app.r2.endpoint=http://localhost:9000",
                "app.r2.access-key=key",
                "app.r2.secret-key=secret",
                "app.r2.bucket=fotolio-media-dev",
                "app.r2.path-style=true")
            .run(context -> {
                assertThat(context).hasNotFailed();
                assertThat(context).hasSingleBean(R2StorageService.class);
            });
    }

    /** The test suite's own config omits the key, and storage stays absent there. */
    @Test
    void anUndeclaredEndpointLeavesStorageAbsent() {
        runner.run(context -> {
            assertThat(context).hasNotFailed();
            assertThat(context).doesNotHaveBean(R2StorageService.class);
        });
    }

    @Configuration
    @EnableConfigurationProperties(R2Properties.class)
    @Import({R2Config.class, R2StorageService.class})
    static class StorageWiring {
    }
}
