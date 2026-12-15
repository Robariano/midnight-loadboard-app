// node --test test/insurance-cancel.test.mjs — pure checks for lib/insuranceCancel.js
import test from "node:test";
import assert from "node:assert/strict";
import { pendingCancellations, isoDate, cancellationText } from "../lib/insuranceCancel.js";

const today = new Date("2026-12-14T15:00:00Z");
const bipd = (o) => ({ ins_type_code: "1", ins_type_desc: "BIPD", insurance_company_name: "Progressive", policy_no: "P-1", ...o });

test("future CANCEL with nothing replacing it is pending", () => {
  const r = pendingCancellations({ today, history: [bipd({ filing_status_reason: "CANCEL", effective_date: "20260101", cancl_effective_date: "20270113" })], active: [bipd({ effective_date: "20260101" })] });
  assert.equal(r.length, 1);
  assert.deepEqual([r[0].type, r[0].cancelDate, r[0].insurer], ["liability", "2027-01-13", "Progressive"]);
  assert.match(cancellationText(r[0]), /Progressive filed a cancellation .* effective 2027-01-13/);
});

test("replaced by a new insurer starting by the cancel date is not pending", () => {
  const r = pendingCancellations({ today,
    history: [bipd({ filing_status_reason: "TERM/REPL", cancl_effective_date: "20261215" })],
    active: [bipd({ policy_no: "N-9", insurance_company_name: "Northland", effective_date: "20261215" })] });
  assert.equal(r.length, 0);
});

test("replacement that starts after the cancel date leaves a gap", () => {
  const r = pendingCancellations({ today,
    history: [bipd({ filing_status_reason: "TERM/REPL", cancl_effective_date: "20261220" })],
    active: [bipd({ policy_no: "N-9", insurance_company_name: "Northland", effective_date: "20270105" })] });
  assert.equal(r.length, 1);
  assert.match(cancellationText(r[0]), /no new policy on file yet/);
});

test("same policy re-filed (renewed or reinstated) by the cancel date is not pending", () => {
  // Real shape seen in FMCSA data: CANCEL filed, then the insurer re-files the
  // same policy number with a new effective date.
  const r = pendingCancellations({ today,
    history: [bipd({ filing_status_reason: "CANCEL", effective_date: "20260716", cancl_effective_date: "20261216" })],
    active: [bipd({ effective_date: "20261216" }), bipd({ effective_date: "20260716" })] });
  assert.equal(r.length, 0);
});

test("the cancelled filing itself still on file does not count as a replacement", () => {
  const r = pendingCancellations({ today,
    history: [bipd({ filing_status_reason: "CANCEL", effective_date: "20260716", cancl_effective_date: "20261216" })],
    active: [bipd({ effective_date: "20260716" })] });
  assert.equal(r.length, 1);
});

test("past cancellations, name changes and surety are ignored", () => {
  const r = pendingCancellations({ today, active: [], history: [
    bipd({ filing_status_reason: "CANCEL", cancl_effective_date: "20261201" }),
    bipd({ filing_status_reason: "NAME CHANGE", cancl_effective_date: "20270101" }),
    { ins_type_code: "3", ins_type_desc: "SURETY", filing_status_reason: "CANCEL", cancl_effective_date: "20270101" },
  ] });
  assert.equal(r.length, 0);
});

test("cargo cancellation is flagged and sorted soonest first", () => {
  const r = pendingCancellations({ today, active: [], history: [
    bipd({ filing_status_reason: "CANCEL", cancl_effective_date: "20270201" }),
    { ins_type_code: "2", ins_type_desc: "CARGO", insurance_company_name: "Markel", policy_no: "C-1", filing_status_reason: "CANCEL", cancl_effective_date: "20261230" },
  ] });
  assert.deepEqual(r.map((x) => x.type), ["cargo", "liability"]);
});

test("cancelling today still counts", () => {
  const r = pendingCancellations({ today, active: [], history: [bipd({ filing_status_reason: "CANCEL", cancl_effective_date: "20261214" })] });
  assert.equal(r.length, 1);
});

test("isoDate", () => {
  assert.equal(isoDate("20270113"), "2027-01-13");
  assert.equal(isoDate(""), null);
});
