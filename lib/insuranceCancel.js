// Pending insurance cancellations from FMCSA's public data.
//
// When an insurer cancels a for-hire carrier's policy it files a cancellation
// with FMCSA (BMC-35 for liability), and the cancellation only takes effect
// 30 days later (49 CFR 387.313(d)). FMCSA publishes those filings, with the
// future "cancel effective date", in its Motus insurance datasets on
// data.transportation.gov (updated daily):
//
//   Motus InsHist - All With History (3uet-3z4i): policies being cancelled or
//     replaced, with cancl_effective_date and filing_status_reason
//   Motus Insur - All With History (c5y8-a4uz): active or pending policies
//
// A policy with a cancel date that hasn't arrived yet is a PENDING
// cancellation. It only matters if nothing replaces it: carriers switch
// insurers all the time (filing_status_reason "TERM/REPL") and insurers re-file
// renewed or reinstated policies, so we only flag a pending cancellation when
// no other active filing of the same type starts on or before the cancel date.
//
// Cargo filings only exist for carriers FMCSA requires them from (household
// goods), so most cargo cancellations won't show up here. Liability ones do.

const BASE = "https://data.transportation.gov/resource";
const HISTORY_ID = "3uet-3z4i";
const ACTIVE_ID = "c5y8-a4uz";

// FMCSA ins_type_code: 1 = BI&PD (liability), 2 = cargo. Surety and trust
// funds are for brokers, not carriers, so they're ignored here.
const TYPES = { "1": "liability (BI&PD)", "2": "cargo" };
const CANCEL_REASONS = new Set(["CANCEL", "TERM/REPL"]);

// "20270115" -> "2027-01-15"; anything else -> null.
export function isoDate(yyyymmdd) {
  const s = String(yyyymmdd || "").trim();
  return /^\d{8}$/.test(s) ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}` : null;
}

function ymd(date) {
  return date.toISOString().slice(0, 10).replace(/-/g, "");
}

function typeCode(row) {
  const code = String(row.ins_type_code || "").trim();
  if (TYPES[code]) return code;
  const desc = String(row.ins_type_desc || "").toUpperCase();
  if (desc.includes("BIPD")) return "1";
  if (desc.includes("CARGO")) return "2";
  return null;
}

// The same filing = same policy number, insurer AND effective date. Insurers
// often re-file the same policy number with a new effective date when they
// renew or reinstate it, and that new filing does replace the old one.
const norm = (v) => String(v || "").trim().toUpperCase();
const sameFiling = (a, b) =>
  norm(a.policy_no) === norm(b.policy_no) &&
  norm(a.insurance_company_name) === norm(b.insurance_company_name) &&
  norm(a.effective_date) === norm(b.effective_date);

// Pure: which liability/cargo policies are set to cancel on or after today
// with nothing lined up to replace them. Returns
// [{ type, typeLabel, insurer, cancelDate: "YYYY-MM-DD", reason }], soonest first.
export function pendingCancellations({ history = [], active = [], today = new Date() }) {
  const todayYmd = ymd(today);
  const out = [];
  for (const h of history) {
    const code = typeCode(h);
    const cancel = String(h.cancl_effective_date || "").trim();
    const reason = String(h.filing_status_reason || "").trim().toUpperCase();
    if (!code || !/^\d{8}$/.test(cancel) || cancel < todayYmd) continue;
    if (!CANCEL_REASONS.has(reason)) continue; // name changes and transfers keep coverage going

    // Covered anyway if another filing of the same type (a new insurer, or the
    // same policy renewed/reinstated) is on file and starts by the cancel date.
    const replaced = active.some((a) =>
      typeCode(a) === code &&
      !sameFiling(a, h) &&
      /^\d{8}$/.test(String(a.effective_date || "").trim()) &&
      String(a.effective_date).trim() <= cancel
    );
    if (replaced) continue;

    const item = {
      type: code === "1" ? "liability" : "cargo",
      typeLabel: TYPES[code],
      insurer: String(h.insurance_company_name || "").trim() || "their insurer",
      cancelDate: isoDate(cancel),
      reason,
    };
    if (!out.some((o) => o.type === item.type && o.cancelDate === item.cancelDate && o.insurer === item.insurer)) out.push(item);
  }
  return out.sort((a, b) => a.cancelDate.localeCompare(b.cancelDate));
}

async function soda(datasetId, dot, { timeoutMs, env }) {
  const where = `usdot_number='${dot}'`;
  const url = `${BASE}/${datasetId}.json?$where=${encodeURIComponent(where)}&$limit=200`;
  const headers = { Accept: "application/json" };
  if (env.DOT_DATA_APP_TOKEN) headers["X-App-Token"] = env.DOT_DATA_APP_TOKEN;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers, signal: ctrl.signal, cache: "no-store" });
    if (!res.ok) throw new Error(`FMCSA insurance data ${datasetId}: HTTP ${res.status}`);
    const rows = await res.json();
    if (!Array.isArray(rows)) throw new Error(`FMCSA insurance data ${datasetId}: unexpected answer`);
    return rows;
  } finally {
    clearTimeout(timer);
  }
}

// Fetch FMCSA's insurance filings for one DOT and return pending
// cancellations. Throws if FMCSA's data portal doesn't answer, so callers can
// decide what to do (the daily cron retries tomorrow; the proof check notes it).
export async function checkPendingCancellations(dotNumber, { today = new Date(), timeoutMs = 10_000, env = process.env } = {}) {
  const dot = String(dotNumber || "").replace(/\D/g, "");
  if (!dot) return [];
  const [history, active] = await Promise.all([
    soda(HISTORY_ID, dot, { timeoutMs, env }),
    soda(ACTIVE_ID, dot, { timeoutMs, env }),
  ]);
  return pendingCancellations({ history, active, today });
}

// One plain-English line per pending cancellation.
export function cancellationText(c) {
  if (c.reason === "TERM/REPL") {
    return `FMCSA shows the carrier's ${c.typeLabel} policy with ${c.insurer} ending ${c.cancelDate}, and no new policy on file yet`;
  }
  return `${c.insurer} filed a cancellation of the carrier's ${c.typeLabel} insurance with FMCSA, effective ${c.cancelDate}`;
}
