// node --test test/lane-rates.test.mjs — pure checks for lib/laneRates.js
import test from "node:test";
import assert from "node:assert/strict";
import { normalizeEntry, summarizeLanes, ratePerMile, fmtRpm } from "../lib/laneRates.js";

const e = (o) => ({ origin_city: "Denver", origin_state: "co", dest_city: "Dallas", dest_state: "TX", miles: "800", pay_usd: "1200", ...o });

test("normalizes a typed-in load", () => {
  const r = normalizeEntry(e({ origin_city: "  Denver  ", notes: "" }));
  assert.equal(r.ok, true);
  assert.equal(r.row.origin_state, "CO");
  assert.equal(r.row.origin_city, "Denver");
  assert.equal(r.row.miles, 800);
  assert.equal(r.row.pay_usd, 1200);
  assert.equal(r.row.equipment, "cargo_van");
  assert.equal(r.row.notes, null);
});

test("rejects bad input with plain messages", () => {
  assert.match(normalizeEntry(e({ origin_state: "Colorado" })).error, /2-letter/);
  assert.match(normalizeEntry(e({ miles: "0" })).error, /Miles/);
  assert.match(normalizeEntry(e({ pay_usd: "abc" })).error, /Pay/);
  assert.match(normalizeEntry(e({ equipment: "reefer" })).error, /equipment/);
  assert.match(normalizeEntry(e({ dest_city: "" })).error, /required/);
});

test("rate per mile matches the bad-load video math", () => {
  assert.equal(fmtRpm(ratePerMile({ miles: 1774, pay_usd: 422 })), "$0.24/mi");
});

test("lane average is total pay over total miles, vans only", () => {
  const rows = [
    { origin_state: "CO", dest_state: "TX", miles: 800, pay_usd: 1200, equipment: "cargo_van", status: "seen", seen_date: "2026-12-20" },
    { origin_state: "CO", dest_state: "TX", miles: 200, pay_usd: 600, equipment: "sprinter", status: "booked", seen_date: "2026-12-21" },
    { origin_state: "CO", dest_state: "TX", miles: 1000, pay_usd: 240, equipment: "ltl_share", status: "seen", seen_date: "2026-12-21" },
    { origin_state: "CO", dest_state: "NJ", miles: 1758, pay_usd: 417, equipment: "ltl_share", status: "seen", seen_date: "2026-12-21" },
  ];
  const lanes = summarizeLanes(rows);
  assert.equal(lanes.length, 1);
  const l = lanes[0];
  assert.equal(l.lane, "CO-TX");
  assert.equal(l.count, 2);
  assert.equal(l.booked_count, 1);
  assert.equal(l.avg_rpm, 1800 / 1000);
  assert.equal(l.low_rpm, 1.5);
  assert.equal(l.high_rpm, 3);
  assert.equal(l.last_seen, "2026-12-21");

  const withLtl = summarizeLanes(rows, { equipment: ["cargo_van", "sprinter", "ltl_share"] });
  assert.equal(withLtl.length, 2);
  assert.equal(withLtl[0].count, 3);
});
