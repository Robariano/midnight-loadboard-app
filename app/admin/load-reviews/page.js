"use client";
import { useEffect, useState } from "react";
import { EQUIPMENT } from "../../../lib/laneRates";
import { VERDICTS, VERDICT_COLORS, fmtReviewDate } from "../../../lib/loadReviews";

const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local time

const blank = () => ({
  review_date: today(), origin_city: "", origin_state: "", dest_city: "", dest_state: "",
  miles: "", pay_usd: "", weight_lbs: "", equipment: "cargo_van", verdict: "pass", counter_usd: "",
  note: "", video_url: "", add_to_lane_log: true,
});

const input = {
  padding: 8, background: "#ffffff", border: "1px solid #e2e5ea", borderRadius: 6,
  color: "#14181f", fontSize: 14, width: "100%", boxSizing: "border-box",
};
const label = { fontSize: 12, color: "#4b5568", display: "block", marginBottom: 4 };
const th = { textAlign: "left", fontSize: 12, color: "#4b5568", padding: "6px 8px", borderBottom: "1px solid #e2e5ea" };
const td = { fontSize: 13, color: "#14181f", padding: "6px 8px", borderBottom: "1px solid #f0f1f4", verticalAlign: "top" };

export default function AdminLoadReviews() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [form, setForm] = useState(blank());
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [armedDelete, setArmedDelete] = useState(null);

  function load() {
    fetch("/api/admin/load-reviews")
      .then((r) => { if (r.status === 401) throw new Error("unauthorized"); return r.json(); })
      .then((d) => { if (d.error) throw new Error(d.error); setRows(d.rows || []); })
      .catch((e) => setError(e.message === "unauthorized" ? "unauthorized" : e.message));
  }
  useEffect(load, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const rpm = Number(form.miles) > 0 && form.pay_usd !== "" ? Number(form.pay_usd) / Number(form.miles) : null;

  async function save(e) {
    e.preventDefault();
    setSaving(true); setMsg(null);
    const res = await fetch("/api/admin/load-reviews", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
    });
    const d = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) { setMsg({ bad: true, text: d.error || "Could not save." }); return; }
    setMsg({ bad: false, text: `Saved and published${d.laneLogged ? ", and added to the Lane Rate Log" : ""}.` });
    setForm(blank());
    load();
  }

  async function togglePublished(r) {
    await fetch(`/api/admin/load-reviews/${r.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ published: !r.published }),
    });
    load();
  }

  async function remove(id) {
    if (armedDelete !== id) { setArmedDelete(id); return; }
    await fetch(`/api/admin/load-reviews/${id}`, { method: "DELETE" });
    setArmedDelete(null);
    load();
  }

  if (error === "unauthorized") {
    return (
      <div>
        <p style={{ color: "#991b1b" }}>Not logged in.</p>
        <a href="/admin" style={{ color: "#1d4ed8" }}>Go to admin login →</a>
      </div>
    );
  }
  if (error) return <p style={{ color: "#991b1b" }}>Couldn't load reviews: {error}. Has the load_reviews table been created in Supabase?</p>;
  if (!rows) return <p style={{ color: "#4b5568" }}>Loading...</p>;

  return (
    <div>
      <h1 style={{ color: "#14181f" }}>Load Reviews</h1>
      <p style={{ color: "#4b5568", marginBottom: 12 }}>
        <a href="/admin/carriers" style={{ color: "#1d4ed8" }}>← Carrier Review</a>{" · "}
        <a href="/admin/lane-rates" style={{ color: "#1d4ed8" }}>Lane Rate Log</a>{" · "}
        <a href="/load-reviews" style={{ color: "#1d4ed8" }}>Public page</a>
      </p>
      <p style={{ color: "#4b5568", marginBottom: 20 }}>
        Add each load you break down in a video. It shows on the public page as a past example. No broker names,
        phone numbers or emails.
      </p>

      <form onSubmit={save} style={{ background: "#f7f8fa", border: "1px solid #e2e5ea", borderRadius: 12, padding: 16, marginBottom: 24 }}>
        <h2 style={{ color: "#14181f", fontSize: 16, marginTop: 0 }}>Add a review</h2>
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
          <div><span style={label}>Per mile</span><div style={{ ...input, background: "transparent", border: "none", fontWeight: 700 }}>{rpm == null ? "–" : `$${rpm.toFixed(2)}`}</div></div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10, marginBottom: 10 }}>
          <div><span style={label}>Equipment</span>
            <select style={input} value={form.equipment} onChange={set("equipment")}>
              {Object.entries(EQUIPMENT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select></div>
          <div><span style={label}>Verdict</span>
            <select style={input} value={form.verdict} onChange={set("verdict")}>
              {Object.entries(VERDICTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select></div>
          <div><span style={label}>Counter at ($)</span><input style={input} type="number" min="0" step="0.01" value={form.counter_usd} onChange={set("counter_usd")} disabled={form.verdict !== "counter"} /></div>
          <div><span style={label}>Video date</span><input style={input} type="date" value={form.review_date} onChange={set("review_date")} /></div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 10, marginBottom: 10 }}>
          <div><span style={label}>YouTube link</span><input style={input} value={form.video_url} onChange={set("video_url")} placeholder="https://youtu.be/..." /></div>
          <div><span style={label}>One-line reason (shown publicly)</span><input style={input} value={form.note} onChange={set("note")} maxLength={400} placeholder="About 24 cents a mile. Fuel alone is about 20." /></div>
        </div>
        <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, color: "#4b5568", marginBottom: 12 }}>
          <input type="checkbox" checked={form.add_to_lane_log} onChange={set("add_to_lane_log")} /> Also add to the Lane Rate Log
        </label>
        <button type="submit" disabled={saving} style={{ background: "#1d4ed8", color: "#fff", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer" }}>
          {saving ? "Saving..." : "Save review"}
        </button>
        {msg && <span style={{ marginLeft: 12, fontSize: 14, color: msg.bad ? "#991b1b" : "#166534" }}>{msg.text}</span>}
      </form>

      <h2 style={{ color: "#14181f", fontSize: 16 }}>Reviews ({rows.length})</h2>
      {rows.length === 0 ? <p style={{ color: "#4b5568" }}>None yet.</p> : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr>
            <th style={th}>Date</th><th style={th}>Lane</th><th style={th}>Miles</th><th style={th}>Pay</th><th style={th}>Per mile</th>
            <th style={th}>Verdict</th><th style={th}>Video</th><th style={th}>Public</th><th style={th}></th>
          </tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td style={td}>{fmtReviewDate(r.review_date)}</td>
                <td style={td}>{r.origin_city}, {r.origin_state} → {r.dest_city}, {r.dest_state}</td>
                <td style={td}>{Number(r.miles).toLocaleString("en-US")}</td>
                <td style={td}>${Number(r.pay_usd).toLocaleString("en-US")}</td>
                <td style={td}>${(Number(r.pay_usd) / Number(r.miles)).toFixed(2)}</td>
                <td style={{ ...td, color: VERDICT_COLORS[r.verdict], fontWeight: 700 }}>{VERDICTS[r.verdict]}</td>
                <td style={td}>{r.video_url ? <a href={r.video_url} target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8" }}>Watch</a> : "–"}</td>
                <td style={td}>
                  <button type="button" onClick={() => togglePublished(r)} style={{ fontSize: 12, padding: "3px 8px", cursor: "pointer" }}>
                    {r.published ? "Shown · hide" : "Hidden · show"}
                  </button>
                </td>
                <td style={td}>
                  <button type="button" onClick={() => remove(r.id)} style={{ fontSize: 12, padding: "3px 8px", cursor: "pointer", color: armedDelete === r.id ? "#fff" : "#991b1b", background: armedDelete === r.id ? "#991b1b" : "#fff", border: "1px solid #991b1b", borderRadius: 4 }}>
                    {armedDelete === r.id ? "Click again to delete" : "Delete"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
