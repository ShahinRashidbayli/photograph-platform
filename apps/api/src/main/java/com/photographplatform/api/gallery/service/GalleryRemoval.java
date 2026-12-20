package com.photographplatform.api.gallery.service;

import com.photographplatform.api.common.repository.QueryLimits;
import com.photographplatform.api.gallery.domain.DeliveryPhoto;
import com.photographplatform.api.gallery.domain.Gallery;
import com.photographplatform.api.gallery.repository.DeliveryPhotoRepository;
import com.photographplatform.api.gallery.repository.GalleryRepository;
import com.photographplatform.api.portfolio.service.R2StorageService;
import com.photographplatform.api.portfolio.service.StorageCleanup;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

/**
 * Deleting a gallery means deleting its photos — the files, not just the rows.
 *
 * <p>Shared by the photographer's own delete and by Art. 17 erasure, so the
 * two cannot drift. Before this existed, deleting a gallery removed the rows
 * (the photos by {@code ON DELETE CASCADE}) and nothing else: every original,
 * thumbnail and watermarked copy stayed in object storage, unreferenced and
 * billed, while the photographer was told the gallery was gone. For a delivery
 * of someone's wedding that is personal data kept with no record of it.
 *
 * <h2>Order</h2>
 * Rows now, objects after commit — the same order as {@code deletePhoto} and
 * for the same reason: deleting objects inside a transaction that then rolls
 * back leaves rows pointing at bytes that no longer exist. The cost is the
 * opposite failure, objects outliving their rows if storage is down at that
 * moment; see {@link StorageCleanup}.
 */
final class GalleryRemoval {

    private GalleryRemoval() {
    }

    /**
     * Deletes {@code gallery} and, once the surrounding transaction commits,
     * every object its photos own.
     *
     * @return how many photos the gallery held
     */
    static int remove(Gallery gallery, GalleryRepository galleries, DeliveryPhotoRepository photos,
                      Optional<R2StorageService> storage) {
        List<DeliveryPhoto> held = photos.findByGalleryIdOrderBySortOrderAsc(gallery.getId(), QueryLimits.LIST);
        List<String> keys = held.stream()
            .flatMap(photo -> DeliveryPhotoKeys.of(photo).stream())
            .filter(Objects::nonNull)
            .toList();
        // delivery_photos and gallery_expiry_reminders go with it by ON DELETE CASCADE.
        galleries.delete(gallery);
        StorageCleanup.deleteFilesAfterCommit(keys, storage, "gallery " + gallery.getId());
        return held.size();
    }
}
