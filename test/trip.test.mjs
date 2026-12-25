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

  assert.equal(normalizeTripInput({ pickup: "Denver", delivery: "Dallas", pay: "1200" }).ok, false); // no diesel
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
