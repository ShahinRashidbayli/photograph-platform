package com.photographplatform.api.portfolio;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.photographplatform.api.IntegrationTestBase;
import com.photographplatform.api.common.config.TenantContext;
import com.photographplatform.api.common.media.ImageSignature;
import com.photographplatform.api.common.media.RejectedUploadException;
import com.photographplatform.api.portfolio.dto.CompleteUploadRequest;
import com.photographplatform.api.portfolio.service.PhotoService;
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
 * A refused upload through the real transaction proxy, against real Postgres.
 *
 * <p>{@code completeUpload} deletes the row and then throws. Only
 * {@code noRollbackFor = RejectedUploadException.class} keeps that delete: drop
 * it and the exception rolls the delete back, the after-commit object deletion
 * never fires, and the row lives on pointing at a text file. {@code
 * PhotoServiceTest} mocks the repository and cannot see any of that.
 */
class PhotoServiceIT extends IntegrationTestBase {

    @Autowired private PhotoService photoService;
    @Autowired private TenantRepository tenantRepository;
    @Autowired private PlatformTransactionManager txManager;

    @MockitoBean private R2StorageService storage;

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
        TenantContext.clear();
    }

    @Test
    void aRefusedUploadLosesItsRowAndItsObjectForGood() {
        UUID tenantId = new TransactionTemplate(txManager).execute(tx -> tenantRepository.save(
            new Tenant("photos-" + UUID.randomUUID(), "owner-" + UUID.randomUUID() + "@example.test")).getId());
        UUID photoId = UUID.randomUUID();
        String key = tenantId + "/photos/" + photoId + ".jpg";
        executeAcrossTenants("INSERT INTO photos (id, tenant_id, r2_key) VALUES (?, ?, ?)", photoId, tenantId, key);
        when(storage.readHead(key, ImageSignature.HEADER_BYTES))
            .thenReturn(Optional.of("just some text".getBytes(StandardCharsets.UTF_8)));

        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(UUID.randomUUID().toString(), null, List.of()));
        TenantContext.setTenant(tenantId.toString());
        assertThatThrownBy(() -> photoService.completeUpload(photoId, new CompleteUploadRequest(null, null)))
            .isInstanceOf(RejectedUploadException.class);

        assertThat(countAcrossTenants("SELECT count(*) FROM photos WHERE id = ?", photoId)).isZero();
        verify(storage).deleteObjects(argThat(keys -> keys.contains(key)));
    }
}
