-- The Automated reply to a DM that became an Enquiry (#197, ADR-006).
--
-- No new table, so no GRANT and no RLS policy here: tenants and leads already
-- have both, and an added column inherits them (V36 is the template a new
-- table would need).

-- On by default, like enquiry_acknowledgement_enabled (V40): a Customer who
-- writes should hear that their message arrived and where to send the
-- details. A studio that answers every DM personally switches it off.
ALTER TABLE tenants
    ADD COLUMN IF NOT EXISTS instagram_automated_reply_enabled BOOLEAN NOT NULL DEFAULT TRUE;

-- When an Automated reply was queued into this Enquiry's DM conversation.
-- A conversation gets one at most: a later Enquiry from the same Instagram
-- user finds this set on an earlier one and gets none. NULL for every other
-- source, and for a DM Enquiry no reply went out for.
ALTER TABLE leads
    ADD COLUMN IF NOT EXISTS ig_automated_reply_at TIMESTAMPTZ;
