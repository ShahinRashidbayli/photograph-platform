-- ============================================================================
-- Demo data for the local development database.
--
-- Fills one tenant so that every screen has something on it and every state
-- the product can be in is visible somewhere:
--   bookings   — every status, two years of history and the months ahead, two
--                photographers, studio resources, a same-day conflict, today
--   leads      — every status, score and source, with their activity history
--   clients    — repeat, active and lapsed, with notes
--   galleries  — live / expiring / expired / purged / not yet delivered, with
--                photos (see scripts/seed-demo-media.sh for the files)
--   portfolio  — categories, published and hidden photos
--   contracts  — draft, sent, signed and cancelled
--   invoices   — paid, part-paid, Collectable, Overdue, Storno, and a Credit
--   team       — a second photographer and invitations in every state
--   settings   — studio identity, Impressum, packages, resources, roadmap votes
--   customer   — the tenant's first CUSTOMER account gets bookings, a contract
--                to sign, invoices and a gallery in the client portal
--
-- Run it with:
--     make seed
--
-- DEVELOPMENT ONLY. It deletes and rewrites the tenant's operational rows, and
-- it truncates the invoice tables (see the note further down). The guards at
-- the top refuse to run anywhere that does not look like the local Docker
-- database, because "seed the dev box" and "wipe a real studio's invoices" are
-- one typo apart.
--
-- Safe to re-run: every insert is preceded by a delete of what it inserts, so
-- the result is the same set of rows rather than a growing pile of duplicates.
-- Dates are relative to CURRENT_DATE, so a re-run a month later moves the
-- calendar with it.
-- ============================================================================

\set ON_ERROR_STOP on

-- Target tenant. Override with:  make seed SUBDOMAIN=<your-subdomain>
\if :{?subdomain}
\else
\set subdomain 'shahinrashidbayli'
\endif

DO $$
DECLARE
    real_looking bigint;
BEGIN
    -- Guard 1: the local compose database is called `centralidp`. A staging or
    -- production URL will not be.
    IF current_database() <> 'centralidp' THEN
        RAISE EXCEPTION
            'Refusing to seed: expected database "centralidp", got "%". '
            'This script is for the local Docker database only.', current_database();
    END IF;

    -- Guard 2: more than a handful of real-looking tenants means this is not a
    -- dev box. Tenants owned by an address on a reserved test domain (RFC 2606:
    -- .test, .example, .invalid, .localhost, example.com/net/org) are left out
    -- of the count: the Playwright suite registers a fresh `anna-…`/`bruno-…`
    -- studio as owner-…@e2e.test on every run, and a dev database that had
    -- seen a few dozen runs refused to seed at all. No real customer can own
    -- one of those addresses, so they say nothing about where we are.
    SELECT count(*) INTO real_looking FROM tenants
    WHERE owner_email !~* '\.(test|example|invalid|localhost)$'
      AND owner_email !~* '@example\.(com|net|org)$';
    IF real_looking > 20 THEN
        RAISE EXCEPTION
            'Refusing to seed: % tenants with real-looking owners present. That '
            'does not look like a development database.', real_looking;
    END IF;
END $$;

BEGIN;

-- ── Who are we seeding? ─────────────────────────────────────────────────────
-- The photographer whose dashboard you are looking at. Resolved by subdomain
-- rather than hard-coded id so a rebuilt database still works.
--
-- The customer is the tenant's first CUSTOMER account, if it has one (they
-- appear after a magic-link sign-in on the studio's page). It gets bookings of
-- its own so the client portal has something to show; the seed never invents
-- a customer account, which could collide with a real sign-in.
--
-- Session-scoped, not ON COMMIT DROP: the summary below runs after COMMIT.
DROP TABLE IF EXISTS seed_target;
CREATE TEMP TABLE seed_target AS
SELECT t.id AS tenant_id,
       (SELECT u.id FROM users u
        WHERE u.tenant_id = t.id AND u.staff_role = 'OWNER') AS owner_id,
       c.id    AS customer_id,
       c.email AS customer_email,
       COALESCE(NULLIF(c.full_name, ''), initcap(split_part(c.email, '@', 1))) AS customer_name
FROM tenants t
LEFT JOIN LATERAL (
    -- `users` has no created_at; ordering by email just makes the pick
    -- deterministic across re-runs.
    SELECT usr.id, usr.email, usr.full_name FROM users usr
    WHERE usr.tenant_id = t.id AND usr.role = 'CUSTOMER'
    ORDER BY usr.email LIMIT 1
) c ON true
WHERE t.subdomain = :'subdomain';

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM seed_target) THEN
        RAISE EXCEPTION
            'No tenant with that subdomain. Register in the app first, then '
            're-run with:  make seed SUBDOMAIN=<your-subdomain>';
    END IF;
    -- The seed's rows have fixed ids, so it holds one tenant at a time. Seeding
    -- a second one would stop at the first primary key with a bare constraint
    -- error; say which tenant has them instead of deleting another tenant's rows.
    IF EXISTS (SELECT 1 FROM packages p, seed_target s
               WHERE p.id = '11111111-0000-4000-a000-000000000001' AND p.tenant_id <> s.tenant_id) THEN
        RAISE EXCEPTION
            'Refusing to seed: the demo data already belongs to tenant "%". The seed '
            'fills one tenant at a time; re-run with  make seed SUBDOMAIN=%',
            (SELECT t.subdomain FROM packages p JOIN tenants t ON t.id = p.tenant_id
             WHERE p.id = '11111111-0000-4000-a000-000000000001'),
            (SELECT t.subdomain FROM packages p JOIN tenants t ON t.id = p.tenant_id
             WHERE p.id = '11111111-0000-4000-a000-000000000001');
    END IF;
END $$;

-- ── Clear what we are about to write ────────────────────────────────────────
-- Leaf-to-root, so foreign keys are satisfied without relying on cascades.
DELETE FROM delivery_photos USING seed_target s WHERE delivery_photos.tenant_id = s.tenant_id;
DELETE FROM gallery_expiry_reminders USING seed_target s
    WHERE gallery_expiry_reminders.tenant_id = s.tenant_id;
DELETE FROM galleries USING seed_target s WHERE galleries.tenant_id = s.tenant_id;

-- Invoices refuse DELETE: trg_invoices_immutable (V13) enforces GoBD
-- append-only bookkeeping, and that block applies to every role including a
-- superuser. TRUNCATE only fires statement-level triggers, which these tables
-- do not have, so it is the one way to clear them — at the cost of taking
-- every tenant's invoices with it. Acceptable on a dev box that only holds
-- test tenants, and the guards above are what keep it there.
TRUNCATE payments, invoice_line_items, invoices, invoice_counters CASCADE;

DELETE FROM contracts        USING seed_target s WHERE contracts.tenant_id        = s.tenant_id;
DELETE FROM bookings         USING seed_target s WHERE bookings.tenant_id         = s.tenant_id;
DELETE FROM client_notes     USING seed_target s WHERE client_notes.tenant_id     = s.tenant_id;
DELETE FROM audit_log        USING seed_target s
    WHERE audit_log.tenant_id = s.tenant_id AND audit_log.entity_type = 'LEAD';
DELETE FROM leads            USING seed_target s WHERE leads.tenant_id            = s.tenant_id;
DELETE FROM packages         USING seed_target s WHERE packages.tenant_id         = s.tenant_id;
DELETE FROM inquiry_requests USING seed_target s WHERE inquiry_requests.tenant_id = s.tenant_id;
DELETE FROM studio_resources USING seed_target s WHERE studio_resources.tenant_id = s.tenant_id;
DELETE FROM photos           USING seed_target s WHERE photos.tenant_id           = s.tenant_id;
DELETE FROM categories       USING seed_target s WHERE categories.tenant_id       = s.tenant_id;
DELETE FROM feature_interest USING seed_target s WHERE feature_interest.tenant_id = s.tenant_id;
-- Only the seed's own team rows: a member or invitation you made yourself stays.
DELETE FROM staff_invitations WHERE id IN (
    'aaaaaaaa-0000-4000-b000-000000000001', 'aaaaaaaa-0000-4000-b000-000000000002',
    'aaaaaaaa-0000-4000-b000-000000000003', 'aaaaaaaa-0000-4000-b000-000000000004');
DELETE FROM users WHERE id = 'aaaaaaaa-0000-4000-a000-000000000001';

-- ── Studio identity ─────────────────────────────────────────────────────────
-- The name the product presents as the photographer's own. `business_name` is
-- what `DeliveryPhotoProcessor.watermarkLabel()` reads first; with it unset the
-- label fell through to the owner's full name and then to the subdomain, so a
-- watermarked gallery tiled the developer's personal name across a client's
-- wedding photos on every dev box that ran this script.
--
-- Left NULL on the real signup path on purpose — a photographer's watermark
-- must be their studio, never ours. This is seed data for a demo tenant, so
-- here it is simply the demo studio's name, and the Impressum names the
-- conventional German placeholder person.
--
-- Only empty fields are filled: whatever you typed into Settings survives a
-- re-seed. Stripe Connect stays untouched — faking an onboarded account would
-- send the payment screens to a Stripe account that does not exist.
UPDATE tenants t
SET business_name        = COALESCE(NULLIF(t.business_name, ''),     'Fotolio'),
    address_line1        = COALESCE(NULLIF(t.address_line1, ''),     'Aktienstraße 12'),
    postal_code          = COALESCE(NULLIF(t.postal_code, ''),       '45473'),
    city                 = COALESCE(NULLIF(t.city, ''),              'Mülheim an der Ruhr'),
    tax_id               = COALESCE(NULLIF(t.tax_id, ''),            '120/5432/1098'),
    brand_color          = COALESCE(NULLIF(t.brand_color, ''),       '#6b4f3a'),
    legal_name           = COALESCE(NULLIF(t.legal_name, ''),        'Fotolio Fotografie'),
    legal_street         = COALESCE(NULLIF(t.legal_street, ''),      'Aktienstraße 12'),
    legal_postal_code    = COALESCE(NULLIF(t.legal_postal_code, ''), '45473'),
    legal_city           = COALESCE(NULLIF(t.legal_city, ''),        'Mülheim an der Ruhr'),
    legal_email          = COALESCE(NULLIF(t.legal_email, ''),       'hallo@fotolio-demo.test'),
    legal_phone          = COALESCE(NULLIF(t.legal_phone, ''),       '+49 208 1234567'),
    legal_responsible    = COALESCE(NULLIF(t.legal_responsible, ''), 'Max Mustermann'),
    privacy_contact_email = COALESCE(NULLIF(t.privacy_contact_email, ''), 'datenschutz@fotolio-demo.test')
FROM seed_target s
WHERE t.id = s.tenant_id;

-- ── Packages ────────────────────────────────────────────────────────────────
INSERT INTO packages (id, tenant_id, name, price_cents, duration_hours, included_photos, is_active, sort_order)
SELECT p.id, s.tenant_id, p.name, p.price_cents, p.hours, p.photos, p.active, p.sort
FROM seed_target s, (VALUES
    ('11111111-0000-4000-a000-000000000001'::uuid, 'Standesamt kompakt',       49000,  2.0,  60, true,  1),
    ('11111111-0000-4000-a000-000000000002'::uuid, 'Hochzeit Klassik',        149000,  8.0, 400, true,  2),
    ('11111111-0000-4000-a000-000000000003'::uuid, 'Hochzeit Premium',        239000, 12.0, 800, true,  3),
    ('11111111-0000-4000-a000-000000000004'::uuid, 'Familienshooting',         39000,  1.5,  40, true,  4),
    ('11111111-0000-4000-a000-000000000005'::uuid, 'Business Portrait',        29000,  1.0,  15, true,  5),
    ('11111111-0000-4000-a000-000000000006'::uuid, 'Newborn (2024)',           35000,  2.0,  30, false, 6),
    ('11111111-0000-4000-a000-000000000007'::uuid, 'Paarshooting',             45000,  2.0,  50, true,  7),
    ('11111111-0000-4000-a000-000000000008'::uuid, 'Eventreportage halbtags',  89000,  4.0, 200, true,  8)
) AS p(id, name, price_cents, hours, photos, active, sort);

-- ── Studio resources ────────────────────────────────────────────────────────
-- Rooms and kit the booking form can reserve. The retired fog machine is the
-- inactive one: listed in Settings, not offered in the form.
INSERT INTO studio_resources (id, tenant_id, name, kind, notes, active, created_at)
SELECT r.id, s.tenant_id, r.name, r.kind, r.notes, r.active, now() - r.age
FROM seed_target s, (VALUES
    ('22222222-0000-4000-a000-000000000001'::uuid, 'Studio A — Tageslicht', 'ROOM',
     'Nordfenster, ideal für Portraits bis 14 Uhr.', true, INTERVAL '400 days'),
    ('22222222-0000-4000-a000-000000000002'::uuid, 'Studio B — Hohlkehle', 'ROOM',
     'Weiße Hohlkehle 4 m, Blitzanlage fest installiert.', true, INTERVAL '380 days'),
    ('22222222-0000-4000-a000-000000000003'::uuid, 'Drohne DJI Mavic 3', 'EQUIPMENT',
     'Aufstiegsgenehmigung vorher prüfen — nicht über Menschenmengen.', true, INTERVAL '300 days'),
    ('22222222-0000-4000-a000-000000000004'::uuid, 'Profoto B10 Blitz-Kit', 'EQUIPMENT',
     NULL, true, INTERVAL '290 days'),
    ('22222222-0000-4000-a000-000000000005'::uuid, 'Zweitkamera Sony A7 IV', 'EQUIPMENT',
     'Für den Zweitfotografen bei Hochzeiten.', true, INTERVAL '250 days'),
    ('22222222-0000-4000-a000-000000000006'::uuid, 'Nebelmaschine', 'EQUIPMENT',
     'Defekt seit Mai — nicht mehr buchen.', false, INTERVAL '500 days')
) AS r(id, name, kind, notes, active, age);

