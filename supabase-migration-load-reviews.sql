-- Load Reviews: public archive of the loads Rob reviews in his videos.
-- Each row is a past example ("no longer available"), never a bookable load,
-- and never copied onto the Nightlane load board (123Loadboard terms).
-- Typed in by Rob from the admin page. No broker names or contact details.
-- Run this once in the Supabase SQL editor.

create table if not exists load_reviews (
  id uuid primary key default uuid_generate_v4(),
  review_date date not null default current_date,
  origin_city text not null,
  origin_state text not null,          -- 2-letter
  dest_city text not null,
  dest_state text not null,            -- 2-letter
  miles integer not null check (miles > 0),
  pay_usd numeric(10,2) not null check (pay_usd >= 0),
  weight_lbs integer,
  equipment text not null default 'cargo_van',
  verdict text not null default 'pass' check (verdict in ('pass', 'take', 'counter')),
  counter_usd numeric(10,2),           -- what Rob would counter at, if verdict = counter
  note text,                           -- one-line reason, shown publicly
  video_url text,                      -- YouTube link
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists load_reviews_date_idx on load_reviews (review_date desc);

-- Only the server (service role) reads or writes this table.
alter table load_reviews enable row level security;

-- First review: the $422 video (Dec 21, 2026). Already in the Lane Rate Log.
insert into load_reviews (review_date, origin_city, origin_state, dest_city, dest_state, miles, pay_usd, weight_lbs, equipment, verdict, note, video_url)
select date '2026-12-21', 'Highlands Ranch', 'CO', 'North Bergen', 'NJ', 1774, 422, 2500, 'ltl_share', 'pass',
       'About 24 cents a mile. Fuel alone runs about 20 cents a mile in a cargo van.',
       'https://youtu.be/oSv-NawLl0M'
where not exists (select 1 from load_reviews);
