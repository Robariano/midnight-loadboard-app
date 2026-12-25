// Weekly retail fuel prices from the U.S. Energy Information Administration
// (EIA), by region. Used by the Trip Planner when the price box is left blank.
// Key: EIA_API_KEY in Vercel (free, from eia.gov/opendata). Server only.
// EIA updates gas and diesel every Monday afternoon (Eastern), so results
// are cached for 6 hours.

const EIA_URL = "https://api.eia.gov/v2/petroleum/pri/gnd/data/";

// EIA product codes.
export const FUELS = {
  gas: { label: "Gas", product: "EPMR", name: "regular gasoline" },
  diesel: { label: "Diesel", product: "EPD2D", name: "diesel" },
};

// Most cargo vans (Transit, ProMaster, gas Sprinters) burn gas;
// hotshot pickups and box trucks are usually diesel.
export function defaultFuel(vehicle) {
  return vehicle === "cargo_van" ? "gas" : "diesel";
}

// EIA regions (PADD districts and subdistricts).
export const AREAS = {
  R1X: "New England",
  R1Y: "Central Atlantic",
  R1Z: "Lower Atlantic",
  R20: "Midwest",
  R30: "Gulf Coast",
  R40: "Rocky Mountain",
  R5XCA: "West Coast (not California)",
  SCA: "California",
  NUS: "U.S. average",
};

const STATES = {
  R1X: "CT ME MA NH RI VT",
  R1Y: "DE DC MD NJ NY PA",
  R1Z: "FL GA NC SC VA WV",
  R20: "IL IN IA KS KY MI MN MO NE ND SD OH OK TN WI",
  R30: "AL AR LA MS NM TX",
  R40: "CO ID MT UT WY",
  R5XCA: "AK AZ HI NV OR WA",
  SCA: "CA",
};

const STATE_TO_AREA = Object.fromEntries(
  Object.entries(STATES).flatMap(([area, list]) => list.split(" ").map((st) => [st, area]))
);

// "CO" -> "R40". Unknown -> "NUS" (national average).
export function areaForState(state) {
  return STATE_TO_AREA[String(state || "").trim().toUpperCase()] || "NUS";
}

// Picks the newest row for an area out of an EIA v2 response.
// Returns { price, week } or null.
export function pickLatest(json, area) {
  const rows = json?.response?.data;
  if (!Array.isArray(rows)) return null;
  let best = null;
  for (const r of rows) {
    if (r.duoarea !== area) continue;
    const price = parseFloat(r.value);
    if (!(price > 0.5 && price < 20)) continue;
    if (!best || String(r.period) > best.week) best = { price, week: String(r.period) };
  }
  return best;
}

export function hasEiaKey() {
  return Boolean(process.env.EIA_API_KEY);
}

// Latest weekly price for a fuel near a state. Tries the region, then the
// U.S. average. Returns { price, week, area, areaLabel, fuel } or null.
// Never throws: the planner falls back to asking for the price.
export async function latestFuelPrice(fuel, state) {
  const f = FUELS[fuel];
  const k = String(process.env.EIA_API_KEY || "").trim(); // pasted keys can carry a space or line break
  if (!f || !k) return null;
  const area = areaForState(state);
  const areas = area === "NUS" ? ["NUS"] : [area, "NUS"];
  const q = new URLSearchParams({ api_key: k, frequency: "weekly", "data[0]": "value", "facets[product][]": f.product, "sort[0][column]": "period", "sort[0][direction]": "desc", length: "20" });
  for (const a of areas) q.append("facets[duoarea][]", a);
  try {
    const res = await fetch(`${EIA_URL}?${q}`, {
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 21600 },
      // EIA's firewall turns away requests that don't say who they are.
      headers: { "User-Agent": "Nightlane Trip Planner (nightlaneloads.com; rob@steadywakedispatch.com)", Accept: "application/json" },
    });
    if (!res.ok) {
      const why = (await res.text().catch(() => "")).replace(/api_key=[^&\s"]+/g, "api_key=***").slice(0, 200);
      console.error("[fuel] EIA answered", res.status, `key length ${k.length}`, why);
      return null;
    }
    const json = await res.json();
    for (const a of areas) {
      const hit = pickLatest(json, a);
      if (hit) return { ...hit, area: a, areaLabel: AREAS[a], fuel };
    }
    return null;
  } catch (err) {
    console.error("[fuel] EIA lookup failed:", err.message);
    return null;
  }
}
