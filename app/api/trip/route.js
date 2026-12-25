import { normalizeTripInput, tripMath, downsample, planStops, hosRequired, VEHICLES } from "../../../lib/trip";
import { geocode, route, nearestTown, parkingNear, hasTomTomKey } from "../../../lib/tomtom";
import { checkRateLimit } from "../../../lib/rate-limit";
import { latestFuelPrice } from "../../../lib/fuelPrice";

// Public Trip Planner: places + pay in, real miles, drive time and fuel out.
export async function POST(req) {
  if (!hasTomTomKey()) return Response.json({ error: "The trip planner isn't set up yet." }, { status: 503 });

  const body = await req.json().catch(() => ({}));
  const check = normalizeTripInput(body);
  if (!check.ok) return Response.json({ error: check.error }, { status: 400 });
  const { pickup, delivery, start, vehicle, pay, mpg, fuel } = check.input;
  let diesel = check.input.diesel; // fuel price per gallon (name kept for old share links)

  // Keeps one visitor from using up the free daily map allowance.
  try {
    const limit = await checkRateLimit(req, "trip_plan", { maxPerWindow: 40, windowMinutes: 60 });
    if (!limit.allowed)
      return Response.json({ error: `Too many trip plans. Try again in ${limit.retryAfterMinutes} min.` }, { status: 429 });
  } catch (err) {
    console.error("[trip] rate limit check failed:", err.message);
  }

  try {
    const [p, d, s] = await Promise.all([geocode(pickup), geocode(delivery), start ? geocode(start) : null]);
    if (!p) return Response.json({ error: `Couldn't find the pickup "${pickup}".` }, { status: 400 });
    if (!d) return Response.json({ error: `Couldn't find the delivery "${delivery}".` }, { status: 400 });
    if (start && !s) return Response.json({ error: `Couldn't find the starting point "${start}".` }, { status: 400 });

    // Blank price: this week's EIA average where the driver first fuels
    // (the starting point if given, else the pickup).
    let fuelSource = null;
    if (diesel === null) {
      fuelSource = await latestFuelPrice(fuel, (s || p).state);
      if (!fuelSource)
        return Response.json({ error: "Couldn't get this week's fuel price. Type the price per gallon and try again." }, { status: 400 });
      diesel = fuelSource.price;
    }

    const mode = VEHICLES[vehicle].travelMode;
    const [loaded, deadhead] = await Promise.all([route(p, d, mode), s ? route(s, p, mode) : null]);
    if (!loaded) return Response.json({ error: "No driving route found between those places." }, { status: 400 });

    const math = tripMath({
      loadedMeters: loaded.meters,
      loadedSeconds: loaded.seconds,
      deadheadMeters: deadhead?.meters || 0,
      deadheadSeconds: deadhead?.seconds || 0,
      pay,
      mpg,
      diesel,
    });

    // Break plan over the whole drive: deadhead first, then the load.
    const legs = [...(deadhead ? [{ points: deadhead.points, seconds: deadhead.seconds }] : []), { points: loaded.points, seconds: loaded.seconds }];
    const plan = planStops(legs, undefined, { required: hosRequired(vehicle) });
    const named = await Promise.all(
      plan.stops.slice(0, 12).map(async (st) => ({
        ...st,
        near: await nearestTown(st.lat, st.lon),
        // Parking only for overnights: that's where drivers need a spot.
        parking: st.type === "overnight" ? await parkingNear(st.lat, st.lon) : [],
      }))
    );

    return Response.json({
      stops: named,
      stopsRequired: hosRequired(vehicle),
      elapsedSeconds: plan.elapsedSeconds,
      places: { pickup: p, delivery: d, start: s || null },
      vehicle,
      pay,
      mpg,
      diesel,
      fuel,
      fuelSource,
      ...math,
      loadedLine: downsample(loaded.points, 400),
      deadheadLine: deadhead ? downsample(deadhead.points, 200) : [],
    });
  } catch (err) {
    console.error("[trip] planning failed:", err.message);
    return Response.json({ error: "The map service didn't answer. Try again in a minute." }, { status: 502 });
  }
}