-- ── Team ────────────────────────────────────────────────────────────────────
-- A second photographer, so the assignee filter, the conflict warning and the
-- Team page have someone besides the owner. No password: she cannot sign in,
-- she only exists to be assigned. Studio sells three seats — owner, Lea and
-- Jonas's pending invitation fill them, so the "seats full" state shows too.
INSERT INTO users (id, tenant_id, email, password_hash, role, full_name, email_verified_at,
                   last_login_at, staff_role, language)
SELECT 'aaaaaaaa-0000-4000-a000-000000000001'::uuid, s.tenant_id, 'lea.brandt@fotolio-demo.test',
       NULL, 'PHOTOGRAPHER', 'Lea Brandt', now() - INTERVAL '199 days', now() - INTERVAL '2 days',
       'MEMBER', 'de'
FROM seed_target s;

INSERT INTO staff_invitations (id, tenant_id, email, token_hash, invited_by, expires_at,
                               accepted_at, revoked_at, created_at)
SELECT v.id, s.tenant_id, v.email,
       encode(sha256(convert_to('seed-invitation-' || v.id::text, 'UTF8')), 'hex'),
       s.owner_id, now() + v.expires_in, v.accepted, v.revoked, now() - v.age
FROM seed_target s, (VALUES
    -- Accepted: how Lea joined
    ('aaaaaaaa-0000-4000-b000-000000000001'::uuid, 'lea.brandt@fotolio-demo.test',
     INTERVAL '-193 days', now() - INTERVAL '199 days', NULL::timestamptz, INTERVAL '200 days'),
    -- Pending, still valid
    ('aaaaaaaa-0000-4000-b000-000000000002'::uuid, 'jonas.weber@fotolio-demo.test',
     INTERVAL '5 days', NULL, NULL, INTERVAL '2 days'),
    -- Expired without an answer
    ('aaaaaaaa-0000-4000-b000-000000000003'::uuid, 'mia.koch@fotolio-demo.test',
     INTERVAL '-3 days', NULL, NULL, INTERVAL '10 days'),
    -- Revoked by the owner
    ('aaaaaaaa-0000-4000-b000-000000000004'::uuid, 'tim.schroeder@fotolio-demo.test',
     INTERVAL '-20 days', NULL, now() - INTERVAL '24 days', INTERVAL '27 days')
) AS v(id, email, expires_in, accepted, revoked, age);

-- ── Client notes ────────────────────────────────────────────────────────────
-- The client directory is derived from the bookings below (V41): one client
-- per address, with their counts, upcoming sessions and spend computed on
-- read. The only thing it stores is the photographer's notes, keyed by the
-- client's normalised address. The bookings are chosen so the directory's
-- three filters all have something to show:
--   Active — has a future booking that is not COMPLETED/CANCELLED/DECLINED
--   Repeat — more than one booking that is happening
--   neither — past-only, or a single cancelled booking
INSERT INTO client_notes (tenant_id, email, notes)
SELECT s.tenant_id, n.email, n.notes
FROM seed_target s, (VALUES
    ('maria.kellner@web.de',      'Zweite Hochzeit in der Familie — Schwester heiratet 2027, Kontakt halten.'),
    ('j.hoffmann@gmx.de',         'Möchte unbedingt Available Light, kein Blitz in der Kirche.'),
    ('familie.bauer@t-online.de', 'Jedes Jahr im Herbst — Erinnerung im August schicken.'),
    ('lena.schulz@posteo.de',     'Hat kurzfristig abgesagt, war aber sehr freundlich — nicht abschreiben.'),
    ('sandra.klein@web.de',       'Verschoben auf 2027 wegen Bauverzögerung in der Location.'),
    ('emily.clarke@gmail.com',    'Speaks English only — contract and gallery mails in English.'),
    ('patrick.sommer@gmx.de',     'Abgesagt nach Anzahlung. 400 € Guthaben — auszahlen oder verrechnen?'),
    ('anna.richter@web.de',       'Hochzeit, Jahrestag, und jetzt ist Nachwuchs unterwegs. Stammkundin.'),
    ('stefan.hartmann@outlook.de', 'Kanzlei — Rechnung immer an die Buchhaltung, nicht an ihn persönlich.'),
    ('familie.schneider@gmx.de',  'Zwei Kinder (4 und 7), Hund kommt mit aufs Bild.')
) AS n(email, notes);

-- ── Bookings: the hand-picked ones ──────────────────────────────────────────
-- Every status the schema allows, spread across past and future so the
-- calendar, the "upcoming" counts and the revenue figures all have something
-- to work with. Each one is here to show something specific; the generated
-- season further down is what makes the calendar look lived in.
INSERT INTO bookings (id, tenant_id, client_name, client_email, event_date, event_time,
                      event_type, location, package_id, total_amount_cents, deposit_amount_cents,
                      status, internal_notes, created_at, updated_at)
SELECT b.id, s.tenant_id, b.name, b.email, b.event_date, b.event_time,
       b.event_type, b.location, b.package_id, b.total, b.deposit, b.status, b.notes,
       now() - b.age, now() - b.age
FROM seed_target s, (VALUES
    -- Upcoming, confirmed and paid up
    ('33333333-0000-4000-a000-000000000001'::uuid,
     'Maria Kellner', 'maria.kellner@web.de', CURRENT_DATE + 21, TIME '11:00',
     'Hochzeit', 'Schloss Broich, Mülheim an der Ruhr', '11111111-0000-4000-a000-000000000003'::uuid,
     239000, 60000, 'CONFIRMED', 'Trauung 11:00, Sektempfang im Innenhof. Zweitfotograf gebucht.', INTERVAL '60 days'),
    -- Upcoming, confirmed, deposit only
    ('33333333-0000-4000-a000-000000000002'::uuid,
     'Julia Hoffmann', 'j.hoffmann@gmx.de', CURRENT_DATE + 62, TIME '14:30',
     'Hochzeit', 'St. Mariä Himmelfahrt, Köln', '11111111-0000-4000-a000-000000000002'::uuid,
     149000, 40000, 'CONFIRMED', 'Kirche erlaubt keinen Blitz — 35mm f/1.4 einpacken.', INTERVAL '30 days'),
    -- Upcoming, still an enquiry
    ('33333333-0000-4000-a000-000000000003'::uuid,
     'Paul Neumann', 'p.neumann@mail.de', CURRENT_DATE + 40, TIME '10:00',
     'Portrait', 'Studio', '11111111-0000-4000-a000-000000000005'::uuid,
     29000, 0, 'ENQUIRY', 'Bewerbungsfotos, fragt nach Express-Bearbeitung.', INTERVAL '6 days'),
    -- Upcoming, business shoot in a week
    ('33333333-0000-4000-a000-000000000004'::uuid,
     'Michael Fischer', 'm.fischer@gmail.com', CURRENT_DATE + 7, TIME '09:00',
     'Business', 'Bürogebäude Ruhrallee, Essen', '11111111-0000-4000-a000-000000000005'::uuid,
     29000, 29000, 'CONFIRMED', 'Ganzes Team, ca. 14 Personen. Grauer Hintergrund mitbringen.', INTERVAL '20 days'),
    -- Postponed to next year
    ('33333333-0000-4000-a000-000000000005'::uuid,
     'Sandra Klein', 'sandra.klein@web.de', CURRENT_DATE + 200, TIME '13:00',
     'Hochzeit', 'Gut Höhne, Mettmann', '11111111-0000-4000-a000-000000000002'::uuid,
     149000, 30000, 'POSTPONED', 'Location-Umbau verzögert sich. Neuer Termin bestätigt.', INTERVAL '210 days'),
    -- Completed, delivered, fully paid
    ('33333333-0000-4000-a000-000000000006'::uuid,
     'Maria Kellner', 'maria.kellner@web.de', CURRENT_DATE - 90, TIME '15:00',
     'Hochzeit', 'Villa Vue, Düsseldorf', '11111111-0000-4000-a000-000000000002'::uuid,
     149000, 40000, 'COMPLETED', 'Galerie geliefert, Kundin sehr zufrieden.', INTERVAL '300 days'),
    -- Completed family session
    ('33333333-0000-4000-a000-000000000007'::uuid,
     'Familie Bauer', 'familie.bauer@t-online.de', CURRENT_DATE - 30, TIME '16:00',
     'Familie', 'Stadtwald, Essen', '11111111-0000-4000-a000-000000000004'::uuid,
     39000, 0, 'COMPLETED', 'Herbstlicht, goldene Stunde. Wie jedes Jahr.', INTERVAL '60 days'),
    -- Completed business portrait, invoice still open
    ('33333333-0000-4000-a000-000000000008'::uuid,
     'Thomas Wagner', 'thomas.wagner@outlook.de', CURRENT_DATE - 120, TIME '11:30',
     'Business', 'Coworking Space, Bochum', '11111111-0000-4000-a000-000000000005'::uuid,
     29000, 0, 'COMPLETED', 'Rechnung offen — zweite Erinnerung raus.', INTERVAL '140 days'),
    -- Cancelled by the client
    ('33333333-0000-4000-a000-000000000009'::uuid,
     'Lena Schulz', 'lena.schulz@posteo.de', CURRENT_DATE - 45, TIME '12:00',
     'Hochzeit', 'Standesamt Mülheim', '11111111-0000-4000-a000-000000000001'::uuid,
     49000, 0, 'CANCELLED', 'Kurzfristig abgesagt, Anzahlung war noch nicht fällig.', INTERVAL '80 days'),
    -- Declined enquiry — date was already taken
    ('33333333-0000-4000-a00a-00000000000a'::uuid,
     'Nina Vogel', 'nina.vogel@web.de', CURRENT_DATE + 21, TIME '12:00',
     'Hochzeit', 'Zeche Zollverein, Essen', NULL,
     0, 0, 'DECLINED', 'Termin doppelt angefragt — Maria Kellner war zuerst.', INTERVAL '55 days'),
    -- Older completed sessions, so the repeat clients have history behind them
    ('33333333-0000-4000-a00b-00000000000b'::uuid,
     'Familie Bauer', 'familie.bauer@t-online.de', CURRENT_DATE - 400, TIME '16:00',
     'Familie', 'Stadtwald, Essen', '11111111-0000-4000-a000-000000000004'::uuid,
     39000, 0, 'COMPLETED', NULL, INTERVAL '430 days'),
    ('33333333-0000-4000-a00c-00000000000c'::uuid,
     'Michael Fischer', 'm.fischer@gmail.com', CURRENT_DATE - 240, TIME '09:30',
     'Business', 'Bürogebäude Ruhrallee, Essen', '11111111-0000-4000-a000-000000000005'::uuid,
     29000, 0, 'COMPLETED', NULL, INTERVAL '260 days'),
    -- Deeper history, so the repeat clients genuinely have the totals the
    -- directory shows them with. Without these, every client topped out at two
    -- bookings and "Repeat" was a filter with nothing distinctive behind it.
    ('33333333-0000-4000-a00d-00000000000d'::uuid,
     'Maria Kellner', 'maria.kellner@web.de', CURRENT_DATE - 620, TIME '14:00',
     'Verlobung', 'Baldeneysee, Essen', '11111111-0000-4000-a000-000000000004'::uuid,
     39000, 0, 'COMPLETED', 'Verlobungsshooting — daraus wurde die Hochzeit.', INTERVAL '650 days'),
    ('33333333-0000-4000-a00e-00000000000e'::uuid,
     'Familie Bauer', 'familie.bauer@t-online.de', CURRENT_DATE - 760, TIME '15:30',
     'Familie', 'Stadtwald, Essen', '11111111-0000-4000-a000-000000000004'::uuid,
     39000, 0, 'COMPLETED', NULL, INTERVAL '790 days'),
    ('33333333-0000-4000-a00f-00000000000f'::uuid,
     'Familie Bauer', 'familie.bauer@t-online.de', CURRENT_DATE - 1120, TIME '15:30',
     'Familie', 'Botanischer Garten, Bochum', '11111111-0000-4000-a000-000000000004'::uuid,
     39000, 0, 'COMPLETED', 'Erstes Shooting — seitdem jedes Jahr.', INTERVAL '1150 days'),
    ('33333333-0000-4000-a010-000000000010'::uuid,
     'Michael Fischer', 'm.fischer@gmail.com', CURRENT_DATE - 480, TIME '10:00',
     'Business', 'Messe Essen', '11111111-0000-4000-a000-000000000005'::uuid,
     29000, 0, 'COMPLETED', 'Messestand, zwei Tage.', INTERVAL '500 days'),
    ('33333333-0000-4000-a011-000000000011'::uuid,
     'Michael Fischer', 'm.fischer@gmail.com', CURRENT_DATE - 700, TIME '09:00',
     'Business', 'Bürogebäude Ruhrallee, Essen', '11111111-0000-4000-a000-000000000005'::uuid,
     29000, 0, 'COMPLETED', NULL, INTERVAL '720 days'),
    -- Today, twice, both on Lea: the day view has a schedule and opening
    -- either one shows the same-day conflict warning for her.
    ('33333333-0000-4000-a012-000000000012'::uuid,
     'Clara Wolff', 'clara.wolff@gmx.de', CURRENT_DATE, TIME '10:00',
     'Portrait', 'Studio', '11111111-0000-4000-a000-000000000005'::uuid,
     29000, 0, 'CONFIRMED', 'Kam über Instagram. Möchte Bilder für ihr Yoga-Studio.', INTERVAL '10 days'),
    ('33333333-0000-4000-a013-000000000013'::uuid,
     'Familie Yilmaz', 'familie.yilmaz@web.de', CURRENT_DATE, TIME '16:30',
     'Familie', 'Grugapark, Essen', '11111111-0000-4000-a000-000000000004'::uuid,
     39000, 0, 'CONFIRMED', 'Großeltern kommen dazu — 9 Personen insgesamt.', INTERVAL '25 days'),
    -- Tomorrow and later this week
    ('33333333-0000-4000-a014-000000000014'::uuid,
     'Jan Becker', 'jan.becker@outlook.de', CURRENT_DATE + 1, TIME '09:00',
     'Firmenevent', 'Stadtwerke Essen, Rüttenscheider Str. 2', '11111111-0000-4000-a000-000000000008'::uuid,
     89000, 0, 'CONFIRMED', 'Jubiläumsfeier, Reden ab 10 Uhr. Presse ist da.', INTERVAL '40 days'),
    ('33333333-0000-4000-a015-000000000015'::uuid,
     'Anna & Felix Hartmann', 'anna.hartmann@posteo.de', CURRENT_DATE + 3, TIME '17:30',
     'Paarshooting', 'Baldeneysee, Essen', '11111111-0000-4000-a000-000000000007'::uuid,
     45000, 0, 'CONFIRMED', 'Verlobt seit Sommer — Shooting als Save-the-Date.', INTERVAL '14 days'),
    -- An enquiry on a package that is no longer sold
    ('33333333-0000-4000-a016-000000000016'::uuid,
     'Laura Meier', 'laura.meier@web.de', CURRENT_DATE + 12, TIME '10:00',
     'Newborn', 'Zuhause, Essen-Kettwig', '11111111-0000-4000-a000-000000000006'::uuid,
     35000, 0, 'ENQUIRY', 'Geburtstermin in 10 Tagen — Datum noch flexibel.', INTERVAL '3 days'),
    -- English-speaking couple (booking language en)
    ('33333333-0000-4000-a017-000000000017'::uuid,
     'Emily Clarke', 'emily.clarke@gmail.com', CURRENT_DATE + 95, TIME '13:00',
     'Hochzeit', 'Schloss Hugenpoet, Essen', '11111111-0000-4000-a000-000000000003'::uuid,
     239000, 60000, 'CONFIRMED', 'Destination wedding from London, 60 guests.', INTERVAL '35 days'),
    ('33333333-0000-4000-a018-000000000018'::uuid,
     'Tim Albers', 'tim.albers@mail.de', CURRENT_DATE + 150, TIME '18:00',
     'Sommerfest', 'Zeche Carl, Essen', '11111111-0000-4000-a000-000000000008'::uuid,
     89000, 0, 'ENQUIRY', 'Agentur-Sommerfest, ca. 200 Gäste. Angebot ausstehend.', INTERVAL '5 days'),
    -- Cancelled after the deposit was paid: its invoice is storniert and the
    -- deposit is left over as Credit (see the invoices below)
    ('33333333-0000-4000-a019-000000000019'::uuid,
     'Patrick Sommer', 'patrick.sommer@gmx.de', CURRENT_DATE - 20, TIME '13:00',
     'Hochzeit', 'Schloss Linnep, Ratingen', '11111111-0000-4000-a000-000000000002'::uuid,
     149000, 40000, 'CANCELLED', 'Abgesagt nach Anzahlung — Rechnung storniert, Anzahlung als Guthaben.', INTERVAL '125 days')
) AS b(id, name, email, event_date, event_time, event_type, location,
       package_id, total, deposit, status, notes, age);

