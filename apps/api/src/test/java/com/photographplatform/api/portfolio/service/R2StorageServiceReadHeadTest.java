package com.photographplatform.api.portfolio.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.photographplatform.api.portfolio.config.R2Properties;
import org.junit.jupiter.api.Test;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Exception;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;

/**
 * The storage answers {@code readHead} has to translate that MinIO, which
 * {@code R2StorageServiceIT} runs against, does not produce.
 */
class R2StorageServiceReadHeadTest {

    private final S3Client s3 = mock(S3Client.class);
    private final R2StorageService storage = new R2StorageService(mock(S3Presigner.class), s3, new R2Properties());

    /** A missing object must read as "did not arrive", not surface as a 500. */
    @Test
    void aBare404IsAMissingObject() {
        when(s3.getObjectAsBytes(any(GetObjectRequest.class))).thenThrow(status(404));

        assertThat(storage.readHead("t/photos/a.jpg", 32)).isEmpty();
    }

    @Test
    void anEmptyObjectIsPresentWithNoBytes() {
        when(s3.getObjectAsBytes(any(GetObjectRequest.class))).thenThrow(status(416));

        assertThat(storage.readHead("t/photos/a.jpg", 32)).hasValueSatisfying(head -> assertThat(head).isEmpty());
    }

    @Test
    void anyOtherStorageFailurePropagates() {
        when(s3.getObjectAsBytes(any(GetObjectRequest.class))).thenThrow(status(503));

        assertThatThrownBy(() -> storage.readHead("t/photos/a.jpg", 32)).isInstanceOf(S3Exception.class);
    }

    private static S3Exception status(int code) {
        return (S3Exception) S3Exception.builder().statusCode(code).build();
    }
}
