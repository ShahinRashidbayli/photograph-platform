package com.photographplatform.api.instagram;

import com.photographplatform.api.IntegrationTestBase;
import com.photographplatform.api.common.config.TenantContext;
import com.photographplatform.api.instagram.domain.InstagramConnection;
import com.photographplatform.api.instagram.domain.InstagramConnectionStatus;
import com.photographplatform.api.instagram.infrastructure.InstagramConnectionRepository;
import com.photographplatform.api.instagram.infrastructure.ProcessedInstagramMessageRepository;
import com.photographplatform.api.tenant.domain.Tenant;
import com.photographplatform.api.tenant.repository.TenantRepository;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.UUID;
import java.util.function.Supplier;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * V44 against a real Postgres, as the application role, so the grants and
 * policies are what is being tested rather than assumed.
 *
 * <p>Not {@code @Transactional}: each step runs in its own transaction so
 * {@code TenantRoutingDataSource} binds the tenant in context at that moment
 * (see {@code RlsCrossTenantIsolationIT} for the full reason).
 */
class InstagramConnectionIT extends IntegrationTestBase {

    private static final OffsetDateTime NOW = OffsetDateTime.of(2026, 12, 4, 10, 0, 0, 0, ZoneOffset.UTC);

    @Autowired private TenantRepository tenantRepository;
    @Autowired private InstagramConnectionRepository connections;
    @Autowired private ProcessedInstagramMessageRepository processedMessages;
    @Autowired private PlatformTransactionManager txManager;

    private UUID studioA;
    private UUID studioB;

    @BeforeEach
    void twoStudios() {
        studioA = tenantRepository.save(new Tenant("ig-a", "a@ig-test.example")).getId();
        studioB = tenantRepository.save(new Tenant("ig-b", "b@ig-test.example")).getId();
    }

    @Test
    void oneStudioCannotReadAnotherStudiosConnection() {
        UUID connectionA = as(studioA, () -> connect(studioA, "1784001", "token-a")).getId();
        UUID connectionB = as(studioB, () -> connect(studioB, "1784002", "token-b")).getId();

        assertThat(as(studioA, () -> connections.findById(connectionB))).isEmpty();
        assertThat(as(studioA, () -> connections.findByTenantId(studioB))).isEmpty();
        assertThat((long) as(studioA, connections::count)).isEqualTo(1L);
        assertThat(as(studioA, () -> connections.findById(connectionA)))
            .map(InstagramConnection::getAccessToken).contains("token-a");

        assertThat(as(studioB, () -> connections.findById(connectionA))).isEmpty();
        assertThat((long) as(studioB, connections::count)).isEqualTo(1L);
    }

    @Test
    void noStudioBoundSeesNoConnection() {
        as(studioA, () -> connect(studioA, "1784001", "token-a"));

        assertThat((long) asNoStudio(connections::count)).isZero();
    }

    @Test
    void aStudioCannotWriteAConnectionForAnotherStudio() {
        assertThatThrownBy(() -> as(studioA, () -> connect(studioB, "1784002", "token-b")))
            .hasStackTraceContaining("row-level security policy");
        assertThat(countAcrossTenants("SELECT count(*) FROM instagram_connections")).isZero();
    }