-- Who shoots it, which lead it came from, which language it is in.
UPDATE bookings b
SET assigned_user_id = CASE v.who WHEN 'owner'  THEN s.owner_id
                                  WHEN 'member' THEN 'aaaaaaaa-0000-4000-a000-000000000001'::uuid END,
    lead_id  = v.lead_id,
    language = v.lang
FROM seed_target s, (VALUES
    ('33333333-0000-4000-a000-000000000001'::uuid, 'owner',  NULL::uuid, 'de'),
    ('33333333-0000-4000-a000-000000000002'::uuid, 'owner',  '44444444-0000-4000-a000-000000000006'::uuid, 'de'),
    ('33333333-0000-4000-a000-000000000004'::uuid, 'member', NULL, 'de'),
    ('33333333-0000-4000-a000-000000000006'::uuid, 'owner',  NULL, 'de'),
    ('33333333-0000-4000-a000-000000000007'::uuid, 'member', NULL, 'de'),
    ('33333333-0000-4000-a012-000000000012'::uuid, 'member', '44444444-0000-4000-a000-000000000009'::uuid, 'de'),
    ('33333333-0000-4000-a013-000000000013'::uuid, 'member', NULL, 'de'),
    ('33333333-0000-4000-a014-000000000014'::uuid, 'owner',  NULL, 'de'),
    ('33333333-0000-4000-a015-000000000015'::uuid, 'owner',  NULL, 'de'),
    ('33333333-0000-4000-a017-000000000017'::uuid, 'owner',  '44444444-0000-4000-a000-00000000000a'::uuid, 'en')
) AS v(id, who, lead_id, lang)
WHERE b.id = v.id;

-- ── Bookings: two years of ordinary business ────────────────────────────────
-- About 150 sessions for 48 clients, from two years ago to nine months ahead,
-- each client on the rhythm their kind of shoot has: a couple marries once
-- (the weddings are spread over the whole range, so some are still to come)
-- and comes back for an anniversary shoot a year later; families rebook
-- yearly, companies every four months, portrait clients now and then. This is
-- what fills the year view, the revenue and report charts and the client
-- directory's Repeat filter.
--
-- Status follows the date (past → COMPLETED, future → CONFIRMED) with a few
-- cancelled, declined, enquiry and postponed ones mixed in. Every second
-- booking came in as a lead, which the leads section creates to match.
CREATE TEMP TABLE seed_people (n int, name text, email text, kind text, lang text) ON COMMIT DROP;
INSERT INTO seed_people VALUES
    ( 1, 'Anna & Jonas Richter',      'anna.richter@web.de',          'wedding',  'de'),
    ( 2, 'Familie Schneider',         'familie.schneider@gmx.de',     'family',   'de'),
    ( 3, 'Stefan Hartmann',           'stefan.hartmann@outlook.de',   'business', 'de'),
    ( 4, 'Lisa & Tom Becker',         'lisa.becker@t-online.de',      'wedding',  'de'),
    ( 5, 'Julia Neumann',             'julia.neumann@posteo.de',      'portrait', 'de'),
    ( 6, 'Familie Hoffmann',          'hoffmann.familie@web.de',      'family',   'de'),
    ( 7, 'Sarah & David Wilson',      'sarah.wilson@gmail.com',       'wedding',  'en'),
    ( 8, 'Markus Klein',              'markus.klein@mail.de',         'business', 'de'),
    ( 9, 'Nadine & Kevin Schulz',     'nadine.schulz@gmx.de',         'wedding',  'de'),
    (10, 'Familie Koch',              'familie.koch@t-online.de',     'family',   'de'),
    (11, 'Elena Petrova',             'elena.petrova@gmail.com',      'portrait', 'en'),
    (12, 'Christian Weber',           'c.weber@outlook.de',           'business', 'de'),
    (13, 'Miriam & Lukas Wolf',       'miriam.wolf@web.de',           'wedding',  'de'),
    (14, 'Familie Yildiz',            'yildiz.familie@gmail.com',     'family',   'de'),
    (15, 'Jana & Philipp Krüger',     'jana.krueger@posteo.de',       'couple',   'de'),
    (16, 'Katrin & Moritz Lange',     'katrin.lange@web.de',          'wedding',  'de'),
    (17, 'Familie Zimmermann',        'zimmermann@gmx.de',            'family',   'de'),
    (18, 'Daniel Schmitz',            'daniel.schmitz@mail.de',       'business', 'de'),
    (19, 'Sophie & Ben Fuchs',        'sophie.fuchs@t-online.de',     'wedding',  'de'),
    (20, 'Familie Peters',            'familie.peters@web.de',        'family',   'de'),
    (21, 'Hannah Graf',               'hannah.graf@posteo.de',        'portrait', 'de'),
    (22, 'Melanie & Sven Roth',       'melanie.roth@gmx.de',          'wedding',  'de'),
    (23, 'Andreas Keller',            'a.keller@outlook.de',          'business', 'de'),
    (24, 'Laura & Nico Braun',        'laura.braun@web.de',           'couple',   'de'),
    (25, 'Familie Schäfer',           'schaefer.familie@t-online.de', 'family',   'de'),
    (26, 'Vanessa & Tim Jung',        'vanessa.jung@gmail.com',       'wedding',  'de'),
    (27, 'Oliver Hahn',               'oliver.hahn@mail.de',          'business', 'de'),
    (28, 'Familie Schubert',          'familie.schubert@gmx.de',      'family',   'de'),
    (29, 'Carolin & Max Vogt',        'carolin.vogt@web.de',          'wedding',  'de'),
    (30, 'Tanja Berger',              'tanja.berger@posteo.de',       'portrait', 'de'),
    (31, 'Familie Dietrich',          'dietrich@t-online.de',         'family',   'de'),
    (32, 'Rebecca & Paul Engel',      'rebecca.engel@gmx.de',         'wedding',  'de'),
    (33, 'Frank Lorenz',              'frank.lorenz@outlook.de',      'business', 'de'),
    (34, 'Emma & Luca Romano',        'emma.romano@gmail.com',        'couple',   'en'),
    (35, 'Familie Kaiser',            'familie.kaiser@web.de',        'family',   'de'),
    (36, 'Isabel & Jan Busch',        'isabel.busch@mail.de',         'wedding',  'de'),
    (37, 'Thomas Frank',              't.frank@gmx.de',               'business', 'de'),
    (38, 'Familie Ludwig',            'ludwig.familie@posteo.de',     'family',   'de'),
    (39, 'Nina & Robert Brandt',      'nina.brandt@t-online.de',      'wedding',  'de'),
    (40, 'Sabine Pohl',               'sabine.pohl@web.de',           'portrait', 'de'),
    (41, 'Familie Winter',            'familie.winter@gmx.de',        'family',   'de'),
    (42, 'Michelle & Jonas Baumann',  'michelle.baumann@gmail.com',   'wedding',  'de'),
    (43, 'Sebastian Kraus',           's.kraus@outlook.de',           'business', 'de'),
    (44, 'Lea & Simon Otto',          'lea.otto@web.de',              'couple',   'de'),
    (45, 'Familie Günther',           'guenther.familie@t-online.de', 'family',   'de'),
    (46, 'Jessica & Marc Frey',       'jessica.frey@gmx.de',          'wedding',  'de'),
    (47, 'Dr. Petra Sommer',          'petra.sommer@posteo.de',       'portrait', 'de'),
    (48, 'Patricia & Erik Haas',      'patricia.haas@web.de',         'wedding',  'de');

