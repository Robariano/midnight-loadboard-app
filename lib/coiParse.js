// Reads the text of a certificate of insurance (usually an ACORD 25) and pulls
// out what a dispatcher checks before booking: dates, auto liability and cargo
// limits, VINs and the agent's phone. Pure functions, no network: the COI page
// runs these in the browser so the PDF never leaves Rob's device.
//
// PDF text comes out of the ACORD table in a jumbled order, so every value here
// is a best guess. The page shows each guess in an editable box for Rob to
// check against the PDF; the checks run on what's in the boxes.

const DAY = 24 * 60 * 60 * 1000;

const SUFFIXES = /\b(llc|inc|incorporated|ltd|co|corp|corporation|company|lp|llp|pllc|trucking|transport|transportation|logistics|express|services|service)\b/g;

export function normalizeName(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\bl l c\b/g, "llc")
    .replace(/\bl l p\b/g, "llp")
    .trim();
}

// Core words of a company name, minus LLC/Inc/Trucking and the like, so
// "Say When Trucking LLC" and "SAY WHEN TRUCKING, L.L.C." compare equal.
function coreWords(s) {
  return normalizeName(s).replace(SUFFIXES, " ").replace(/\s+/g, " ").trim().split(" ").filter((w) => w.length > 1);
}

// "match": same company name. "close": same core words (check the spelling
// and LLC/Inc on the PDF). "mismatch": a different name.
export function compareNames(coiName, fmcsaNames) {
  const a = normalizeName(coiName);
  if (!a) return { result: "missing" };
  let best = "mismatch";
  for (const n of fmcsaNames.filter(Boolean)) {
    const b = normalizeName(n);
    if (!b) continue;
    if (a === b) return { result: "match", against: n };
    const ca = coreWords(a).join(" ");
    const cb = coreWords(b).join(" ");
    if (ca && ca === cb) best = "close";
  }
  return { result: best };
}

