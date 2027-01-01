// node --test test/van-fit.test.mjs — pure checks for lib/vanFit.js
import test from "node:test";
import assert from "node:assert/strict";
import { toInches, toNumber, packFloor, checkFit, checkPay, brokerText, DEFAULT_VAN } from "../lib/vanFit.js";

const load = (o) => ({ length: null, width: null, height: null, pieces: null, weight: null, ...o });
const pallet = { length: 48, width: 40, height: 60, weight: 1800 };

test("reads sizes the way people type them", () => {
  for (const [t, n] of [["108", 108], ["108 in", 108], ['96"', 96], ["9 ft", 108], ["9'", 108], ["9'6\"", 114], ["9 ft 6 in", 114], ["1,200", 1200]])
    assert.equal(toInches(t), n, t);
  for (const t of ["", "abc", "0", "-5", null, undefined, "48x40"]) assert.equal(toInches(t), null, String(t));
  assert.equal(toNumber("$1,960"), 1960);
  assert.equal(toNumber("1e9"), null);
});

test("three standard pallets fit a cargo van, four don't", () => {
  assert.equal(checkFit(load({ ...pallet, pieces: 3 })).status, "tight"); // uses the full 144 or 48
  assert.equal(checkFit(load({ ...pallet, pieces: 2 })).status, "yes");
  const four = checkFit(load({ ...pallet, pieces: 4 }));
  assert.equal(four.status, "no");
  assert.match(four.reasons[0], /only 3 fit/);
  assert.equal(checkFit(load({ ...pallet, pieces: 24 })).status, "no");
});

test("crates too big for the van", () => {
  const r = checkFit(load({ length: 71, width: 96, height: 99, pieces: 1, weight: 900 }));
  assert.equal(r.status, "no");
  assert.equal(r.reasons.length, 2); // too tall and too big for the floor
});

test("turned sideways still counts", () => {
  assert.equal(checkFit(load({ length: 40, width: 100, height: 40, pieces: 1, weight: 500 })).status, "yes");
});

test("a known problem is a no even with blanks; otherwise ask", () => {
  assert.equal(checkFit(load({ weight: 14102 })).status, "no");
  assert.equal(checkFit(load({ height: 90 })).status, "no");
  assert.equal(checkFit(load({ length: 240 })).status, "no");
  const ask = checkFit(load({ length: 108, pieces: 1, weight: 1000 }));
  assert.equal(ask.status, "ask");
  assert.deepEqual(ask.missing, ["the width", "the height"]);
  // Might be turned, so 60 wide alone isn't a no yet.
  assert.equal(checkFit(load({ width: 60 })).status, "ask");
  // Stacking is allowed but the height is unknown: can't say no yet.
  assert.equal(checkFit(load({ length: 48, width: 40, pieces: 6, weight: 900, stack: true })).status, "ask");
  assert.equal(checkFit(load({})).status, "empty");
});

test("stacking", () => {
  const box = { length: 48, width: 40, height: 30, pieces: 6, weight: 900 };
  assert.equal(checkFit(load(box)).status, "no");
  assert.notEqual(checkFit(load({ ...box, stack: true })).status, "no");
});

test("pieces never overlap or leave the van", () => {
  for (const [l, w] of [[48, 40], [30, 20], [70, 24], [13, 31], [44, 36], [5, 5], [144, 48]]) {
    const s = packFloor(DEFAULT_VAN, l, w);
    assert.ok(s.length > 0);
    s.forEach((a, i) => {
      assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.l <= 144.001 && a.y + a.w <= 48.001);
      for (const b of s.slice(i + 1))
        assert.ok(a.x + a.l <= b.x + 0.001 || b.x + b.l <= a.x + 0.001 || a.y + a.w <= b.y + 0.001 || b.y + b.w <= a.y + 0.001);
    });
  }
});

test("a tiny piece size doesn't hang the page", () => {
  const t = Date.now();
  packFloor(DEFAULT_VAN, 0.01, 0.01);
  assert.ok(Date.now() - t < 500);
});

test("pay with empty miles: $1,000 for 1,068 + 239", () => {
  const p = checkPay({ pay: 1000, loaded: 1068, empty: 239 });
  assert.equal(p.status, "low");
  assert.equal(p.totalMiles, 1307);
  assert.equal(p.ask, 1965);
  assert.equal(p.perTotalMile.toFixed(2), "0.77");
  assert.equal(checkPay({ pay: 1965, loaded: 1068, empty: 239 }).status, "good");
  assert.equal(checkPay({ pay: 1610, loaded: 1068, empty: 239, countEmpty: false }).status, "good");
  assert.equal(checkPay({ pay: 1000, loaded: null }), null);
  assert.equal(checkPay({ pay: null, loaded: 100 }).ask, 150);
});

test("what to tell the broker", () => {
  const ask = checkFit(load({ length: 108, pieces: 1, weight: 1000 }));
  const low = checkPay({ pay: 1000, loaded: 1068, empty: 239 });
  const t = brokerText(ask, low);
  assert.match(t, /the width and the height/);
  assert.match(t, /If it fits, I need \$1,965/);
  assert.match(t, /1,307 miles, counting the drive to pickup/);
  assert.match(brokerText(ask, checkPay({ pay: 50, loaded: 100, empty: null })), /100 loaded miles/);
  assert.match(brokerText(ask, checkPay({ pay: 50, loaded: 100, empty: 40, countEmpty: false })), /100 loaded miles/);
  assert.equal(brokerText(checkFit(load({ weight: 9000 })), low), "");
  assert.equal(brokerText(checkFit(load({ ...pallet, pieces: 2 })), checkPay({ pay: 500, loaded: 100 })), "");
});
