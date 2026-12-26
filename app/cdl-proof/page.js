"use client";
import { useState } from "react";
import { SAMPLE_RECORDS, evaluateRecord, canonicalRecord, buildProof, encodeProof, PROOF_DAYS } from "../../lib/cdlProof";

const card = { border: "1px solid #e2e5ea", borderRadius: 10, padding: "16px 18px", background: "#fff", marginBottom: 16 };
const row = { display: "flex", justifyContent: "space-between", gap: 12, padding: "5px 0", borderBottom: "1px solid #f0f1f4", fontSize: 14 };
const yes = (ok) => (ok ? <span style={{ color: "#166534", fontWeight: 700 }}>✓ Yes</span> : <span style={{ color: "#991b1b", fontWeight: 700 }}>✗ No</span>);

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function DemoBanner() {
  return (
    <div style={{ background: "#fef3c7", border: "1px solid #f59e0b", borderRadius: 8, padding: "10px 14px", marginBottom: 20, fontSize: 14, color: "#78350f" }}>
      <b>DEMO.</b> Made-up sample drivers only. Nothing is uploaded or saved, and this is not a real background check.
    </div>
  );
}

export default function CdlProofDemo() {
  const [pick, setPick] = useState(SAMPLE_RECORDS[0].id);
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  const rec = SAMPLE_RECORDS.find((r) => r.id === pick);
  const ans = evaluateRecord(rec);

  async function makeProof() {
    const fp = await sha256Hex(canonicalRecord(rec));
    const token = encodeProof(buildProof(rec, fp));
    setLink(`${window.location.origin}/cdl-proof/check?p=${token}`);
    setCopied(false);
  }

  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "40px 20px 60px" }}>
      <h1 style={{ fontSize: 30, margin: "0 0 8px" }}>Prove your CDL without sending it</h1>
      <p style={{ fontSize: 16, color: "#374151", lineHeight: 1.55, margin: "0 0 18px" }}>
        Recruiters don&apos;t need your license number, birthday or home address to start talking. They need three answers. This demo shows a driver
        turning their state driving record into a yes/no link.
      </p>
      <DemoBanner />

      <div style={card}>
        <div style={{ fontWeight: 700, marginBottom: 8 }}>1. Pick a sample driving record</div>
        <select value={pick} onChange={(e) => { setPick(e.target.value); setLink(""); }} style={{ width: "100%", padding: 10, fontSize: 15, borderRadius: 6, border: "1px solid #d4d8de" }}>
          {SAMPLE_RECORDS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
        </select>
        <p style={{ fontSize: 13, color: "#6b7280", margin: "8px 0 0" }}>In the real version, the driver orders their own record from their state DMV and uploads it once.</p>
      </div>

      <div style={card}>
        <div style={{ fontWeight: 700, marginBottom: 4 }}>2. What the record says (private, only the driver sees this)</div>
        <div style={row}><span>Name</span><span>{rec.name}</span></div>
        <div style={row}><span>License number</span><span>{rec.licenseNumber}</span></div>
        <div style={row}><span>Birthday</span><span>{rec.birthDate}</span></div>
        <div style={row}><span>Home address</span><span>{rec.address}</span></div>
        <div style={row}><span>Class / status / expires</span><span>{rec.licenseClass} · {rec.status} · {rec.expires}</span></div>
        <div style={row}><span>Medical card</span><span>{rec.medicalCertStatus} · {rec.medicalExpires}</span></div>
      </div>

      <div style={card}>
        <div style={{ fontWeight: 700, marginBottom: 4 }}>3. What a recruiter sees</div>
        <div style={row}><span>Valid CDL Class A</span>{yes(ans.classA && ans.valid)}</div>
        <div style={row}><span>License not suspended or expired</span>{yes(ans.valid)}</div>
        <div style={row}><span>Medical card current</span>{yes(ans.medicalCurrent)}</div>
        <p style={{ fontSize: 13, color: "#6b7280", margin: "10px 0 12px" }}>That&apos;s all. No number, no birthday, no address. The link is good for {PROOF_DAYS} days.</p>
        <button onClick={makeProof} style={{ padding: "11px 16px", background: "#14181f", color: "#fff", border: 0, borderRadius: 6, fontSize: 15, fontWeight: 600, cursor: "pointer" }}>
          Make the recruiter link
        </button>
        {link && (
          <div style={{ marginTop: 12 }}>
            <input readOnly value={link} style={{ width: "100%", boxSizing: "border-box", padding: 8, fontSize: 12, border: "1px solid #d4d8de", borderRadius: 6 }} onFocus={(e) => e.target.select()} />
            <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
              <button onClick={() => { navigator.clipboard?.writeText(link); setCopied(true); }} style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid #d4d8de", background: "#fff", cursor: "pointer" }}>{copied ? "Copied" : "Copy link"}</button>
              <a href={link} target="_blank" rel="noreferrer" style={{ padding: "8px 12px", color: "#1d4ed8" }}>Open what the recruiter sees →</a>
            </div>
          </div>
        )}
      </div>

      <p style={{ fontSize: 13, color: "#6b7280", lineHeight: 1.6 }}>
        After a real hire, the company still has to keep a copy of the license and medical card in the driver&apos;s file. This is for the screening stage,
        before a driver knows the recruiter is real. The finished version will check that the record really came from the state, and keep the details
        private with Midnight.
      </p>
    </main>
  );
}
