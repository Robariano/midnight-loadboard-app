-- Coverage Watch: pending insurance cancellations from FMCSA.
-- The daily cron (app/api/cron/authority-watch) checks FMCSA's insurance
-- filings for every active watch with a DOT number and stores what it found,
-- so /admin/coverage-watch can show "Cancellation pending". Rob gets one email
-- per cancellation (tracked in alerts_sent as 'cancel:<type>:<date>').
-- Only FMCSA's public facts live here: type, insurer, cancel date.

alter table coverage_watches
  add column if not exists pending_cancellations jsonb not null default '[]'::jsonb,
  add column if not exists cancellations_checked_at timestamptz;
