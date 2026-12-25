// Trip Planner math. Pure functions, no network: easy to test.
// The page shows a load the way a driver thinks about it: real miles,
// drive time, fuel, and what's left after fuel.

const METERS_PER_MILE = 1609.344;

export const VEHICLES = {
  cargo_van: { label: "Cargo van / Sprinter", travelMode: "van", defaultMpg: 18 },
  hotshot: { label: "Hotshot / pickup + trailer", travelMode: "truck", defaultMpg: 10 },
  box_truck: { label: "Box truck", travelMode: "truck", defaultMpg: 9 },
};

const num = (v) => {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(/[$,\s]/g, ""));
  return Number.isFinite(n) ? n : NaN;
};

// Checks what the person typed. Returns { ok, input } or { ok: false, error }.
export function normalizeTripInput(body = {}) {
  const pickup = String(body.pickup || "").trim();
  const delivery = String(body.delivery || "").trim();
  const start = String(body.start || "").trim();
  const vehicle = VEHICLES[body.vehicle] ? body.vehicle : "cargo_van";
  const pay = num(body.pay);
  const mpg = body.mpg === "" || body.mpg == null ? VEHICLES[vehicle].defaultMpg : num(body.mpg);
  // Fuel price: blank means "look it up" (EIA weekly average for the region).
  const diesel = body.diesel === "" || body.diesel == null ? null : num(body.diesel);
  const fuel = body.fuel === "gas" || body.fuel === "diesel" ? body.fuel : vehicle === "cargo_van" ? "gas" : "diesel";

  if (pickup.length < 2) return { ok: false, error: "Enter a pickup city or address." };
  if (delivery.length < 2) return { ok: false, error: "Enter a delivery city or address." };
  if (pickup.length > 200 || delivery.length > 200 || start.length > 200)
    return { ok: false, error: "Keep each place under 200 characters." };
  if (!(pay > 0 && pay < 100000)) return { ok: false, error: "Enter the pay for the load in dollars." };
  if (!(mpg >= 3 && mpg <= 60)) return { ok: false, error: "Enter miles per gallon between 3 and 60." };
  if (diesel !== null && !(diesel > 1 && diesel < 15))
    return { ok: false, error: "Enter the fuel price per gallon (for example 3.25), or leave it blank to use this week's average." };

  return { ok: true, input: { pickup, delivery, start, vehicle, pay, mpg, diesel, fuel } };
}

export const metersToMiles = (m) => m / METERS_PER_MILE;

// loadedMeters/deadheadMeters come from the routing service.
export function tripMath({ loadedMeters, deadheadMeters = 0, loadedSeconds = 0, deadheadSeconds = 0, pay, mpg, diesel }) {
  const loadedMiles = metersToMiles(loadedMeters);
  const deadheadMiles = metersToMiles(deadheadMeters);
  const totalMiles = loadedMiles + deadheadMiles;
  const gallons = totalMiles / mpg;
  const fuelCost = gallons * diesel;
  const keep = pay - fuelCost;
  return {
    loadedMiles,
    deadheadMiles,
    totalMiles,
    driveSeconds: loadedSeconds + deadheadSeconds,
    loadedDriveSeconds: loadedSeconds,
    gallons,
    fuelCost,
    keep,
    ratePerLoadedMile: loadedMiles > 0 ? pay / loadedMiles : 0,
    ratePerTotalMile: totalMiles > 0 ? pay / totalMiles : 0,
    keepPerTotalMile: totalMiles > 0 ? keep / totalMiles : 0,
    fuelPerMile: diesel / mpg,
  };
}

export const fmtMoney = (n) =>
  (n < 0 ? "-$" : "$") + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const fmtMiles = (n) => Math.round(n).toLocaleString("en-US");

export function fmtDuration(seconds) {
  const mins = Math.round(seconds / 60);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h ? `${h} h ${String(m).padStart(2, "0")} min` : `${m} min`;
}

// Keeps a long route line light: at most `max` points, always keeping the
// first and last.
export function downsample(points, max = 400) {
  if (!Array.isArray(points) || points.length <= max) return points || [];
  const out = [];
  const step = (points.length - 1) / (max - 1);
  for (let i = 0; i < max; i++) out.push(points[Math.round(i * step)]);
  return out;
}

