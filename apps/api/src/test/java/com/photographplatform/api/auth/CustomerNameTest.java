package com.photographplatform.api.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.photographplatform.api.auth.domain.User;
import com.photographplatform.api.auth.repository.UserRepository;
import com.photographplatform.api.auth.service.CustomerName;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class CustomerNameTest {

    private UserRepository userRepository;
    private CustomerName customerName;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        customerName = new CustomerName(userRepository);
    }

    @Test
    @DisplayName("a nameless account keeps the trimmed name it is given")
    void namesNamelessAccount() {
        User customer = new User(UUID.randomUUID(), "maria@example.com", null, null);

        customerName.giveIfNameless(customer, "  Maria Kellner ");

        assertThat(customer.getFullName()).isEqualTo("Maria Kellner");
        verify(userRepository).save(customer);
    }

    @Test
    @DisplayName("a nameless account given a blank name is refused")
    void refusesBlankName() {
        User customer = new User(UUID.randomUUID(), "maria@example.com", null, null);

        assertThatThrownBy(() -> customerName.giveIfNameless(customer, "   "))
            .isInstanceOf(IllegalArgumentException.class);
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("an account that has a name keeps its own")
    void doesNotRename() {
        User customer = new User(UUID.randomUUID(), "maria@example.com", null, null);
        customer.setFullName("Maria Kellner");

        customerName.giveIfNameless(customer, "Someone Else");

        assertThat(customer.getFullName()).isEqualTo("Maria Kellner");
        verify(userRepository, never()).save(any());
    }
}
