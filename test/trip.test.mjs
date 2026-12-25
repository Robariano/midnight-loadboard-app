// node --test test/trip.test.mjs — pure checks for lib/trip.js
import test from "node:test";
import assert from "node:assert/strict";
import { normalizeTripInput, tripMath, downsample, fitMap, project, fmtDuration, fmtMoney } from "../lib/trip.js";

const MI = 1609.344;

test("checks the typed-in load", () => {
  const ok = normalizeTripInput({ pickup: " Denver, CO ", delivery: "Dallas, TX", pay: "$1,200", diesel: "4.70" });
  assert.equal(ok.ok, true);
  assert.equal(ok.input.pickup, "Denver, CO");
  assert.equal(ok.input.pay, 1200);
  assert.equal(ok.input.mpg, 18); // cargo van default
  assert.equal(ok.input.vehicle, "cargo_van");

  assert.equal(normalizeTripInput({ pickup: "Denver", delivery: "Dallas", pay: "1200" }).input.diesel, null); // blank price = look it up
  assert.equal(normalizeTripInput({ pickup: "Denver", delivery: "", pay: "1200", diesel: "4.7" }).ok, false);
  assert.equal(normalizeTripInput({ pickup: "Denver", delivery: "Dallas", pay: "0", diesel: "4.7" }).ok, false);
  assert.equal(normalizeTripInput({ pickup: "Denver", delivery: "Dallas", pay: "900", diesel: "4.7", vehicle: "hotshot" }).input.mpg, 10);
  assert.equal(normalizeTripInput({ pickup: "Denver", delivery: "Dallas", pay: "900", diesel: "4.7", vehicle: "spaceship" }).input.vehicle, "cargo_van");
});

test("the $422 load: 1,774 miles", () => {
  const m = tripMath({ loadedMeters: 1774 * MI, pay: 422, mpg: 18, diesel: 3.6 });
  assert.equal(Math.round(m.loadedMiles), 1774);
  assert.ok(Math.abs(m.ratePerLoadedMile - 0.2379) < 0.001);
  assert.ok(Math.abs(m.fuelCost - 354.8) < 0.1); // 1774 / 18 * 3.60
  assert.ok(Math.abs(m.keep - 67.2) < 0.1);
});

test("deadhead counts toward fuel and total miles", () => {
  const m = tripMath({ loadedMeters: 800 * MI, deadheadMeters: 200 * MI, loadedSeconds: 3600, deadheadSeconds: 1800, pay: 1200, mpg: 20, diesel: 5 });
  assert.equal(Math.round(m.totalMiles), 1000);
  assert.equal(Math.round(m.fuelCost), 250);
  assert.equal(Math.round(m.keep), 950);
  assert.equal(m.driveSeconds, 5400);
  assert.ok(Math.abs(m.ratePerLoadedMile - 1.5) < 1e-9);
  assert.ok(Math.abs(m.ratePerTotalMile - 1.2) < 1e-9);
});

test("downsample keeps ends and caps size", () => {
  const pts = Array.from({ length: 1000 }, (_, i) => [i, i]);
  const d = downsample(pts, 100);
  assert.equal(d.length, 100);
  assert.deepEqual(d[0], [0, 0]);
  assert.deepEqual(d[99], [999, 999]);
  assert.equal(downsample(pts.slice(0, 5), 100).length, 5);
});

test("map fits Denver to Dallas inside the box", () => {
  const line = [[39.74, -104.99], [35.2, -101.8], [32.78, -96.8]];
  const f = fitMap(line, 640, 360, 30);
  assert.ok(f.zoom >= 4 && f.zoom <= 7);
  for (const [x, y] of f.line) {
    assert.ok(x >= 29 && x <= 611, `x ${x}`);
    assert.ok(y >= 29 && y <= 331, `y ${y}`);
  }
  assert.ok(f.tiles.length > 0 && f.tiles.length < 30);
  // Projection sanity: lon 0 sits mid-world at zoom 0.
  assert.ok(Math.abs(project(0, 0, 0).x - 128) < 1e-9);
});

test("formats", () => {
  assert.equal(fmtDuration(3 * 3600 + 25 * 60), "3 h 25 min");
  assert.equal(fmtDuration(40 * 60), "40 min");
  assert.equal(fmtMoney(-12.5), "-$12.50");
  assert.equal(fmtMoney(1234.5), "$1,234.50");
});

import { planStops, HOS, fmtElapsed, hosRequired } from "../lib/trip.js";

const line = (n = 50) => Array.from({ length: n }, (_, i) => [39.7 - i * 0.14, -105 + i * 0.16]);

test("short trip: no stops", () => {
  const p = planStops([{ points: line(), seconds: 6 * 3600 }]);
  assert.equal(p.stops.length, 0);
  assert.equal(p.elapsedSeconds, 6 * 3600);
});

test("Denver to Dallas, 11 h 13 min: break at 8 h, overnight at 11 h", () => {
  const secs = 11 * 3600 + 13 * 60;
  const p = planStops([{ points: line(), seconds: secs }]);
  assert.deepEqual(p.stops.map((s) => s.type), ["break", "overnight"]);
  assert.equal(p.stops[0].drivenSeconds, 8 * 3600);
  assert.equal(p.stops[1].drivenSeconds, 11 * 3600);
  assert.equal(p.elapsedSeconds, secs + HOS.breakSeconds + HOS.offDutySeconds);
  // The break sits along the route, between the ends.
  assert.ok(p.stops[0].lat < 39.7 && p.stops[0].lat > line()[49][0]);
});