CREATE TEMP TABLE seed_gen ON COMMIT DROP AS
WITH ranked AS (
    SELECT p.*, row_number() OVER (PARTITION BY p.kind ORDER BY p.n)::int AS k
    FROM seed_people p
), visits AS (
    -- The wedding, one per couple, roughly every seven weeks
    SELECT r.n, r.name, r.email, r.lang, r.kind AS client_kind, 'wedding' AS kind,
           CURRENT_DATE - 600 + r.k * 50 + r.n % 7 AS event_date
    FROM ranked r WHERE r.kind = 'wedding'
    UNION ALL
    -- Their anniversary shoot, a year on, where that is not too far ahead
    SELECT r.n, r.name, r.email, r.lang, r.kind, 'couple',
           CURRENT_DATE - 600 + r.k * 50 + r.n % 7 + 365 + r.n % 20
    FROM ranked r
    WHERE r.kind = 'wedding' AND r.k * 50 + r.n % 7 + 365 + r.n % 20 <= 860
    UNION ALL
    -- Everyone else comes back on their own rhythm
    SELECT r.n, r.name, r.email, r.lang, r.kind, r.kind,
           CURRENT_DATE - 700 + (r.k * 37) % pr.period + j * pr.period
    FROM ranked r
    CROSS JOIN LATERAL (SELECT CASE r.kind WHEN 'family'   THEN 280
                                           WHEN 'business' THEN 120
                                           WHEN 'portrait' THEN 330
                                           ELSE 420 END AS period) pr
    CROSS JOIN generate_series(0, 10) AS j
    WHERE r.kind <> 'wedding'
      AND (r.k * 37) % pr.period + j * pr.period <= 960
), kinded AS (
    SELECT v.*,
           ('33333333-0000-4000-b000-' || lpad(v.i::text, 12, '0'))::uuid AS id
    FROM (SELECT vv.*, row_number() OVER (ORDER BY vv.event_date, vv.n)::int AS i
          FROM visits vv) v
), shaped AS (
    SELECT k.*,
           CASE k.kind
               WHEN 'wedding'  THEN (ARRAY['11111111-0000-4000-a000-000000000003',
                                           '11111111-0000-4000-a000-000000000002',
                                           '11111111-0000-4000-a000-000000000001'])[k.n % 3 + 1]::uuid
               WHEN 'couple'   THEN '11111111-0000-4000-a000-000000000007'::uuid
               WHEN 'family'   THEN '11111111-0000-4000-a000-000000000004'::uuid
               WHEN 'business' THEN (ARRAY['11111111-0000-4000-a000-000000000008',
                                           '11111111-0000-4000-a000-000000000005'])[k.n % 2 + 1]::uuid
               ELSE '11111111-0000-4000-a000-000000000005'::uuid
           END AS package_id,
           CASE
               WHEN k.event_date < CURRENT_DATE THEN
                   CASE WHEN k.i % 11 = 0 THEN 'CANCELLED'
                        WHEN k.i % 17 = 0 THEN 'DECLINED'
                        ELSE 'COMPLETED' END
               ELSE
                   CASE WHEN k.i % 13 = 0 THEN 'POSTPONED'
                        WHEN k.i % 4 = 0  THEN 'ENQUIRY'
                        ELSE 'CONFIRMED' END
           END AS status
    FROM kinded k
)
SELECT sh.*,
       pkg.price_cents AS total,
       CASE WHEN sh.kind = 'wedding'
            THEN (round(pkg.price_cents * 0.25 / 10000) * 10000)::int ELSE 0 END AS deposit,
       CASE sh.kind
           WHEN 'wedding'  THEN CASE WHEN pkg.name LIKE 'Standesamt%' THEN 'Standesamt' ELSE 'Hochzeit' END
           WHEN 'couple'   THEN CASE WHEN sh.client_kind = 'wedding' THEN 'Jahrestag' ELSE 'Paarshooting' END
           WHEN 'family'   THEN 'Familie'
           WHEN 'business' THEN CASE WHEN pkg.name LIKE 'Event%' THEN 'Firmenevent' ELSE 'Business' END
           ELSE 'Portrait'
       END AS event_type,
       CASE sh.kind
           WHEN 'wedding'  THEN make_time(11 + sh.n % 4, (sh.n % 2) * 30, 0)
           WHEN 'couple'   THEN TIME '17:30'
           WHEN 'family'   THEN CASE WHEN sh.i % 2 = 0 THEN TIME '16:00' ELSE TIME '10:30' END
           WHEN 'business' THEN TIME '09:00'
           ELSE TIME '11:00'
       END AS event_time,
       CASE sh.kind
           WHEN 'wedding'  THEN (ARRAY['Schloss Hugenpoet, Essen', 'Gut Höhne, Mettmann',
                                       'Villa Hügel, Essen', 'Zeche Zollverein, Essen',
                                       'Schloss Linnep, Ratingen', 'Haus Kemnade, Hattingen',
                                       'Landhaus Kalkum, Düsseldorf'])[sh.n % 7 + 1]
           WHEN 'couple'   THEN (ARRAY['Baldeneysee, Essen', 'Landschaftspark Duisburg-Nord',
                                       'Tetraeder, Bottrop', 'Rheinufer, Düsseldorf'])[sh.i % 4 + 1]
           WHEN 'family'   THEN (ARRAY['Stadtwald, Essen', 'Grugapark, Essen',
                                       'Botanischer Garten, Bochum', 'Zuhause bei der Familie',
                                       'Ruhrauen, Mülheim'])[sh.i % 5 + 1]
           WHEN 'business' THEN (ARRAY['Bürogebäude Ruhrallee, Essen', 'Coworking Space, Bochum',
                                       'Messe Essen', 'Medienhafen, Düsseldorf', 'Studio'])[sh.n % 5 + 1]
           ELSE 'Studio'
       END AS location,
       (ARRAY[NULL, 'Wünscht vorab ein kurzes Telefonat.', NULL,
              'Parken direkt vor der Location möglich.', NULL, NULL,
              'Shotlist kommt eine Woche vorher.', NULL,
              'Keine Blumen im Studio — Allergie.'])[sh.i % 9 + 1] AS notes,
       CASE sh.i % 3 WHEN 0 THEN 'member' WHEN 1 THEN 'owner' END AS assignee,
       CASE WHEN sh.i % 2 = 0 AND sh.status <> 'DECLINED'
            THEN ('44444444-0000-4000-b000-' || lpad(sh.i::text, 12, '0'))::uuid END AS lead_id,
       LEAST(now() - INTERVAL '1 day',
             (sh.event_date - (45 + (sh.i * 37) % 160))::timestamptz + INTERVAL '9 hours') AS created_at
FROM shaped sh
JOIN packages pkg ON pkg.id = sh.package_id;

INSERT INTO bookings (id, tenant_id, lead_id, client_name, client_email, event_date, event_time,
                      event_type, location, package_id, total_amount_cents, deposit_amount_cents,
                      status, internal_notes, assigned_user_id, language, created_at, updated_at)
SELECT g.id, s.tenant_id, g.lead_id, g.name, g.email, g.event_date, g.event_time,
       g.event_type, g.location, g.package_id, g.total, g.deposit, g.status, g.notes,
       CASE g.assignee WHEN 'owner'  THEN s.owner_id
                       WHEN 'member' THEN 'aaaaaaaa-0000-4000-a000-000000000001'::uuid END,
       g.lang, g.created_at,
       GREATEST(g.created_at, LEAST(now(), g.event_date::timestamptz + INTERVAL '20 hours'))
FROM seed_gen g, seed_target s;

-- ── Bookings: the signed-in customer's own ──────────────────────────────────
-- Linked by customer_user_id, the way a booking made from the client portal
-- is. One coming up (contract waiting for their signature, deposit paid), one
-- delivered (gallery, signed contract, paid invoice) and one that started as
-- their bio-link enquiry.
INSERT INTO bookings (id, tenant_id, customer_user_id, inquiry_id, client_name, client_email,
                      event_date, event_time, event_type, location, package_id,
                      total_amount_cents, deposit_amount_cents, status, internal_notes,
                      assigned_user_id, created_at, updated_at)
SELECT v.id, s.tenant_id, s.customer_id, v.inquiry_id, s.customer_name, s.customer_email,
       CURRENT_DATE + v.in_days, v.at, v.event_type, v.location, v.package_id,
       v.total, v.deposit, v.status, v.notes, s.owner_id, now() - v.age, now() - v.age
FROM seed_target s, (VALUES
    ('33333333-0000-4000-c000-000000000001'::uuid, NULL::uuid, 34, TIME '12:30',
     'Hochzeit', 'Standesamt Essen, danach Villa Hügel', '11111111-0000-4000-a000-000000000002'::uuid,
     149000, 40000, 'CONFIRMED', 'Vertrag verschickt, wartet auf Unterschrift.', INTERVAL '30 days'),
    ('33333333-0000-4000-c000-000000000002'::uuid, NULL, -75, TIME '17:00',
     'Paarshooting', 'Landschaftspark Duisburg-Nord', '11111111-0000-4000-a000-000000000007'::uuid,
     45000, 0, 'COMPLETED', 'Galerie geliefert.', INTERVAL '110 days'),
    ('33333333-0000-4000-c000-000000000003'::uuid, 'dddddddd-0000-4000-a000-000000000004'::uuid, 120, TIME '15:00',
     'FAMILIE', 'Zuhause, Duisburg', '11111111-0000-4000-a000-000000000004'::uuid,
     39000, 0, 'ENQUIRY', 'Aus der Bio-Link-Anfrage entstanden.', INTERVAL '12 days')
) AS v(id, inquiry_id, in_days, at, event_type, location, package_id,
       total, deposit, status, notes, age)
WHERE s.customer_id IS NOT NULL;

-- Rooms and kit: the drone goes to the big weddings, the flash kit to events,
-- studio sessions take a room. Cancelled and declined ones reserve nothing.
INSERT INTO booking_resources (booking_id, resource_id)
SELECT b.id, r.resource_id
FROM bookings b
JOIN seed_target s ON s.tenant_id = b.tenant_id
CROSS JOIN LATERAL unnest(CASE
    WHEN b.id = '33333333-0000-4000-a000-000000000001'
        THEN ARRAY['22222222-0000-4000-a000-000000000003', '22222222-0000-4000-a000-000000000005']::uuid[]
    WHEN b.package_id = '11111111-0000-4000-a000-000000000003'
        THEN ARRAY['22222222-0000-4000-a000-000000000003']::uuid[]
    WHEN b.package_id = '11111111-0000-4000-a000-000000000008'
        THEN ARRAY['22222222-0000-4000-a000-000000000004']::uuid[]
    WHEN b.location = 'Studio' AND EXTRACT(DAY FROM b.event_date)::int % 2 = 0
        THEN ARRAY['22222222-0000-4000-a000-000000000001']::uuid[]
    WHEN b.location = 'Studio'
        THEN ARRAY['22222222-0000-4000-a000-000000000002']::uuid[]
    ELSE ARRAY[]::uuid[]
END) AS r(resource_id)
WHERE b.status NOT IN ('CANCELLED', 'DECLINED');

-- ── Leads ───────────────────────────────────────────────────────────────────
-- Every status × a spread of scores, so the inbox, the badge count and the
-- score colours all have something to show. NEW ones drive the sidebar badge.
INSERT INTO leads (id, tenant_id, name, email, phone, event_date, event_type,
                   budget_range, message, internal_notes, score, status, source, created_at)
SELECT l.id, s.tenant_id, l.name, l.email, l.phone, l.event_date, l.event_type,
       l.budget, l.message, l.notes, l.score, l.status, l.source, now() - l.age
FROM seed_target s, (VALUES
    ('44444444-0000-4000-a000-000000000001'::uuid, 'Katharina Berg', 'k.berg@web.de', '+49 170 3332211',
     CURRENT_DATE + 300, 'WEDDING', 'OVER_1000',
     'Hallo! Wir heiraten im Juni 2027 auf Gut Höhne und suchen noch jemanden für den ganzen Tag. Ihr Portfolio gefällt uns sehr!',
     NULL, 'HIGH', 'NEW', 'FORM', INTERVAL '2 hours'),
    ('44444444-0000-4000-a000-000000000002'::uuid, 'Tobias Reuter', 'tobias.r@gmail.com', NULL,
     CURRENT_DATE + 120, 'CORPORATE', '500_1000',
     'Brauchen neue Teamfotos für die Website, ca. 20 Personen.',
     NULL, 'MED', 'NEW', 'INSTAGRAM_BIO', INTERVAL '1 day'),
    -- Deliberately dateless: `leads.event_date` is nullable and the urgency
    -- chip used to call `.getTime()` on it. Keep at least one of these.
    ('44444444-0000-4000-a000-000000000003'::uuid, 'Anonym', 'kein.budget@example.com', NULL,
     NULL, NULL, NULL,
     'Was kostet das denn so ungefähr?',
     NULL, 'LOW', 'NEW', 'INSTAGRAM_BIO', INTERVAL '3 days'),
    ('44444444-0000-4000-a000-000000000004'::uuid, 'Sophie Lang', 'sophie.lang@posteo.de', '+49 151 7778899',
     CURRENT_DATE + 180, 'WEDDING', 'OVER_1000',
     'Freie Trauung am Baldeneysee, ca. 80 Gäste. Wir hätten gern auch eine Drohne.',
     'Angebot mit Premium-Paket geschickt, wartet auf Rückmeldung vom Partner.',
     'HIGH', 'REPLIED', 'MANUAL', INTERVAL '6 days'),
    ('44444444-0000-4000-a000-000000000005'::uuid, 'Marco Peters', 'm.peters@web.de', '+49 176 1112233',
     CURRENT_DATE + 55, 'FAMILY', 'UNDER_200',
     'Kleines Shooting mit zwei Kindern, gern draußen.',
     'Termin angeboten, noch keine Antwort.', 'MED', 'REPLIED', 'FORM', INTERVAL '11 days'),
    ('44444444-0000-4000-a000-000000000006'::uuid, 'Julia Hoffmann', 'j.hoffmann@gmx.de', '+49 151 9876543',
     CURRENT_DATE + 62, 'WEDDING', 'OVER_1000',
     'Kirchliche Trauung in Köln, danach Feier im Garten.',
     'Gebucht — Klassik-Paket, Anzahlung erhalten.', 'HIGH', 'BOOKED', 'INSTAGRAM_BIO', INTERVAL '35 days'),
    ('44444444-0000-4000-a000-000000000007'::uuid, 'Unbekannt', 'spam@example.com', NULL,
     NULL, NULL, NULL,
     'SEO SERVICES BEST PRICE CONTACT US NOW',
     'Spam.', 'LOW', 'REJECTED', 'FORM', INTERVAL '15 days'),
    ('44444444-0000-4000-a000-000000000008'::uuid, 'Daniel Krause', 'd.krause@mail.de', NULL,
     CURRENT_DATE + 21, 'WEDDING', 'OVER_1000',
     'Termin am 21. — geht das noch?',
     'Abgelehnt, Termin war schon vergeben.', 'MED', 'REJECTED', 'FORM', INTERVAL '50 days')
) AS l(id, name, email, phone, event_date, event_type, budget, message, notes, score, status, source, age);

-- More of today's inbox: an Instagram handle, an English enquiry, one typed
-- in by the studio after a phone call, and the two that became bookings above.
INSERT INTO leads (id, tenant_id, name, email, phone, event_date, event_type, budget_range,
                   message, internal_notes, score, status, source, ig_username, language, created_at)
SELECT l.id, s.tenant_id, l.name, l.email, l.phone, l.event_date, l.event_type, l.budget,
       l.message, l.notes, l.score, l.status, l.source, l.ig, l.lang, now() - l.age
