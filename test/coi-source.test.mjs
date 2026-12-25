// node --test test/coi-source.test.mjs — PDF "made with" and agent phone checks
import test from "node:test";
import assert from "node:assert/strict";
import { classifyPdfSource, samePhone, pdfDate, runChecks } from "../lib/coiParse.js";

test("design apps are a red flag", () => {
  assert.equal(classifyPdfSource({ producer: "Canva", creator: "Canva" }).kind, "design");
  const ps = classifyPdfSource({ producer: "Adobe Photoshop 25.0 (Windows)" });
  assert.equal(ps.kind, "design");
  assert.equal(ps.app, "Photoshop");
  assert.equal(classifyPdfSource({ creatorTool: "Adobe Illustrator 28.1" }).app, "Illustrator");
});

test("editors warn, agency software and printers are fine, blank is unknown", () => {
  assert.equal(classifyPdfSource({ producer: "Sejda PDF Editor" }).kind, "editor");
  assert.equal(classifyPdfSource({ producer: "Applied Epic", creator: "ACORD 25" }).kind, "agency");
  assert.equal(classifyPdfSource({ producer: "Microsoft: Print To PDF" }).kind, "other");
  assert.equal(classifyPdfSource({}).kind, "unknown");
  assert.equal(classifyPdfSource({ producer: "  " }).kind, "unknown");
});

test("edited more than a day after creation", () => {
  assert.equal(classifyPdfSource({ producer: "iText", created: "D:20261201093000-07'00'", modified: "D:20261210120000-07'00'" }).editedLater, true);
  assert.equal(classifyPdfSource({ producer: "iText", created: "D:20261201093000", modified: "D:20261201100000" }).editedLater, false);
  assert.equal(pdfDate("D:20261201093000-07'00'").toISOString().slice(0, 10), "2026-12-01");
  assert.equal(pdfDate("garbage"), null);
});

test("phone numbers compare by digits", () => {
  assert.equal(samePhone("(970) 903-9226", "1-970-903-9226"), true);
  assert.equal(samePhone("970.903.9226", "970-903-9227"), false);
  assert.equal(samePhone("903-9226", "970-903-9226"), null);
});

test("runChecks adds the file and phone results", () => {
  const base = { insuredName: "X", autoLimit: "1,000,000", cargoLimit: "100,000", earliestEnd: "2099-01-01" };
  const texts = (f) => runChecks(f).map((c) => `${c.level}:${c.text}`);
  assert.ok(texts({ ...base, pdfSource: { kind: "design", app: "Canva" } }).some((t) => t.startsWith("bad:Red flag: this PDF was made with Canva")));
  assert.ok(texts({ ...base, pdfSource: { kind: "agency", app: "Applied Epic" } }).some((t) => t.startsWith("ok:Made with Applied Epic")));
  assert.ok(texts({ ...base, agentPhone: "(970) 555-0101", realAgentPhone: "970-555-0199" }).some((t) => t.startsWith("bad:The agent phone on the COI")));
  assert.ok(texts({ ...base, agentPhone: "(970) 555-0101", realAgentPhone: "9705550101" }).some((t) => t.startsWith("ok:The agent phone on the COI matches")));
  assert.ok(texts({ ...base, agentPhone: "(970) 555-0101" }).some((t) => t.includes("Look up the agent's real number")));
  // No PDF read (typed in by hand): no file check at all.
  assert.ok(!texts(base).some((t) => t.includes("PDF was made") || t.includes("made with")));
});

import { friendlyMadeWith } from "../lib/coiParse.js";

test("short labels for common makers", () => {
  assert.equal(
    classifyPdfSource({ producer: "Skia/PDF m158", creator: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36" }).madeWith,
    "Chrome (print to PDF)"
  );
  assert.equal(friendlyMadeWith(["Microsoft: Print To PDF"]), "Microsoft Print to PDF");
  assert.equal(friendlyMadeWith(["macOS Version 15.1 (Build 24B83) Quartz PDFContext"]), "Mac (print to PDF)");
  assert.equal(friendlyMadeWith(["iText 7.2", "iText 7.2"]), "iText 7.2");
});