test("two-day run repeats the pattern; deadhead counts toward the clock", () => {
  const p = planStops([
    { points: line(10), seconds: 3 * 3600 }, // deadhead
    { points: line(), seconds: 20 * 3600 },  // loaded
  ]);
  // 23 h total: break 8, overnight 11, break 19, overnight 22, then 1 h to go.
  assert.deepEqual(p.stops.map((s) => [s.type, s.drivenSeconds / 3600, s.leg]), [
    ["break", 8, 1], ["overnight", 11, 1], ["break", 19, 1], ["overnight", 22, 1],
  ]);
  assert.equal(p.driveSeconds, 23 * 3600);
});

test("stop exactly at the end of a leg is not added", () => {
  const p = planStops([{ points: line(), seconds: 8 * 3600 }]);
  assert.equal(p.stops.length, 0);
});

test("elapsed format and who must follow the rules", () => {
  assert.equal(fmtElapsed(21.7 * 3600), "21 h 42 min");
  assert.equal(fmtElapsed(30 * 3600), "1 day 6 h");
  assert.equal(hosRequired("cargo_van"), false);
  assert.equal(hosRequired("hotshot"), true);
});

test("skips a break with under an hour left; required overnight stays", () => {
  // Aurora to Atlanta case: 19.5 h. Break at 19 h is 32 min before the end -> skipped.
  const secs = 19.53 * 3600;
  const p = planStops([{ points: line(), seconds: secs }], undefined, { required: false });
  assert.deepEqual(p.stops.map((s) => s.type), ["break", "overnight"]);
  // 11.5 h for a hotshot: the 11-hour stop is the law, keep it.
  const h = planStops([{ points: line(), seconds: 11.5 * 3600 }], undefined, { required: true });
  assert.deepEqual(h.stops.map((s) => s.type), ["break", "overnight"]);
  // Same 11.5 h in a van: overnight skipped (30 min left).
  const v = planStops([{ points: line(), seconds: 11.5 * 3600 }], undefined, { required: false });
  assert.deepEqual(v.stops.map((s) => s.type), ["break"]);
});

import { tripShareQuery, tripSummaryText } from "../lib/trip.js";

test("share link and text summary", () => {
  const q = tripShareQuery({ pickup: "Aurora, CO", delivery: "Atlanta, GA", start: "", pay: "1550", vehicle: "cargo_van", mpg: "", diesel: "4.70" });
  assert.equal(q, "pickup=Aurora%2C+CO&delivery=Atlanta%2C+GA&pay=1550&diesel=4.70");
  assert.ok(tripShareQuery({ pickup: "A", delivery: "B", vehicle: "hotshot" }).includes("vehicle=hotshot"));

  const plan = {
    places: { pickup: { label: "Aurora, CO" }, delivery: { label: "Atlanta, GA" } },
    loadedMiles: 1397, deadheadMiles: 18, driveSeconds: 19.5 * 3600, elapsedSeconds: 30 * 3600,
    pay: 1550, ratePerLoadedMile: 1.11, fuelCost: 369.53, keep: 1180.47,
    stops: [
      { type: "break", drivenSeconds: 8 * 3600, near: "Wakarusa, KS (I-70 East)" },
      { type: "overnight", drivenSeconds: 11 * 3600, near: "High Hill, MO", parking: [{ kind: "Truck stop", name: "Love's Travel Stop", address: "482 Tree Farm Road, New Florence, MO 63363" }] },
    ],
  };
  const t = tripSummaryText(plan, "https://www.nightlaneloads.com/trip?x=1");
  assert.match(t, /^Trip: Aurora, CO to Atlanta, GA/);
  assert.match(t, /1,397 loaded mi \(\+18 deadhead\)/);
  assert.match(t, /Left after fuel about \$1,180\.47/);
  assert.match(t, /Overnight after 11 h 00 min near High Hill, MO \(truck stop: Love's Travel Stop/);
  assert.match(t, /Map: https:\/\/www\.nightlaneloads\.com\/trip\?x=1$/);
});

// ---- Fuel price (EIA) ----
import { areaForState, pickLatest, defaultFuel } from "../lib/fuelPrice.js";

test("states map to EIA regions", () => {
  assert.equal(areaForState("CO"), "R40");
  assert.equal(areaForState("ca"), "SCA");
  assert.equal(areaForState("AZ"), "R5XCA");
  assert.equal(areaForState("NJ"), "R1Y");
  assert.equal(areaForState("TX"), "R30");
  assert.equal(areaForState(null), "NUS");
});

test("pickLatest takes the newest week for the area", () => {
  const json = { response: { data: [
    { period: "2026-12-14", duoarea: "R40", value: "3.10" },
    { period: "2026-12-21", duoarea: "R40", value: "3.05" },
    { period: "2026-12-21", duoarea: "NUS", value: "2.95" },
  ] } };
  assert.deepEqual(pickLatest(json, "R40"), { price: 3.05, week: "2026-12-21" });
  assert.equal(pickLatest(json, "R20"), null);
  assert.equal(pickLatest({}, "R40"), null);
});

test("fuel defaults and blank price", () => {
  assert.equal(defaultFuel("cargo_van"), "gas");
  assert.equal(defaultFuel("hotshot"), "diesel");
  const r = normalizeTripInput({ pickup: "Denver, CO", delivery: "Dallas, TX", pay: "1000", diesel: "" });
  assert.equal(r.ok, true);
  assert.equal(r.input.diesel, null);
  assert.equal(r.input.fuel, "gas");
  const h = normalizeTripInput({ pickup: "Denver, CO", delivery: "Dallas, TX", pay: "1000", vehicle: "hotshot", diesel: "4.10" });
  assert.equal(h.input.fuel, "diesel");
  assert.equal(h.input.diesel, 4.1);
  assert.equal(normalizeTripInput({ pickup: "Denver, CO", delivery: "Dallas, TX", pay: "1000", diesel: "0.2" }).ok, false);
});