FROM seed_target s, (VALUES
    ('44444444-0000-4000-a000-000000000009'::uuid, 'Clara Wolff', 'clara.wolff@gmx.de', NULL,
     CURRENT_DATE, 'PORTRAIT', '200_500',
     'Hi! Ich brauche neue Bilder für mein Yoga-Studio — drinnen und draußen?',
     'Gebucht für heute 10 Uhr, Studio A.', 'MED', 'BOOKED', 'INSTAGRAM_BIO', 'clara.wolff.yoga', 'de',
     INTERVAL '12 days'),
    ('44444444-0000-4000-a000-00000000000a'::uuid, 'Emily Clarke', 'emily.clarke@gmail.com', '+44 7700 900123',
     CURRENT_DATE + 95, 'WEDDING', 'OVER_1000',
     'Hello! We are getting married at Schloss Hugenpoet and would love you to photograph the whole day.',
     'Booked — Premium package, deposit by SEPA.', 'HIGH', 'BOOKED', 'FORM', NULL, 'en',
     INTERVAL '40 days'),
    ('44444444-0000-4000-a000-00000000000b'::uuid, 'Hannah Schmitt', 'hannah.schmitt@web.de', '+49 160 5554433',
     CURRENT_DATE + 400, 'WEDDING', 'OVER_1000',
     'Wir heiraten 2028 auf Schloss Linnep. Sind Sie für den ganzen Tag buchbar? Gern mit Zweitfotograf.',
     NULL, 'HIGH', 'NEW', 'FORM', NULL, 'de', INTERVAL '40 minutes'),
    ('44444444-0000-4000-a000-00000000000c'::uuid, 'Lukas Braun', 'lukas.braun@gmail.com', NULL,
     CURRENT_DATE + 30, 'NEWBORN', '200_500',
     'Unser Sohn kommt im Januar — machen Sie auch Newborn-Shootings zu Hause?',
     NULL, 'MED', 'NEW', 'INSTAGRAM_BIO', 'lukasbraun', 'de', INTERVAL '5 hours'),
    ('44444444-0000-4000-a000-00000000000d'::uuid, 'Selin Aydin', 'selin.aydin@outlook.de', '+49 152 2223344',
     CURRENT_DATE + 75, 'ENGAGEMENT', '500_1000',
     'Verlobungsshooting im Landschaftspark Duisburg — am liebsten zum Sonnenuntergang.',
     NULL, 'MED', 'NEW', 'FORM', NULL, 'de', INTERVAL '26 hours'),
    ('44444444-0000-4000-a000-00000000000e'::uuid, 'Oliver Grant', 'oliver.grant@gmail.com', '+44 7700 900456',
     CURRENT_DATE + 20, 'PORTRAIT', '200_500',
     'Phone call: needs headshots for a conference talk, prefers a weekday morning.',
     'Called on Monday, sending prices in English.', 'LOW', 'NEW', 'MANUAL', NULL, 'en', INTERVAL '2 days'),
    ('44444444-0000-4000-a000-00000000000f'::uuid, 'Marie Lehmann', 'marie.lehmann@posteo.de', NULL,
     CURRENT_DATE + 45, 'FAMILY', '200_500',
     'Familienfotos mit Oma und Opa, die 50. Hochzeitstag feiern.',
     'Zwei Termine vorgeschlagen.', 'MED', 'REPLIED', 'FORM', NULL, 'de', INTERVAL '9 days'),
    ('44444444-0000-4000-a000-000000000010'::uuid, 'Felix Wagner', 'felix.wagner@mail.de', NULL,
     CURRENT_DATE + 14, 'CORPORATE', 'UNDER_200',
     'Logo-Fotos für unsere Website, max. 100 €.',
     'Budget passt nicht zum Aufwand.', 'LOW', 'REJECTED', 'FORM', NULL, 'de', INTERVAL '30 days')
) AS l(id, name, email, phone, event_date, event_type, budget, message, notes, score,
       status, source, ig, lang, age);

-- The leads behind the generated bookings: one per booking that has a
-- lead_id, BOOKED, created two days before the booking it became.
INSERT INTO leads (id, tenant_id, name, email, event_date, event_type, budget_range, message,
                   score, status, source, ig_username, language, created_at)
SELECT g.lead_id, s.tenant_id, g.name, g.email, g.event_date,
       CASE g.kind WHEN 'wedding'  THEN 'WEDDING'  WHEN 'couple' THEN 'ENGAGEMENT'
                   WHEN 'family'   THEN 'FAMILY'   WHEN 'business' THEN 'CORPORATE'
                   ELSE 'PORTRAIT' END,
       CASE WHEN g.total >= 100000 THEN 'OVER_1000' WHEN g.total >= 50000 THEN '500_1000'
            WHEN g.total >= 20000  THEN '200_500'   ELSE 'UNDER_200' END,
       CASE g.kind
           WHEN 'wedding'  THEN 'Wir heiraten und suchen eine Fotografin für den ganzen Tag. Ist der Termin noch frei?'
           WHEN 'couple'   THEN 'Wir hätten gern ein entspanntes Paarshooting draußen, gern zur goldenen Stunde.'
           WHEN 'family'   THEN 'Familienshooting mit den Kindern — gern draußen im Park.'
           WHEN 'business' THEN 'Wir brauchen Bilder für Website und LinkedIn. Was würde das kosten?'
           ELSE 'Ich brauche neue Portraits, gern im Studio.'
       END,
       CASE WHEN g.total >= 100000 THEN 'HIGH' WHEN g.total >= 40000 THEN 'MED' ELSE 'LOW' END,
       'BOOKED',
       (ARRAY['FORM', 'INSTAGRAM_BIO', 'MANUAL'])[g.i % 3 + 1],
       CASE WHEN g.i % 3 = 1 THEN split_part(g.email, '@', 1) END,
       g.lang,
       g.created_at - INTERVAL '2 days'
FROM seed_gen g, seed_target s
WHERE g.lead_id IS NOT NULL;

-- Forty leads that went nowhere, spread over the last sixteen months, so the
-- reports' conversion rate is not a suspicious 100 %.
INSERT INTO leads (id, tenant_id, name, email, event_date, event_type, budget_range, message,
                   internal_notes, score, status, source, created_at)
SELECT ('44444444-0000-4000-c000-' || lpad(i::text, 12, '0'))::uuid, s.tenant_id,
       f.first || ' ' || l.last,
       lower(f.first || '.' || l.last) || '@' || (ARRAY['web.de', 'gmx.de', 'gmail.com', 't-online.de', 'posteo.de'])[i % 5 + 1],
       (now() - (20 + i * 12) * INTERVAL '1 day')::date + 60 + (i * 11) % 120,
       e.event_type,
       (ARRAY['UNDER_200', '200_500', '500_1000', 'OVER_1000'])[i % 4 + 1],
       CASE e.event_type
           WHEN 'WEDDING'    THEN 'Was kostet bei Ihnen eine Hochzeitsreportage?'
           WHEN 'ENGAGEMENT' THEN 'Wir haben uns verlobt und hätten gern ein paar schöne Bilder.'
           WHEN 'PORTRAIT'   THEN 'Ich bräuchte ein paar Portraits für meine Bewerbung.'
           WHEN 'FAMILY'     THEN 'Haben Sie im Frühjahr noch Termine für Familien?'
           WHEN 'NEWBORN'    THEN 'Machen Sie Newborn-Fotos auch bei uns zu Hause?'
           ELSE 'Wir planen ein Firmenevent und suchen eine Fotografin.'
       END,
       CASE WHEN i % 3 = 0
            THEN (ARRAY['Termin schon vergeben.', 'Budget passt nicht zum Umfang.',
                        'Keine Rückmeldung auf das Angebot.'])[(i / 3) % 3 + 1]
            ELSE 'Angebot geschickt, keine Antwort.' END,
       (ARRAY['LOW', 'MED', 'MED', 'HIGH'])[i % 4 + 1],
       CASE WHEN i % 3 = 0 THEN 'REJECTED' ELSE 'REPLIED' END,
       (ARRAY['FORM', 'INSTAGRAM_BIO', 'FORM', 'MANUAL'])[i % 4 + 1],
       now() - (20 + i * 12) * INTERVAL '1 day'
FROM seed_target s, generate_series(1, 40) AS i
CROSS JOIN LATERAL (SELECT (ARRAY['Leonie', 'Finn', 'Mila', 'Paul', 'Emilia', 'Jonas',
                                  'Lina', 'Elias', 'Ida', 'Noah', 'Greta', 'Henry'])[i % 12 + 1] AS first) f
CROSS JOIN LATERAL (SELECT (ARRAY['Schuster', 'Vogel', 'Arnold', 'Seidel', 'Heinrich', 'Brandl',
                                  'Ernst', 'Kuhn', 'Pfeiffer', 'Albrecht', 'Jansen', 'Graf'])[(i * 5 + i / 12) % 12 + 1] AS last) l
CROSS JOIN LATERAL (SELECT (ARRAY['WEDDING', 'ENGAGEMENT', 'PORTRAIT', 'FAMILY', 'NEWBORN',
                                  'CORPORATE'])[i % 6 + 1] AS event_type) e;

-- ── Lead activity ───────────────────────────────────────────────────────────
-- The lead panel's timeline reads audit_log rows for the lead
-- (LeadReportingService.getActivity). Written here in the shape LeadService
-- writes them: created (by the form's anonymous actor, or by the owner for a
-- MANUAL lead), replied, notes changed, then converted or rejected.
INSERT INTO audit_log (tenant_id, actor_id, action, entity_type, entity_id, old_value, new_value,
                       ip_address, created_at)
SELECT s.tenant_id, e.actor, e.action, 'LEAD', l.id, e.old_v, e.new_v, e.ip,
       LEAST(now(), l.created_at + e.after)
FROM leads l
JOIN seed_target s ON s.tenant_id = l.tenant_id
CROSS JOIN LATERAL (VALUES
    ('LEAD_CREATED',
     CASE WHEN l.source = 'MANUAL' THEN s.owner_id
          ELSE '00000000-0000-0000-0000-000000000000'::uuid END,
     NULL, NULL,
     -- 203.0.113.0/24 is TEST-NET-3: documentation addresses, never routed
     CASE WHEN l.source <> 'MANUAL' THEN '203.0.113.' || ((hashtext(l.id::text) & 2147483647) % 250 + 1) END,
     INTERVAL '0', true),
    ('LEAD_REPLIED',       s.owner_id, 'NEW',     'REPLIED',  NULL, INTERVAL '5 hours',
     l.status IN ('REPLIED', 'BOOKED')),
    ('LEAD_NOTES_UPDATED', s.owner_id, 'empty',   'present',  NULL, INTERVAL '6 hours',
     l.internal_notes IS NOT NULL),
    ('LEAD_CONVERTED',     s.owner_id, 'REPLIED', 'BOOKED',   NULL, INTERVAL '2 days',
     l.status = 'BOOKED'),
    ('LEAD_REJECTED',      s.owner_id, 'NEW',     'REJECTED', NULL, INTERVAL '1 day',
     l.status = 'REJECTED')
) AS e(action, actor, old_v, new_v, ip, after, applies)
WHERE e.applies;

-- ── Client enquiries from the bio link ──────────────────────────────────────
-- Need the tenant's CUSTOMER account (see seed_target); skipped without one.
-- The fourth became the customer's third booking above.
INSERT INTO inquiry_requests (id, tenant_id, customer_id, event_type, budget_range, proposed_date,
                              location, message, score, status, source, created_at, updated_at)
SELECT q.id, s.tenant_id, s.customer_id, q.event_type, q.budget, CURRENT_DATE + q.in_days,
       q.location, q.message, q.score, q.status, 'BIO_LINK', now() - q.age, now() - q.age
FROM seed_target s, (VALUES
    ('dddddddd-0000-4000-a000-000000000001'::uuid, 'HOCHZEIT', 'OVER_2000', 240, 'Schloss Hugenpoet, Essen',
     'Wir haben Sie über Instagram gefunden und würden gern für 2027 anfragen.',
     'HIGH', 'PENDING', INTERVAL '5 hours'),
    ('dddddddd-0000-4000-a000-000000000002'::uuid, 'FAMILIE', 'UNDER_500', 30, 'Zuhause, Duisburg',
     'Ein kurzes Shooting mit Oma und den Enkelkindern.',
     'MED', 'ACCEPTED', INTERVAL '9 days'),
    ('dddddddd-0000-4000-a000-000000000003'::uuid, 'EVENT', '500_1000', 90, 'Büro Düsseldorf',
     'Headshots für sechs neue Kolleginnen.',
     'LOW', 'REJECTED', INTERVAL '20 days'),
    ('dddddddd-0000-4000-a000-000000000004'::uuid, 'FAMILIE', 'UNDER_500', 120, 'Zuhause, Duisburg',
     'Familienfotos im Frühling, wenn das Baby da ist.',
     'MED', 'BOOKING_CREATED', INTERVAL '14 days')
) AS q(id, event_type, budget, in_days, location, message, score, status, age)
WHERE s.customer_id IS NOT NULL;

-- ── Stock photographs ───────────────────────────────────────────────────────
-- The CC0 stand-ins the landing page already ships (apps/web/public/landing/
-- stock, credits in _landing/stock.ts), grouped by the kind of shoot they can
-- pass for. Galleries and the portfolio point at copies of these; the files
-- themselves are put in MinIO by scripts/seed-demo-media.sh, which finds the
-- source image from the `seed-<name>-` part of each key.
CREATE TEMP TABLE seed_stock (name text, w int, h int) ON COMMIT DROP;
INSERT INTO seed_stock VALUES
    ('booking-embrace', 800, 1200), ('cover-field', 1920, 1275), ('f-business', 900, 601),
    ('f-couples', 900, 600),        ('f-event', 900, 600),       ('f-family', 900, 600),
    ('f-newborn', 900, 643),        ('f-portrait', 600, 900),    ('f-reportage', 900, 617),
    ('f-wedding', 900, 600),        ('g-bouquet', 900, 600),     ('g-bride-bouquet', 601, 900),
    ('g-dress', 601, 900),          ('g-forest', 900, 600),      ('g-rings', 900, 600),
    ('g-shoes', 900, 600),          ('g-steps', 900, 450),       ('g-veil', 900, 598),
    ('hero-sparks', 1600, 1067);