// The name printed after INSURED on an ACORD 25, up to its street address.
export function findInsuredName(text) {
  const t = String(text || "");
  // Skip "ADDITIONAL INSURED, the policy..." and "the INSURED NAMED ABOVE".
  const re = /\bINSURED\b/g;
  let m;
  while ((m = re.exec(t))) {
    const before = t.slice(Math.max(0, m.index - 14), m.index);
    const after = t.slice(m.index + 7, m.index + 140);
    if (/(ADDITIONAL|ADDL|THE|AN)\s*$/i.test(before) || /^\s*(,|\(|NAMED|PROVISIONS)/i.test(after)) continue;
    const line = after.replace(/^[\s:]+/, "").split("\n")[0];
    const name = line.split(/\s(?=\d|P\.?\s?O\.?\s?BOX\b)/i)[0].replace(/[,\s]+$/, "").trim();
    if (name.length >= 3 && /[A-Za-z]{2}/.test(name) && !/^INSURER/i.test(name)) return name;
  }
  return "";
}

// Find the FMCSA legal name or DBA inside the COI text, to prefill the box.
export function findNameInText(text, fmcsaNames) {
  const t = normalizeName(text);
  for (const n of fmcsaNames.filter(Boolean)) {
    const core = coreWords(n).join(" ");
    if (core && t.includes(core)) return n;
  }
  return "";
}

function toDate(m, d, y) {
  let year = Number(y);
  if (year < 100) year += 2000;
  const dt = new Date(Date.UTC(year, Number(m) - 1, Number(d)));
  return Number.isNaN(dt.getTime()) ? null : dt;
}

export function isoDate(dt) {
  return dt ? dt.toISOString().slice(0, 10) : "";
}

export function findDates(text) {
  const re = /\b(0?[1-9]|1[0-2])\/(0?[1-9]|[12]\d|3[01])\/(\d{4}|\d{2})\b/g;
  const out = [];
  let m;
  while ((m = re.exec(text))) {
    const dt = toDate(m[1], m[2], m[3]);
    if (dt) out.push(dt);
  }
  return out;
}

// Policies are listed as "effective  expiration" pairs, usually a year apart.
// The first lone date on an ACORD 25 is the date the certificate was issued.
export function findPolicyTerms(text) {
  const dates = findDates(text);
  const terms = [];
  let issued = null;
  for (let i = 0; i < dates.length; i++) {
    const a = dates[i];
    const b = dates[i + 1];
    const gap = b ? (b - a) / DAY : 0;
    if (b && gap >= 150 && gap <= 400) {
      terms.push({ start: a, end: b });
      i++;
    } else if (!issued && terms.length === 0) {
      issued = a;
    }
  }
  return { issued, terms };
}

function money(s) {
  const n = Number(String(s).replace(/[$,\s]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

const AMOUNT = /\$?\s?(\d{1,3}(?:,\d{3})+|\d{5,})/;

function amountAfter(text, label, window = 250) {
  const re = new RegExp(label.source + "[\\s\\S]{0," + window + "}?" + AMOUNT.source, "i");
  const m = text.match(re);
  return m ? money(m[m.length - 1]) : null;
}

export function findAutoLimit(text) {
  return (
    amountAfter(text, /COMBINED\s+SINGLE\s+LIMIT/, 120) ||
    amountAfter(text, /AUTOMOBILE\s+LIABILITY/, 400) ||
    amountAfter(text, /AUTO\s+LIAB/, 300)
  );
}

export function findCargoLimit(text) {
  return amountAfter(text, /(MOTOR\s+TRUCK\s+CARGO|TRUCK\s+CARGO|CARGO)/, 250);
}

// VINs are 17 characters with no I, O or Q, and always contain a digit.
export function findVins(text) {
  const found = String(text || "").toUpperCase().match(/\b[A-HJ-NPR-Z0-9]{17}\b/g) || [];
  return [...new Set(found.filter((v) => /\d/.test(v) && /[A-Z]/.test(v)))];
}

export function findPhones(text) {
  const found = String(text || "").match(/\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g) || [];
  return [...new Set(found.map((p) => p.replace(/\D/g, "")).filter((p) => p.length === 10))].map(
    (p) => `(${p.slice(0, 3)}) ${p.slice(3, 6)}-${p.slice(6)}`
  );
}

// The agent (PRODUCER) block comes first on an ACORD 25, so its phone is
// usually the first one in the text.
// When the text is rebuilt by position, the agent and insurer boxes can share
// a line, so a number after a "PHONE" label wins over the first number seen.
export function findAgentPhone(text) {
  const t = String(text || "");
  const at = t.search(/PRODUCER|\bAGENT\b/i);
  const block = at >= 0 ? t.slice(at, at + 600) : t;
  const labeled = block.match(/PHONE[^0-9\n]{0,25}(\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4})/i);
  if (labeled) {
    const p = findPhones(labeled[1])[0];
    if (p) return p;
  }
  return findPhones(block)[0] || findPhones(t)[0] || "";
}

// ---- Turning PDF text pieces into lines ----
// Some PDFs (Canva, Word, scanned-and-OCR'd files) store text pieces in any
// order, so joining them as stored scrambles the table. Rebuild the page by
// position instead: group pieces into lines by height on the page, top to
// bottom, then left to right. Rotated pieces (diagonal "SAMPLE"/"VOID"
// watermarks) are dropped so they can't land in the middle of a row.
// Each item is { str, transform: [a, b, c, d, x, y] } as pdf.js gives it.
export function itemsToText(items) {
  const pieces = [];
  for (const it of items || []) {
    const str = String(it?.str ?? "");
    const tr = it?.transform;
    if (!str.trim() || !Array.isArray(tr) || tr.length < 6) continue;
    const [a, b] = tr;
    if (Math.abs(b) > 0.01 * Math.max(1, Math.abs(a))) continue; // rotated
    const size = Math.abs(tr[3]) || Math.abs(a) || 10;
    pieces.push({ str, x: tr[4], y: tr[5], size });
  }
  pieces.sort((p, q) => q.y - p.y || p.x - q.x);
  const lines = [];
  for (const p of pieces) {
    const line = lines[lines.length - 1];
    if (line && Math.abs(line.y - p.y) <= Math.max(2, Math.min(line.size, p.size) * 0.4)) line.items.push(p);
    else lines.push({ y: p.y, size: p.size, items: [p] });
  }
  return lines
    .map((l) => l.items.sort((p, q) => p.x - q.x).map((p) => p.str.trim()).join("   "))
    .join("\n");
}

// "DATE ISSUED: 12/26/2026" or ACORD's "DATE (MM/DD/YYYY) 12/26/2026".
export function findIssuedDate(text) {
  const m = String(text || "").match(/DATE\s*(?:ISSUED|\(MM\/DD\/YYYY\))\s*:?\s*(0?[1-9]|1[0-2])\/(0?[1-9]|[12]\d|3[01])\/(\d{4}|\d{2})\b/i);
  return m ? toDate(m[1], m[2], m[3]) : null;
}

export function parseCoiText(text, fmcsaNames = []) {
  const { issued, terms } = findPolicyTerms(text);
  const ends = terms.map((t) => t.end).sort((a, b) => a - b);
  const starts = terms.map((t) => t.start).sort((a, b) => b - a);
  return {
    readable: String(text || "").replace(/\s/g, "").length >= 80,
    text: String(text || ""),
    insuredName: findInsuredName(text) || findNameInText(text, fmcsaNames),
    issued: isoDate(findIssuedDate(text) || issued),
    terms: terms.map((t) => ({ start: isoDate(t.start), end: isoDate(t.end) })),
    earliestEnd: isoDate(ends[0]),
    latestStart: isoDate(starts[0]),
    autoLimit: findAutoLimit(text),
    cargoLimit: findCargoLimit(text),
    vins: findVins(text),
    agentPhone: findAgentPhone(text),
  };
}

// ---- Where the PDF came from ----
// Every PDF carries hidden "made with" fields (Producer, Creator, and the XMP
// CreatorTool). Insurance agency software and normal print-to-PDF leave
// ordinary values; a certificate built in a design app is a red flag. These
// fields can be blank or faked, so this is a warning sign, never proof.

const DESIGN_APPS = [
  ["canva", "Canva"], ["photoshop", "Photoshop"], ["illustrator", "Illustrator"], ["indesign", "InDesign"],
  ["adobe express", "Adobe Express"], ["gimp", "GIMP"], ["affinity", "Affinity"], ["figma", "Figma"],
  ["pixelmator", "Pixelmator"], ["inkscape", "Inkscape"], ["coreldraw", "CorelDRAW"], ["picsart", "Picsart"],
  ["paint.net", "Paint.NET"], ["photopea", "Photopea"], ["fotor", "Fotor"], ["microsoft paint", "Paint"],
];
const PDF_EDITORS = [
  ["pdfescape", "PDFescape"], ["sejda", "Sejda"], ["ilovepdf", "iLovePDF"], ["smallpdf", "Smallpdf"],
  ["pdffiller", "pdfFiller"], ["dochub", "DocHub"], ["pdf candy", "PDF Candy"], ["pdfelement", "PDFelement"],
  ["foxit phantompdf", "Foxit PhantomPDF"], ["foxit pdf editor", "Foxit PDF Editor"], ["nitro", "Nitro"],
  ["sodapdf", "Soda PDF"], ["soda pdf", "Soda PDF"], ["lightpdf", "LightPDF"], ["pdf24", "PDF24"],
];
const AGENCY_SOFTWARE = [
  ["applied epic", "Applied Epic"], ["applied systems", "Applied Systems"], ["ams360", "AMS360"],
  ["vertafore", "Vertafore"], ["hawksoft", "HawkSoft"], ["ezlynx", "EZLynx"], ["nowcerts", "NowCerts"],
  ["qq catalyst", "QQCatalyst"], ["sagitta", "Sagitta"], ["certificial", "Certificial"], ["zywave", "Zywave"],
  ["ebix", "Ebix"], ["acord", "ACORD"], ["ivans", "IVANS"], ["jenesis", "Jenesis"], ["agencyzoom", "AgencyZoom"],
  ["better agency", "Better Agency"], ["xdimension", "XDimension"], ["partner xe", "Partner XE"],
];

const findApp = (hay, list) => (list.find(([k]) => hay.includes(k)) || [])[1] || null;

// Parses PDF dates like "D:20261201093000-07'00'" into a Date, or null.
export function pdfDate(v) {
  if (v instanceof Date) return isNaN(v) ? null : v;
  const m = String(v || "").match(/(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?/);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], (+(m[2] || 1)) - 1, +(m[3] || 1), +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)));
  return isNaN(d) ? null : d;
}

