"use client";
import { useState, useRef, useLayoutEffect, useEffect } from "react";
import { VEHICLES, fitMap, fmtMoney, fmtMiles, fmtDuration, fmtElapsed, tripShareQuery, tripSummaryText, FORM_FIELDS } from "../../lib/trip";
import { defaultFuel } from "../../lib/fuelPrice";

const inputStyle = {
  padding: "10px 12px",
  background: "#f7f8fa",
  border: "1px solid #e2e5ea",
  borderRadius: 6,
  color: "#14181f",
  fontSize: 14,
  width: "100%",
  boxSizing: "border-box",
};
const labelStyle = { display: "block", fontSize: 13, fontWeight: 600, color: "#4b5568", marginBottom: 4 };

function Field({ label, hint, children }) {
  return (
    <label style={{ display: "block" }}>
      <span style={labelStyle}>{label}</span>
      {children}
      {hint && <span style={{ display: "block", fontSize: 12, color: "#6b7280", marginTop: 3 }}>{hint}</span>}
    </label>
  );
}

function RouteMap({ plan }) {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const update = () => ref.current && setWidth(ref.current.clientWidth);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const height = Math.round(Math.min(420, Math.max(240, width * 0.55)));
  const all = [...plan.deadheadLine, ...plan.loadedLine];
  const fit = width ? fitMap(all, width, height, 36) : null;
  // Same projection for both lines: the loaded leg is the end of `all`.
  const dead = fit ? fit.line.slice(0, plan.deadheadLine.length) : [];
  const loaded = fit ? fit.line.slice(plan.deadheadLine.length) : [];
  const pts = (line) => line.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const marker = (p, color, text) =>
    p && (
      <g transform={`translate(${p[0]},${p[1]})`}>
        <circle r="11" fill={color} stroke="#fff" strokeWidth="2.5" />
        <text y="4" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">{text}</text>
      </g>
    );

  return (
    <div ref={ref} style={{ position: "relative", width: "100%", height, overflow: "hidden", borderRadius: 10, background: "#e8ecef" }}>
      {fit?.tiles.map((t) => (
        <img
          key={`${t.z}-${t.x}-${t.y}-${t.left}`}
          src={`/api/trip/tile?z=${t.z}&x=${t.x}&y=${t.y}`}
          alt=""
          width={256}
          height={256}
          style={{ position: "absolute", left: t.left, top: t.top, width: 256, height: 256 }}
        />
      ))}
      {fit && (
        <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
          {dead.length > 1 && <polyline points={pts(dead)} fill="none" stroke="#6b7280" strokeWidth="4" strokeDasharray="8 7" strokeLinecap="round" />}
          <polyline points={pts(loaded)} fill="none" stroke="#fff" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" />
          <polyline points={pts(loaded)} fill="none" stroke="#1d4ed8" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
          {(plan.stops || []).map((st, i) => (
            <g key={i}>{marker(fit.toPx(st.lat, st.lon), st.type === "overnight" ? "#6d28d9" : "#d97706", st.type === "overnight" ? "O" : "B")}</g>
          ))}
          {(plan.stops || []).flatMap((st, i) =>
            (st.parking || []).filter((pk) => pk.lat != null).map((pk, j) => {
              const q = fit.toPx(pk.lat, pk.lon);
              return <rect key={`${i}-${j}`} x={q[0] - 4} y={q[1] - 4} width="8" height="8" fill="#6d28d9" stroke="#fff" strokeWidth="1.5" />;
            })
          )}
          {dead.length > 1 && marker(dead[0], "#6b7280", "S")}
          {marker(loaded[0], "#15803d", "P")}
          {marker(loaded[loaded.length - 1], "#b91c1c", "D")}
        </svg>
      )}
      <span style={{ position: "absolute", right: 6, bottom: 4, fontSize: 10, color: "#374151", background: "rgba(255,255,255,0.8)", padding: "1px 4px", borderRadius: 3 }}>
        © TomTom
      </span>
    </div>
  );
}

