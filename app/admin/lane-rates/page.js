"use client";
import { useEffect, useMemo, useState } from "react";
import { EQUIPMENT, STATUSES, VAN_EQUIPMENT, summarizeLanes, ratePerMile, fmtRpm } from "../../../lib/laneRates";

const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local time

const blank = () => ({
  seen_date: today(), pickup_date: "", origin_city: "", origin_state: "", dest_city: "", dest_state: "",
  miles: "", pay_usd: "", weight_lbs: "", equipment: "cargo_van", status: "seen", source: "", notes: "",
});

const input = {
  padding: 8, background: "#ffffff", border: "1px solid #e2e5ea", borderRadius: 6,
  color: "#14181f", fontSize: 14, width: "100%", boxSizing: "border-box",
};
const label = { fontSize: 12, color: "#4b5568", display: "block", marginBottom: 4 };
const th = { textAlign: "left", fontSize: 12, color: "#4b5568", padding: "6px 8px", borderBottom: "1px solid #e2e5ea" };
const td = { fontSize: 13, color: "#14181f", padding: "6px 8px", borderBottom: "1px solid #f0f1f4" };

export default function LaneRateLog() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [form, setForm] = useState(blank());
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [includeLtl, setIncludeLtl] = useState(false);
  const [armedDelete, setArmedDelete] = useState(null);

  function load() {
    fetch("/api/admin/lane-rates")
      .then((r) => { if (r.status === 401) throw new Error("unauthorized"); return r.json(); })
      .then((d) => setRows(d.rows || []))
      .catch(() => setError("unauthorized"));
  }
  useEffect(load, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const liveRpm = Number(form.miles) > 0 && form.pay_usd !== "" ? Number(form.pay_usd) / Number(form.miles) : null;

  async function save(e) {
    e.preventDefault();
    setSaving(true); setMsg(null);
    const res = await fetch("/api/admin/lane-rates", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
    });
    const d = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) { setMsg({ bad: true, text: d.error || "Could not save." }); return; }
    setMsg({ bad: false, text: `Saved: ${form.origin_city}, ${form.origin_state.toUpperCase()} → ${form.dest_city}, ${form.dest_state.toUpperCase()} at ${fmtRpm(liveRpm)}` });
    setForm((f) => ({ ...blank(), seen_date: f.seen_date, equipment: f.equipment, source: f.source }));
    load();
  }

  async function remove(id) {
    if (armedDelete !== id) { setArmedDelete(id); return; }
    await fetch(`/api/admin/lane-rates/${id}`, { method: "DELETE" });
    setArmedDelete(null);
    load();
  }

  const lanes = useMemo(
    () => (rows ? summarizeLanes(rows, { equipment: includeLtl ? [...VAN_EQUIPMENT, "ltl_share"] : VAN_EQUIPMENT }) : []),
    [rows, includeLtl]
  );

  if (error === "unauthorized") {
    return (
      <div>
        <p style={{ color: "#991b1b" }}>Not logged in.</p>
        <a href="/admin" style={{ color: "#1d4ed8" }}>Go to admin login →</a>
      </div>
    );
  }
  if (!rows) return <p style={{ color: "#4b5568" }}>Loading...</p>;

  const vanCount = rows.filter((r) => VAN_EQUIPMENT.includes(r.equipment)).length;

  return (
    <div>
      <h1 style={{ color: "#14181f" }}>Lane Rate Log</h1>
      <p style={{ color: "#4b5568", marginBottom: 12 }}>
        <a href="/admin/carriers" style={{ color: "#1d4ed8" }}>← Carrier Review</a>
      </p>
      <p style={{ color: "#4b5568", marginBottom: 20 }}>
        Your own record of van rates you see, quote or book. Type each one in; nothing is copied from a
        loadboard. Averages count cargo vans and Sprinters only, per state-to-state lane.
      </p>

      <form onSubmit={save} style={{ background: "#f7f8fa", border: "1px solid #e2e5ea", borderRadius: 12, padding: 16, marginBottom: 24 }}>
        <h2 style={{ color: "#14181f", fontSize: 16, marginTop: 0 }}>Add a load</h2>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 2fr 1fr", gap: 10, marginBottom: 10 }}>
          <div><span style={label}>Pickup city</span><input style={input} value={form.origin_city} onChange={set("origin_city")} placeholder="Denver" required /></div>
          <div><span style={label}>State</span><input style={input} value={form.origin_state} onChange={set("origin_state")} placeholder="CO" maxLength={2} required /></div>
          <div><span style={label}>Delivery city</span><input style={input} value={form.dest_city} onChange={set("dest_city")} placeholder="Dallas" required /></div>
          <div><span style={label}>State</span><input style={input} value={form.dest_state} onChange={set("dest_state")} placeholder="TX" maxLength={2} required /></div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10, marginBottom: 10 }}>
          <div><span style={label}>Miles</span><input style={input} type="number" min="1" value={form.miles} onChange={set("miles")} required /></div>
          <div><span style={label}>Pay ($)</span><input style={input} type="number" min="0" step="0.01" value={form.pay_usd} onChange={set("pay_usd")} required /></div>
          <div><span style={label}>Weight (lbs)</span><input style={input} type="number" min="0" value={form.weight_lbs} onChange={set("weight_lbs")} /></div>
          <div><span style={label}>Per mile</span><div style={{ ...input, background: "transparent", border: "none", fontWeight: 700 }}>{fmtRpm(liveRpm)}</div></div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10, marginBottom: 10 }}>
          <div><span style={label}>Equipment</span>
            <select style={input} value={form.equipment} onChange={set("equipment")}>
              {Object.entries(EQUIPMENT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select></div>
          <div><span style={label}>Status</span>
            <select style={input} value={form.status} onChange={set("status")}>
              {Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select></div>
          <div><span style={label}>Date seen</span><input style={input} type="date" value={form.seen_date} onChange={set("seen_date")} /></div>
          <div><span style={label}>Pickup date</span><input style={input} type="date" value={form.pickup_date} onChange={set("pickup_date")} /></div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 3fr", gap: 10, marginBottom: 12 }}>
          <div><span style={label}>Source</span><input style={input} value={form.source} onChange={set("source")} placeholder="123Loadboard" /></div>
          <div><span style={label}>Notes (no broker names needed)</span><input style={input} value={form.notes} onChange={set("notes")} /></div>
        </div>
        <button type="submit" disabled={saving} style={{
          background: "#1d4ed8", color: "#fff", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer",
        }}>{saving ? "Saving..." : "Save load"}</button>
        {msg && <span style={{ marginLeft: 12, fontSize: 13, color: msg.bad ? "#991b1b" : "#166534" }}>{msg.text}</span>}
      </form>

      <h2 style={{ color: "#14181f", fontSize: 16 }}>Your lanes</h2>
      <label style={{ fontSize: 13, color: "#4b5568", display: "block", marginBottom: 8 }}>
        <input type="checkbox" checked={includeLtl} onChange={(e) => setIncludeLtl(e.target.checked)} /> Include LTL shares (not full van rates)
      </label>
      {lanes.length === 0 ? (
        <p style={{ color: "#4b5568" }}>
          {vanCount === 0 ? "No cargo van loads logged yet. Add the next one you see." : "Nothing to show with this filter."}
        </p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 24 }}>
          <thead><tr>
            <th style={th}>Lane</th><th style={th}>Loads</th><th style={th}>Booked</th><th style={th}>Average</th>
            <th style={th}>Low – High</th><th style={th}>Avg miles</th><th style={th}>Last seen</th>
          </tr></thead>
          <tbody>
            {lanes.map((l) => (
              <tr key={l.lane}>
                <td style={{ ...td, fontWeight: 700 }}>{l.origin_state} → {l.dest_state}</td>
                <td style={td}>{l.count}{l.count < 3 && <span style={{ color: "#92400e" }}> (thin)</span>}</td>
                <td style={td}>{l.booked_count}</td>
                <td style={{ ...td, fontWeight: 700 }}>{fmtRpm(l.avg_rpm)}</td>
                <td style={td}>{fmtRpm(l.low_rpm)} – {fmtRpm(l.high_rpm)}</td>
                <td style={td}>{l.avg_miles}</td>
                <td style={td}>{l.last_seen}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2 style={{ color: "#14181f", fontSize: 16 }}>All entries ({rows.length})</h2>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr>
          <th style={th}>Seen</th><th style={th}>From</th><th style={th}>To</th><th style={th}>Miles</th>
          <th style={th}>Pay</th><th style={th}>Per mile</th><th style={th}>Type</th><th style={th}>Status</th><th style={th}></th>
        </tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} title={r.notes || ""}>
              <td style={td}>{r.seen_date}</td>
              <td style={td}>{r.origin_city}, {r.origin_state}</td>
              <td style={td}>{r.dest_city}, {r.dest_state}</td>
              <td style={td}>{r.miles}</td>
              <td style={td}>${Number(r.pay_usd).toLocaleString()}</td>
              <td style={{ ...td, fontWeight: 700 }}>{fmtRpm(ratePerMile(r))}</td>
              <td style={td}>{r.equipment === "ltl_share" ? "LTL share" : EQUIPMENT[r.equipment] || r.equipment}</td>
              <td style={td}>{STATUSES[r.status] || r.status}</td>
              <td style={td}>
                <button onClick={() => remove(r.id)} style={{
                  background: "transparent", border: "1px solid #991b1b", color: "#991b1b", borderRadius: 6, fontSize: 11, padding: "2px 8px", cursor: "pointer",
                }}>{armedDelete === r.id ? "Tap again to delete" : "Delete"}</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
