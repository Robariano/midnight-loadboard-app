// node --test test/coi-position.test.mjs
// Some PDFs (Canva in particular) store text pieces out of order. The COI page
// rebuilds lines by position, so the same certificate reads the same either way.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { itemsToText, parseCoiText, findIssuedDate } from "../lib/coiParse.js";

const items = JSON.parse(readFileSync(new URL("./fixtures-coi-sample-items.json", import.meta.url)));

// Deterministic shuffle so the test doesn't flake.
function shuffled(arr) {
  const a = arr.slice();
  let seed = 7;
  for (let i = a.length - 1; i > 0; i--) {
    seed = (seed * 9301 + 49297) % 233280;
    const j = Math.floor((seed / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function check(text) {
  const r = parseCoiText(text);
  assert.equal(r.issued, "2026-12-26");
  assert.equal(r.autoLimit, 300000);
  assert.equal(r.cargoLimit, 100000);
  assert.equal(r.earliestEnd, "2026-12-31");
  assert.equal(r.agentPhone, "(555) 010-0100");
  assert.equal(r.insuredName, "Sample Van Lines LLC");
}

test("reads the sample in stored order", () => check(itemsToText(items)));
test("reads the sample when pieces are scrambled", () => check(itemsToText(shuffled(items))));
test("drops the rotated SAMPLE watermark", () => {
  assert.equal(/NOT A REAL CERTIFICATE/.test(itemsToText(items).split("\n").filter((l) => l.startsWith("NOT A")).join("")), false);
});
test("issue date from its label, wherever it sits", () => {
  assert.equal(findIssuedDate("01/01/2026 12/31/2026 DATE ISSUED: 12/26/2026").toISOString().slice(0, 10), "2026-12-26");
  assert.equal(findIssuedDate("DATE (MM/DD/YYYY) 3/4/2027").toISOString().slice(0, 10), "2027-03-04");
  assert.equal(findIssuedDate("no label 01/01/2026"), null);
});