function Stat({ label, value, sub, strong }) {
  return (
    <div style={{ background: strong ? "#eef6f0" : "#f7f8fa", border: `1px solid ${strong ? "#c6e3cf" : "#e2e5ea"}`, borderRadius: 10, padding: "12px 14px" }}>
      <div style={{ fontSize: 12, color: "#6b7280", fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 700, color: strong ? "#166534" : "#14181f", marginTop: 2 }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

function BreakPlan({ plan }) {
  const stops = plan.stops || [];
  const req = plan.stopsRequired;
  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ fontWeight: 700, color: "#14181f", fontSize: 15 }}>
        {req ? "Break plan (hours of service)" : "Suggested stops"}
      </div>
      <p style={{ fontSize: 12, color: "#6b7280", margin: "4px 0 10px" }}>
        {req
          ? "FMCSA rules for trucks 10,001 lbs and up: a 30-minute break by 8 hours of driving, at most 11 hours of driving, then 10 hours off."
          : "Cargo vans under 10,001 lbs don't fall under hours-of-service rules. These stops follow the same pattern as a safe guide."}
      </p>
      {stops.length === 0 ? (
        <p style={{ fontSize: 14, color: "#14181f", margin: 0 }}>Under 8 hours of driving: no stop needed.</p>
      ) : (
        <ol style={{ margin: 0, paddingLeft: 20, color: "#14181f", fontSize: 14, lineHeight: 1.7 }}>
          {stops.map((st, i) => (
            <li key={i}>
              <strong style={{ color: st.type === "overnight" ? "#6d28d9" : "#b45309" }}>
                {st.type === "overnight" ? "Overnight, 10 h off" : "30-minute break"}
              </strong>
              {" "}after {fmtDuration(st.drivenSeconds)} driving{st.near ? `, near ${st.near}` : ""}
              {st.leg === 0 && plan.deadheadMiles > 0 ? " (on the way to pickup)" : ""}
              {st.type === "overnight" && (
                st.parking?.length ? (
                  <ul style={{ margin: "2px 0 6px", paddingLeft: 18, fontSize: 13, color: "#374151", lineHeight: 1.6 }}>
                    {st.parking.map((pk, j) => (
                      <li key={j}>
                        {pk.kind}: <strong>{pk.name}</strong>
                        {pk.miles != null ? `, ${pk.miles.toFixed(0)} mi away` : ""}
                        {pk.address ? ` (${pk.address})` : ""}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div style={{ fontSize: 13, color: "#6b7280", margin: "2px 0 6px" }}>No truck stop or rest area found within 25 miles. Look a little earlier on the route.</div>
                )
              )}
            </li>
          ))}
        </ol>
      )}
      <p style={{ fontSize: 12, color: "#6b7280", margin: "8px 0 0" }}>
        Counts driving time only. Loading, fueling and waiting use the driver's 14-hour window too, so plan extra time.
        Parking spots come from TomTom's map data: call ahead, since spaces fill up at night.
      </p>
    </div>
  );
}

function ShareBar({ plan, form }) {
  const [note, setNote] = useState("");
  const link = typeof window === "undefined" ? "" : `${window.location.origin}/trip?${tripShareQuery(form)}`;
  const text = tripSummaryText(plan, link);
  const copy = async (what, label) => {
    try {
      await navigator.clipboard.writeText(what);
      setNote(`${label} copied.`);
    } catch {
      setNote("Couldn't copy. Select the text and copy it by hand.");
    }
    setTimeout(() => setNote(""), 3000);
  };
  const btn = { padding: "9px 14px", borderRadius: 6, border: "1px solid #d1d5db", background: "#fff", color: "#14181f", fontSize: 14, fontWeight: 600, cursor: "pointer", textDecoration: "none" };
  return (
    <div style={{ marginTop: 16, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
      <a href={`sms:?&body=${encodeURIComponent(text)}`} style={{ ...btn, background: "#15803d", color: "#fff", border: 0 }}>Text to driver</a>
      <button type="button" style={btn} onClick={() => copy(link, "Link")}>Copy link</button>
      <button type="button" style={btn} onClick={() => copy(text, "Summary")}>Copy summary</button>
      {note && <span style={{ fontSize: 13, color: "#166534" }}>{note}</span>}
      <span style={{ flexBasis: "100%", fontSize: 12, color: "#6b7280" }}>
        "Text to driver" opens your phone's messages app with the plan typed in; you pick the driver and press send.
      </span>
    </div>
  );
}

export default function TripPlanner() {
  const [form, setForm] = useState({ start: "", pickup: "", delivery: "", pay: "", vehicle: "cargo_van", fuel: "", mpg: "", diesel: "" });
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function run(values) {
    setLoading(true);
    setError("");
    const res = await fetch("/api/trip", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res || !res.ok) {
      setError(data.error || "Something went wrong. Try again.");
      setPlan(null);
    } else {
      setPlan(data);
      // Keep the address bar in step so the page can be bookmarked or shared.
      window.history.replaceState(null, "", `/trip?${tripShareQuery(values)}`);
    }
    setLoading(false);
  }

  function submit(e) {
    e.preventDefault();
    run(form);
  }

  // A shared link (/trip?pickup=...&delivery=...) opens straight to the plan.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (!q.get("pickup") || !q.get("delivery")) return;
    const values = { ...form };
    for (const k of FORM_FIELDS) if (q.get(k) != null) values[k] = q.get(k);
    setForm(values);
    run(values);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const v = VEHICLES[form.vehicle];

  return (
    <div>
      <h1 style={{ color: "#14181f", marginBottom: 6 }}>Trip Planner</h1>
      <p style={{ color: "#4b5568", marginTop: 0, marginBottom: 20 }}>
        Type in a load and see the real trip: miles, drive time, fuel, and what the driver keeps. Free, no account needed.
      </p>

      <form onSubmit={submit} style={{ display: "grid", gap: 14, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", marginBottom: 20 }}>
        <Field label="Pickup" hint="City, state or full address">
          <input style={inputStyle} value={form.pickup} onChange={set("pickup")} placeholder="Denver, CO" required />
        </Field>
        <Field label="Delivery">
          <input style={inputStyle} value={form.delivery} onChange={set("delivery")} placeholder="Dallas, TX" required />
        </Field>
        <Field label="Driver starts from (optional)" hint="Adds deadhead miles to the pickup">
          <input style={inputStyle} value={form.start} onChange={set("start")} placeholder="Durango, CO" />
        </Field>
        <Field label="Pay ($)">
          <input style={inputStyle} value={form.pay} onChange={set("pay")} placeholder="1200" inputMode="decimal" required />
        </Field>
        <Field label="Vehicle">
          <select style={inputStyle} value={form.vehicle} onChange={set("vehicle")}>
            {Object.entries(VEHICLES).map(([k, x]) => (
              <option key={k} value={k}>{x.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Miles per gallon" hint={`Leave blank for ${v.defaultMpg}`}>
          <input style={inputStyle} value={form.mpg} onChange={set("mpg")} placeholder={String(v.defaultMpg)} inputMode="decimal" />
        </Field>
        <Field label="Fuel">
          <select style={inputStyle} value={form.fuel || defaultFuel(form.vehicle)} onChange={set("fuel")}>
            <option value="gas">Gas</option>
            <option value="diesel">Diesel</option>
          </select>
        </Field>
        <Field label="Fuel price ($/gal)" hint="Leave blank for this week's average in the region">
          <input style={inputStyle} value={form.diesel} onChange={set("diesel")} placeholder="this week's average" inputMode="decimal" />
        </Field>
        <div style={{ display: "flex", alignItems: "flex-end" }}>
          <button
            type="submit"
            disabled={loading}
            style={{ width: "100%", padding: "11px 16px", background: "#14181f", color: "#fff", border: 0, borderRadius: 6, fontSize: 15, fontWeight: 600, cursor: "pointer" }}
          >
            {loading ? "Planning…" : "Plan the trip"}
          </button>
        </div>
      </form>

      {error && (
        <p style={{ background: "#fdecec", border: "1px solid #f5b5b5", color: "#991b1b", padding: "10px 14px", borderRadius: 8 }}>{error}</p>
      )}

      {plan && (
        <div style={{ border: "1px solid #e2e5ea", borderRadius: 12, padding: 16, background: "#fff" }}>
          <div style={{ fontWeight: 700, color: "#14181f", marginBottom: 10, fontSize: 16 }}>
            {plan.places.pickup.label} → {plan.places.delivery.label}
          </div>
          <RouteMap plan={plan} />

          <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", marginTop: 14 }}>
            <Stat label="Loaded miles" value={fmtMiles(plan.loadedMiles)} sub={`${fmtDuration(plan.loadedDriveSeconds)} driving`} />
            {plan.deadheadMiles > 0 && <Stat label="Deadhead miles" value={fmtMiles(plan.deadheadMiles)} sub={`from ${plan.places.start.label}`} />}
            <Stat label="Pay" value={fmtMoney(plan.pay)} sub={`${fmtMoney(plan.ratePerLoadedMile)}/loaded mi`} />
            {plan.deadheadMiles > 0 && <Stat label="Pay per total mile" value={fmtMoney(plan.ratePerTotalMile)} sub={`${fmtMiles(plan.totalMiles)} total mi`} />}
            <Stat label="Trip time with stops" value={fmtElapsed(plan.elapsedSeconds)} sub={`${fmtDuration(plan.driveSeconds)} driving`} />
            <Stat label="Fuel" value={fmtMoney(plan.fuelCost)} sub={`${plan.gallons.toFixed(0)} gal ${plan.fuel === "gas" ? "gas" : "diesel"} at ${fmtMoney(plan.diesel)}, ${plan.mpg} mpg`} />
            <Stat label="Left after fuel" value={fmtMoney(plan.keep)} sub={`${fmtMoney(plan.keepPerTotalMile)}/mi`} strong={plan.keep > 0} />
          </div>

          <BreakPlan plan={plan} />
          <ShareBar plan={plan} form={form} />

          <p style={{ fontSize: 12, color: "#6b7280", marginTop: 12, marginBottom: 0 }}>
            {plan.fuelSource && (
              <>
                {plan.fuel === "gas" ? "Gas" : "Diesel"} price: U.S. EIA weekly average, {plan.fuelSource.areaLabel}, week of {plan.fuelSource.week}. Pump prices vary; type your own price to change it.{" "}
              </>
            )}
            Fuel only: before tolls, maintenance, insurance and dispatch fees. Drive time is the map's estimate without traffic or rest breaks.
            Nightlane Trip Planner · nightlaneloads.com/trip
          </p>
        </div>
      )}
    </div>
  );
}