// ---- Break plan ----
// FMCSA hours of service for property carriers (vehicles 10,001 lbs and
// up, like most hotshots and box trucks): 30-minute break after 8 hours
// of driving, at most 11 hours of driving, then 10 hours off duty.
// Cargo vans under 10,001 lbs aren't covered, so the same stops are shown
// as suggestions. Driving time only: loading, fueling and on-duty time
// aren't modeled, so a real driver may hit the 14-hour window sooner.
export const HOS = {
  breakAfterSeconds: 8 * 3600,
  breakSeconds: 30 * 60,
  maxDriveSeconds: 11 * 3600,
  offDutySeconds: 10 * 3600,
};

export const hosRequired = (vehicle) => vehicle !== "cargo_van";

function haversineMeters([lat1, lon1], [lat2, lon2]) {
  const R = 6371000, rad = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * rad) / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// Where along a leg the driver is after `secondsIn` of driving on it.
// Assumes an even pace along the leg (good enough to name the nearest town).
function pointAt(points, legSeconds, secondsIn) {
  if (points.length < 2) return points[0];
  const cum = [0];
  for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + haversineMeters(points[i - 1], points[i]));
  const target = (Math.min(Math.max(secondsIn / legSeconds, 0), 1)) * cum[cum.length - 1];
  for (let i = 1; i < cum.length; i++) {
    if (cum[i] >= target) {
      const f = cum[i] === cum[i - 1] ? 0 : (target - cum[i - 1]) / (cum[i] - cum[i - 1]);
      return [points[i - 1][0] + f * (points[i][0] - points[i - 1][0]), points[i - 1][1] + f * (points[i][1] - points[i - 1][1])];
    }
  }
  return points[points.length - 1];
}

// legs: [{ points, seconds }] in driving order (deadhead first, then loaded).
// Returns the stops and the total elapsed time with stops included.
// A break isn't worth taking with under an hour of driving left, and for
// vans (no hours rules) neither is an overnight. Required overnights stay.
export const SKIP_IF_LEFT_SECONDS = 60 * 60;

export function planStops(legs, rules = HOS, { required = true } = {}) {
  const stops = [];
  const total = legs.reduce((a, l) => a + l.seconds, 0);
  let sinceBreak = 0, sinceRest = 0, driven = 0, elapsed = 0;
  for (let li = 0; li < legs.length; li++) {
    const { points, seconds } = legs[li];
    let pos = 0; // seconds into this leg
    while (pos < seconds - 1) {
      const toBreak = rules.breakAfterSeconds - sinceBreak;
      const toRest = rules.maxDriveSeconds - sinceRest;
      const step = Math.min(toBreak, toRest, seconds - pos);
      pos += step; sinceBreak += step; sinceRest += step; driven += step; elapsed += step;
      if (pos >= seconds - 1) break; // leg ends before the next stop
      const nearEnd = total - driven < SKIP_IF_LEFT_SECONDS;
      const isRest = sinceRest >= rules.maxDriveSeconds;
      if (nearEnd && (!isRest || !required)) {
        // Close to delivery: drive on without this stop.
        if (isRest) sinceRest = -Infinity;
        sinceBreak = -Infinity;
        continue;
      }
      const [lat, lon] = pointAt(points, seconds, pos);
      if (isRest) {
        stops.push({ type: "overnight", leg: li, drivenSeconds: driven, lat, lon });
        elapsed += rules.offDutySeconds; sinceRest = 0; sinceBreak = 0;
      } else {
        stops.push({ type: "break", leg: li, drivenSeconds: driven, lat, lon });
        elapsed += rules.breakSeconds; sinceBreak = 0;
      }
    }
  }
  return { stops, driveSeconds: driven, elapsedSeconds: elapsed };
}

export function fmtElapsed(seconds) {
  const hours = seconds / 3600;
  if (hours < 24) return fmtDuration(seconds);
  const d = Math.floor(hours / 24);
  const h = Math.round(hours - d * 24);
  return `${d} day${d > 1 ? "s" : ""} ${h} h`;
}

