// node --test test/carrier-survey.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { normalizeSurvey, tallySurvey } from "../lib/carrierSurvey.js";

test("accepts valid answers and skips blanks", () => {
  const r = normalizeSurvey({ q1: "Cargo van / Sprinter", q3: "1–2 times", q5: "16–30 days", q10: "  slow pay  ", contact: "", source: "fb-cargo van!" });
  assert.equal(r.ok, true);
  assert.equal(r.row.q1, "Cargo van / Sprinter");
  assert.equal(r.row.q2, null);
  assert.equal(r.row.q10, "slow pay");
  assert.equal(r.row.contact, null);
  assert.equal(r.row.source, "fb-cargovan");
});

test("rejects made-up choices, too few answers, and bots", () => {
  assert.equal(normalizeSurvey({ q1: "Spaceship", q2: "1–3 years", q3: "Never" }).ok, false);
  assert.equal(normalizeSurvey({ q1: "Semi" }).ok, false);
  const bot = normalizeSurvey({ q1: "Semi", q2: "1–3 years", q3: "Never", website: "http://spam" });
  assert.equal(bot.spam, true);
});

test("tally counts each option", () => {
  const t = tallySurvey([{ q1: "Semi" }, { q1: "Semi" }, { q1: "Box truck" }, { q1: null }]);
  assert.equal(t.q1.total, 3);
  assert.equal(t.q1.counts["Semi"], 2);
  assert.equal(t.q1.counts["Other"], 0);
});
