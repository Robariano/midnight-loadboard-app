-- Agent-confirm links: Rob sends an insurance agent a private link; the agent
-- answers Yes / No / Not sure for the policy, each van (VIN) and each driver.
-- Rob sends the link himself, to a number or email from the insurer, never
-- one from the carrier or the COI. One answer per link; links expire.
-- Run this once in the Supabase SQL editor.

create table if not exists agent_confirms (
  id uuid primary key default uuid_generate_v4(),
  token text not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  carrier_name text not null,
  dot text,
  agent_name text,
  agent_phone text,
  agent_email text,
  policy_through date not null,
  min_liability numeric(12,2),
  min_cargo numeric(12,2),
  vins text[] not null default '{}',
  drivers text[] not null default '{}',
  consent_on_file boolean not null default false,
  answers jsonb,                -- { "policy": "yes", "vin:1FT...": "no", ... }
  answered_at timestamptz,
  answered_name text,
  answered_agency text,
  answered_note text,
  answered_ip text
);

create index if not exists agent_confirms_created_idx on agent_confirms (created_at desc);

-- Only the server (service role) reads or writes this table.
alter table agent_confirms enable row level security;
