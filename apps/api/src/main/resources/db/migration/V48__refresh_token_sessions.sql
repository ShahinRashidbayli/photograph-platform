-- A session is one sign-in on one device. Every refresh token a sign-in
-- rotates through carries its session id, and so does every access token
-- minted alongside, so that signing out can end that device's session and
-- leave the user's other devices signed in. Before this, logout could only
-- revoke by user, which signed every device out at once.
--
-- Existing rows each get a session of their own: a chain keeps rotating from
-- its one unused row, and the rows before it are spent already.
--
-- No GRANT / RLS: the table already has both (V11, app-level isolation — the
-- refresh handshake runs before a tenant is bound).
ALTER TABLE refresh_tokens ADD COLUMN session_id UUID NOT NULL DEFAULT gen_random_uuid();
ALTER TABLE refresh_tokens ALTER COLUMN session_id DROP DEFAULT;

-- Set when the session was signed out. Distinct from `used`, which rotation
-- sets as well: presenting a rotated-away token is reuse and ends every
-- session, presenting a signed-out one is only a stale device.
ALTER TABLE refresh_tokens ADD COLUMN ended_at TIMESTAMPTZ;

CREATE INDEX idx_refresh_tokens_session ON refresh_tokens (session_id);
