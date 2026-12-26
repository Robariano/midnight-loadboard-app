"use client";
import { useEffect, useState } from "react";
import { decodeProof, proofStatus } from "../../../lib/cdlProof";

const row = { display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #f0f1f4", fontSize: 16 };
const yes = (ok) => (ok ? <span style={{ color: "#166534", fontWeight: 700 }}>✓ Yes</span> : <span style={{ color: "#991b1b", fontWeight: 700 }}>✗ No</span>);
const fmt = (ms) => new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export default function CdlProofCheck() {
  const [proof, setProof] = useState(undefined);
  useEffect(() => {
    setProof(decodeProof(new URLSearchParams(window.location.search).get("p")));
  }, []);
  if (proof === undefined) return <main style={{ padding: 40 }}>Loading…</main>;
  const status = proofStatus(proof);

  return (
    <main style={{ maxWidth: 560, margin: "0 auto", padding: "40px 20px" }}>
      <div style={{ background: "#fef3c7", border: "1px solid #f59e0b", borderRadius: 8, padding: "10px 14px", marginBottom: 20, fontSize: 14, color: "#78350f" }}>
        <b>DEMO.</b> Made-up sample driver. Not a real background check.
      </div>
      <h1 style={{ fontSize: 26, margin: "0 0 6px" }}>Driver CDL check</h1>
      {status === "broken" && <p style={{ color: "#991b1b" }}>This link is broken or was changed. Ask the driver for a new one.</p>}
      {status !== "broken" && (
        <>
          <p style={{ color: "#4b5568", margin: "0 0 16px" }}>
            {status === "clear" && "This driver's state record checks out."}
            {status === "flagged" && "Something on this driver's record needs attention."}
            {status === "expired" && "This link has expired. Ask the driver for a fresh one."}
          </p>
          <div style={{ border: "1px solid #e2e5ea", borderRadius: 10, padding: "6px 18px", background: "#fff", opacity: status === "expired" ? 0.5 : 1 }}>
            <div style={row}><span>Valid CDL Class A</span>{yes(proof.classA && proof.valid)}</div>
            <div style={row}><span>License not suspended or expired</span>{yes(proof.valid)}</div>
            <div style={row}><span>Medical card current</span>{yes(proof.medicalCurrent)}</div>
          </div>
          <p style={{ fontSize: 13, color: "#6b7280", marginTop: 14, lineHeight: 1.6 }}>
            Issued {fmt(proof.issued)} · good until {fmt(proof.expires)} · state {proof.state}. You don&apos;t see the driver&apos;s license number, birthday or address,
            and you don&apos;t need them to start a conversation. After you hire, collect the documents the law requires through your official process.
          </p>
        </>
      )}
    </main>
  );
}
