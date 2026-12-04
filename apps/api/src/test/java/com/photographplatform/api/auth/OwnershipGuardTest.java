package com.photographplatform.api.auth;

import com.photographplatform.api.auth.domain.StaffRole;
import com.photographplatform.api.auth.domain.User;
import com.photographplatform.api.auth.repository.UserRepository;
import com.photographplatform.api.auth.service.OwnershipGuard;
import com.photographplatform.api.common.exception.ForbiddenException;
import com.photographplatform.api.common.exception.UnauthorizedException;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * Which refusal the owner gate answers with.
 *
 * <p>A member was refused with {@link UnauthorizedException}, which the API
 * maps to 401 and the web client reads as an expired session — so every click
 * a member made on an owner-only control cost a token refresh and a replay
 * before failing the same way. A member is authenticated; what they lack is
 * permission, which is 403.
 */
class OwnershipGuardTest {

    private static final UUID TENANT = UUID.randomUUID();
    private static final UUID ACTOR = UUID.randomUUID();

    private final UserRepository userRepository = mock(UserRepository.class);
    private final OwnershipGuard guard = new OwnershipGuard(userRepository);

    private User accountWithRole(UUID tenantId, StaffRole role) {
        User user = new User(tenantId, "someone@example.com", "hash", "Someone");
        user.setStaffRole(role);
        when(userRepository.findById(ACTOR)).thenReturn(Optional.of(user));
        return user;
    }

    @Test
    void aMemberIsForbiddenNotUnauthenticated() {
        accountWithRole(TENANT, StaffRole.MEMBER);

        assertThatThrownBy(() -> guard.requireOwner(TENANT, ACTOR))
            .isInstanceOf(ForbiddenException.class)
            .hasMessageContaining("owner");
    }

    @Test
    void theOwnerGetsTheirAccountBack() {
        User owner = accountWithRole(TENANT, StaffRole.OWNER);

        assertThat(guard.requireOwner(TENANT, ACTOR)).isSameAs(owner);
    }

    /** A token naming a tenant the account is not in is stale or forged: still 401. */
    @Test
    void anAccountFromAnotherStudioIsStillUnauthorized() {
        accountWithRole(UUID.randomUUID(), StaffRole.OWNER);

        assertThatThrownBy(() -> guard.requireOwner(TENANT, ACTOR))
            .isInstanceOf(UnauthorizedException.class);
    }
}
