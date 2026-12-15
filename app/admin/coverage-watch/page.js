"use client";
import { useEffect, useState } from "react";
import { daysUntil } from "../../../lib/coverageWatch";

// Admin: insurance date reminders for carriers Rob dispatches. Nightlane
// emails Rob 30 days, 7 days and on the day each date arrives.

const input = {
  width: "100%", padding: "10px 12px", fontSize: 15, borderRadius: 8,
  border: "1px solid #e2e5ea", background: "#ffffff", color: "#14181f", boxSizing: "border-box",
};
const card = { background: "#ffffff", border: "1px solid #e2e5ea", borderRadius: 12, padding: 16, marginBottom: 14 };
const label = { fontSize: 13, color: "#4b5568", display: "grid", gap: 4 };
const btn = (bg, color = "#fff") => ({
  background: bg, color, border: "none", borderRadius: 8, padding: "9px 14px",
  fontSize: 14, fontWeight: 700, cursor: "pointer",
});

function whenText(dateStr) {
  const n = daysUntil(dateStr);
  if (n === null) return "not set";
  if (n > 1) return `${dateStr} (in ${n} days)`;
  if (n === 1) return `${dateStr} (tomorrow)`;
  if (n === 0) return `${dateStr} (today)`;
  return `${dateStr} (passed)`;
}

function color(dateStr) {
  const n = daysUntil(dateStr);
  if (n === null) return "#4b5568";
  if (n < 0) return "#991b1b";
  if (n <= 30) return "#b45309";
  return "#166534";
}

function NewWatch({ onCreated }) {
  const empty = { carrier_name: "", dot_number: "", policy_expires: "", confirmed_through: "", note: "" };
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function create(e) {
    e.preventDefault();
    setSaving(true); setErr(null);
    const res = await fetch("/api/admin/coverage-watch", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
    });
    const d = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) { setErr(d.error || "Couldn't save."); return; }
    setForm(empty);
    onCreated();
  }

  return (
    <form onSubmit={create} style={card}>
      <h2 style={{ fontSize: 17, margin: "0 0 10px", color: "#14181f" }}>Add a carrier</h2>
      <div style={{ display: "grid", gap: 8 }}>
        <input style={input} placeholder="Carrier name (e.g. Galvanized Express LLC)" value={form.carrier_name} onChange={set("carrier_name")} aria-label="Carrier name" />
        <input style={input} placeholder="DOT number (optional)" value={form.dot_number} onChange={set("dot_number")} aria-label="DOT number" inputMode="numeric" />
        <label style={label}>Insurance policy ends (from the COI)
          <input type="date" style={input} value={form.policy_expires} onChange={set("policy_expires")} />
        </label>
        <label style={label}>Nightlane coverage confirmation ends (the date you used when you confirmed with the agent)
          <input type="date" style={input} value={form.confirmed_through} onChange={set("confirmed_through")} />
        </label>
        <input style={input} placeholder="Note (optional), e.g. agent's name. No policy numbers needed." value={form.note} onChange={set("note")} aria-label="Note" />
        <button type="submit" disabled={saving || !form.carrier_name.trim()} style={{ ...btn("#1d4ed8"), opacity: form.carrier_name.trim() ? 1 : 0.5 }}>
          {saving ? "Saving…" : "Start reminders"}
        </button>
        {err && <p style={{ color: "#991b1b", margin: 0, fontSize: 13 }}>{err}</p>}
      </div>
    </form>
  );
}

