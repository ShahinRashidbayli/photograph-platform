package com.photographplatform.api.common.security;

import com.photographplatform.api.IntegrationTestBase;
import java.util.Arrays;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Every table that carries a {@code tenant_id} is bound to the request's
 * tenant by Row-Level Security, asserted against the schema Flyway actually
 * built rather than against the migrations someone remembered to write.
 *
 * <p>The rule lives in {@code .claude/rules/api.md}: a new table gets its
 * GRANT, {@code ENABLE} and {@code FORCE ROW LEVEL SECURITY} and a tenant
 * policy in the same migration. Until this test, nothing checked it. V34 and
 * V35 shipped without them and V36 had to follow; that time the missing GRANT
 * made it fail loudly at runtime. A table that has its GRANT but no policy
 * fails nowhere: every query works, and a repository method that forgets its
 * tenant filter reads every studio's rows. ArchUnit cannot see a schema, so
 * the check runs here, against the Testcontainers database.
 *
 * <p>A table counts as bound when it has all of:
 * <ul>
 *   <li>{@code ENABLE ROW LEVEL SECURITY};</li>
 *   <li>{@code FORCE ROW LEVEL SECURITY}, so the owning role is held to it too;</li>
 *   <li>a permissive {@code FOR ALL} policy for {@code fotolio_app} comparing
 *       {@code tenant_id} with {@code app.tenant_id}, the setting
 *       {@code TenantRoutingDataSource} binds per transaction;</li>
 *   <li>a GRANT to {@code fotolio_app}, without which the app cannot use the
 *       table at all.</li>
 * </ul>
 *
 * <p>{@link #APP_LEVEL_ISOLATION} lists the tables that are left out of RLS on
 * purpose, each with the reason its migration gives. They still need their
 * GRANT. The second test keeps the list honest: an entry whose table is now
 * bound, or gone, fails until it is removed, so the list can only shrink.
 */
class TenantRowLevelSecurityIT extends IntegrationTestBase {

    private static final String ENABLE = "ENABLE";
    private static final String FORCE = "FORCE";
    private static final String POLICY = "POLICY";
    private static final String GRANT = "GRANT";

    /** What an entry in {@link #APP_LEVEL_ISOLATION} is excused from. GRANT is not among them. */
    private static final Set<String> RLS_PARTS = Set.of(ENABLE, FORCE, POLICY);

    /**
     * Tenant tables isolated by the application instead of by RLS. An
     * {@code app.tenant_id} policy fails closed, so each of these would turn
     * unreadable to the code that has to reach it before, or across, tenants.
     */
    private static final Map<String, String> APP_LEVEL_ISOLATION = Map.of(
        "users", "sign-in looks an account up by email before any tenant is known (V11)",
        "refresh_tokens", "the refresh handshake runs before the request has a tenant (V11)",
        "audit_log", "records events across tenants, some before sign-in (V5, V11)",
        "staff_invitations", "accepting an invitation runs before a tenant is bound (V25)",
        "outbox_jobs", "the worker claims jobs across tenants and binds tenant_id per job (V39)");

    /**
     * One row per table with a {@code tenant_id}, as {@code table=MISSING,...};
     * a fully bound table has nothing after the {@code =}. Run as the container
     * superuser, which sees the catalogue whatever the app role may read.
     */
    private static final String TENANT_TABLES_SQL = """
        SELECT string_agg(t.relname || '=' || concat_ws(',',
                   CASE WHEN NOT t.relrowsecurity THEN 'ENABLE' END,
                   CASE WHEN NOT t.relforcerowsecurity THEN 'FORCE' END,
                   CASE WHEN NOT EXISTS (
                       SELECT 1 FROM pg_policies p
                       WHERE p.schemaname = n.nspname
                         AND p.tablename = t.relname
                         AND p.permissive = 'PERMISSIVE'
                         AND p.cmd = 'ALL'
                         AND p.roles && ARRAY['fotolio_app', 'public']::name[]
                         AND p.qual LIKE '%tenant_id%app.tenant_id%'
                         AND (p.with_check IS NULL
                              OR p.with_check LIKE '%tenant_id%app.tenant_id%')
                   ) THEN 'POLICY' END,
                   CASE WHEN NOT has_table_privilege('fotolio_app', t.oid, 'SELECT')
                        THEN 'GRANT' END
               ), ';' ORDER BY t.relname)
        FROM pg_class t
        JOIN pg_namespace n ON n.oid = t.relnamespace
        WHERE n.nspname = 'public'
          AND t.relkind IN ('r', 'p')
          AND EXISTS (
              SELECT 1 FROM pg_attribute a
              WHERE a.attrelid = t.oid AND a.attname = 'tenant_id' AND NOT a.attisdropped)
        """;

    @Test
    void everyTenantTableIsBoundToTheRequestsTenant() {
        Map<String, Set<String>> unexplained = new TreeMap<>();
        tenantTables().forEach((table, missing) -> {
            Set<String> gaps = new TreeSet<>(missing);
            if (APP_LEVEL_ISOLATION.containsKey(table)) {
                gaps.removeAll(RLS_PARTS);
            }
            if (!gaps.isEmpty()) {
                unexplained.put(table, gaps);
            }
        });

        assertThat(unexplained)
            .as("Tenant tables missing part of their isolation. Add the GRANT, ENABLE and FORCE "
                + "ROW LEVEL SECURITY and the tenant policy in a new migration "
                + "(template: V36__grant_and_secure_contracts_and_interest.sql). If the table "
                + "really has to be read without a tenant, add it to APP_LEVEL_ISOLATION with "
                + "the reason.")
            .isEmpty();
    }

    @Test
    void everyExceptionIsStillNeeded() {
        Map<String, Set<String>> tables = tenantTables();
        Set<String> stale = APP_LEVEL_ISOLATION.keySet().stream()
            .filter(table -> !tables.containsKey(table)
                || tables.get(table).stream().noneMatch(RLS_PARTS::contains))
            .collect(Collectors.toCollection(TreeSet::new));

        assertThat(stale)
            .as("APP_LEVEL_ISOLATION entries whose table is now under RLS or no longer has a "
                + "tenant_id. Remove them, so the next table cannot slip in under their name.")
            .isEmpty();
    }

    private Map<String, Set<String>> tenantTables() {
        String rows = valueAcrossTenants(TENANT_TABLES_SQL);
        assertThat(rows).as("no table with a tenant_id found; is Flyway running?").isNotBlank();

        Map<String, Set<String>> tables = new TreeMap<>();
        for (String row : rows.split(";")) {
            String[] parts = row.split("=", 2);
            Set<String> missing = Arrays.stream(parts[1].split(","))
                .filter(s -> !s.isBlank())
                .collect(Collectors.toCollection(TreeSet::new));
            tables.put(parts[0], missing);
        }
        return tables;
    }
}