// Short, readable name for what made the PDF, e.g. "Chrome (print to PDF)"
// instead of "Skia/PDF m158 / Mozilla/5.0 (X11; Linux x86_64) ...".
export function friendlyMadeWith(fields) {
  const hay = fields.join(" | ").toLowerCase();
  if (/skia\/pdf|headlesschrome|chrome\/\d/.test(hay)) return "Chrome (print to PDF)";
  if (hay.includes("microsoft: print to pdf") || hay.includes("microsoft print to pdf")) return "Microsoft Print to PDF";
  if (hay.includes("quartz pdfcontext") || hay.includes("macos") || hay.includes("mac os x")) return "Mac (print to PDF)";
  if (hay.includes("microsoft® word") || hay.includes("microsoft word")) return "Microsoft Word";
  if (hay.includes("libreoffice") || hay.includes("openoffice")) return "LibreOffice";
  if (hay.includes("google docs")) return "Google Docs";
  const cleaned = fields
    .map((x) => String(x).replace(/mozilla\/\d[^|]*/gi, "").trim())
    .filter(Boolean);
  return [...new Set(cleaned)].join(" / ").slice(0, 80);
}

// meta: { producer, creator, creatorTool, created, modified } from pdf.js getMetadata().
export function classifyPdfSource(meta = {}) {
  const fields = [meta.producer, meta.creator, meta.creatorTool].filter((x) => x && String(x).trim());
  const hay = fields.join(" | ").toLowerCase();
  const madeWith = fields.length ? friendlyMadeWith(fields) : "";
  const created = pdfDate(meta.created);
  const modified = pdfDate(meta.modified);
  const editedLater = Boolean(created && modified && modified - created > 24 * 60 * 60 * 1000);
  if (!fields.length) return { kind: "unknown", madeWith: "", editedLater };
  const design = findApp(hay, DESIGN_APPS);
  if (design) return { kind: "design", app: design, madeWith, editedLater };
  const editor = findApp(hay, PDF_EDITORS);
  if (editor) return { kind: "editor", app: editor, madeWith, editedLater };
  const agency = findApp(hay, AGENCY_SOFTWARE);
  if (agency) return { kind: "agency", app: agency, madeWith, editedLater };
  return { kind: "other", madeWith, editedLater };
}

