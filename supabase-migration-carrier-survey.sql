-- Carrier survey answers (nightlaneloads.com/survey).
-- Anonymous: no names, MC/DOT numbers or company names.
-- contact is optional (only to send results or set up a call; never shared).
-- Run this once in the Supabase SQL editor.

create table if not exists carrier_survey_responses (
  id uuid primary key default uuid_generate_v4(),
  created_at timestamptz not null default now(),
  q1 text, q2 text, q3 text, q4 text, q5 text, q6 text, q7 text, q8 text, q9 text,
  q10 text,
  contact text,
  source text            -- which group the link came from, e.g. ?src=fb-cargovan
);

create index if not exists carrier_survey_created_idx on carrier_survey_responses (created_at desc);

-- Only the server (service role) reads or writes this table.
alter table carrier_survey_responses enable row level security;
