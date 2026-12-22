// node --test test/fmcsa-safety.test.mjs — bond and safety fields from FMCSA QCMobile
import test from "node:test";
import assert from "node:assert/strict";
import { coverageFrom, safetyFrom, parseSaferPhone } from "../lib/fmcsa.js";

test("coverage: amounts are in thousands", () => {
  const c = coverageFrom({ bipdRequiredAmount: "750", bondInsuranceRequired: "Y", bondInsuranceOnFile: "75" });
  assert.equal(c.bipdRequiredAmount, 750000);
  assert.equal(c.bondRequired, true);
  assert.equal(c.bondInsuranceOnFile, true);
  assert.equal(c.bondInsuranceAmount, 75000);
});

test("coverage: no bond on file", () => {
  const c = coverageFrom({ bondInsuranceOnFile: "0" });
  assert.equal(c.bondInsuranceOnFile, false);
  assert.equal(c.bondInsuranceAmount, null);
  assert.equal(c.bondKnown, true);
  assert.equal(coverageFrom({}).bondKnown, false);
  assert.equal(c.bipdRequiredAmount, null);
});

test("safety: CargoPrime-style numbers", () => {
  const s = safetyFrom({
    vehicleInsp: 107, vehicleOosRate: 22.4, vehicleOosRateNationalAverage: "22.26",
    driverInsp: 228, driverOosRate: 3.1, driverOosRateNationalAverage: "6.67",
    crashTotal: 10, fatalCrash: 0, injCrash: 6, towawayCrash: 4,
  });
  assert.equal(s.vehicleInspections, 107);
  assert.equal(s.driverOosNational, 6.67);
  assert.equal(s.fatalCrashes, 0);
  assert.equal(s.towCrashes, 4);
});

test("safety: nothing reported gives null", () => {
  assert.equal(safetyFrom({ legalName: "X" }), null);
});

test("phone from the SAFER snapshot", () => {
  const html = '<TD class="queryfield">(412) 444-8989 &nbsp;</TD><TH>Mailing Address:</TH>';
  assert.equal(parseSaferPhone("<th>Phone:</th>" + html), "(412) 444-8989");
  assert.equal(parseSaferPhone("<th>Phone:</th><td>&nbsp;</td>"), null);
});
