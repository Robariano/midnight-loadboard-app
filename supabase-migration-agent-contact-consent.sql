-- Written permission from a carrier for Nightlane to contact their insurance
-- agent or insurer to confirm coverage (captured by the checkbox on
-- /get-verified). Null = no written OK on file (older sign-ups): ask by phone.

alter table carriers add column if not exists agent_contact_consent_at timestamptz;
