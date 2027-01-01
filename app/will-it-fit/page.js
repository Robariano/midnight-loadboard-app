"use client";
import { useState, useEffect } from "react";
import { DEFAULT_VAN, DEFAULT_TARGET, toNumber, toInches, checkFit, checkPay, brokerText, fmt } from "../../lib/vanFit";

const STORE = "nightlane-my-van";
const inputStyle = {
  padding: "10px 12px",
  background: "#f7f8fa",
  border: "1px solid #e2e5ea",
  borderRadius: 6,
  color: "#14181f",
  fontSize: 16,
  width: "100%",
  boxSizing: "border-box",
};
const grid = { display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))" };
const h2 = { fontSize: 16, color: "#14181f", margin: "22px 0 10px" };
const check = { display: "flex", gap: 8, alignItems: "center", fontSize: 14, color: "#374151", marginTop: 10 };
const smallBtn = { padding: "8px 12px", borderRadius: 6, border: "1px solid #d1d5db", background: "#fff", color: "#14181f", fontSize: 13, fontWeight: 600, cursor: "pointer" };

const LOOK = {
  empty: { bg: "#f7f8fa", border: "#e2e5ea", color: "#4b5568", title: "Type in the load to get your answer" },
  yes: { bg: "#eef6f0", border: "#86c79a", color: "#166534", title: "Yes, it fits" },
  tight: { bg: "#fef7ea", border: "#f5a623", color: "#92400e", title: "It fits, but it's tight" },
  ask: { bg: "#eef2ff", border: "#a5b4fc", color: "#1e3a8a", title: "Not sure yet. Ask the broker" },
  no: { bg: "#fdecec", border: "#f5b5b5", color: "#991b1b", title: "No, it doesn't fit" },
};

const EMPTY = { length: "", width: "", height: "", pieces: "", weight: "", loaded: "", empty: "", pay: "" };
const VAN_TEXT = {
  length: String(DEFAULT_VAN.length),
  width: String(DEFAULT_VAN.width),
  height: String(DEFAULT_VAN.height),
  maxWeight: String(DEFAULT_VAN.maxWeight),
  target: DEFAULT_TARGET.toFixed(2),
};

function Field({ label, hint, ...input }) {
  return (
    <label style={{ display: "block" }}>
      <span style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#4b5568", marginBottom: 4 }}>{label}</span>
      <input style={inputStyle} autoComplete="off" {...input} />
      {hint && <span style={{ display: "block", fontSize: 12, color: "#6b7280", marginTop: 3 }}>{hint}</span>}
    </label>
  );
}

// The van floor from above, drawn to scale.
function VanFloor({ van, fit }) {
  if (!fit.spots.length) return null;
  const pad = 4;
  return (
    <figure style={{ margin: "14px 0 0" }}>
      <svg
        viewBox={`${-pad} ${-pad} ${van.length + pad * 2} ${van.width + pad * 2}`}
        style={{ width: "100%", maxHeight: 260, display: "block" }}
        role="img"
        aria-label={`Van floor from above with ${fit.spots.length} spots used`}
      >
        <rect x="0" y="0" width={van.length} height={van.width} rx="2" fill="#fff" stroke="#14181f" strokeWidth="1.5" />
        {fit.spots.map((s, i) => (
          <rect key={i} x={s.x + 0.6} y={s.y + 0.6} width={Math.max(0.2, s.l - 1.2)} height={Math.max(0.2, s.w - 1.2)} rx="1" fill="#93b4f5" stroke="#1d4ed8" strokeWidth="0.8" />
        ))}
      </svg>
      <figcaption style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>
        Your van floor from above, {fmt(van.length)} x {fmt(van.width)} inches
        {fit.layers > 1 ? `, stacked up to ${fit.layers} high` : ""}.
      </figcaption>
    </figure>
  );
}

