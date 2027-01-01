"use client";
import { useEffect, useState } from "react";
import { SOURCE_LABELS } from "../../../lib/checkLog";

const cell = { padding: "8px 10px", borderBottom: "1px solid #e2e5ea", fontSize: 14, textAlign: "left", color: "#14181f" };
const when = (t) => new Date(t).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export default function CheckLog() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  async function load() {
    setError(null);
    try {
      const res = await fetch("/api/admin/check-log", { cache: "no-store" });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) return setError(res.status === 401 ? "Log in at /admin first." : d.error || "Couldn't load.");
      setData(d);
    } catch {
      setError("Couldn't load. Check your connection and try again.");
    }
  }
  useEffect(() => { load(); }, []);

  return (
    <div style={{ maxWidth: 900 }}>
      <h1 style={{ color: "#14181f" }}>Check Log</h1>
      <p style={{ color: "#374151", fontSize: 14, lineHeight: 1.6 }}>
        Every company checked on Nightlane. <b>You</b> means a check made in a browser where you&apos;re logged in to admin.
        If you check without logging in, it shows as Website. Nothing is saved about the person checking.
      </p>
      <button onClick={load} style={{ marginBottom: 12, padding: "6px 12px", fontSize: 13, borderRadius: 6, border: "1px solid #cbd2db", background: "#fff", cursor: "pointer" }}>↻ Refresh</button>
      {error && <p style={{ color: "#991b1b" }}>{error}</p>}
      {data && (
        <>
          <p style={{ color: "#374151", fontSize: 13, margin: "0 0 6px" }}>Last 30 days</p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
            {Object.entries(SOURCE_LABELS).map(([k, label]) => (
              <div key={k} style={{ flex: "1 1 120px", background: "#eef2ff", border: "1px solid #c7d2fe", borderRadius: 12, padding: "10px 14px" }}>
                <div style={{ fontSize: 24, fontWeight: 800, color: "#1e3a8a" }}>{data.last30[k] ?? 0}</div>
                <div style={{ fontSize: 13, color: "#374151" }}>{label}</div>
              </div>
            ))}
          </div>
          {data.rows.length === 0 ? <p>No checks logged yet.</p> : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ borderCollapse: "collapse", width: "100%" }}>
                <thead><tr>{["When", "Company", "DOT / MC", "From"].map((h) => <th key={h} style={cell}>{h}</th>)}</tr></thead>
                <tbody>
                  {data.rows.map((r) => (
                    <tr key={r.id}>
                      <td style={{ ...cell, whiteSpace: "nowrap" }}>{when(r.created_at)}</td>
                      <td style={cell}>{r.company_name || <span style={{ color: "#6b7280" }}>No company found</span>}</td>
                      <td style={cell}>{r.dot_number ? `DOT ${r.dot_number}` : r.mc_number ? `MC ${r.mc_number}` : ""}</td>
                      <td style={cell}>{SOURCE_LABELS[r.source] || r.source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
