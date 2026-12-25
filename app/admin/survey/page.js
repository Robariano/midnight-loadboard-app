"use client";
import { useEffect, useState } from "react";
import { SURVEY_QUESTIONS, OPEN_QUESTION, tallySurvey } from "../../../lib/carrierSurvey";

const card = { border: "1px solid #e2e5ea", borderRadius: 8, padding: "12px 14px", marginBottom: 12, background: "#fff" };
const fmtDate = (s) => new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export default function AdminSurvey() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch("/api/admin/survey")
      .then((r) => { if (r.status === 401) throw new Error("unauthorized"); return r.json(); })
      .then((d) => { if (d.error) throw new Error(d.error); setRows(d.rows || []); })
      .catch((e) => setError(e.message));
  }, []);

  if (error === "unauthorized") {
    return (
      <div>
        <p style={{ color: "#991b1b" }}>Not logged in.</p>
        <a href="/admin" style={{ color: "#1d4ed8" }}>Go to admin login →</a>
      </div>
    );
  }
  if (error) return <p style={{ color: "#991b1b" }}>{error}</p>;
  if (!rows) return <p>Loading…</p>;

  const tally = tallySurvey(rows);
  const open = rows.filter((r) => r.q10);
  const contacts = rows.filter((r) => r.contact);
  const sources = rows.reduce((m, r) => ((m[r.source || "(none)"] = (m[r.source || "(none)"] || 0) + 1), m), {});

  return (
    <div style={{ maxWidth: 820 }}>
      <h1 style={{ fontSize: 24, margin: "0 0 4px" }}>Carrier survey results</h1>
      <p style={{ color: "#4b5568", margin: "0 0 4px" }}>
        {rows.length} answer{rows.length === 1 ? "" : "s"}. Public link: <a href="/survey" style={{ color: "#1d4ed8" }}>nightlaneloads.com/survey</a>
      </p>
      <p style={{ color: "#6b7280", fontSize: 13, margin: "0 0 16px" }}>
        Add <code>?src=name</code> to the link for each group (for example /survey?src=fb-cargovan) to see where answers come from.
        Wait for at least 50 answers before drawing conclusions.
      </p>

      {SURVEY_QUESTIONS.map((q, i) => {
        const t = tally[q.id];
        return (
          <div key={q.id} style={card}>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>{i + 1}. {q.text} <span style={{ color: "#6b7280", fontWeight: 400 }}>({t.total})</span></div>
            {q.options.map((o) => {
              const n = t.counts[o];
              const pct = t.total ? Math.round((n / t.total) * 100) : 0;
              return (
                <div key={o} style={{ display: "grid", gridTemplateColumns: "minmax(140px, 260px) 1fr 70px", gap: 8, alignItems: "center", fontSize: 13, padding: "3px 0" }}>
                  <span>{o}</span>
                  <span style={{ background: "#f0f1f4", borderRadius: 4, height: 12 }}>
                    <span style={{ display: "block", width: `${pct}%`, height: 12, background: "#2563eb", borderRadius: 4 }} />
                  </span>
                  <span style={{ textAlign: "right" }}>{n} · {pct}%</span>
                </div>
              );
            })}
          </div>
        );
      })}

      <div style={card}>
        <div style={{ fontWeight: 600, marginBottom: 8 }}>10. {OPEN_QUESTION.text} ({open.length})</div>
        {open.length === 0 && <p style={{ color: "#6b7280", margin: 0 }}>No answers yet.</p>}
        {open.map((r) => (
          <p key={r.id} style={{ margin: "0 0 10px", fontSize: 14, whiteSpace: "pre-wrap" }}>
            “{r.q10}” <span style={{ color: "#6b7280", fontSize: 12 }}>· {fmtDate(r.created_at)}</span>
          </p>
        ))}
      </div>

      <div style={card}>
        <div style={{ fontWeight: 600, marginBottom: 8 }}>Where answers came from</div>
        {Object.entries(sources).map(([s, n]) => <div key={s} style={{ fontSize: 13 }}>{s}: {n}</div>)}
      </div>

      <div style={card}>
        <div style={{ fontWeight: 600, marginBottom: 4 }}>Follow-up contacts ({contacts.length})</div>
        <p style={{ color: "#6b7280", fontSize: 12, margin: "0 0 8px" }}>Private. Only for sending results or a follow-up call. Never share.</p>
        {contacts.map((r) => <div key={r.id} style={{ fontSize: 13 }}>{r.contact} <span style={{ color: "#6b7280" }}>· {fmtDate(r.created_at)}</span></div>)}
      </div>
    </div>
  );
}
