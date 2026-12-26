// node --test test/trust-profile.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { buildTrust } from "../lib/trustProfile.js";

const now = Date.parse("2026-12-26T12:00:00Z");
const carrier = { verified_status: "verified", verified_date: "2026-12-01" };
const snapshot = { allowToOperate: true, outOfService: false, bipdInsuranceOnFile: true };
const agent = {
  consent_on_file: true, answered_at: "2026-12-20T15:00:00Z", policy_through: "2027-06-30",
  vins: ["1FTBR1C80PKA00001"], drivers: ["Jane Doe", "John Roe"],
  answers: { policy: "yes", "vin:1FTBR1C80PKA00001": "yes", "driver:Jane Doe": "yes", "driver:John Roe": "no" },
};

test("all good", () => {
  const t = buildTrust({ carrier, snapshot, checkedAt: "2026-12-25", agentConfirm: agent, now });
  assert.equal(t.okCount, 4);
  const a = t.items.find((i) => i.key === "agent");
  assert.match(a.detail, /1 of 1 truck and 1 of 2 drivers/);
  assert.equal(a.detail.includes("Jane"), false);
  assert.equal(a.detail.includes("1FTBR"), false);
});

test("no consent or expired policy hides the agent confirmation", () => {
  assert.equal(buildTrust({ carrier, snapshot, agentConfirm: { ...agent, consent_on_file: false }, now }).items.find((i) => i.key === "agent").status, "missing");
  assert.equal(buildTrust({ carrier, snapshot, agentConfirm: { ...agent, policy_through: "2026-12-01" }, now }).items.find((i) => i.key === "agent").status, "missing");
  assert.equal(buildTrust({ carrier, snapshot, agentConfirm: { ...agent, answers: { policy: "no" } }, now }).items.find((i) => i.key === "agent").status, "missing");
});

test("old confirmation warns, not authorized warns", () => {
  const old = buildTrust({ carrier, snapshot, agentConfirm: { ...agent, answered_at: "2026-08-01T00:00:00Z" }, now });
  assert.equal(old.items.find((i) => i.key === "agent").status, "warn");
  const bad = buildTrust({ carrier, snapshot: { ...snapshot, allowToOperate: false }, now });
  assert.equal(bad.items.find((i) => i.key === "authority").status, "warn");
  const none = buildTrust({ carrier: { verified_status: "pending" }, snapshot: null, now });
  assert.equal(none.okCount, 0);
});
