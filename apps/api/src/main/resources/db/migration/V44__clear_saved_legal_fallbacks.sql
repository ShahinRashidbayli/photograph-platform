-- Clear the legal fallbacks that Settings saved as values (#114).
--
-- Until #114 the Settings editor loaded legal_responsible pre-filled with
-- legal_name and privacy_contact_email with legal_email (the getters applied
-- the public fallback), and the next save stored them. Such a copy no longer
-- follows its source: change the legal name and the Impressum keeps naming the
-- previous person as "Verantwortlich" (§18 Abs. 2 MStV).
--
-- A value equal to its source cannot be told apart from a copy, and clearing
-- it publishes exactly the same text today, because the fallback is that same
-- value. So NULL it: what the public page shows does not change, and from now
-- on it follows the source.
UPDATE tenants
   SET legal_responsible = NULL
 WHERE legal_responsible IS NOT NULL
   AND legal_responsible = legal_name;

UPDATE tenants
   SET privacy_contact_email = NULL
 WHERE privacy_contact_email IS NOT NULL
   AND privacy_contact_email = legal_email;
