// Lane Rate Log math. Pure functions, no database: easy to test.
// A "lane" is origin state -> destination state (e.g. CO -> TX). City-level
// lanes are too thin to average until there are many months of entries.

export const EQUIPMENT = {
  cargo_van: "Cargo van",
  sprinter: "Sprinter / high-roof van",
  box_truck: "Box truck",
  ltl_share: "LTL share (not a full van rate)",
  other: "Other",
};
export const STATUSES = { seen: "Seen", quoted: "Quoted", booked: "Booked" };

// Equipment that counts toward Rob's van averages.
export const VAN_EQUIPMENT = ["cargo_van", "sprinter"];

const STATE_RE = /^[A-Z]{2}$/;

function cleanText(v, max = 80) {
  if (v === undefined || v === null) return "";
  return String(v).trim().replace(/\s+/g, " ").slice(0, max);
}

// Validate and normalize one entry from the admin form. Returns
// { ok: true, row } or { ok: false, error } with a plain-English error.
export function normalizeEntry(input = {}) {
  const origin_city = cleanText(input.origin_city);
  const dest_city = cleanText(input.dest_city);
  const origin_state = cleanText(input.origin_state, 10).toUpperCase();
  const dest_state = cleanText(input.dest_state, 10).toUpperCase();
  const miles = Math.round(Number(input.miles));
  const pay_usd = Math.round(Number(input.pay_usd) * 100) / 100;
  const equipment = input.equipment || "cargo_van";
  const status = input.status || "seen";

  if (!origin_city || !dest_city) return { ok: false, error: "Pickup and delivery city are required." };
  if (!STATE_RE.test(origin_state) || !STATE_RE.test(dest_state))
    return { ok: false, error: "Use 2-letter states, like CO or TX." };
  if (!Number.isFinite(miles) || miles <= 0) return { ok: false, error: "Miles must be more than 0." };
  if (!Number.isFinite(pay_usd) || pay_usd < 0) return { ok: false, error: "Pay must be a dollar amount." };
  if (!EQUIPMENT[equipment]) return { ok: false, error: "Pick an equipment type." };
  if (!STATUSES[status]) return { ok: false, error: "Pick seen, quoted or booked." };

  const isDate = (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);
  const weight = input.weight_lbs === "" || input.weight_lbs == null ? null : Math.round(Number(input.weight_lbs));

  return {
    ok: true,
    row: {
      seen_date: isDate(input.seen_date) ? input.seen_date : undefined,
      pickup_date: isDate(input.pickup_date) ? input.pickup_date : null,
      origin_city, origin_state, dest_city, dest_state,
      miles, pay_usd,
      weight_lbs: Number.isFinite(weight) && weight > 0 ? weight : null,
      equipment, status,
      source: cleanText(input.source, 60) || null,
      notes: cleanText(input.notes, 300) || null,
    },
  };
}

export function ratePerMile(row) {
  const m = Number(row.miles);
  return m > 0 ? Number(row.pay_usd) / m : null;
}

function median(sorted) {
  const n = sorted.length;
  if (!n) return null;
  return n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
}

// Group rows into state-to-state lanes and summarize each one.
// Averages are pay-weighted by miles (total pay / total miles), which is
// what a dispatcher means by "this lane pays $X a mile".
export function summarizeLanes(rows, { equipment = VAN_EQUIPMENT } = {}) {
  const lanes = new Map();
  for (const r of rows) {
    if (equipment && !equipment.includes(r.equipment)) continue;
    const rpm = ratePerMile(r);
    if (rpm === null) continue;
    const key = `${r.origin_state}-${r.dest_state}`;
    if (!lanes.has(key)) lanes.set(key, { lane: key, origin_state: r.origin_state, dest_state: r.dest_state, rows: [] });
    lanes.get(key).rows.push({ ...r, rpm });
  }
  return [...lanes.values()]
    .map((l) => {
      const rpms = l.rows.map((r) => r.rpm).sort((a, b) => a - b);
      const totalPay = l.rows.reduce((s, r) => s + Number(r.pay_usd), 0);
      const totalMiles = l.rows.reduce((s, r) => s + Number(r.miles), 0);
      const booked = l.rows.filter((r) => r.status === "booked");
      const last = l.rows.reduce((a, r) => (!a || String(r.seen_date) > String(a) ? r.seen_date : a), null);
      return {
        lane: l.lane,
        origin_state: l.origin_state,
        dest_state: l.dest_state,
        count: l.rows.length,
        booked_count: booked.length,
        avg_rpm: totalMiles ? totalPay / totalMiles : null,
        median_rpm: median(rpms),
        low_rpm: rpms[0],
        high_rpm: rpms[rpms.length - 1],
        avg_miles: Math.round(totalMiles / l.rows.length),
        last_seen: last,
      };
    })
    .sort((a, b) => b.count - a.count || a.lane.localeCompare(b.lane));
}

export function fmtRpm(v) {
  return v === null || v === undefined ? "—" : `$${v.toFixed(2)}/mi`;
}
