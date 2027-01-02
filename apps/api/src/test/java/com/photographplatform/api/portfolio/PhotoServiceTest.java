package com.photographplatform.api.portfolio;

import com.photographplatform.api.common.config.TenantContext;
import com.photographplatform.api.common.exception.NotFoundException;
import com.photographplatform.api.common.media.ImageSignature;
import com.photographplatform.api.common.media.RejectedUploadException;
import com.photographplatform.api.portfolio.config.R2Properties;
import com.photographplatform.api.portfolio.domain.Photo;
import com.photographplatform.api.portfolio.dto.CompleteUploadRequest;
import com.photographplatform.api.portfolio.repository.PhotoRepository;
import com.photographplatform.api.portfolio.service.PhotoService;
import com.photographplatform.api.portfolio.service.R2StorageService;
import com.photographplatform.api.portfolio.service.ThumbnailService;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit-level verification of {@link PhotoService}: what a completed upload has
 * to be before it becomes a portfolio photo, and what deleting one removes.
 */
class PhotoServiceTest {

    private static final String TENANT = UUID.randomUUID().toString();
    private static final String KEY = TENANT + "/photos/a.jpg";
    private static final String THUMB_KEY = TENANT + "/photos/thumb_a.jpg";
    private static final byte[] JPEG_HEAD = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0};

    private PhotoRepository photoRepository;
    private R2StorageService r2;
    private ThumbnailService thumbnailService;
    private PhotoService photoService;

    @BeforeEach
    void setUp() {
        photoRepository = mock(PhotoRepository.class);
        r2 = mock(R2StorageService.class);
        thumbnailService = mock(ThumbnailService.class);
        when(photoRepository.save(any(Photo.class))).thenAnswer(inv -> inv.getArgument(0));
        when(r2.generateDownloadUrl(anyString())).thenReturn("https://r2.example/signed");
        photoService = new PhotoService(photoRepository, Optional.of(r2), thumbnailService, new R2Properties());
        TenantContext.setTenant(TENANT);
    }

    @AfterEach
    void tearDown() {
        TenantContext.clear();
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void completeOverAnImageKeepsThePhotoAndStartsTheThumbnail() {
        UUID id = UUID.randomUUID();
        Photo photo = new Photo(KEY, null);
        when(photoRepository.findById(id)).thenReturn(Optional.of(photo));
        when(r2.readHead(KEY, ImageSignature.HEADER_BYTES)).thenReturn(Optional.of(JPEG_HEAD));

        photoService.completeUpload(id, new CompleteUploadRequest(4000, 3000));

        assertThat(photo.getWidth()).isEqualTo(4000);
        verify(photoRepository, never()).delete(any());
        verify(thumbnailService).generateThumbnail(any(), eq(TENANT));
    }

    /**
     * The QA case of 2026-11-25: a text file renamed {@code .jpg} was accepted
     * and published as a broken image. The row goes in this transaction, the
     * object only once it has committed.
     */
    @Test
    void completeOverNonImageBytesIsRefusedAndDiscardsTheUpload() {
        UUID id = UUID.randomUUID();
        Photo photo = new Photo(KEY, null);
        when(photoRepository.findById(id)).thenReturn(Optional.of(photo));
        when(r2.readHead(KEY, ImageSignature.HEADER_BYTES))
            .thenReturn(Optional.of("just some text".getBytes(StandardCharsets.UTF_8)));
        TransactionSynchronizationManager.initSynchronization();

        assertThatThrownBy(() -> photoService.completeUpload(id, new CompleteUploadRequest(null, null)))
            .isInstanceOf(RejectedUploadException.class)
            .hasMessageContaining("JPEG, PNG, WEBP and AVIF");

        verify(photoRepository).delete(photo);
        verify(thumbnailService, never()).generateThumbnail(any(), any());
        verify(r2, never()).deleteObjects(any());

        List<TransactionSynchronization> scheduled = TransactionSynchronizationManager.getSynchronizations();
        assertThat(scheduled).hasSize(1);
        scheduled.get(0).afterCommit();
        verify(r2).deleteObjects(argThat(keys -> keys.contains(KEY)));
    }

    @Test
    void completeOverAMissingObjectIsRefusedAndDiscardsTheRow() {
        UUID id = UUID.randomUUID();
        Photo photo = new Photo(KEY, null);
        when(photoRepository.findById(id)).thenReturn(Optional.of(photo));
        when(r2.readHead(KEY, ImageSignature.HEADER_BYTES)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> photoService.completeUpload(id, new CompleteUploadRequest(null, null)))
            .isInstanceOf(RejectedUploadException.class)
            .hasMessageContaining("did not arrive");

        verify(photoRepository).delete(photo);
        verify(thumbnailService, never()).generateThumbnail(any(), any());
        verify(r2).deleteObjects(argThat(keys -> keys.contains(KEY)));
    }

    /** It used to delete the row only, orphaning both objects in storage. */
    @Test
    void deleteRemovesTheOriginalAndTheThumbnail() {
        UUID id = UUID.randomUUID();
        Photo photo = new Photo(KEY, null);
        photo.setThumbnailKey(THUMB_KEY);
        when(photoRepository.findById(id)).thenReturn(Optional.of(photo));

        photoService.delete(id);

        verify(photoRepository).delete(photo);
        ArgumentCaptor<List<String>> keys = ArgumentCaptor.forClass(List.class);
        verify(r2).deleteObjects(keys.capture());
        assertThat(keys.getValue()).containsExactly(KEY, THUMB_KEY);
    }

    @Test
    void deleteRejectsUnknownId() {
        UUID id = UUID.randomUUID();
        when(photoRepository.findById(id)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> photoService.delete(id)).isInstanceOf(NotFoundException.class);

        verify(photoRepository, never()).delete(any());
    }
}
