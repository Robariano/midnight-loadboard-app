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
  const diesel = num(body.diesel);

  if (pickup.length < 2) return { ok: false, error: "Enter a pickup city or address." };
  if (delivery.length < 2) return { ok: false, error: "Enter a delivery city or address." };
  if (pickup.length > 200 || delivery.length > 200 || start.length > 200)
    return { ok: false, error: "Keep each place under 200 characters." };
  if (!(pay > 0 && pay < 100000)) return { ok: false, error: "Enter the pay for the load in dollars." };
  if (!(mpg >= 3 && mpg <= 60)) return { ok: false, error: "Enter miles per gallon between 3 and 60." };
  if (!(diesel > 1 && diesel < 15)) return { ok: false, error: "Enter the diesel price per gallon (for example 4.70)." };

  return { ok: true, input: { pickup, delivery, start, vehicle, pay, mpg, diesel } };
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
  return { zoom, tiles, line: px.map((p) => [p.x - left, p.y - top]) };
}
