-- An Instagram DM becomes an Enquiry (#196).
--
-- Three changes to leads, all for that one path:
--
-- 1. INSTAGRAM_DM joins the closed set of Enquiry sources (V43).
-- 2. email may be NULL, for that source only. A DM names an Instagram account,
--    not an address; the studio adds one from the inbox once the Customer
--    gives it. Every other source still has to carry an address, as before.
-- 3. ig_message_id grows to 255, the width processed_instagram_messages (V44)
--    already gives Meta's message ids: they are long base64 strings, and 100
--    is not a limit Meta promises.

ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_source_check;
ALTER TABLE leads
    ADD CONSTRAINT leads_source_check
    CHECK (source IN ('FORM', 'INSTAGRAM_BIO', 'INSTAGRAM_DM', 'MANUAL'));

ALTER TABLE leads ALTER COLUMN email DROP NOT NULL;
ALTER TABLE leads
    ADD CONSTRAINT leads_email_unless_instagram_dm
    CHECK (email IS NOT NULL OR source = 'INSTAGRAM_DM');

ALTER TABLE leads ALTER COLUMN ig_message_id TYPE VARCHAR(255);

-- "Does this Instagram user already have an open Enquiry here?" is asked on
-- every incoming DM. Partial: only DM Enquiries carry a username.
CREATE INDEX idx_leads_tenant_ig_username
    ON leads (tenant_id, ig_username) WHERE ig_username IS NOT NULL;

-- leads already has its GRANT and RLS policy (V11); constraints and an index
-- inherit them.
