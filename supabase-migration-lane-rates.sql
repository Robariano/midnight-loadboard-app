-- Lane Rate Log: Rob's own record of cargo van rates he sees, quotes or books.
-- Private to the admin (Rob). Typed in by hand; nothing is copied automatically
-- from 123Loadboard or any other loadboard (their terms). Used for his own
-- per-lane averages when negotiating, and for posts/videos.
-- Run this once in the Supabase SQL editor.

create table if not exists lane_rates (
  id uuid primary key default uuid_generate_v4(),
  seen_date date not null default current_date,
  pickup_date date,
  origin_city text not null,
  origin_state text not null,          -- 2-letter
  dest_city text not null,
  dest_state text not null,            -- 2-letter
  miles integer not null check (miles > 0),
  pay_usd numeric(10,2) not null check (pay_usd >= 0),
  weight_lbs integer,
  equipment text not null default 'cargo_van',   -- cargo_van / sprinter / box_truck / ltl_share / other
  status text not null default 'seen',           -- seen / quoted / booked
  source text,                                   -- e.g. 123Loadboard, broker call, rate con
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists lane_rates_lane_idx on lane_rates (origin_state, dest_state);
create index if not exists lane_rates_seen_idx on lane_rates (seen_date desc);

-- Only the server (service role) reads or writes this table.
alter table lane_rates enable row level security;

-- Starter rows: what Rob saw on Dec 21, 2026 (2,500 lb van LTL shares from a
-- single intermediary). Logged as ltl_share so they stay out of the cargo van
-- averages. Broker names left out on purpose.
insert into lane_rates (seen_date, pickup_date, origin_city, origin_state, dest_city, dest_state, miles, pay_usd, weight_lbs, equipment, status, source, notes)
select * from (values
  (date '2026-12-21', date '2026-12-30', 'Aurora', 'CO', 'North Bergen', 'NJ', 1758, 417, 2500, 'ltl_share', 'seen', '123Loadboard', 'single LTL intermediary; not a cargo van rate'),
  (date '2026-12-21', date '2026-12-28', 'Aurora', 'CO', 'Greenville', 'SC', 1481, 604, 2500, 'ltl_share', 'seen', '123Loadboard', 'single LTL intermediary; not a cargo van rate'),
  (date '2026-12-21', date '2026-12-31', 'Denver', 'CO', 'New Rochelle', 'NY', 1770, 451, 2500, 'ltl_share', 'seen', '123Loadboard', 'single LTL intermediary; not a cargo van rate'),
  (date '2026-12-21', date '2026-12-31', 'Denver', 'CO', 'Sherwood', 'OR', 1234, 354, 2500, 'ltl_share', 'seen', '123Loadboard', 'single LTL intermediary; not a cargo van rate'),
  (date '2026-12-21', date '2026-12-21', 'Highlands Ranch', 'CO', 'Orlando', 'FL', 1784, 1100, 2500, 'ltl_share', 'seen', '123Loadboard', 'single LTL intermediary; not a cargo van rate'),
  (date '2026-12-21', date '2026-12-31', 'Highlands Ranch', 'CO', 'North Bergen', 'NJ', 1774, 422, 2500, 'ltl_share', 'seen', '123Loadboard', 'single LTL intermediary; not a cargo van rate'),
  (date '2026-12-21', date '2026-12-31', 'Highlands Ranch', 'CO', 'Happy Valley', 'OR', 1242, 357, 2500, 'ltl_share', 'seen', '123Loadboard', 'single LTL intermediary; not a cargo van rate'),
  (date '2026-12-21', date '2026-12-31', 'Highlands Ranch', 'CO', 'Lake Oswego', 'OR', 1247, 358, 2500, 'ltl_share', 'seen', '123Loadboard', 'single LTL intermediary; not a cargo van rate'),
  (date '2026-12-21', date '2026-12-31', 'Highlands Ranch', 'CO', 'Lynchburg', 'VA', 1582, 461, 2500, 'ltl_share', 'seen', '123Loadboard', 'single LTL intermediary; not a cargo van rate'),
  (date '2026-12-21', date '2026-12-31', 'Highlands Ranch', 'CO', 'Springfield', 'VA', 1638, 463, 2500, 'ltl_share', 'seen', '123Loadboard', 'single LTL intermediary; not a cargo van rate'),
  (date '2026-12-21', date '2027-01-04', 'Loveland', 'CO', 'Atlanta', 'GA', 1411, 381, 2500, 'ltl_share', 'seen', '123Loadboard', 'single LTL intermediary; not a cargo van rate'),
  (date '2026-12-21', date '2027-01-04', 'Colorado Springs', 'CO', 'Murfreesboro', 'TN', 1144, 423, 2500, 'ltl_share', 'seen', '123Loadboard', 'single LTL intermediary; not a cargo van rate'),
  (date '2026-12-21', date '2026-12-29', 'Grand Junction', 'CO', 'Liverpool', 'NY', 1884, 626, 2500, 'ltl_share', 'seen', '123Loadboard', 'single LTL intermediary; not a cargo van rate'),
  (date '2026-12-21', date '2026-12-31', 'Grand Junction', 'CO', 'Harrisonburg', 'VA', 1807, 1071, 2500, 'ltl_share', 'seen', '123Loadboard', 'single LTL intermediary; not a cargo van rate')
) as seed(a,b,c,d,e,f,g,h,i,j,k,l,m)
where not exists (select 1 from lane_rates);
