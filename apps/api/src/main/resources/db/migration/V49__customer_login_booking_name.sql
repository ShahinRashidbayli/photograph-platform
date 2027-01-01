-- The name a studio booked an address under — for the Customer account that
-- sign-in creates from that booking.
--
-- The sign-in form no longer asks for a name. A Customer the studio booked but
-- who has never signed in gets their account at their first sign-in, and the
-- studio already typed their name on the booking; the account should carry it
-- rather than start nameless. Sign-in runs before any tenant is bound, and
-- bookings are under RLS (V11), so, like customer_login_tenants (V38), this
-- binds app.tenant_id to the one studio it is asked about, reads, and restores
-- the caller's binding. SECURITY INVOKER for the same reasons given there.
--
-- It answers with the latest booking's name only, for one studio the caller
-- names: never a booking, and never across studios.
CREATE OR REPLACE FUNCTION customer_login_booking_name(p_tenant_id UUID, p_email TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_previous TEXT := current_setting('app.tenant_id', true);
    v_name     TEXT;
BEGIN
    IF p_tenant_id IS NULL OR p_email IS NULL OR btrim(p_email) = '' THEN
        RETURN NULL;
    END IF;

    PERFORM set_config('app.tenant_id', p_tenant_id::TEXT, true);
    SELECT b.client_name INTO v_name
    FROM bookings b
    WHERE upper(b.client_email) = upper(btrim(p_email))
    ORDER BY b.created_at DESC, b.id DESC
    LIMIT 1;
    PERFORM set_config('app.tenant_id', COALESCE(v_previous, ''), true);

    RETURN NULLIF(btrim(v_name), '');
END
$$;

REVOKE ALL ON FUNCTION customer_login_booking_name(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION customer_login_booking_name(UUID, TEXT) TO fotolio_app;