// "(970) 903-9226" and "970.903.9226" compare equal; a leading 1 is ignored.
export function samePhone(a, b) {
  const d = (x) => String(x || "").replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  const da = d(a), db = d(b);
  return da.length === 10 && db.length === 10 ? da === db : null;
}

// The checks, run on the values in the boxes (which Rob may have corrected).
// Each returns { level: "ok" | "warn" | "bad", text }.
export function runChecks(f) {
  const out = [];
  const today = new Date(new Date().toISOString().slice(0, 10));

  if (f.fmcsaNames?.length) {
    const c = compareNames(f.insuredName, f.fmcsaNames);
    if (c.result === "match") out.push({ level: "ok", text: "Name matches the carrier's FMCSA name." });
    else if (c.result === "close") out.push({ level: "warn", text: "Name is close to the FMCSA name but not exact. Check the spelling and LLC/Inc on the PDF." });
    else if (c.result === "missing") out.push({ level: "warn", text: "Type the insured name from the COI to compare it with FMCSA." });
    else out.push({ level: "bad", text: `Name on the COI doesn't match FMCSA (${f.fmcsaNames.filter(Boolean).join(" / ")}). Could be the wrong company or a fake COI. Don't book until the agent explains.` });
  } else {
    out.push({ level: "warn", text: "Look up the carrier's DOT or MC so the name can be compared with FMCSA." });
  }

  if (f.latestStart) {
    const start = new Date(f.latestStart);
    const pickup = f.pickupDate ? new Date(f.pickupDate) : today;
    if (start > pickup) out.push({ level: "bad", text: `A policy doesn't start until ${f.latestStart}, after pickup.` });
  }

  if (f.earliestEnd) {
    const end = new Date(f.earliestEnd);
    const delivery = f.deliveryDate ? new Date(f.deliveryDate) : null;
    const days = Math.round((end - today) / DAY);
    if (end < today) out.push({ level: "bad", text: `Policy expired ${f.earliestEnd}. Don't book.` });
    else if (delivery && end < delivery) out.push({ level: "bad", text: `Policy expires ${f.earliestEnd}, before delivery (${f.deliveryDate}). Ask the agent if it's been renewed.` });
    else if (days <= 30) out.push({ level: "warn", text: `Policy expires ${f.earliestEnd} (in ${days} days). Fine for this load, but ask about renewal.` });
    else out.push({ level: "ok", text: `Policy runs through ${f.earliestEnd}${delivery ? ", past delivery" : ""}.` });
  } else {
    out.push({ level: "warn", text: "No expiration date found. Type it in from the PDF." });
  }

  if (f.issued) {
    const age = Math.round((today - new Date(f.issued)) / DAY);
    if (age > 30) out.push({ level: "warn", text: `This COI was issued ${f.issued} (${age} days ago). Ask the agent for a fresh one.` });
  }

  const auto = money(f.autoLimit);
  const needAuto = money(f.autoNeeded);
  if (!auto) out.push({ level: "bad", text: "No auto liability amount found. Brokers require it." });
  else if (needAuto && auto < needAuto) out.push({ level: "bad", text: `Auto liability is $${auto.toLocaleString("en-US")}, below the $${needAuto.toLocaleString("en-US")} needed.` });
  else out.push({ level: "ok", text: `Auto liability $${auto.toLocaleString("en-US")}.` });

  const cargo = money(f.cargoLimit);
  const needCargo = money(f.cargoNeeded);
  if (!cargo) out.push({ level: "bad", text: "No cargo coverage found. Most brokers require it. Ask the agent." });
  else if (needCargo && cargo < needCargo) out.push({ level: "bad", text: `Cargo is $${cargo.toLocaleString("en-US")}, below the $${needCargo.toLocaleString("en-US")} needed.` });
  else out.push({ level: "ok", text: `Cargo $${cargo.toLocaleString("en-US")}.` });

  // Every truck Rob dispatches for this carrier, comma or line separated.
  const wanted = [...new Set(String(f.truckVin || "").toUpperCase().split(/[\s,;]+/).map((v) => v.replace(/[^A-Z0-9]/g, "")).filter(Boolean))];
  const vins = f.vins || [];
  if (wanted.length) {
    const missing = wanted.filter((v) => !vins.includes(v));
    const label = (v) => `…${v.slice(-6)}`;
    if (!missing.length) out.push({ level: "ok", text: wanted.length === 1 ? "The truck's VIN is on the COI." : `All ${wanted.length} trucks' VINs are on the COI.` });
    else if (vins.length) out.push({ level: "bad", text: `Not on the COI: ${missing.map(label).join(", ")}. Don't dispatch ${missing.length === 1 ? "that truck" : "those trucks"} until the agent adds ${missing.length === 1 ? "it" : "them"}.` });
    else out.push({ level: "warn", text: `The COI lists no VINs, so it can't show whether ${wanted.length === 1 ? "this truck is" : `all ${wanted.length} trucks are`} covered. Ask the agent about each one.` });
  } else if (vins.length) {
    out.push({ level: "warn", text: `COI lists ${vins.length === 1 ? "a VIN" : `${vins.length} VINs`}. Type every truck you dispatch for them to check each is on there.` });
  } else {
    out.push({ level: "warn", text: "No VIN on the COI. Ask the agent if every truck you dispatch for them is on the policy." });
  }

  // Drivers are on the policy's driver list, which a COI almost never shows.
  const drivers = String(f.drivers || "").split(/[\n,;]+/).map((d) => d.trim()).filter(Boolean);
  if (drivers.length) {
    const t = normalizeName(f.text || "");
    const shown = drivers.filter((d) => t && t.includes(normalizeName(d)));
    const ask = drivers.filter((d) => !shown.includes(d));
    if (shown.length) out.push({ level: "ok", text: `Named on the COI: ${shown.join(", ")}.` });
    if (ask.length) out.push({ level: "warn", text: `COIs usually don't list drivers. Ask the agent if ${ask.join(", ")} ${ask.length === 1 ? "is a listed driver" : "are listed drivers"} before ${ask.length === 1 ? "they drive" : "they drive"}.` });
  } else {
    out.push({ level: "warn", text: "Who's driving? Add every driver's name. Each one needs to be on the policy's driver list." });
  }

  if (f.source === "driver") out.push({ level: "bad", text: "This came from the driver, not the agent. Confirm with the agent before booking: COIs can be edited." });
  else if (f.source === "unsure") out.push({ level: "warn", text: "Not sure where this came from? Ask the agent to email you a fresh one." });
  else if (f.source === "agent") out.push({ level: "ok", text: "Came straight from the agent's email." });

  // How the PDF file was made (only when a PDF was read).
  if (f.pdfSource) {
    const ps = f.pdfSource;
    if (ps.kind === "design") out.push({ level: "bad", text: `Red flag: this PDF was made with ${ps.app}, a design app. Insurance agents use insurance software. Call the agent at a number you look up yourself before booking.` });
    else if (ps.kind === "editor") out.push({ level: "warn", text: `This PDF went through ${ps.app}, a PDF editor. It may have been changed. Confirm the details with the agent.` });
    else if (ps.kind === "agency") out.push({ level: "ok", text: `Made with ${ps.app}, insurance agency software.` });
    else if (ps.kind === "other") out.push({ level: "ok", text: `Made with ${ps.madeWith}. No design app or PDF editor found.` });
    else out.push({ level: "warn", text: "The PDF's \"made with\" info is blank, so where it came from can't be checked. Confirm with the agent." });
    if (ps.editedLater && ps.kind !== "design") out.push({ level: "warn", text: "The PDF was changed more than a day after it was made. Ask the agent for a fresh copy." });
  }

  // Agent phone on the COI vs. the agent's real number, looked up independently.
  if (f.realAgentPhone) {
    const same = samePhone(f.agentPhone, f.realAgentPhone);
    if (same === true) out.push({ level: "ok", text: "The agent phone on the COI matches the number you looked up." });
    else if (same === false) out.push({ level: "bad", text: `The agent phone on the COI (${f.agentPhone}) doesn't match the agent's real number (${f.realAgentPhone}). A fake COI can send you to a fake agent. Call the real number.` });
    else out.push({ level: "warn", text: "Type both phone numbers in full (10 digits) to compare them." });
  } else if (f.agentPhone) {
    out.push({ level: "warn", text: "Look up the agent's real number (insurer's website or an agency directory) and type it in to compare with the COI." });
  }

  out.push({ level: "warn", text: "A COI doesn't show distance, state or freight limits. On a first load or a long trip, ask the agent." });
  return out;
}
