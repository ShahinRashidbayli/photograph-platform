package com.photographplatform.api.gallery;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.photographplatform.api.IntegrationTestBase;
import com.photographplatform.api.common.config.TenantContext;
import com.photographplatform.api.common.media.ImageSignature;
import com.photographplatform.api.common.media.RejectedUploadException;
import com.photographplatform.api.gallery.service.GalleryService;
import com.photographplatform.api.portfolio.dto.CompleteUploadRequest;
import com.photographplatform.api.portfolio.service.R2StorageService;
import com.photographplatform.api.tenant.domain.Tenant;
import com.photographplatform.api.tenant.repository.TenantRepository;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * A refused delivery upload through the real transaction proxy, against real
 * Postgres. The gallery's twin of {@code portfolio/PhotoServiceIT}: only
 * {@code noRollbackFor = RejectedUploadException.class} keeps the row delete
 * that {@code completePhotoUpload} makes before it throws, and {@code
 * GalleryServiceTest} mocks the repository and cannot see it.
 */
class GalleryServiceIT extends IntegrationTestBase {

    @Autowired private GalleryService galleryService;
    @Autowired private TenantRepository tenantRepository;
    @Autowired private PlatformTransactionManager txManager;

    @MockitoBean private R2StorageService storage;

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
        TenantContext.clear();
    }

    /** Otherwise the Customer's ZIP holds a file that is not a photo. */
    @Test
    void aRefusedDeliveryUploadLosesItsRowAndItsObjectForGood() {
        UUID tenantId = new TransactionTemplate(txManager).execute(tx -> tenantRepository.save(
            new Tenant("gallery-" + UUID.randomUUID(), "owner-" + UUID.randomUUID() + "@example.test")).getId());
        UUID galleryId = UUID.randomUUID();
        UUID photoId = UUID.randomUUID();
        String key = tenantId + "/galleries/" + galleryId + "/" + photoId + ".jpg";
        executeAcrossTenants("INSERT INTO galleries (id, tenant_id) VALUES (?, ?)", galleryId, tenantId);
        executeAcrossTenants("INSERT INTO delivery_photos (id, tenant_id, gallery_id, r2_key) VALUES (?, ?, ?, ?)",
            photoId, tenantId, galleryId, key);
        when(storage.readHead(key, ImageSignature.HEADER_BYTES))
            .thenReturn(Optional.of("just some text".getBytes(StandardCharsets.UTF_8)));

        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(UUID.randomUUID().toString(), null, List.of()));
        TenantContext.setTenant(tenantId.toString());
        assertThatThrownBy(() -> galleryService.completePhotoUpload(photoId, new CompleteUploadRequest(null, null)))
            .isInstanceOf(RejectedUploadException.class);

        assertThat(countAcrossTenants("SELECT count(*) FROM delivery_photos WHERE id = ?", photoId)).isZero();
        verify(storage).deleteObjects(argThat(keys -> keys.contains(key)));
    }
}