CREATE TEMP TABLE seed_theme (theme text, name text, ord int) ON COMMIT DROP;
INSERT INTO seed_theme VALUES
    ('wedding', 'hero-sparks', 1), ('wedding', 'f-wedding', 2), ('wedding', 'g-veil', 3),
    ('wedding', 'g-rings', 4), ('wedding', 'g-bride-bouquet', 5), ('wedding', 'g-dress', 6),
    ('wedding', 'g-shoes', 7), ('wedding', 'g-bouquet', 8), ('wedding', 'g-steps', 9),
    ('wedding', 'booking-embrace', 10), ('wedding', 'g-forest', 11), ('wedding', 'cover-field', 12),
    ('wedding', 'f-couples', 13),
    ('couple', 'f-couples', 1), ('couple', 'booking-embrace', 2), ('couple', 'cover-field', 3),
    ('couple', 'g-forest', 4), ('couple', 'g-steps', 5), ('couple', 'hero-sparks', 6),
    ('couple', 'g-veil', 7), ('couple', 'f-wedding', 8),
    ('family', 'f-family', 1), ('family', 'f-newborn', 2), ('family', 'cover-field', 3),
    ('family', 'g-forest', 4), ('family', 'f-couples', 5), ('family', 'booking-embrace', 6),
    ('business', 'f-business', 1), ('business', 'f-event', 2), ('business', 'f-reportage', 3),
    ('business', 'f-portrait', 4),
    ('portrait', 'f-portrait', 1), ('portrait', 'f-business', 2), ('portrait', 'booking-embrace', 3),
    ('portrait', 'f-couples', 4);

-- ── Galleries ───────────────────────────────────────────────────────────────
-- The retention states side by side (ADR-001): comfortably live, about to
-- expire, expired but inside the recoverable grace window, and purged.
INSERT INTO galleries (id, tenant_id, booking_id, access_token, expires_at, download_enabled,
                       watermark_enabled, view_count, created_at, delivered_at, retention_days,
                       expiry_state, soft_deleted_at, purge_after, extension_count,
                       purged_at, extended_at)
-- purged_at / extended_at as Gallery.markPurged() and extend() set them: the
-- purge ran when the grace window closed, the one extension three weeks ago.
SELECT g.id, s.tenant_id, g.booking_id, g.token, g.expires_at, g.download, g.watermark,
       g.views, now() - g.age, g.delivered, g.retention, g.state, g.soft_deleted, g.purge_after, g.extensions,
       CASE WHEN g.state = 'PURGED' THEN g.purge_after END,
       CASE WHEN g.extensions > 0 THEN now() - INTERVAL '21 days' END
FROM seed_target s, (VALUES
    -- Live, plenty of time left, downloads on
    ('55555555-0000-4000-a000-000000000001'::uuid, '33333333-0000-4000-a000-000000000006'::uuid,
     'aaaa1111bbbb2222cccc3333dddd4444eeee5555ffff6666aaaa7777bbbb8888',
     now() + INTERVAL '52 days', true, false, 34, INTERVAL '8 days', now() - INTERVAL '8 days',
     60, 'ACTIVE', NULL::timestamptz, NULL::timestamptz, 0),
    -- Live but nearly out of time — this is the one that should look urgent
    ('55555555-0000-4000-a000-000000000002'::uuid, '33333333-0000-4000-a000-000000000007'::uuid,
     'bbbb1111cccc2222dddd3333eeee4444ffff5555aaaa6666bbbb7777cccc8888',
     now() + INTERVAL '4 days', true, true, 112, INTERVAL '56 days', now() - INTERVAL '56 days',
     60, 'ACTIVE', NULL, NULL, 1),
    -- Watermarked, downloads off — the locked-down combination
    ('55555555-0000-4000-a000-000000000003'::uuid, '33333333-0000-4000-a000-000000000008'::uuid,
     'cccc1111dddd2222eeee3333ffff4444aaaa5555bbbb6666cccc7777dddd8888',
     now() + INTERVAL '30 days', false, true, 3, INTERVAL '30 days', now() - INTERVAL '30 days',
     60, 'ACTIVE', NULL, NULL, 0),
    -- Expired, still inside the grace period, so Extend can still save it
    ('55555555-0000-4000-a000-000000000004'::uuid, '33333333-0000-4000-a00b-00000000000b'::uuid,
     'dddd1111eeee2222ffff3333aaaa4444bbbb5555cccc6666dddd7777eeee8888',
     now() - INTERVAL '9 days', true, false, 78, INTERVAL '70 days', now() - INTERVAL '70 days',
     60, 'EXPIRED', now() - INTERVAL '9 days', now() + INTERVAL '21 days', 0),
    -- Purged: the grace window ran out and the photos are gone
    ('55555555-0000-4000-a000-000000000005'::uuid, '33333333-0000-4000-a00c-00000000000c'::uuid,
     'eeee1111ffff2222aaaa3333bbbb4444cccc5555dddd6666eeee7777ffff8888',
     now() - INTERVAL '95 days', true, false, 41, INTERVAL '250 days', now() - INTERVAL '250 days',
     60, 'PURGED', now() - INTERVAL '95 days', now() - INTERVAL '65 days', 0),
    -- Never delivered: created for an upcoming shoot, nothing uploaded yet
    ('55555555-0000-4000-a000-000000000006'::uuid, '33333333-0000-4000-a000-000000000001'::uuid,
     'ffff1111aaaa2222bbbb3333cccc4444dddd5555eeee6666ffff7777aaaa8888',
     now() + INTERVAL '60 days', true, false, 0, INTERVAL '2 days', NULL,
     60, 'ACTIVE', NULL, NULL, 0)
) AS g(id, booking_id, token, expires_at, download, watermark, views, age, delivered,
       retention, state, soft_deleted, purge_after, extensions);

-- The customer's delivered couple shoot, visible in their portal
INSERT INTO galleries (id, tenant_id, booking_id, access_token, expires_at, download_enabled,
                       watermark_enabled, view_count, created_at, delivered_at, retention_days,
                       expiry_state, extension_count)
SELECT '55555555-0000-4000-a000-000000000007'::uuid, s.tenant_id,
       '33333333-0000-4000-c000-000000000002'::uuid,
       'abab1111cdcd2222efef3333abab4444cdcd5555efef6666abab7777cdcd8888',
       now() + INTERVAL '30 days', true, false, 17, now() - INTERVAL '63 days',
       now() - INTERVAL '60 days', 90, 'ACTIVE', 0
FROM seed_target s
WHERE s.customer_id IS NOT NULL;

-- The five most recent generated shoots, all delivered within the last weeks;
-- the third is watermarked with downloads off.
INSERT INTO galleries (id, tenant_id, booking_id, access_token, expires_at, download_enabled,
                       watermark_enabled, view_count, created_at, delivered_at, retention_days,
                       expiry_state, extension_count)
SELECT md5('seed-gallery-' || r.id::text)::uuid, s.tenant_id, r.id,
       md5('seed-gallery-token-a-' || r.id::text) || md5('seed-gallery-token-b-' || r.id::text),
       d.delivered + INTERVAL '60 days', r.rn <> 3, r.rn = 3, (r.i * 37) % 150,
       d.delivered - INTERVAL '3 days', d.delivered, 60, 'ACTIVE', 0
FROM (
    SELECT g.*, row_number() OVER (ORDER BY g.event_date DESC) AS rn
    FROM seed_gen g
    WHERE g.status = 'COMPLETED' AND g.total > 0
    ORDER BY g.event_date DESC
    LIMIT 5
) r
CROSS JOIN seed_target s
CROSS JOIN LATERAL (SELECT LEAST(now() - INTERVAL '1 day',
                                 r.event_date::timestamptz + INTERVAL '12 days') AS delivered) d;

-- Which photographs go into which gallery. The purged one keeps none (that is
-- what purged means) and the undelivered one is the empty state.
CREATE TEMP TABLE seed_gallery_theme ON COMMIT DROP AS
SELECT v.gallery_id, v.theme, v.photo_count
FROM (VALUES
    ('55555555-0000-4000-a000-000000000001'::uuid, 'wedding', 12),
    ('55555555-0000-4000-a000-000000000002'::uuid, 'family',   6),
    ('55555555-0000-4000-a000-000000000003'::uuid, 'business', 4),
    ('55555555-0000-4000-a000-000000000004'::uuid, 'family',   5),
    ('55555555-0000-4000-a000-000000000007'::uuid, 'couple',   8)
) AS v(gallery_id, theme, photo_count)
UNION ALL
SELECT md5('seed-gallery-' || g.id::text)::uuid, g.kind, NULL
FROM seed_gen g;

INSERT INTO delivery_photos (id, tenant_id, gallery_id, r2_key, thumbnail_key, watermark_key,
                             original_filename, file_size_bytes, width, height, sort_order)
SELECT x.pid, g.tenant_id, g.id,
       x.dir || 'seed-' || th.name || '-' || x.pid || '.jpg',
       x.dir || 'thumb_seed-' || th.name || '-' || x.pid || '.jpg',
       CASE WHEN g.watermark_enabled THEN x.dir || 'wm_seed-' || th.name || '-' || x.pid || '.jpg' END,
       'DSC_' || lpad((1000 + (hashtext(x.pid::text) & 2147483647) % 8999)::text, 4, '0') || '.jpg',
       (st.w * st.h * 0.45)::bigint, st.w, st.h, th.ord
FROM galleries g
JOIN seed_target s ON s.tenant_id = g.tenant_id
JOIN seed_gallery_theme gt ON gt.gallery_id = g.id
JOIN seed_theme th ON th.theme = gt.theme AND th.ord <= COALESCE(gt.photo_count, 99)
JOIN seed_stock st ON st.name = th.name
CROSS JOIN LATERAL (
    SELECT md5('seed-photo-' || g.id::text || th.name)::uuid AS pid,
           g.tenant_id::text || '/galleries/' || g.id::text || '/' AS dir
) x
WHERE g.expiry_state <> 'PURGED';

-- The nearly-expired gallery already had its seven-day reminder
INSERT INTO gallery_expiry_reminders (tenant_id, gallery_id, days_before, sent_at)
SELECT s.tenant_id, '55555555-0000-4000-a000-000000000002'::uuid, 7, now() - INTERVAL '3 days'
FROM seed_target s;

-- ── Portfolio ───────────────────────────────────────────────────────────────
-- Four categories, mostly published, two hidden and one uncategorised, so the
-- public page (/p/<subdomain>) renders and the editor shows every state.
INSERT INTO categories (id, tenant_id, name, sort_order, created_at)
SELECT c.id, s.tenant_id, c.name, c.sort, now() - INTERVAL '300 days'
FROM seed_target s, (VALUES
    ('cccccccc-0000-4000-a000-000000000001'::uuid, 'Hochzeit', 1),
    ('cccccccc-0000-4000-a000-000000000002'::uuid, 'Paare', 2),
    ('cccccccc-0000-4000-a000-000000000003'::uuid, 'Familie', 3),
    ('cccccccc-0000-4000-a000-000000000004'::uuid, 'Business & Portrait', 4)
) AS c(id, name, sort);

INSERT INTO photos (id, tenant_id, category_id, r2_key, thumbnail_key, file_size_bytes,
                    width, height, sort_order, is_published, created_at)
SELECT x.pid, s.tenant_id, v.category_id,
       s.tenant_id::text || '/photos/seed-' || v.name || '-' || x.pid || '.jpg',
       s.tenant_id::text || '/photos/thumb_seed-' || v.name || '-' || x.pid || '.jpg',
       (st.w * st.h * 0.45)::bigint, st.w, st.h, v.sort, v.published,
       now() - (40 - v.sort) * INTERVAL '5 days'
FROM seed_target s, (VALUES
    ('hero-sparks',     'cccccccc-0000-4000-a000-000000000001'::uuid,  1, true),
    ('f-wedding',       'cccccccc-0000-4000-a000-000000000001'::uuid,  2, true),
    ('g-veil',          'cccccccc-0000-4000-a000-000000000001'::uuid,  3, true),
    ('g-rings',         'cccccccc-0000-4000-a000-000000000001'::uuid,  4, true),
    ('g-bride-bouquet', 'cccccccc-0000-4000-a000-000000000001'::uuid,  5, true),
    ('g-dress',         'cccccccc-0000-4000-a000-000000000001'::uuid,  6, true),
    ('g-steps',         'cccccccc-0000-4000-a000-000000000001'::uuid,  7, true),
    ('g-bouquet',       'cccccccc-0000-4000-a000-000000000001'::uuid,  8, true),
    ('g-shoes',         'cccccccc-0000-4000-a000-000000000001'::uuid,  9, false),
    ('f-couples',       'cccccccc-0000-4000-a000-000000000002'::uuid, 10, true),
    ('booking-embrace', 'cccccccc-0000-4000-a000-000000000002'::uuid, 11, true),
    ('cover-field',     'cccccccc-0000-4000-a000-000000000002'::uuid, 12, true),
    ('g-forest',        'cccccccc-0000-4000-a000-000000000002'::uuid, 13, true),
    ('f-family',        'cccccccc-0000-4000-a000-000000000003'::uuid, 14, true),
    ('f-newborn',       'cccccccc-0000-4000-a000-000000000003'::uuid, 15, true),
    ('f-business',      'cccccccc-0000-4000-a000-000000000004'::uuid, 16, true),
    ('f-portrait',      'cccccccc-0000-4000-a000-000000000004'::uuid, 17, true),
    ('f-event',         'cccccccc-0000-4000-a000-000000000004'::uuid, 18, true),
    ('f-reportage',     NULL::uuid,                                   19, false)
) AS v(name, category_id, sort, published)
JOIN seed_stock st ON st.name = v.name
CROSS JOIN LATERAL (SELECT md5('seed-portfolio-' || v.name)::uuid AS pid) x;