    @Test
    void aStudioHasAtMostOneConnection() {
        as(studioA, () -> connect(studioA, "1784001", "token-a"));

        assertThatThrownBy(() -> as(studioA, () -> connect(studioA, "1784009", "token-a2")))
            .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void aLiveAccountBelongsToOneStudioOnly() {
        as(studioA, () -> connect(studioA, "1784001", "token-a"));

        assertThatThrownBy(() -> as(studioB, () -> connect(studioB, "1784001", "token-b")))
            .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void aDisconnectedAccountCanBeConnectedByAnotherStudio() {
        UUID connectionA = as(studioA, () -> connect(studioA, "1784001", "token-a")).getId();
        as(studioA, () -> {
            InstagramConnection c = connections.findById(connectionA).orElseThrow();
            c.disconnect();
            return connections.save(c);
        });

        as(studioB, () -> connect(studioB, "1784001", "token-b"));

        assertThat(asNoStudio(() -> connections.findTenantByInstagramAccountId("1784001"))).contains(studioB);
        assertThat(as(studioA, () -> connections.findById(connectionA)).orElseThrow())
            .satisfies(c -> {
                assertThat(c.getStatus()).isEqualTo(InstagramConnectionStatus.DISCONNECTED);
                assertThat(c.getAccessToken()).isNull();
            });
    }

    @Test
    void theStudioIsFoundFromTheAccountBeforeAnyTenantIsBound() {
        as(studioA, () -> connect(studioA, "1784001", "token-a"));
        as(studioB, () -> connect(studioB, "1784002", "token-b"));

        assertThat(asNoStudio(() -> connections.findTenantByInstagramAccountId("1784001"))).contains(studioA);
        assertThat(asNoStudio(() -> connections.findTenantByInstagramAccountId("1784002"))).contains(studioB);
        assertThat(asNoStudio(() -> connections.findTenantByInstagramAccountId("unknown"))).isEmpty();
        assertThat(asNoStudio(() -> connections.findTenantByInstagramAccountId(""))).isEmpty();
    }

    @Test
    void theLookupLeavesTheCallersTenantBindingAsItWas() {
        as(studioA, () -> connect(studioA, "1784001", "token-a"));
        as(studioB, () -> connect(studioB, "1784002", "token-b"));

        Long visibleAfterLookup = as(studioA, () -> {
            connections.findTenantByInstagramAccountId("1784002");
            return connections.count();
        });

        assertThat(visibleAfterLookup).isEqualTo(1L);
        assertThat(as(studioA, () -> connections.findByTenantId(studioA))).isPresent();
    }

    @Test
    void anAccountWaitingForReconnectStillFindsItsStudio() {
        UUID connectionA = as(studioA, () -> connect(studioA, "1784001", "token-a")).getId();
        as(studioA, () -> {
            InstagramConnection c = connections.findById(connectionA).orElseThrow();
            c.markNeedsReconnect(NOW.plusDays(1));
            return connections.save(c);
        });

        assertThat(asNoStudio(() -> connections.findTenantByInstagramAccountId("1784001"))).contains(studioA);
    }

    @Test
    void aMessageIsClaimedOncePerStudio() {
        assertThat(as(studioA, () -> processedMessages.tryClaim(studioA, "mid.1"))).isEqualTo(1);
        assertThat(as(studioA, () -> processedMessages.tryClaim(studioA, "mid.1"))).isZero();
        assertThat(as(studioB, () -> processedMessages.tryClaim(studioB, "mid.2"))).isEqualTo(1);

        assertThat((long) as(studioA, processedMessages::count)).isEqualTo(1L);
        assertThat((long) as(studioB, processedMessages::count)).isEqualTo(1L);
        assertThat(countAcrossTenants("SELECT count(*) FROM processed_instagram_messages")).isEqualTo(2L);
    }

    @Test
    void aStudioCannotClaimAMessageForAnotherStudio() {
        assertThatThrownBy(() -> as(studioA, () -> processedMessages.tryClaim(studioB, "mid.1")))
            .hasStackTraceContaining("row-level security policy");
        assertThat(countAcrossTenants("SELECT count(*) FROM processed_instagram_messages")).isZero();
    }

    private InstagramConnection connect(UUID tenantId, String accountId, String token) {
        return connections.saveAndFlush(new InstagramConnection(tenantId, accountId, token, NOW));
    }

    /** Runs {@code action} in its own fresh transaction, bound to {@code tenantId}. */
    private <T> T as(UUID tenantId, Supplier<T> action) {
        TenantContext.setTenant(tenantId.toString());
        try {
            return new TransactionTemplate(txManager).execute(status -> action.get());
        } finally {
            TenantContext.clear();
        }
    }

    /** As the incoming webhook runs: in a transaction, with no studio bound. */
    private <T> T asNoStudio(Supplier<T> action) {
        TenantContext.clear();
        return new TransactionTemplate(txManager).execute(status -> action.get());
    }
}
