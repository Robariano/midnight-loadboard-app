// TomTom calls for the Trip Planner. The key stays on the server
// (TOMTOM_API_KEY in Vercel); the browser never sees it.
// Free plan: 2,500 non-tile requests a day. One trip plan uses 3-5
// (one geocode per place + one route per leg).

const BASE = "https://api.tomtom.com";

function key() {
  const k = process.env.TOMTOM_API_KEY;
  if (!k) throw new Error("TOMTOM_API_KEY is not set");
  return k;
}

export function hasTomTomKey() {
  return Boolean(process.env.TOMTOM_API_KEY);
}

// "Denver, CO" -> { lat, lon, label } in the US, or null.
export async function geocode(query) {
  const url = `${BASE}/search/2/geocode/${encodeURIComponent(query)}.json?countrySet=US&limit=1&key=${key()}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`geocode ${res.status}`);
  const data = await res.json();
  const r = data?.results?.[0];
  if (!r?.position) return null;
  return { lat: r.position.lat, lon: r.position.lon, label: r.address?.freeformAddress || query };
}

// Driving route between two points. travelMode is "van" or "truck".
export async function route(from, to, travelMode = "van") {
  const loc = `${from.lat},${from.lon}:${to.lat},${to.lon}`;
  const params = new URLSearchParams({
    key: key(),
    travelMode,
    routeType: "fastest",
    traffic: "false",
    computeTravelTimeFor: "none",
  });
  if (travelMode === "truck") params.set("vehicleCommercial", "true");
  const res = await fetch(`${BASE}/routing/1/calculateRoute/${loc}/json?${params}`, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`route ${res.status}`);
  const data = await res.json();
  const r = data?.routes?.[0];
  if (!r) return null;
  const points = (r.legs || []).flatMap((l) => (l.points || []).map((p) => [p.latitude, p.longitude]));
  return { meters: r.summary.lengthInMeters, seconds: r.summary.travelTimeInSeconds, points };
}

export function tileUrl(z, x, y) {
  return `${BASE}/map/1/tile/basic/main/${z}/${x}/${y}.png?tileSize=256&key=${key()}`;
}
