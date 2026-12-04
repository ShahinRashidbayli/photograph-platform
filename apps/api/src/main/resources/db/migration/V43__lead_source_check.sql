-- Where an Enquiry came from, as a closed set (EnquirySource).
--
-- leads.source has existed since V11 but nothing wrote it, so every real row
-- holds NULL; the demo seed wrote free text ('WEBSITE', 'INSTAGRAM',
-- 'REFERRAL'). The bio link now says whether a Customer arrived from Instagram
-- (?ref=ig), and that is only worth counting if the column cannot hold a value
-- the code does not know: a ref is mapped, never stored as given.
--
-- Backfill before the CHECK so the constraint holds on existing rows.
--
-- A lead the studio typed in has a LEAD_CREATED audit row whose actor is a
-- real user; a public-form lead has the anonymous sentinel, or (before the
-- sentinel) a random UUID that matches no user. That is the only record of
-- which path created a row, so it decides MANUAL. Everything else came through
-- the form: no row before this migration came from the Instagram bio, because
-- nothing recorded it.
UPDATE leads l
   SET source = 'MANUAL'
 WHERE l.source IS NULL
   AND EXISTS (
       SELECT 1
         FROM audit_log a
         JOIN users u ON u.id = a.actor_id
        WHERE a.action = 'LEAD_CREATED'
          AND a.entity_type = 'LEAD'
          AND a.entity_id = l.id
   );

-- Demo-seed values, translated rather than flattened so a seeded inbox keeps
-- its spread.
UPDATE leads SET source = 'INSTAGRAM_BIO' WHERE source = 'INSTAGRAM';
UPDATE leads SET source = 'MANUAL'        WHERE source = 'REFERRAL';

UPDATE leads
   SET source = 'FORM'
 WHERE source IS NULL
    OR source NOT IN ('FORM', 'INSTAGRAM_BIO', 'MANUAL');

-- NOT NULL with a default, as V37 does for revenue source: a row written by
-- SQL still lands inside the set.
ALTER TABLE leads ALTER COLUMN source SET DEFAULT 'FORM';
ALTER TABLE leads ALTER COLUMN source SET NOT NULL;

-- A CHECK rather than a lookup table, for the reason V37 gives: the values
-- change with the code, not with data anyone administers.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'leads_source_check'
    ) THEN
        ALTER TABLE leads
            ADD CONSTRAINT leads_source_check
            CHECK (source IN ('FORM', 'INSTAGRAM_BIO', 'MANUAL'));
    END IF;
END
$$;

-- leads already has its GRANT and RLS policy (V11); a constraint inherits them.
