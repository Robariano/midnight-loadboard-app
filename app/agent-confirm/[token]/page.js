"use client";
import { useEffect, useState } from "react";
import { ANSWERS } from "../../../lib/agentConfirm";

const box = { background: "#fff", border: "1px solid #e2e5ea", borderRadius: 12, padding: 16, marginBottom: 12 };
const input = { width: "100%", padding: 12, background: "#f7f8fa", border: "1px solid #e2e5ea", borderRadius: 8, fontSize: 16, color: "#14181f", boxSizing: "border-box" };
const COLORS = { yes: "#15803d", no: "#b91c1c", unsure: "#92400e" };

export default function AgentConfirm({ params }) {
  const [info, setInfo] = useState(null);
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState({});
  const [name, setName] = useState("");
  const [agency, setAgency] = useState("");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    fetch(`/api/agent-confirm/${params.token}`)
      .then(async (r) => ({ ok: r.ok, d: await r.json().catch(() => ({})) }))
      .then(({ ok, d }) => {
        if (d.done) setDone(true);
        else if (!ok) setError(d.error || "This link isn't valid.");
        else setInfo(d);
      })
      .catch(() => setError("Couldn't load. Check your connection and try again."));
  }, [params.token]);

  async function submit(e) {
    e.preventDefault();
    setSending(true);
    setError("");
    const res = await fetch(`/api/agent-confirm/${params.token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers, name, agency, note }),
    }).catch(() => null);
    const d = res ? await res.json().catch(() => ({})) : {};
    setSending(false);
    if (res && res.ok) setDone(true);
    else setError(d.error || "Couldn't send. Please try again.");
  }

  if (done) {
    return (
      <div style={{ maxWidth: 560 }}>
        <h1 style={{ color: "#14181f" }}>Thank you!</h1>
        <p style={{ color: "#374151", lineHeight: 1.6 }}>Your answers were sent to Rob Ariano at Steady Wake Dispatch. You can close this page.</p>
      </div>
    );
  }
  if (error && !info) {
    return (
      <div style={{ maxWidth: 560 }}>
        <h1 style={{ color: "#14181f" }}>Coverage confirmation</h1>
        <p style={{ color: "#991b1b" }}>{error}</p>
        <p style={{ color: "#374151" }}>Questions? Call Rob at <a href="tel:9709039226" style={{ color: "#1d4ed8" }}>(970) 903-9226</a>.</p>
      </div>
    );
  }
  if (!info) return <p style={{ color: "#4b5568" }}>Loading…</p>;

  const allAnswered = info.questions.every((q) => answers[q.key]);

  return (
    <div style={{ maxWidth: 560 }}>
      <h1 style={{ color: "#14181f", marginBottom: 6 }}>Coverage confirmation</h1>
      <p style={{ color: "#374151", lineHeight: 1.6, marginTop: 0 }}>
        Rob Ariano (Steady Wake Dispatch) dispatches for <strong>{info.carrierName}</strong>
        {info.dot ? ` (USDOT ${info.dot})` : ""}, who gave written permission to confirm their coverage with you.
        Please answer from the policy as it stands today. If you&apos;re not sure, choose &ldquo;Not sure.&rdquo;
      </p>

      <form onSubmit={submit}>
        {info.questions.map((q, i) => (
          <div key={q.key} style={box}>
            <p style={{ margin: "0 0 10px", color: "#14181f", fontSize: 16, lineHeight: 1.5 }}><strong>{i + 1}.</strong> {q.text}</p>
            <div style={{ display: "flex", gap: 8 }}>
              {Object.entries(ANSWERS).map(([k, label]) => {
                const on = answers[q.key] === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setAnswers((a) => ({ ...a, [q.key]: k }))}
                    style={{
                      flex: 1, padding: "12px 6px", borderRadius: 8, fontSize: 15, fontWeight: 700, cursor: "pointer",
                      border: on ? `2px solid ${COLORS[k]}` : "1px solid #d1d5db",
                      background: on ? COLORS[k] : "#fff", color: on ? "#fff" : "#14181f",
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <div style={box}>
          <label style={{ display: "block", fontSize: 14, color: "#4b5568", marginBottom: 4 }}>Your name</label>
          <input style={input} value={name} onChange={(e) => setName(e.target.value)} required />
          <label style={{ display: "block", fontSize: 14, color: "#4b5568", margin: "10px 0 4px" }}>Agency (optional)</label>
          <input style={input} value={agency} onChange={(e) => setAgency(e.target.value)} />
          <label style={{ display: "block", fontSize: 14, color: "#4b5568", margin: "10px 0 4px" }}>Anything Rob should know? (optional)</label>
          <textarea style={{ ...input, minHeight: 70 }} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
        </div>

        {error && <p style={{ color: "#991b1b" }}>{error}</p>}
        <button
          type="submit"
          disabled={sending || !allAnswered}
          style={{ width: "100%", padding: 14, background: allAnswered ? "#14181f" : "#9ca3af", color: "#fff", border: 0, borderRadius: 8, fontSize: 16, fontWeight: 700, cursor: allAnswered ? "pointer" : "default" }}
        >
          {sending ? "Sending…" : allAnswered ? "Send answers" : "Answer every question to send"}
        </button>
        <p style={{ fontSize: 12, color: "#6b7280", marginTop: 10, lineHeight: 1.5 }}>
          Your answers go only to Rob at Steady Wake Dispatch, with the time you sent them. This link works once.
          Questions? Call Rob at (970) 903-9226.
        </p>
      </form>
    </div>
  );
}
