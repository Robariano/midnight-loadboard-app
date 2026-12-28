// New-carrier prospect list from FMCSA's public Company Census File
// (data.transportation.gov dataset az4n-8mr2, updated daily).
//
// Brand-new for-hire carriers are the people most likely to need a
// dispatcher: brokers turn them down as "too new," and they don't know which
// ones will set them up. This pulls active interstate carriers with an MC
// number in the states Rob works, newest first by the date FMCSA added them, and keeps the
// small ones (1 to a few trucks) added in the last N days.
//
// Nothing is sent to anyone from here. The page shows phone and email so Rob
// can call or write himself; cold texts and bulk email have legal rules
// (TCPA, CAN-SPAM) that a person needs to follow.

export const CENSUS_ID = "az4n-8mr2";
const BASE = "https://data.transportation.gov/resource";

export const DEFAULT_STATES = ["CO", "NM", "AZ", "UT", "TX"];
const STATE_RE = /^[A-Z]{2}$/;

const FIELDS = [
  "dot_number", "legal_name", "dba_name", "add_date", "phy_city", "phy_state",
  "phone", "cell_phone", "email_address", "power_units", "truck_units",
  "docket1prefix", "docket1", "company_officer_1", "status_code", "carrier_operation",
];

// "20261115", "2026-11-15", "2026-11-15T00:00:00.000", "11/15/2026",
// "15-NOV-26" or "15-NOV-2026" -> "2026-11-15"; anything else -> null.
const MONTHS = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 };
const pad = (n) => String(n).padStart(2, "0");
export function parseAddDate(raw) {
  const s = String(raw || "").trim().toUpperCase();
  let m;
  if ((m = s.match(/^(\d{4})(\d{2})(\d{2})$/))) return `${m[1]}-${m[2]}-${m[3]}`;
  if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) return `${m[1]}-${m[2]}-${m[3]}`;
  if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) return `${m[3]}-${pad(m[1])}-${pad(m[2])}`;
  if ((m = s.match(/^(\d{1,2})-([A-Z]{3})-(\d{2}|\d{4})$/)) && MONTHS[m[2]]) {
    const y = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${y}-${pad(MONTHS[m[2]])}-${pad(m[1])}`;
  }
  return null;
}

export function cleanStates(list) {
  const out = (Array.isArray(list) ? list : String(list || "").split(","))
    .map((s) => String(s).trim().toUpperCase())
    .filter((s) => STATE_RE.test(s));
  return out.length ? [...new Set(out)].slice(0, 10) : DEFAULT_STATES;
}

// The census has millions of rows. USDOT numbers are NOT handed out in order
// (carriers added the same day in Dec 2026 ranged from about 6 million to 9
// million), so sorting or filtering by dot_number makes FMCSA's site do a huge
// scan and answer HTTP 429/503. add_date is stored as "YYYYMMDD" text, so a
// plain text comparison finds recent carriers quickly. Asking FMCSA to sort
// (even on add_date) still answers 503, so we ask unsorted and shapeRows()
// sorts newest first here. 1,000 rows covers a few months for five states.
export function minAddDateFor(days, today = new Date()) {
  const d = new Date(today.getTime() - Math.max(1, Math.round(days || 60)) * 86400000);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`;
}

export function buildQuery({ states = DEFAULT_STATES, limit = 1000, minAddDate = "" } = {}) {
  const st = cleanStates(states).map((s) => `'${s}'`).join(",");
  const since = /^\d{8}$/.test(String(minAddDate)) ? ` AND add_date >= '${minAddDate}'` : "";
  const where = `phy_state in(${st}) AND status_code='A' AND carrier_operation='A' AND docket1prefix='MC'${since}`;
  return `$select=${FIELDS.join(",")}&$where=${encodeURIComponent(where)}&$limit=${limit}`;
}

const titleCase = (t) => String(t || "").trim().toLowerCase().replace(/\b([a-z])/g, (c) => c.toUpperCase())
  .replace(/\b(Llc|Inc|Ltd|Lp|Llp)\b/g, (c) => c.toUpperCase());
const digits = (v) => String(v || "").replace(/\D/g, "");
function phoneText(v) {
  const d = digits(v).replace(/^1(?=\d{10}$)/, "");
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : null;
}

// Pure: keep small carriers added within `days` of `today`, newest first.
export function shapeRows(rows, { days = 60, maxTrucks = 3, today = new Date() } = {}) {
  const cutoff = new Date(today.getTime() - days * 86400000).toISOString().slice(0, 10);
  const out = [];
  for (const r of Array.isArray(rows) ? rows : []) {
    const added = parseAddDate(r.add_date);
    if (!added || added < cutoff) continue;
    const trucks = Number.parseInt(r.power_units, 10);
    if (Number.isFinite(trucks) && trucks > maxTrucks) continue;
    out.push({
      dot: digits(r.dot_number),
      mc: digits(r.docket1),
      name: titleCase(r.dba_name || r.legal_name),
      legalName: titleCase(r.legal_name),
      officer: titleCase(r.company_officer_1),
      city: titleCase(r.phy_city),
      state: String(r.phy_state || "").trim().toUpperCase(),
      added,
      trucks: Number.isFinite(trucks) ? trucks : null,
      phone: phoneText(r.cell_phone) || phoneText(r.phone),
      email: String(r.email_address || "").trim().toLowerCase() || null,
    });
  }
  return out.sort((a, b) => (b.added.localeCompare(a.added)) || (Number(b.dot) - Number(a.dot)));
}

export async function fetchNewCarriers({ states, days, maxTrucks, env = process.env, timeoutMs = 20_000, today } = {}) {
  const url = `${BASE}/${CENSUS_ID}.json?${buildQuery({ states, minAddDate: minAddDateFor(days || 60, today || new Date()) })}`;
  const headers = { Accept: "application/json" };
  if (env.DOT_DATA_APP_TOKEN) headers["X-App-Token"] = env.DOT_DATA_APP_TOKEN;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers, signal: ctrl.signal, cache: "no-store" });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      const code = (body.match(/"errorCode"\s*:\s*"([^"]+)"/) || [])[1] || "";
      throw new Error(`HTTP ${res.status}${code ? ` ${code}` : ""}${env.DOT_DATA_APP_TOKEN ? "" : ", no app token"}`);
    }
    const rows = await res.json();
    if (!Array.isArray(rows)) throw new Error("FMCSA census: unexpected answer");
    return shapeRows(rows, { days, maxTrucks, today });
  } finally {
    clearTimeout(timer);
  }
}
