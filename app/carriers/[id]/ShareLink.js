"use client";
import { useState } from "react";

// Lets a carrier copy their public Nightlane link to send brokers.
export default function ShareLink({ path }) {
  const [copied, setCopied] = useState(false);
  const url = `https://www.nightlaneloads.com${path}`;
  return (
    <div style={{ background: "#eff4ff", border: "1px solid #c7d7fe", borderRadius: 12, padding: 16, marginBottom: 24 }}>
      <p style={{ margin: "0 0 6px", fontWeight: 700, color: "#14181f", fontSize: 15 }}>Carriers: send brokers this one link</p>
      <p style={{ margin: "0 0 10px", color: "#4b5568", fontSize: 13, lineHeight: 1.5 }}>
        Instead of texting your insurance certificate or CDL to strangers, send this page. It shows what&apos;s been checked,
        without your private documents.
      </p>
      <div style={{ display: "flex", gap: 8 }}>
        <input readOnly value={url} onFocus={(e) => e.target.select()} style={{
          flex: 1, minWidth: 0, padding: 9, fontSize: 13, border: "1px solid #c7d7fe", borderRadius: 8, background: "#fff",
        }} />
        <button type="button" onClick={() => { navigator.clipboard?.writeText(url); setCopied(true); }} style={{
          padding: "0 14px", background: "#1d4ed8", color: "#fff", border: 0, borderRadius: 8, fontWeight: 700, cursor: "pointer",
        }}>{copied ? "Copied" : "Copy"}</button>
      </div>
    </div>
  );
}
