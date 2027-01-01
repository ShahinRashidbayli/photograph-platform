package com.photographplatform.api.auth.service;

import com.photographplatform.api.auth.domain.User;
import com.photographplatform.api.auth.repository.UserRepository;
import com.photographplatform.api.common.util.Normalize;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Gives a nameless Customer account its name (#353).
 *
 * <p>Here rather than in inquiry, so the module that asks for the name does not
 * write to {@code users} through auth's repository.
 */
@Component
public class CustomerName {

    private final UserRepository userRepository;

    public CustomerName(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    /**
     * Sign-in asks for no name, so a Customer may reach their first Enquiry
     * without one; the studio needs it, and that is where it is asked for. The
     * account keeps it, so later Enquiries and the booking made from one carry
     * it too. An account that already has a name keeps its own: this is not a
     * way to rename one.
     *
     * @throws IllegalArgumentException when the account has no name and none is given
     */
    @Transactional
    public void giveIfNameless(User customer, String fullName) {
        if (customer.getFullName() != null && !customer.getFullName().isBlank()) {
            return;
        }
        String name = Normalize.trimToNull(fullName);
        if (name == null) {
            throw new IllegalArgumentException("fullName: your name is required");
        }
        customer.setFullName(name);
        userRepository.save(customer);
    }
}