-- ── Contracts ───────────────────────────────────────────────────────────────
-- Draft, sent, signed and cancelled. The body is what ContractDraftTemplate
-- would have drafted for the booking; a signed one carries the SHA-256 of
-- that body, exactly as Contract.sign() computes it, so "intact" checks pass.
CREATE FUNCTION pg_temp.seed_money(cents int) RETURNS text LANGUAGE sql IMMUTABLE AS $$
    SELECT translate(to_char(cents / 100.0, 'FM999,999,990.00'), ',.', '.,') || ' €'
$$;

CREATE FUNCTION pg_temp.seed_contract_body(
    issuer text, issuer_address text, client text, email text, occasion text,
    event_date date, event_time time, location text, total int, deposit int
) RETURNS text LANGUAGE sql IMMUTABLE AS $$
    SELECT 'FOTOGRAFIE-VERTRAG' || E'\n\n'
        || 'Zwischen' || E'\n'
        || '  ' || issuer || E'\n'
        || '  ' || issuer_address || E'\n'
        || '  — nachfolgend „Fotograf" —' || E'\n\n'
        || 'und' || E'\n'
        || '  ' || client || E'\n'
        || '  ' || email || E'\n'
        || '  — nachfolgend „Kunde" —' || E'\n\n'
        || '1. LEISTUNG' || E'\n'
        || 'Der Fotograf erbringt die folgende fotografische Leistung:' || E'\n'
        || '  Anlass: ' || occasion || E'\n'
        || '  Termin: ' || to_char(event_date, 'DD.MM.YYYY')
        || COALESCE(' um ' || to_char(event_time, 'HH24:MI') || ' Uhr', '') || E'\n'
        || '  Ort: ' || location || E'\n\n'
        || '2. VERGÜTUNG' || E'\n'
        || 'Das Honorar beträgt ' || pg_temp.seed_money(total) || '.' || E'\n'
        || CASE WHEN deposit > 0
                THEN 'Davon ist eine Anzahlung in Höhe von ' || pg_temp.seed_money(deposit)
                     || ' zur Reservierung des Termins fällig. '
                     || 'Der Restbetrag ist nach der Lieferung der Bilder fällig.' || E'\n'
                ELSE '' END
        || E'\n'
        || '3. NUTZUNGSRECHTE' || E'\n'
        || 'Der Fotograf räumt dem Kunden ein einfaches, zeitlich und räumlich '
        || 'unbeschränktes Nutzungsrecht an den gelieferten Bildern für private Zwecke ein. '
        || 'Eine kommerzielle Nutzung bedarf einer gesonderten schriftlichen Vereinbarung. '
        || 'Das Urheberrecht verbleibt gemäß §13 UrhG beim Fotografen; '
        || 'eine Bearbeitung der Bilder ist nur nach Absprache zulässig.' || E'\n\n'
        || '4. EIGENWERBUNG' || E'\n'
        || 'Der Fotograf darf die Bilder zu Zwecken der Eigenwerbung (Portfolio, '
        || 'Website, soziale Medien) verwenden, sofern der Kunde dem nicht widerspricht. '
        || 'Ein Widerspruch ist jederzeit ohne Angabe von Gründen möglich.' || E'\n\n'
        || '5. AUSFALL UND RÜCKTRITT' || E'\n'
        || 'Tritt der Kunde bis 30 Tage vor dem Termin zurück, wird die Anzahlung erstattet. '
        || 'Bei einem späteren Rücktritt verbleibt die Anzahlung als Aufwandsentschädigung '
        || 'beim Fotografen. Kann der Fotograf den Termin aus von ihm zu vertretenden '
        || 'Gründen nicht wahrnehmen, wird die Anzahlung vollständig erstattet.' || E'\n\n'
        || '6. DATENSCHUTZ' || E'\n'
        || 'Die Verarbeitung personenbezogener Daten richtet sich nach der '
        || 'Datenschutzerklärung des Fotografen.' || E'\n\n'
        || 'Mit der elektronischen Unterzeichnung bestätigt der Kunde, '
        || 'diesen Vertrag gelesen zu haben und mit seinem Inhalt einverstanden zu sein.' || E'\n'
$$;

CREATE TEMP TABLE seed_contract (
    id uuid, booking_id uuid, status text,
    sent_at timestamptz, signed_at timestamptz, cancelled_at timestamptz, by_customer boolean
) ON COMMIT DROP;

INSERT INTO seed_contract VALUES
    -- Signed weeks ago for the wedding coming up
    ('eeeeeeee-0000-4000-a000-000000000001', '33333333-0000-4000-a000-000000000001', 'SIGNED',
     now() - INTERVAL '50 days', now() - INTERVAL '48 days', NULL, false),
    -- Sent, waiting for the couple's signature
    ('eeeeeeee-0000-4000-a000-000000000002', '33333333-0000-4000-a000-000000000002', 'SENT',
     now() - INTERVAL '10 days', NULL, NULL, false),
    -- Still a draft while the new date settles
    ('eeeeeeee-0000-4000-a000-000000000003', '33333333-0000-4000-a000-000000000005', 'DRAFT',
     NULL, NULL, NULL, false),
    -- Withdrawn when the booking was cancelled
    ('eeeeeeee-0000-4000-a000-000000000004', '33333333-0000-4000-a000-000000000009', 'CANCELLED',
     now() - INTERVAL '75 days', NULL, now() - INTERVAL '46 days', false),
    ('eeeeeeee-0000-4000-a000-000000000005', '33333333-0000-4000-a017-000000000017', 'SENT',
     now() - INTERVAL '3 days', NULL, NULL, false),
    ('eeeeeeee-0000-4000-a000-000000000006', '33333333-0000-4000-a019-000000000019', 'CANCELLED',
     now() - INTERVAL '118 days', NULL, now() - INTERVAL '22 days', false),
    ('eeeeeeee-0000-4000-a000-000000000007', '33333333-0000-4000-a015-000000000015', 'DRAFT',
     NULL, NULL, NULL, false),
    -- The customer's: one to sign in their portal, one they signed
    ('eeeeeeee-0000-4000-a000-000000000008', '33333333-0000-4000-c000-000000000001', 'SENT',
     now() - INTERVAL '5 days', NULL, NULL, true),
    ('eeeeeeee-0000-4000-a000-000000000009', '33333333-0000-4000-c000-000000000002', 'SIGNED',
     now() - INTERVAL '105 days', now() - INTERVAL '103 days', NULL, true);

-- Every generated wedding has one: signed once confirmed, a draft while it is
-- still an enquiry.
INSERT INTO seed_contract
SELECT md5('seed-contract-' || g.id::text)::uuid, g.id,
       CASE WHEN g.status = 'ENQUIRY' THEN 'DRAFT' ELSE 'SIGNED' END,
       CASE WHEN g.status <> 'ENQUIRY' THEN LEAST(now() - INTERVAL '2 hours', g.created_at + INTERVAL '3 days') END,
       CASE WHEN g.status <> 'ENQUIRY' THEN LEAST(now() - INTERVAL '1 hour',  g.created_at + INTERVAL '5 days') END,
       NULL, false
FROM seed_gen g
WHERE g.kind = 'wedding' AND g.status IN ('ENQUIRY', 'CONFIRMED', 'COMPLETED', 'POSTPONED');

INSERT INTO contracts (id, tenant_id, booking_id, status, title, body, recipient_name,
                       recipient_email, issuer_name, issuer_address, issuer_email, body_sha256,
                       signer_name, signer_user_id, signer_ip, signer_user_agent, signed_at,
                       sent_at, cancelled_at, created_at, updated_at)
SELECT c.id, b.tenant_id, b.id, c.status,
       'Fotografie-Vertrag — ' || COALESCE(b.event_type, 'Shooting'),
       x.body, b.client_name, b.client_email, t.business_name, a.addr, t.legal_email,
       CASE WHEN c.status = 'SIGNED' THEN encode(sha256(convert_to(x.body, 'UTF8')), 'hex') END,
       CASE WHEN c.status = 'SIGNED' THEN b.client_name END,
       CASE WHEN c.status = 'SIGNED' AND c.by_customer THEN b.customer_user_id END,
       -- 198.51.100.0/24 is TEST-NET-2
       CASE WHEN c.status = 'SIGNED' THEN '198.51.100.' || ((hashtext(c.id::text) & 2147483647) % 250 + 1) END,
       CASE WHEN c.status = 'SIGNED'
            THEN 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 '
                 || '(KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' END,
       c.signed_at, c.sent_at, c.cancelled_at,
       COALESCE(c.sent_at, now()) - INTERVAL '1 day',
       COALESCE(c.cancelled_at, c.signed_at, c.sent_at, now() - INTERVAL '1 day')
FROM seed_contract c
JOIN bookings b ON b.id = c.booking_id
JOIN tenants t ON t.id = b.tenant_id
CROSS JOIN LATERAL (SELECT t.address_line1 || ', ' || t.postal_code || ' ' || t.city AS addr) a
CROSS JOIN LATERAL (SELECT pg_temp.seed_contract_body(
    t.business_name, a.addr, b.client_name, b.client_email, COALESCE(b.event_type, 'Shooting'),
    b.event_date, b.event_time, COALESCE(b.location, 'nach Absprache'),
    b.total_amount_cents, b.deposit_amount_cents) AS body) x;

-- ── Invoices ────────────────────────────────────────────────────────────────
-- Paid in full, part-paid, Collectable and Overdue, a Storniert invoice and its Storno,
-- and a Storno with a paid deposit and no replacement — the one that shows
-- Credit. Plus an invoice for every generated shoot that was invoiced: on
-- completion, or for the deposit once a wedding was confirmed.
--
-- Collected first and numbered afterwards: numbers run per issue year in the
-- order the invoices were issued (`2026-0001`, …), as InvoiceService assigns
-- them, and the counters continue from the highest one.
CREATE TEMP TABLE seed_inv (
    id uuid, booking_id uuid, status text, total int, storno_of uuid,
    issued_at timestamptz, line text, extra_line text, extra_cents int
) ON COMMIT DROP;

INSERT INTO seed_inv VALUES
    -- Paid in full
    ('66666666-0000-4000-a000-000000000001', '33333333-0000-4000-a000-000000000006', 'ISSUED', 149000, NULL,
     now() - INTERVAL '88 days', 'Hochzeitsreportage Klassik — 8 Stunden', NULL, NULL),
    -- Part paid: deposit received, the rest Outstanding. Two lines.
    ('66666666-0000-4000-a000-000000000002', '33333333-0000-4000-a000-000000000001', 'ISSUED', 239000, NULL,
     now() - INTERVAL '40 days', 'Hochzeitsreportage Premium — 12 Stunden',
     'Zweitfotograf — 6 Stunden', 30000),
    -- Overdue: nothing paid and well past its terms
    ('66666666-0000-4000-a000-000000000003', '33333333-0000-4000-a000-000000000008', 'ISSUED', 29000, NULL,
     now() - INTERVAL '110 days', 'Business Portrait — Einzelshooting', NULL, NULL),
    -- Storniert, and the Storno that withdraws it
    ('66666666-0000-4000-a000-000000000004', '33333333-0000-4000-a000-000000000009', 'STORNIERT', 49000, NULL,
     now() - INTERVAL '70 days', 'Standesamt kompakt — 2 Stunden', NULL, NULL),
    ('66666666-0000-4000-a000-000000000005', '33333333-0000-4000-a000-000000000009', 'ISSUED', -49000,
     '66666666-0000-4000-a000-000000000004', now() - INTERVAL '69 days',
     'Storno zur vorherigen Rechnung', NULL, NULL),
    -- Deposit received on a wedding two months out
    ('66666666-0000-4000-a000-000000000006', '33333333-0000-4000-a000-000000000002', 'ISSUED', 149000, NULL,
     now() - INTERVAL '28 days', 'Hochzeitsreportage Klassik — 8 Stunden', NULL, NULL),
    -- Paid in advance by card
    ('66666666-0000-4000-a000-000000000007', '33333333-0000-4000-a000-000000000004', 'ISSUED', 29000, NULL,
     now() - INTERVAL '18 days', 'Business Portrait — Teamshooting', NULL, NULL),
    ('66666666-0000-4000-a000-000000000008', '33333333-0000-4000-a000-000000000007', 'ISSUED', 39000, NULL,
     now() - INTERVAL '28 days', 'Familienshooting — 1,5 Stunden', NULL, NULL),
    -- Deposit paid, then the wedding was cancelled and the invoice storniert
    -- with nothing to replace it: the 400 € deposit is Credit
    ('66666666-0000-4000-a000-000000000009', '33333333-0000-4000-a019-000000000019', 'STORNIERT', 149000, NULL,
     now() - INTERVAL '118 days', 'Hochzeitsreportage Klassik — 8 Stunden', NULL, NULL),
    ('66666666-0000-4000-a000-00000000000a', '33333333-0000-4000-a019-000000000019', 'ISSUED', -149000,
     '66666666-0000-4000-a000-000000000009', now() - INTERVAL '22 days',
     'Storno zur vorherigen Rechnung', NULL, NULL),
    -- The customer's: deposit paid on the coming wedding, the couple shoot paid
    ('66666666-0000-4000-a000-00000000000b', '33333333-0000-4000-c000-000000000001', 'ISSUED', 149000, NULL,
     now() - INTERVAL '20 days', 'Hochzeitsreportage Klassik — 8 Stunden', NULL, NULL),
    ('66666666-0000-4000-a000-00000000000c', '33333333-0000-4000-c000-000000000002', 'ISSUED', 45000, NULL,
     now() - INTERVAL '70 days', 'Paarshooting — 2 Stunden', NULL, NULL),
    -- Deposit by SEPA still clearing
    ('66666666-0000-4000-a000-00000000000d', '33333333-0000-4000-a017-000000000017', 'ISSUED', 239000, NULL,
     now() - INTERVAL '30 days', 'Wedding photography Premium — 12 hours', NULL, NULL);

