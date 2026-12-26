"use client";
import { useEffect, useState } from "react";
import { ANSWERS, buildQuestions, status, inviteText } from "../../../lib/agentConfirm";

const blank = () => ({
  carrier_name: "", dot: "", agent_name: "", agent_phone: "", agent_email: "",
  policy_through: "", min_liability: "1,000,000", min_cargo: "100,000", vins: "", drivers: "", consent_on_file: false,
});

const input = { padding: 8, background: "#fff", border: "1px solid #e2e5ea", borderRadius: 6, color: "#14181f", fontSize: 14, width: "100%", boxSizing: "border-box" };
const label = { fontSize: 12, color: "#4b5568", display: "block", marginBottom: 4 };
const STATUS = {
  waiting: ["Waiting for the agent", "#92400e"],
  expired: ["Expired, no answer", "#6b7280"],
  confirmed: ["Confirmed: all Yes", "#166534"],
  partial: ["Some \"Not sure\": call the agent", "#92400e"],
  problem: ["A \"No\": don't dispatch until it's fixed", "#991b1b"],
};
const ANSWER_COLOR = { yes: "#166534", no: "#991b1b", unsure: "#92400e" };

function SendButtons({ row }) {
  const [note, setNote] = useState("");
  const link = `${window.location.origin}/agent-confirm/${row.token}`;
  const text = inviteText(row, link);
  const btn = { padding: "7px 12px", borderRadius: 6, border: "1px solid #d1d5db", background: "#fff", color: "#14181f", fontSize: 13, fontWeight: 600, cursor: "pointer", textDecoration: "none" };
  const copy = async (what, lbl) => {
    try { await navigator.clipboard.writeText(what); setNote(`${lbl} copied.`); } catch { setNote("Couldn't copy."); }
    setTimeout(() => setNote(""), 3000);
  };
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center", marginTop: 8 }}>
      {row.agent_phone && <a href={`sms:${row.agent_phone.replace(/[^\d+]/g, "")}?&body=${encodeURIComponent(text)}`} style={{ ...btn, background: "#15803d", color: "#fff", border: 0 }}>Text it</a>}
      {row.agent_email && <a href={`mailto:${row.agent_email}?subject=${encodeURIComponent(`Coverage confirmation for ${row.carrier_name}`)}&body=${encodeURIComponent(text)}`} style={{ ...btn, background: "#1d4ed8", color: "#fff", border: 0 }}>Email it</a>}
      <button type="button" style={btn} onClick={() => copy(text, "Message")}>Copy message</button>
      <button type="button" style={btn} onClick={() => copy(link, "Link")}>Copy link</button>
      {note && <span style={{ fontSize: 12, color: "#166534" }}>{note}</span>}
    </div>
  );
}