function WatchCard({ watch, onChanged }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    policy_expires: watch.policy_expires || "", confirmed_through: watch.confirmed_through || "", note: watch.note || "",
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(body) {
    setSaving(true); setMsg(null);
    const res = await fetch(`/api/admin/coverage-watch/${watch.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const d = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) { setMsg(d.error || "Couldn't save."); return; }
    setEditing(false);
    onChanged();
  }

  return (
    <div style={{ ...card, opacity: watch.active ? 1 : 0.6 }}>
      <div style={{ fontSize: 17, fontWeight: 800, color: "#14181f" }}>
        {watch.carrier_name}{watch.dot_number ? ` · DOT ${watch.dot_number}` : ""}
      </div>
      {!watch.active && <div style={{ fontSize: 13, color: "#991b1b" }}>Reminders off</div>}
      <div style={{ fontSize: 14, marginTop: 6 }}>
        <div>Policy ends: <b style={{ color: color(watch.policy_expires) }}>{whenText(watch.policy_expires)}</b></div>
        <div>Coverage confirmation ends: <b style={{ color: color(watch.confirmed_through) }}>{whenText(watch.confirmed_through)}</b></div>
        {watch.note && <div style={{ color: "#4b5568", fontSize: 13 }}>{watch.note}</div>}
      </div>
      {(watch.pending_cancellations || []).length > 0 && (
        <div style={{ marginTop: 10, padding: "10px 12px", borderRadius: 8, background: "#fdecec", color: "#991b1b", fontSize: 14 }}>
          <b>Cancellation pending (FMCSA)</b>
          {watch.pending_cancellations.map((c, i) => (
            <div key={i}>{c.insurer}: {c.typeLabel} cancels {whenText(c.cancelDate)}</div>
          ))}
          <div style={{ fontSize: 13, marginTop: 4 }}>
            New insurance proofs are off for this carrier. Call the carrier and their agent before dispatching past that date.
          </div>
        </div>
      )}
      {watch.dot_number && watch.cancellations_checked_at && !(watch.pending_cancellations || []).length && (
        <div style={{ fontSize: 12, color: "#4b5568", marginTop: 6 }}>
          No insurance cancellation on file with FMCSA (checked {watch.cancellations_checked_at.slice(0, 10)})
        </div>
      )}

      {editing ? (
        <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
          <label style={label}>Insurance policy ends
            <input type="date" style={input} value={form.policy_expires} onChange={set("policy_expires")} />
          </label>
          <label style={label}>Coverage confirmation ends
            <input type="date" style={input} value={form.confirmed_through} onChange={set("confirmed_through")} />
          </label>
          <input style={input} value={form.note} onChange={set("note")} placeholder="Note (optional)" aria-label="Note" />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button onClick={() => save(form)} disabled={saving} style={btn("#14181f")}>{saving ? "Saving…" : "Save dates"}</button>
            <button onClick={() => setEditing(false)} style={btn("#f2f4f7", "#14181f")}>Cancel</button>
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
          <button onClick={() => setEditing(true)} style={btn("#e8eefc", "#1d4ed8")}>Update dates</button>
          <button onClick={() => save({ active: !watch.active })} disabled={saving} style={btn("#f2f4f7", "#14181f")}>
            {watch.active ? "Turn reminders off" : "Turn reminders on"}
          </button>
        </div>
      )}
      {msg && <p style={{ fontSize: 13, color: "#991b1b", margin: "8px 0 0" }}>{msg}</p>}
    </div>
  );
}

export default function CoverageWatchAdmin() {
  const [watches, setWatches] = useState(null);
  const [err, setErr] = useState(null);

  async function load() {
    const res = await fetch("/api/admin/coverage-watch");
    if (res.status === 401) { window.location.href = "/admin"; return; }
    const d = await res.json().catch(() => ({}));
    if (!res.ok) { setErr(d.error || "Couldn't load."); return; }
    setWatches(d.watches);
  }
  useEffect(() => { load(); }, []);

  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>
      <h1 style={{ color: "#14181f", fontSize: 22 }}>Coverage Watch</h1>
      <p style={{ color: "#4b5568", fontSize: 14, marginTop: -6 }}>
        Nightlane emails you 30 days and 7 days before each date, and on the day. With a DOT number, it also checks FMCSA every day for an insurance cancellation the insurer has filed. When you re-confirm with the agent, update the dates here.
      </p>
      <NewWatch onCreated={load} />
      {err && <p style={{ color: "#991b1b" }}>{err}</p>}
      {watches === null && !err && <p style={{ color: "#4b5568" }}>Loading…</p>}
      {watches && watches.length === 0 && <p style={{ color: "#4b5568" }}>No carriers yet.</p>}
      {watches && watches.map((w) => <WatchCard key={w.id + w.updated_at} watch={w} onChanged={load} />)}
    </div>
  );
}
