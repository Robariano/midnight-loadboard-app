"use client";
import { useState } from "react";

// Brand-new small carriers from FMCSA, newest first, for Rob to call.
// Nothing is sent from here.
const ALL_STATES = ["CO", "NM", "AZ", "UT", "TX", "OK", "KS", "NE", "WY", "NV", "CA"];
const START = ["CO", "NM", "AZ", "UT", "TX"];

const btn = {
  padding: "10px 14px", borderRadius: 8, fontWeight: 700, fontSize: 14, cursor: "pointer",
  border: "1px solid #1d4ed8", background: "#1d4ed8", color: "#fff", textDecoration: "none", display: "inline-block",
};
const card = { background: "#f7f8fa", border: "1px solid #e2e5ea", borderRadius: 12, padding: 14, marginBottom: 10 };

const SCRIPT =
  "Hi, is this [name]? This is Rob with Steady Wake Dispatch in Durango. I saw you just got your MC, congrats. " +
  "Quick question: are brokers giving you a hard time about being new? ... That's what I help with. I work with new " +
  "authorities, check every broker before booking, and your first load is free so you can see how I work. " +
  "Would it help if I sent you a couple of loads that fit your truck this week?";

export default function NewCarriers() {
  const [states, setStates] = useState(START);
  const [days, setDays] = useState(60);
  const [maxTrucks, setMaxTrucks] = useState(3);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [onlyPhone, setOnlyPhone] = useState(true);

  const toggle = (s) => setStates((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));

  async function load() {
    setBusy(true);
    setResult(null);
    try {
      const q = new URLSearchParams({ states: states.join(","), days: String(days), maxTrucks: String(maxTrucks) });
      const res = await fetch(`/api/admin/new-carriers?${q}`);
      const data = await res.json().catch(() => ({}));
      setResult(res.ok ? data : { error: data.error || "Something went wrong.", needsLogin: res.status === 401 });
    } catch {
      setResult({ error: "Something went wrong. Check your connection and try again." });
    }
    setBusy(false);
  }

  const list = (result?.carriers || []).filter((c) => !onlyPhone || c.phone);

  return (
    <div style={{ maxWidth: 640 }}>
      <p style={{ margin: "0 0 8px" }}><a href="/admin/carriers" style={{ color: "#1d4ed8" }}>&larr; Admin</a></p>
      <h1 style={{ color: "#14181f", margin: "0 0 6px" }}>New carriers to call</h1>
      <p style={{ color: "#4b5568", margin: "0 0 14px", fontSize: 14 }}>
        Active for-hire carriers with an MC number, newest first, from FMCSA&apos;s public records (updated daily).
        Nothing is sent from this page. Call during business hours. Don&apos;t mass-text or mass-email these numbers.
      </p>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
        {ALL_STATES.map((s) => (
          <button key={s} type="button" onClick={() => toggle(s)} style={{
            padding: "8px 10px", borderRadius: 8, fontWeight: 700, cursor: "pointer", fontSize: 14,
            border: states.includes(s) ? "2px solid #1d4ed8" : "1px solid #e2e5ea",
            background: states.includes(s) ? "#eff4ff" : "#fff", color: "#14181f",
          }}>{s}</button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", marginBottom: 12, fontSize: 14 }}>
        <label>Added in the last{" "}
          <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
            {[30, 60, 90].map((d) => <option key={d} value={d}>{d} days</option>)}
          </select>
        </label>
        <label>Up to{" "}
          <select value={maxTrucks} onChange={(e) => setMaxTrucks(Number(e.target.value))}>
            {[1, 2, 3, 5].map((n) => <option key={n} value={n}>{n} {n === 1 ? "truck" : "trucks"}</option>)}
          </select>
        </label>
        <label><input type="checkbox" checked={onlyPhone} onChange={(e) => setOnlyPhone(e.target.checked)} /> Only with a phone</label>
      </div>
      <button type="button" onClick={load} disabled={busy || !states.length} style={{ ...btn, width: "100%", padding: 14, fontSize: 16, opacity: busy ? 0.6 : 1 }}>
        {busy ? "Loading…" : "Get the list"}
      </button>

      <details style={{ margin: "14px 0", fontSize: 14, color: "#374151" }}>
        <summary style={{ cursor: "pointer", fontWeight: 700 }}>What to say when you call</summary>
        <p style={{ lineHeight: 1.6 }}>{SCRIPT}</p>
        <p style={{ lineHeight: 1.6 }}>If they say no: &quot;No problem. Can I check back in a month?&quot; Then thank them and hang up.</p>
      </details>

      {result?.error && (
        <p style={{ color: "#991b1b", marginTop: 14 }}>
          {result.error}{" "}
          {result.needsLogin && <a href="/admin" style={{ color: "#1d4ed8" }}>Log in &rarr;</a>}
        </p>
      )}

      {result?.carriers && (
        <p style={{ color: "#4b5568", fontSize: 14 }}>
          {list.length} carriers{onlyPhone ? " with a phone number" : ""}.
          {result.carriers.length === 0 && " Try more states or 90 days."}
        </p>
      )}

      {list.map((c) => (
        <div key={c.dot} style={card}>
          <p style={{ margin: "0 0 2px", fontWeight: 700, fontSize: 16, color: "#14181f" }}>{c.name || "Name not on file"}</p>
          <p style={{ margin: "0 0 8px", fontSize: 13, color: "#4b5568" }}>
            {[c.city, c.state].filter(Boolean).join(", ")} · Added {c.added} · {c.trucks ?? "?"} {c.trucks === 1 ? "truck" : "trucks"}
            {c.officer ? ` · ${c.officer}` : ""} · MC {c.mc || "?"} · DOT {c.dot}
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {c.phone && <a href={`tel:${c.phone.replace(/\D/g, "")}`} style={btn}>📞 {c.phone}</a>}
            {c.email && <a href={`mailto:${c.email}`} style={{ ...btn, background: "#fff", color: "#1d4ed8" }}>✉️ Email</a>}
            <a href={`https://safer.fmcsa.dot.gov/query.asp?searchtype=ANY&query_type=queryCarrierSnapshot&query_param=USDOT&query_string=${c.dot}`}
              target="_blank" rel="noopener noreferrer" style={{ ...btn, background: "#fff", color: "#1d4ed8" }}>SAFER</a>
          </div>
        </div>
      ))}
    </div>
  );
}
