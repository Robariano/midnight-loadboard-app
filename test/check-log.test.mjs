// node --test test/check-log.test.mjs — pure checks for lib/checkLog.js
import test from "node:test";
import assert from "node:assert/strict";
import { checkLogRow, isRealCompany, logCheck } from "../lib/checkLog.js";

const real = { legalName: "SWICK LOGISTICS LLC", dotNumber: 1234567 };
const blank = { legalName: null, dotNumber: "4587501" };

test("a number with no company name isn't a real company", () => {
  assert.equal(isRealCompany(real), true);
  assert.equal(isRealCompany(blank), false);
  assert.equal(isRealCompany({ legalName: "  " }), false);
  assert.equal(isRealCompany(null), false);
});

test("builds a row with only the company and the source", () => {
  assert.deepEqual(checkLogRow({ source: "website", dot: "", mc: "MC-998877", snapshot: real }),
    { source: "website", dot_number: "1234567", mc_number: "998877", company_name: "SWICK LOGISTICS LLC", found: true });
  assert.deepEqual(checkLogRow({ source: "ai_tool", dot: "4587501", mc: "", snapshot: blank }),
    { source: "ai_tool", dot_number: "4587501", mc_number: null, company_name: null, found: false });
});

test("a broken, missing or slow log never stops the check", async () => {
  const db = (insert) => ({ from: () => ({ insert }) });
  const d = { source: "website", dot: "1", snapshot: real };
  const quiet = console.error; console.error = () => {};
  try {
    assert.equal(await logCheck(db(async () => ({ error: null })), d), true);
    assert.equal(await logCheck(db(async () => ({ error: { message: "no table" } })), d), false);
    assert.equal(await logCheck(db(async () => { throw new Error("down"); }), d), false);
    assert.equal(await logCheck({ from() { throw new Error("bad"); } }, d), false);
    assert.equal(await logCheck(db(() => new Promise(() => {})), d, { timeoutMs: 20 }), false);
  } finally { console.error = quiet; }
});
