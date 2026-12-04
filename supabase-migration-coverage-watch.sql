-- Coverage Watch: reminders for Rob before a dispatched carrier's insurance
-- runs out. One row per carrier. Rob enters two dates on /admin/coverage-watch:
--   policy_expires    - when the insurance policy itself ends (from the COI)
--   confirmed_through - how long Nightlane's coverage confirmation (the
--                       attestation Rob signed after calling the agent) lasts
-- The daily cron emails Rob 30 days, 7 days and on the day each date arrives.
-- Only dates live here: no limits, policy numbers or attestation files.

create table coverage_watches (
  id uuid primary key default uuid_generate_v4(),
  carrier_name text not null,
  dot_number text,
  policy_expires date,
  confirmed_through date,
  note text,
  alerts_sent text[] not null default '{}',   -- keys like 'policy:2027-07-23:30' so each reminder goes once
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index coverage_watches_active_idx on coverage_watches (active);

-- Only the server (service role) reads or writes this table.
alter table coverage_watches enable row level security;
