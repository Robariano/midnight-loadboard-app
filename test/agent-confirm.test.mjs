// node --test test/agent-confirm.test.mjs — pure checks for lib/agentConfirm.js
import test from "node:test";
import assert from "node:assert/strict";
import { normalizeRequest, buildQuestions, normalizeAnswers, status, inviteText } from "../lib/agentConfirm.js";

const base = {
  carrier_name: " Sample Van Co  LLC ", dot: "1234567", agent_name: "Pat Lee", agent_phone: "(555) 555-0101",
  policy_through: "2027-01-15", min_liability: "1,000,000", min_cargo: "$100,000",
  vins: "1ftbw3xm0pka12345, 1FTBW3XM0PKA12345", drivers: "Jane Doe, John Roe", consent_on_file: true,
};

test("normalizes a request", () => {
  const r = normalizeRequest(base);
  assert.equal(r.ok, true);
  assert.equal(r.row.carrier_name, "Sample Van Co LLC");
  assert.deepEqual(r.row.vins, ["1FTBW3XM0PKA12345"]);
  assert.deepEqual(r.row.drivers, ["Jane Doe", "John Roe"]);
  assert.equal(r.row.min_liability, 1000000);
  assert.equal(r.row.min_cargo, 100000);
});

test("rejects bad requests", () => {
  assert.equal(normalizeRequest({ ...base, consent_on_file: false }).ok, false);
  assert.equal(normalizeRequest({ ...base, agent_phone: "", agent_email: "" }).ok, false);
  assert.equal(normalizeRequest({ ...base, vins: "ABC123" }).ok, false);
  assert.equal(normalizeRequest({ ...base, policy_through: "next week" }).ok, false);
  assert.equal(normalizeRequest({ ...base, agent_email: "not-an-email" }).ok, false);
});

test("questions in order", () => {
  const q = buildQuestions(normalizeRequest(base).row);
  assert.deepEqual(q.map((x) => x.key), ["policy", "liability", "cargo", "vin:1FTBW3XM0PKA12345", "driver:Jane Doe", "driver:John Roe"]);
  assert.match(q[0].text, /Sample Van Co LLC \(USDOT 1234567\)'s commercial auto policy active through January 15, 2027\?/);
  assert.match(q[1].text, /\$1,000,000/);
});

test("answers must cover every question and include a name", () => {
  const row = normalizeRequest(base).row;
  const all = Object.fromEntries(buildQuestions(row).map((q) => [q.key, "yes"]));
  assert.equal(normalizeAnswers(row, { answers: all, name: "Pat Lee" }).ok, true);
  assert.equal(normalizeAnswers(row, { answers: { policy: "yes" }, name: "Pat Lee" }).ok, false);
  assert.equal(normalizeAnswers(row, { answers: all, name: "" }).ok, false);
  assert.equal(normalizeAnswers(row, { answers: { ...all, policy: "maybe" }, name: "Pat" }).ok, false);
});

test("status", () => {
  const now = new Date("2026-12-25T12:00:00Z");
  assert.equal(status({ expires_at: "2027-01-01T00:00:00Z" }, now), "waiting");
  assert.equal(status({ expires_at: "2026-12-01T00:00:00Z" }, now), "expired");
  assert.equal(status({ answered_at: "x", answers: { a: "yes", b: "yes" } }, now), "confirmed");
  assert.equal(status({ answered_at: "x", answers: { a: "yes", b: "unsure" } }, now), "partial");
  assert.equal(status({ answered_at: "x", answers: { a: "no", b: "unsure" } }, now), "problem");
});

test("invite text", () => {
  const t = inviteText(normalizeRequest(base).row, "https://www.nightlaneloads.com/agent-confirm/abc");
  assert.match(t, /^Hi Pat, this is Rob Ariano with Steady Wake Dispatch/);
  assert.match(t, /written permission/);
  assert.match(t, /agent-confirm\/abc Thank you!$/);
});
