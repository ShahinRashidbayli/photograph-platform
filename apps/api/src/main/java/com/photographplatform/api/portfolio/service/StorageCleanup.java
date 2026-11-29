package com.photographplatform.api.portfolio.service;

import java.util.List;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Removes a deleted row's objects from storage once the row's delete is durable.
 *
 * <p>Rows first, objects after commit. Deleting objects inside a transaction
 * that then fails to commit leaves the row alive pointing at bytes that are
 * gone, and the photo is listed but 404s. The opposite failure — objects
 * outliving their row because storage was down at that moment — is the
 * harmless one, and is logged with every key so it can be cleaned up by hand.
 *
 * <p>Lives next to {@link R2StorageService} so the portfolio and the gallery
 * share one definition; it began in the gallery's {@code GalleryRemoval}.
 */
public final class StorageCleanup {

    private static final Logger LOG = LoggerFactory.getLogger(StorageCleanup.class);

    private StorageCleanup() {
    }

    /**
     * Deletes {@code keys} from storage once the current transaction has
     * committed, or straight away when there is none.
     *
     * <p>A failure here is logged, not thrown. By the time it runs the rows are
     * gone for good, so an exception could only turn a delete that happened
     * into an error response that says it did not.
     *
     * @param owner names what the keys belonged to, for the log line
     */
    public static void deleteFilesAfterCommit(List<String> keys, Optional<R2StorageService> storage, String owner) {
        if (keys.isEmpty() || storage.isEmpty()) {
            return;
        }
        Runnable delete = () -> {
            try {
                storage.get().deleteObjects(keys);
            } catch (RuntimeException ex) {
                LOG.error("Rows for {} are deleted but its {} objects could not be removed from storage "
                    + "and are now orphaned: {}", owner, keys.size(), keys, ex);
            }
        };
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            delete.run();
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                delete.run();
            }
        });
    }
}