// ---- Sharing ----

export const FORM_FIELDS = ["pickup", "delivery", "start", "pay", "vehicle", "fuel", "mpg", "diesel"];

// Query string that reopens the same plan: /trip?pickup=...&delivery=...
export function tripShareQuery(form) {
  const q = new URLSearchParams();
  for (const k of FORM_FIELDS) {
    const v = String(form?.[k] ?? "").trim();
    if (v && !(k === "vehicle" && v === "cargo_van") && !(k === "fuel" && v === (form.vehicle === "cargo_van" || !form.vehicle ? "gas" : "diesel"))) q.set(k, v);
  }
  return q.toString();
}

// Plain-text plan for a text message or Messenger.
export function tripSummaryText(plan, link) {
  const lines = [`Trip: ${plan.places.pickup.label} to ${plan.places.delivery.label}`];
  const dh = plan.deadheadMiles > 0 ? ` (+${fmtMiles(plan.deadheadMiles)} deadhead)` : "";
  lines.push(`${fmtMiles(plan.loadedMiles)} loaded mi${dh}, about ${fmtDuration(plan.driveSeconds)} driving, ${fmtElapsed(plan.elapsedSeconds)} with stops`);
  lines.push(`Pay ${fmtMoney(plan.pay)} (${fmtMoney(plan.ratePerLoadedMile)}/mi). Fuel about ${fmtMoney(plan.fuelCost)} (${plan.fuel === "gas" ? "gas" : "diesel"} at ${fmtMoney(plan.diesel)}/gal). Left after fuel about ${fmtMoney(plan.keep)}.`);
  for (const st of plan.stops || []) {
    const what = st.type === "overnight" ? "Overnight" : "30-min break";
    const near = st.near ? ` near ${st.near}` : "";
    const park = st.type === "overnight" && st.parking?.[0] ? ` (${st.parking[0].kind.toLowerCase()}: ${st.parking[0].name}, ${st.parking[0].address})` : "";
    lines.push(`${what} after ${fmtDuration(st.drivenSeconds)}${near}${park}`);
  }
  if (link) lines.push(`Map: ${link}`);
  return lines.join("\n");
}

// ---- Map drawing (Web Mercator, 256-pixel tiles) ----

const TILE = 256;

export function project(lat, lon, z) {
  const scale = TILE * 2 ** z;
  const s = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180);
  return {
    x: ((lon + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * scale,
  };
}

// Picks the closest zoom where every point fits in width x height with
// padding, and returns the tiles to draw plus the route as pixel points.
export function fitMap(points, width, height, pad = 30, maxZoom = 12) {
  if (!points?.length) return null;
  let zoom = 1;
  for (let z = maxZoom; z >= 1; z--) {
    const px = points.map(([lat, lon]) => project(lat, lon, z));
    const xs = px.map((p) => p.x), ys = px.map((p) => p.y);
    if (Math.max(...xs) - Math.min(...xs) <= width - 2 * pad && Math.max(...ys) - Math.min(...ys) <= height - 2 * pad) {
      zoom = z;
      break;
    }
  }
  const px = points.map(([lat, lon]) => project(lat, lon, zoom));
  const xs = px.map((p) => p.x), ys = px.map((p) => p.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const left = cx - width / 2, top = cy - height / 2;
  const n = 2 ** zoom;
  const tiles = [];
  for (let tx = Math.floor(left / TILE); tx <= Math.floor((left + width) / TILE); tx++) {
    for (let ty = Math.max(0, Math.floor(top / TILE)); ty <= Math.min(n - 1, Math.floor((top + height) / TILE)); ty++) {
      tiles.push({ z: zoom, x: ((tx % n) + n) % n, y: ty, left: tx * TILE - left, top: ty * TILE - top });
    }
  }
  const toPx = (lat, lon) => {
    const p = project(lat, lon, zoom);
    return [p.x - left, p.y - top];
  };
  return { zoom, tiles, line: px.map((p) => [p.x - left, p.y - top]), toPx };
}
