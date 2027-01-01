-- Check Log: one row each time someone checks a DOT or MC number on Nightlane,
-- so Rob can see whether other people are using the free check.
-- No names, emails, internet addresses or device details of the person checking.
-- Run this once in the Supabase SQL editor.

create table if not exists check_log (
  id uuid primary key default uuid_generate_v4(),
  source text not null check (source in ('website', 'ai_tool', 'admin')),
  dot_number text,
  mc_number text,
  company_name text,
  found boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists check_log_created_idx on check_log (created_at desc);

-- Only the server (service role) reads or writes this table.
alter table check_log enable row level security;
