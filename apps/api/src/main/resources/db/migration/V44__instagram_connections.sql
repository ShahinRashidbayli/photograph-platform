-- A studio's Instagram connection, and what Fotolio needs to receive its DMs.
--
-- Three things, all for the Instagram first-contact flow (#173): the
-- connection itself, a ledger of incoming messages already handled, and a way
-- to find the studio an incoming message is for before any tenant is bound.

-- ─────────────────────────────────────────
--  CONNECTION
-- ─────────────────────────────────────────
-- At most one row per studio: a studio connects one professional account. A
-- row is kept when the studio disconnects (status DISCONNECTED, credential
-- cleared by the application) so reconnecting updates it rather than
-- inserting a second one.
CREATE TABLE instagram_connections (
    id                   UUID         NOT NULL DEFAULT gen_random_uuid(),
    tenant_id            UUID         NOT NULL REFERENCES tenants (id) ON DELETE CASCADE,
    -- Meta's id for the professional account (numeric, sent as a string).
    instagram_account_id VARCHAR(64)  NOT NULL,
    -- The token Fotolio calls Meta with on the studio's behalf. A secret:
    -- never logged, never returned by the API. NULL once disconnected.
    access_token         TEXT,
    status               VARCHAR(20)  NOT NULL DEFAULT 'CONNECTED',
    connected_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
    -- When Fotolio last confirmed with Meta that the token still works.
    last_checked_at      TIMESTAMPTZ,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT pk_instagram_connections        PRIMARY KEY (id),
    CONSTRAINT uq_instagram_connections_tenant UNIQUE (tenant_id),
    CONSTRAINT chk_instagram_connections_status
        CHECK (status IN ('CONNECTED', 'NEEDS_RECONNECT', 'DISCONNECTED'))
);

-- One live connection per Instagram account across all studios. Without it
-- two studios could both claim an account and an incoming DM would have no
-- single owner. A unique index is enforced regardless of RLS, which is the
-- point: no studio can see the other's row, but the database still can.
CREATE UNIQUE INDEX uq_instagram_connections_live_account
    ON instagram_connections (instagram_account_id)
    WHERE status <> 'DISCONNECTED';

GRANT SELECT, INSERT, UPDATE, DELETE ON instagram_connections TO fotolio_app;

ALTER TABLE instagram_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE instagram_connections FORCE ROW LEVEL SECURITY;

CREATE POLICY instagram_connections_tenant_isolation ON instagram_connections
    FOR ALL TO fotolio_app
    USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

-- ─────────────────────────────────────────
--  PROCESSED MESSAGES
-- ─────────────────────────────────────────
-- Idempotency ledger for Meta's webhook deliveries, modelled on
-- processed_stripe_events (V14): Meta retries a delivery it thinks failed, and
-- the same DM must not become two Enquiries. Unlike the Stripe ledger it does
-- carry tenant_id: the studio is resolved from the account id (below) before
-- a message is claimed, so the claim can sit behind the same policy as every
-- other tenant table. It holds Meta's message id only, never the text.
CREATE TABLE processed_instagram_messages (
    tenant_id    UUID         NOT NULL REFERENCES tenants (id) ON DELETE CASCADE,
    message_id   VARCHAR(255) NOT NULL,
    processed_at TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT pk_processed_instagram_messages PRIMARY KEY (tenant_id, message_id)
);

-- No UPDATE: a message is claimed once and never edited.
GRANT SELECT, INSERT, DELETE ON processed_instagram_messages TO fotolio_app;

ALTER TABLE processed_instagram_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE processed_instagram_messages FORCE ROW LEVEL SECURITY;

CREATE POLICY processed_instagram_messages_tenant_isolation ON processed_instagram_messages
    FOR ALL TO fotolio_app
    USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

-- ─────────────────────────────────────────
--  STUDIO LOOKUP BY INSTAGRAM ACCOUNT
-- ─────────────────────────────────────────
-- Meta's webhook names the receiving Instagram account and nothing else, so
-- the first question is "which studio connected this account?", asked before
-- any tenant is bound. Same approach and reasoning as customer_login_tenants
-- (V38): SECURITY INVOKER, running as fotolio_app under the policy above,
-- binding app.tenant_id to each active studio in turn and restoring the
-- caller's binding before it returns. It answers with a tenant id only, never
-- the row and never the credential. The live-account unique index guarantees
-- at most one answer; a disconnected account answers nothing.
CREATE OR REPLACE FUNCTION instagram_connection_tenant(p_instagram_account_id TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_previous TEXT := current_setting('app.tenant_id', true);
    v_tenant   UUID;
    v_found    UUID;
BEGIN
    IF p_instagram_account_id IS NULL OR btrim(p_instagram_account_id) = '' THEN
        RETURN NULL;
    END IF;

    FOR v_tenant IN SELECT id FROM tenants WHERE status = 'ACTIVE' LOOP
        PERFORM set_config('app.tenant_id', v_tenant::TEXT, true);
        IF EXISTS (
            SELECT 1 FROM instagram_connections c
            WHERE c.instagram_account_id = btrim(p_instagram_account_id)
              AND c.status <> 'DISCONNECTED'
        ) THEN
            v_found := v_tenant;
            EXIT;
        END IF;
    END LOOP;

    PERFORM set_config('app.tenant_id', COALESCE(v_previous, ''), true);
    RETURN v_found;
END
$$;

REVOKE ALL ON FUNCTION instagram_connection_tenant(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION instagram_connection_tenant(TEXT) TO fotolio_app;