export default function WillItFit() {
  const [load, setLoad] = useState(EMPTY);
  const [stack, setStack] = useState(false);
  const [vanText, setVanText] = useState(VAN_TEXT);
  const [countEmpty, setCountEmpty] = useState(true);
  const [note, setNote] = useState("");

  // Remember this driver's van on this device only.
  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORE) || "null");
      if (!saved) return;
      setVanText((v) => {
        const next = { ...v };
        for (const k of Object.keys(VAN_TEXT)) if (typeof saved[k] === "string") next[k] = saved[k];
        return next;
      });
      if (typeof saved.countEmpty === "boolean") setCountEmpty(saved.countEmpty);
    } catch {}
  }, []);
  const save = (v, c) => {
    try { window.localStorage.setItem(STORE, JSON.stringify({ ...v, countEmpty: c })); } catch {}
  };
  const set = (k) => ({ value: load[k], onChange: (e) => setLoad({ ...load, [k]: e.target.value }) });
  const setVan = (k) => ({
    value: vanText[k],
    onChange: (e) => {
      const next = { ...vanText, [k]: e.target.value };
      setVanText(next);
      save(next, countEmpty);
    },
  });

  const van = {
    length: toInches(vanText.length) ?? DEFAULT_VAN.length,
    width: toInches(vanText.width) ?? DEFAULT_VAN.width,
    height: toInches(vanText.height) ?? DEFAULT_VAN.height,
    maxWeight: toNumber(vanText.maxWeight) ?? DEFAULT_VAN.maxWeight,
  };
  const pieces = toNumber(load.pieces);
  const fit = checkFit(
    {
      length: toInches(load.length),
      width: toInches(load.width),
      height: toInches(load.height),
      pieces: pieces == null ? null : Math.ceil(pieces),
      weight: toNumber(load.weight),
      stack,
    },
    van
  );
  const pay = checkPay({
    pay: toNumber(load.pay),
    loaded: toNumber(load.loaded),
    empty: toNumber(load.empty),
    target: toNumber(vanText.target) ?? DEFAULT_TARGET,
    countEmpty,
  });
  const say = brokerText(fit, pay, van);
  const look = LOOK[fit.status];
  const money = (n) => `$${n.toFixed(2)}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(say);
      setNote("Copied");
    } catch {
      setNote("Couldn't copy. Select the text and copy it by hand.");
    }
    setTimeout(() => setNote(""), 3000);
  };

  return (
    <div>
      <h1 style={{ color: "#14181f", marginBottom: 6 }}>Will It Fit My Van?</h1>
      <p style={{ color: "#4b5568", marginTop: 0, marginBottom: 0 }}>
        Type what the broker tells you. Leave blank what you don&apos;t know yet. Free, no account needed.
      </p>

      <h2 style={h2}>The load</h2>
      <div style={grid}>
        <Field label="How many pieces" placeholder="3" inputMode="numeric" {...set("pieces")} />
        <Field label="Length of each" placeholder="48" hint="Inches, or 9 ft" {...set("length")} />
        <Field label="Width of each" placeholder="40" hint="Inches" {...set("width")} />
        <Field label="Height of each" placeholder="60" hint="Inches" {...set("height")} />
        <Field label="Total weight (lbs)" placeholder="1800" inputMode="decimal" {...set("weight")} />
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0 18px", alignItems: "center" }}>
        <label style={check}>
          <input type="checkbox" checked={stack} onChange={(e) => setStack(e.target.checked)} /> OK to stack
        </label>
        <button type="button" style={{ ...smallBtn, marginTop: 10 }} onClick={() => setLoad({ ...load, length: "48", width: "40" })}>
          Standard pallet (48 x 40)
        </button>
        <button type="button" style={{ ...smallBtn, marginTop: 10 }} onClick={() => { setLoad(EMPTY); setStack(false); }}>
          Clear
        </button>
      </div>

      <h2 style={h2}>The pay</h2>
      <div style={grid}>
        <Field label="Pay ($)" placeholder="1000" inputMode="decimal" {...set("pay")} />
        <Field label="Loaded miles" placeholder="1068" inputMode="decimal" {...set("loaded")} />
        <Field label="Empty miles to pickup" placeholder="239" inputMode="decimal" {...set("empty")} />
      </div>
      <p style={{ fontSize: 13, color: "#6b7280", margin: "8px 0 0" }}>
        Don&apos;t know the miles? Get them from the <a href="/trip" style={{ color: "#1d4ed8" }}>Trip Planner</a>.
      </p>

      <div aria-live="polite" style={{ marginTop: 22, background: look.bg, border: `2px solid ${look.border}`, borderRadius: 12, padding: 16 }}>
        <div style={{ fontSize: 24, fontWeight: 800, color: look.color }}>{look.title}</div>
        {fit.reasons.map((r) => (
          <p key={r} style={{ margin: "8px 0 0", color: "#14181f", fontSize: 15 }}>{r}</p>
        ))}
        {fit.status === "ask" && (
          <p style={{ margin: "8px 0 0", color: "#14181f", fontSize: 15 }}>Still need: {fit.missing.join(", ")}.</p>
        )}
        {fit.status === "tight" && (
          <p style={{ margin: "8px 0 0", color: "#14181f", fontSize: 15 }}>
            Less than 2 inches to spare somewhere. Ask if anything hangs over the edge, and measure your door opening.
          </p>
        )}
        <VanFloor van={van} fit={fit} />
      </div>

      {pay && fit.status !== "no" && (
        <div style={{ marginTop: 12, background: pay.status === "good" ? "#eef6f0" : "#fef7ea", border: `2px solid ${pay.status === "good" ? "#86c79a" : "#f5a623"}`, borderRadius: 12, padding: 16 }}>
          <div style={{ fontSize: 20, fontWeight: 800, color: pay.status === "good" ? "#166534" : "#92400e" }}>
            {pay.status === "good" ? "The pay meets your rate" : pay.status === "low" ? `The pay is too low. Ask for $${fmt(pay.ask)}` : `Ask for $${fmt(pay.ask)}`}
          </div>
          <p style={{ margin: "8px 0 0", color: "#14181f", fontSize: 15 }}>
            {pay.perTotalMile != null && (
              <>Real pay: <b>{money(pay.perTotalMile)} a mile</b> over {fmt(pay.totalMiles)} total miles ({money(pay.perLoadedMile)} on loaded miles only). </>
            )}
            Your rate is {money(pay.target)} a mile.
          </p>
        </div>
      )}

      {say && (
        <div style={{ marginTop: 12, border: "1px solid #e2e5ea", borderRadius: 12, padding: 16 }}>
          <div style={{ fontWeight: 700, color: "#14181f", fontSize: 15 }}>What to tell the broker</div>
          <p style={{ margin: "8px 0 12px", color: "#14181f", fontSize: 15, lineHeight: 1.5 }}>{say}</p>
          <button type="button" style={smallBtn} onClick={copy}>Copy</button>
          {note && <span role="status" style={{ marginLeft: 10, fontSize: 13, color: "#166534" }}>{note}</span>}
        </div>
      )}

      <h2 style={h2}>My van</h2>
      <div style={grid}>
        <Field label="Space length" {...setVan("length")} />
        <Field label="Space width" hint="Between the wheel wells" {...setVan("width")} />
        <Field label="Space height" hint="Use the door if it's lower" {...setVan("height")} />
        <Field label="Most it can carry (lbs)" inputMode="decimal" {...setVan("maxWeight")} />
        <Field label="My rate ($ a mile)" inputMode="decimal" {...setVan("target")} />
      </div>
      <label style={check}>
        <input type="checkbox" checked={countEmpty} onChange={(e) => { setCountEmpty(e.target.checked); save(vanText, e.target.checked); }} />
        Count empty miles in my rate
      </label>
      <p style={{ fontSize: 12, color: "#6b7280", marginTop: 14 }}>
        Your van is remembered on this device only. Nothing you type here is sent to Nightlane. This is a guide: freight stays
        upright and is treated as square boxes. Measure your own van, go by your door-jamb sticker for weight, and get the
        sizes in writing before you book.
      </p>
    </div>
  );
}
