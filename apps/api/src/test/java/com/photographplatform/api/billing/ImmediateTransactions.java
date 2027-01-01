package com.photographplatform.api.billing;

import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.support.SimpleTransactionStatus;

/**
 * A transaction manager that runs each callback inline. The billing services
 * drive transactions by hand precisely so the Stripe call sits outside one; a
 * real transaction manager would add a database these unit tests do not need
 * and would hide the ordering being asserted.
 */
final class ImmediateTransactions {

    private ImmediateTransactions() {
    }

    static PlatformTransactionManager manager() {
        return new PlatformTransactionManager() {
            @Override
            public TransactionStatus getTransaction(TransactionDefinition definition) {
                return new SimpleTransactionStatus();
            }

            @Override
            public void commit(TransactionStatus status) {
                // nothing to commit — the mocks record the writes
            }

            @Override
            public void rollback(TransactionStatus status) {
                // nothing to roll back
            }
        };
    }
}
