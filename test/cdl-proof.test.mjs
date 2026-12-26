// node --test test/cdl-proof.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { SAMPLE_RECORDS, evaluateRecord, buildProof, encodeProof, decodeProof, proofStatus, canonicalRecord } from "../lib/cdlProof.js";

const now = Date.parse("2026-12-26T12:00:00Z");
const [a, b, c] = SAMPLE_RECORDS;

test("sample answers", () => {
  assert.deepEqual(evaluateRecord(a, now), { classA: true, valid: true, medicalCurrent: true, allClear: true });
  assert.equal(evaluateRecord(b, now).valid, false);
  assert.equal(evaluateRecord(c, now).medicalCurrent, false);
});

test("the link carries no private fields", () => {
  const token = encodeProof(buildProof(a, "f".repeat(64), now));
  const p = decodeProof(token);
  const text = JSON.stringify(p);
  for (const secret of [a.licenseNumber, a.birthDate, a.address, a.name]) assert.equal(text.includes(secret), false);
  assert.equal(proofStatus(p, now), "clear");
});

test("expiry, flags and tampering", () => {
  const p = decodeProof(encodeProof(buildProof(b, "0", now)));
  assert.equal(proofStatus(p, now), "flagged");
  assert.equal(proofStatus(p, now + 31 * 86400000), "expired");
  assert.equal(decodeProof("not-a-real-token"), null);
  const extra = encodeProof({ ...buildProof(a, "0", now), licenseNumber: "X" });
  assert.equal(decodeProof(extra), null);
  assert.ok(canonicalRecord(a).includes(a.licenseNumber));
});
