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
  return {
    lat: r.position.lat,
    lon: r.position.lon,
    label: r.address?.freeformAddress || query,
    state: r.address?.countrySubdivisionCode || r.address?.countrySubdivision || null,
  };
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

// Nearest town for a point, e.g. "Amarillo, TX". Best effort: null on failure.
export async function nearestTown(lat, lon) {
  try {
    const url = `${BASE}/search/2/reverseGeocode/${lat.toFixed(5)},${lon.toFixed(5)}.json?key=${key()}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const a = (await res.json())?.addresses?.[0]?.address;
    if (!a) return null;
    const town = a.municipality || a.municipalitySubdivision || a.countrySecondarySubdivision;
    const state = a.countrySubdivisionCode || a.countrySubdivision;
    const road = a.routeNumbers?.[0];
    const place = [town, state].filter(Boolean).join(", ");
    return road ? `${place} (${road})` : place || null;
  } catch {
    return null;
  }
}

// Truck stops (7358) and rest areas (7395) within ~25 miles of a point.
// Best effort: [] on failure.
export async function parkingNear(lat, lon, limit = 3) {
  try {
    const params = new URLSearchParams({
      key: key(),
      lat: lat.toFixed(5),
      lon: lon.toFixed(5),
      radius: "40000",
      limit: String(limit),
      categorySet: "7358,7395",
      countrySet: "US",
    });
    const res = await fetch(`${BASE}/search/2/nearbySearch/.json?${params}`, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return [];
    const data = await res.json();
    return (data?.results || []).map((r) => ({
      name: r.poi?.name || "Unnamed",
      kind: (r.poi?.categories || []).some((c) => /rest/i.test(c)) ? "Rest area" : "Truck stop",
      miles: typeof r.dist === "number" ? r.dist / 1609.344 : null,
      address: r.address?.freeformAddress || "",
      lat: r.position?.lat,
      lon: r.position?.lon,
    }));
  } catch {
    return [];
  }
}

export function tileUrl(z, x, y) {
  return `${BASE}/map/1/tile/basic/main/${z}/${x}/${y}.png?tileSize=256&key=${key()}`;
}