function Request({ row }) {
  const st = status(row);
  const [txt, color] = STATUS[st];
  const questions = buildQuestions(row);
  return (
    <div style={{ border: "1px solid #e2e5ea", borderLeft: `4px solid ${color}`, borderRadius: 10, padding: 12, marginBottom: 12, background: "#fff" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
        <strong style={{ color: "#14181f" }}>{row.carrier_name}{row.dot ? ` · DOT ${row.dot}` : ""}</strong>
        <span style={{ color, fontWeight: 700, fontSize: 13 }}>{txt}</span>
      </div>
      <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>
        Agent: {[row.agent_name, row.agent_phone, row.agent_email].filter(Boolean).join(" · ")} · sent {new Date(row.created_at).toLocaleDateString()}
      </div>
      <ol style={{ margin: "8px 0 0", paddingLeft: 20, fontSize: 13, color: "#14181f", lineHeight: 1.6 }}>
        {questions.map((q) => {
          const a = row.answers?.[q.key];
          return (
            <li key={q.key}>
              {q.text}{" "}
              {a ? <strong style={{ color: ANSWER_COLOR[a] }}>{ANSWERS[a]}</strong> : <span style={{ color: "#9ca3af" }}>(no answer yet)</span>}
            </li>
          );
        })}
      </ol>
      {row.answered_at && (
        <div style={{ fontSize: 12, color: "#4b5568", marginTop: 6 }}>
          Answered by <strong>{row.answered_name}</strong>{row.answered_agency ? ` (${row.answered_agency})` : ""} on {new Date(row.answered_at).toLocaleString()}.
          {row.answered_note ? <> Note: &ldquo;{row.answered_note}&rdquo;</> : null}
        </div>
      )}
      {st === "waiting" && <SendButtons row={row} />}
    </div>
  );
}

export default function AdminAgentConfirm() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [form, setForm] = useState(blank());
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  function load() {
    fetch("/api/admin/agent-confirms")
      .then((r) => { if (r.status === 401) throw new Error("unauthorized"); return r.json(); })
      .then((d) => { if (d.error) throw new Error(d.error); setRows(d.rows || []); })
      .catch((e) => setError(e.message));
  }
  useEffect(load, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  async function save(e) {
    e.preventDefault();
    setSaving(true); setMsg(null);
    const res = await fetch("/api/admin/agent-confirms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const d = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) { setMsg({ bad: true, text: d.error || "Could not create the link." }); return; }
    setMsg({ bad: false, text: "Link created. Use Text it or Email it below to send it yourself." });
    setForm(blank());
    load();
  }

  if (error === "unauthorized") {
    return (<div><p style={{ color: "#991b1b" }}>Not logged in.</p><a href="/admin" style={{ color: "#1d4ed8" }}>Go to admin login →</a></div>);
  }
  if (error) return <p style={{ color: "#991b1b" }}>Couldn&apos;t load: {error}. Has the agent_confirms table been created in Supabase?</p>;
  if (!rows) return <p style={{ color: "#4b5568" }}>Loading...</p>;

  return (
    <div>
      <h1 style={{ color: "#14181f" }}>Agent confirm</h1>
      <p style={{ color: "#4b5568", marginBottom: 12 }}>
        <a href="/admin/carriers" style={{ color: "#1d4ed8" }}>← Carrier Review</a>{" · "}
        <a href="/admin/coi-check" style={{ color: "#1d4ed8" }}>COI check</a>
      </p>
      <div style={{ background: "#fef3e2", border: "1px solid #f5d999", borderRadius: 10, padding: "10px 14px", marginBottom: 16, fontSize: 13, color: "#92400e", lineHeight: 1.5 }}>
        Send this only to a phone or email you got from the <strong>insurance company</strong> (its website or agent finder),
        never one from the carrier or the COI. Call each new agent once first to make sure they&apos;re OK getting these.
        A &ldquo;Yes&rdquo; here is the agent&apos;s answer, not a signed document: keep making the call when anything looks off.
      </div>

      <form onSubmit={save} style={{ background: "#f7f8fa", border: "1px solid #e2e5ea", borderRadius: 12, padding: 16, marginBottom: 24 }}>
        <h2 style={{ color: "#14181f", fontSize: 16, marginTop: 0 }}>New confirmation link</h2>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 10, marginBottom: 10 }}>
          <div><span style={label}>Carrier name (as on the policy)</span><input style={input} value={form.carrier_name} onChange={set("carrier_name")} required /></div>
          <div><span style={label}>USDOT</span><input style={input} value={form.dot} onChange={set("dot")} inputMode="numeric" /></div>
          <div><span style={label}>Coverage needed through</span><input style={input} type="date" value={form.policy_through} onChange={set("policy_through")} required /></div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 10 }}>
          <div><span style={label}>Agent name</span><input style={input} value={form.agent_name} onChange={set("agent_name")} /></div>
          <div><span style={label}>Agent phone (from the insurer)</span><input style={input} value={form.agent_phone} onChange={set("agent_phone")} inputMode="tel" /></div>
          <div><span style={label}>Agent email (from the insurer)</span><input style={input} value={form.agent_email} onChange={set("agent_email")} inputMode="email" /></div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
          <div><span style={label}>Auto liability at least ($, optional)</span><input style={input} value={form.min_liability} onChange={set("min_liability")} /></div>
          <div><span style={label}>Cargo at least ($, optional)</span><input style={input} value={form.min_cargo} onChange={set("min_cargo")} /></div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
          <div><span style={label}>Van VINs (comma separated)</span><input style={input} value={form.vins} onChange={set("vins")} /></div>
          <div><span style={label}>Driver names (comma separated)</span><input style={input} value={form.drivers} onChange={set("drivers")} /></div>
        </div>
        <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, color: "#14181f", marginBottom: 12 }}>
          <input type="checkbox" checked={form.consent_on_file} onChange={set("consent_on_file")} />
          The carrier gave written OK to contact their insurance agent (if the agent says yes, it also shows on the carrier&apos;s public Nightlane link, counts only)
        </label>
        <button type="submit" disabled={saving} style={{ background: "#1d4ed8", color: "#fff", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer" }}>
          {saving ? "Creating..." : "Create link"}
        </button>
        {msg && <span style={{ marginLeft: 12, fontSize: 14, color: msg.bad ? "#991b1b" : "#166534" }}>{msg.text}</span>}
      </form>

      <h2 style={{ color: "#14181f", fontSize: 16 }}>Links ({rows.length})</h2>
      {rows.length === 0 ? <p style={{ color: "#4b5568" }}>None yet.</p> : rows.map((r) => <Request key={r.id} row={r} />)}
    </div>
  );
}
