import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAddDate, cleanStates, buildQuery, shapeRows, minAddDateFor, DEFAULT_STATES } from "../lib/newCarriers.js";

test("parseAddDate handles FMCSA date formats", () => {
  assert.equal(parseAddDate("20261115"), "2026-11-15");
  assert.equal(parseAddDate("2026-11-15T00:00:00.000"), "2026-11-15");
  assert.equal(parseAddDate("11/5/2026"), "2026-11-05");
  assert.equal(parseAddDate("05-NOV-26"), "2026-11-05");
  assert.equal(parseAddDate("5-nov-2026"), "2026-11-05");
  assert.equal(parseAddDate(""), null);
  assert.equal(parseAddDate("junk"), null);
});

test("cleanStates keeps 2-letter codes and falls back to defaults", () => {
  assert.deepEqual(cleanStates("co, nm,XX1,az"), ["CO", "NM", "AZ"]);
  assert.deepEqual(cleanStates(""), DEFAULT_STATES);
  assert.deepEqual(cleanStates("'; drop"), DEFAULT_STATES);
});

test("buildQuery filters to active interstate MC carriers in the states", () => {
  const q = decodeURIComponent(buildQuery({ states: ["CO", "NM"] }));
  assert.match(q, /phy_state in\('CO','NM'\)/);
  assert.match(q, /status_code='A'/);
  assert.match(q, /docket1prefix='MC'/);
  assert.doesNotMatch(q, /\$order=/);
});

test("shapeRows keeps small, recent carriers, newest first", () => {
  const today = new Date("2026-12-27T12:00:00Z");
  const rows = [
    { dot_number: "4500001", legal_name: "OLD VAN LLC", add_date: "20260101", power_units: "1", phy_state: "CO" },
    { dot_number: "4600002", legal_name: "BIG FLEET INC", add_date: "20261201", power_units: "40", phy_state: "CO" },
    { dot_number: "4600003", legal_name: "NEW VAN LLC", dba_name: "", add_date: "20261210", power_units: "1",
      phy_city: "DURANGO", phy_state: "co", phone: "9705551234", email_address: "Owner@Example.com", docket1: "1700001" },
    { dot_number: "4600004", legal_name: "ANOTHER LLC", add_date: "20261120", power_units: "2", phy_state: "NM", cell_phone: "1-505-555-0000" },
  ];
  const out = shapeRows(rows, { days: 60, maxTrucks: 3, today });
  assert.deepEqual(out.map((c) => c.dot), ["4600003", "4600004"]);
  assert.equal(out[0].name, "New Van LLC");
  assert.equal(out[0].phone, "(970) 555-1234");
  assert.equal(out[0].email, "owner@example.com");
  assert.equal(out[0].state, "CO");
  assert.equal(out[1].phone, "(505) 555-0000");
});

test("minAddDateFor and buildQuery filter by the date FMCSA added the carrier", () => {
  const d = new Date("2026-12-28T15:00:00Z");
  assert.equal(minAddDateFor(60, d), "20261029");
  assert.equal(minAddDateFor(1, d), "20261227");
  const q = decodeURIComponent(buildQuery({ minAddDate: "20261029" }));
  assert.match(q, /add_date >= '20261029'/);
  assert.doesNotMatch(q, /dot_number >/);
  assert.doesNotMatch(decodeURIComponent(buildQuery({ minAddDate: "2026-10-29; drop" })), /add_date >=/);
});