INSERT INTO seed_inv
SELECT md5('seed-invoice-' || g.id::text)::uuid, g.id, 'ISSUED', g.total, NULL,
       CASE WHEN g.status = 'COMPLETED'
            THEN LEAST(now() - INTERVAL '2 hours', (g.event_date + 3)::timestamptz + INTERVAL '10 hours')
            ELSE LEAST(now() - INTERVAL '2 hours', g.created_at + INTERVAL '2 days') END,
       p.name || ' — ' || g.event_type || ' am ' || to_char(g.event_date, 'DD.MM.YYYY'),
       NULL, NULL
FROM seed_gen g
JOIN packages p ON p.id = g.package_id
WHERE g.total > 0
  AND (g.status = 'COMPLETED' OR (g.status = 'CONFIRMED' AND g.deposit > 0));

-- The customer's invoices only exist when their bookings do.
DELETE FROM seed_inv si WHERE NOT EXISTS (SELECT 1 FROM bookings b WHERE b.id = si.booking_id);

INSERT INTO invoices (id, tenant_id, booking_id, invoice_number, issue_year, sequence_number,
                      status, tax_mode, issuer_business_name, issuer_address_line1,
                      issuer_postal_code, issuer_city, issuer_country, issuer_tax_id,
                      buyer_name, buyer_email, buyer_address_line1, buyer_postal_code, buyer_city,
                      buyer_country, payment_terms, currency, subtotal_cents, tax_cents,
                      total_cents, storno_of_id, issued_at, created_at)
SELECT n.id, b.tenant_id, b.id, n.yr || '-' || lpad(n.seq::text, 4, '0'), n.yr, n.seq,
       n.status, 'KLEINUNTERNEHMER',
       COALESCE(NULLIF(t.business_name, ''), 'Fotolio'),
       COALESCE(NULLIF(t.address_line1, ''), 'Aktienstraße 12'),
       COALESCE(NULLIF(t.postal_code, ''), '45473'),
       COALESCE(NULLIF(t.city, ''), 'Mülheim an der Ruhr'),
       t.country, t.tax_id,
       b.client_name, b.client_email,
       (ARRAY['Hauptstraße', 'Lindenallee', 'Bahnhofstraße', 'Kirchstraße', 'Gartenweg',
              'Schillerstraße', 'Goethestraße', 'Am Stadtpark', 'Ruhrstraße', 'Parkstraße'])[h.h % 10 + 1]
           || ' ' || (h.h % 89 + 1),
       (ARRAY['45127', '44787', '40213', '45468', '46045', '44135', '47051', '46236'])[h.h % 8 + 1],
       (ARRAY['Essen', 'Bochum', 'Düsseldorf', 'Mülheim an der Ruhr', 'Oberhausen', 'Dortmund',
              'Duisburg', 'Bottrop'])[h.h % 8 + 1],
       'DE', 'Zahlbar innerhalb von 14 Tagen ohne Abzug.', 'EUR', n.total, 0,
       n.total, n.storno_of, n.issued_at, n.issued_at
FROM (
    SELECT si.*,
           EXTRACT(YEAR FROM si.issued_at)::int AS yr,
           row_number() OVER (PARTITION BY EXTRACT(YEAR FROM si.issued_at)
                              ORDER BY si.issued_at, si.id)::int AS seq
    FROM seed_inv si
) n
JOIN bookings b ON b.id = n.booking_id
JOIN tenants t ON t.id = b.tenant_id
CROSS JOIN LATERAL (SELECT (hashtext(lower(b.client_email)) & 2147483647) AS h) h;

INSERT INTO invoice_counters (tenant_id, issue_year, next_number)
SELECT i.tenant_id, i.issue_year, max(i.sequence_number) + 1
FROM invoices i JOIN seed_target s ON s.tenant_id = i.tenant_id
GROUP BY i.tenant_id, i.issue_year;

INSERT INTO invoice_line_items (tenant_id, invoice_id, description, quantity, unit_price_cents,
                                tax_category, tax_rate_percent, line_total_cents, sort_order)
SELECT i.tenant_id, si.id, si.line, 1, si.total - COALESCE(si.extra_cents, 0), 'STANDARD', 0,
       si.total - COALESCE(si.extra_cents, 0), 1
FROM seed_inv si JOIN invoices i ON i.id = si.id
UNION ALL
SELECT i.tenant_id, si.id, si.extra_line, 1, si.extra_cents, 'STANDARD', 0, si.extra_cents, 2
FROM seed_inv si JOIN invoices i ON i.id = si.id
WHERE si.extra_cents IS NOT NULL;

-- ── Payments ────────────────────────────────────────────────────────────────
-- Succeeded, pending and failed, across all three methods. A bank transfer
-- (UEBERWEISUNG) is recorded by hand, so it names the owner as confirmer.
CREATE TEMP TABLE seed_pay (
    invoice_id uuid, method text, status text, amount int, intent text,
    confirmed timestamptz, created timestamptz
) ON COMMIT DROP;

INSERT INTO seed_pay VALUES
    -- Invoice 1 settled in two instalments
    ('66666666-0000-4000-a000-000000000001', 'UEBERWEISUNG', 'SUCCEEDED', 40000, NULL,
     now() - INTERVAL '85 days', now() - INTERVAL '85 days'),
    ('66666666-0000-4000-a000-000000000001', 'UEBERWEISUNG', 'SUCCEEDED', 109000, NULL,
     now() - INTERVAL '80 days', now() - INTERVAL '80 days'),
    -- Invoice 2: deposit only, the rest is still open
    ('66666666-0000-4000-a000-000000000002', 'CARD', 'SUCCEEDED', 60000, 'pi_seed_demo_deposit_0002',
     now() - INTERVAL '38 days', now() - INTERVAL '38 days'),
    -- A card that never completed, and a retry still in flight
    ('66666666-0000-4000-a000-000000000003', 'CARD', 'FAILED', 29000, 'pi_seed_demo_failed_0003',
     NULL, now() - INTERVAL '30 days'),
    ('66666666-0000-4000-a000-000000000003', 'SEPA', 'PENDING', 29000, 'pi_seed_demo_pending_0003',
     NULL, now() - INTERVAL '2 days'),
    ('66666666-0000-4000-a000-000000000006', 'UEBERWEISUNG', 'SUCCEEDED', 40000, NULL,
     now() - INTERVAL '25 days', now() - INTERVAL '25 days'),
    ('66666666-0000-4000-a000-000000000007', 'CARD', 'SUCCEEDED', 29000, 'pi_seed_demo_advance_0007',
     now() - INTERVAL '17 days', now() - INTERVAL '17 days'),
    ('66666666-0000-4000-a000-000000000008', 'SEPA', 'SUCCEEDED', 39000, 'pi_seed_demo_sepa_0008',
     now() - INTERVAL '20 days', now() - INTERVAL '23 days'),
    -- The deposit that became Credit
    ('66666666-0000-4000-a000-000000000009', 'UEBERWEISUNG', 'SUCCEEDED', 40000, NULL,
     now() - INTERVAL '115 days', now() - INTERVAL '115 days'),
    ('66666666-0000-4000-a000-00000000000b', 'CARD', 'SUCCEEDED', 40000, 'pi_seed_demo_customer_000b',
     now() - INTERVAL '18 days', now() - INTERVAL '18 days'),
    ('66666666-0000-4000-a000-00000000000c', 'CARD', 'SUCCEEDED', 45000, 'pi_seed_demo_customer_000c',
     now() - INTERVAL '66 days', now() - INTERVAL '66 days'),
    ('66666666-0000-4000-a000-00000000000d', 'SEPA', 'PENDING', 60000, 'pi_seed_demo_pending_000d',
     NULL, now() - INTERVAL '1 day');

-- The generated invoices: most paid in full a few days to two weeks after
-- issue, every ninth still open, some only half paid, the odd card that
-- failed before a transfer came in; confirmed weddings have their deposit in
-- (or, now and then, a SEPA debit still clearing). Invoices issued in the
-- last six days are left open — nobody has paid those yet.
INSERT INTO seed_pay
SELECT si.id, p.method, p.status, p.amount,
       CASE WHEN p.method <> 'UEBERWEISUNG' THEN 'pi_seed_' || left(md5(si.id::text || p.n), 20) END,
       CASE WHEN p.status = 'SUCCEEDED' THEN p.at END,
       p.at
FROM seed_inv si
JOIN seed_gen g ON g.id = si.booking_id
CROSS JOIN LATERAL (
    SELECT LEAST(now() - INTERVAL '1 hour', si.issued_at + (3 + g.i % 12) * INTERVAL '1 day') AS paid_at,
           g.status = 'COMPLETED' AND si.issued_at <= now() - INTERVAL '6 days' AS due
) pa
CROSS JOIN LATERAL (VALUES
    (1, (ARRAY['UEBERWEISUNG', 'CARD', 'SEPA'])[g.i % 3 + 1], 'SUCCEEDED', si.total, pa.paid_at,
     pa.due AND g.i % 9 NOT IN (0, 4) AND g.i % 10 <> 7),
    (2, 'UEBERWEISUNG', 'SUCCEEDED', (si.total / 200) * 100, pa.paid_at,
     pa.due AND g.i % 9 = 4),
    (3, 'CARD', 'FAILED', si.total, pa.paid_at - INTERVAL '1 day',
     pa.due AND g.i % 9 NOT IN (0, 4) AND g.i % 10 = 7),
    (4, 'UEBERWEISUNG', 'SUCCEEDED', si.total, pa.paid_at,
     pa.due AND g.i % 9 NOT IN (0, 4) AND g.i % 10 = 7),
    (5, 'CARD', 'SUCCEEDED', g.deposit,
     LEAST(now() - INTERVAL '1 hour', si.issued_at + INTERVAL '4 days'),
     g.status = 'CONFIRMED' AND g.i % 5 <> 0),
    (6, 'SEPA', 'PENDING', g.deposit,
     LEAST(now() - INTERVAL '1 hour', si.issued_at + INTERVAL '1 day'),
     g.status = 'CONFIRMED' AND g.i % 5 = 0)
) AS p(n, method, status, amount, at, applies)
WHERE p.applies;

INSERT INTO payments (tenant_id, invoice_id, method, status, amount_cents, currency,
                      stripe_payment_intent_id, confirmed_by_user_id, confirmed_at,
                      created_at, updated_at)
SELECT i.tenant_id, p.invoice_id, p.method, p.status, p.amount, 'EUR', p.intent,
       CASE WHEN p.method = 'UEBERWEISUNG' AND p.status = 'SUCCEEDED' THEN s.owner_id END,
       p.confirmed, p.created, COALESCE(p.confirmed, p.created)
FROM seed_pay p
JOIN invoices i ON i.id = p.invoice_id
JOIN seed_target s ON s.tenant_id = i.tenant_id;

-- ── Roadmap ─────────────────────────────────────────────────────────────────
-- Two ideas this studio has voted for, so the roadmap shows both states.
INSERT INTO feature_interest (tenant_id, feature, created_at)
SELECT s.tenant_id, f.feature, now() - f.age
FROM seed_target s, (VALUES
    ('TRAINING', INTERVAL '12 days'),
    ('LOCATION_MAP', INTERVAL '3 days')
) AS f(feature, age);

COMMIT;

-- ── What landed ─────────────────────────────────────────────────────────────
SELECT 'clients' AS table_name, count(DISTINCT lower(client_email)) FROM bookings WHERE tenant_id = (SELECT tenant_id FROM seed_target)
UNION ALL SELECT 'bookings',          count(*) FROM bookings          WHERE tenant_id = (SELECT tenant_id FROM seed_target)
UNION ALL SELECT 'leads',             count(*) FROM leads             WHERE tenant_id = (SELECT tenant_id FROM seed_target)
UNION ALL SELECT 'lead activity',     count(*) FROM audit_log         WHERE tenant_id = (SELECT tenant_id FROM seed_target) AND entity_type = 'LEAD'
UNION ALL SELECT 'inquiries',         count(*) FROM inquiry_requests  WHERE tenant_id = (SELECT tenant_id FROM seed_target)
UNION ALL SELECT 'galleries',         count(*) FROM galleries         WHERE tenant_id = (SELECT tenant_id FROM seed_target)
UNION ALL SELECT 'gallery photos',    count(*) FROM delivery_photos   WHERE tenant_id = (SELECT tenant_id FROM seed_target)
UNION ALL SELECT 'portfolio photos',  count(*) FROM photos            WHERE tenant_id = (SELECT tenant_id FROM seed_target)
UNION ALL SELECT 'contracts',         count(*) FROM contracts         WHERE tenant_id = (SELECT tenant_id FROM seed_target)
UNION ALL SELECT 'invoices',          count(*) FROM invoices          WHERE tenant_id = (SELECT tenant_id FROM seed_target)
UNION ALL SELECT 'payments',          count(*) FROM payments          WHERE tenant_id = (SELECT tenant_id FROM seed_target)
UNION ALL SELECT 'packages',          count(*) FROM packages          WHERE tenant_id = (SELECT tenant_id FROM seed_target)
UNION ALL SELECT 'studio resources',  count(*) FROM studio_resources  WHERE tenant_id = (SELECT tenant_id FROM seed_target)
UNION ALL SELECT 'team members',      count(*) FROM users             WHERE tenant_id = (SELECT tenant_id FROM seed_target) AND role <> 'CUSTOMER'
UNION ALL SELECT 'invitations',       count(*) FROM staff_invitations WHERE tenant_id = (SELECT tenant_id FROM seed_target);
