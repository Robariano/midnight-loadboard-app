"use client";
import { useState } from "react";

const box = { background: "#f7f8fa", border: "1px solid #e2e5ea", borderRadius: 12, padding: 16, marginTop: 16 };

export default function DocumentChecker() {
  const [state, setState] = useState(null);

  async function onFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setState({ busy: true, name: file.name });
    try {
      // The file never leaves this computer: only its fingerprint is sent.
      const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
      const sha256 = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
      const res = await fetch(`/api/verify-document?sha256=${sha256}`);
      const body = await res.json();
      setState({ name: file.name, sha256, ...body, httpError: res.ok ? null : body.error });
    } catch (err) {
      setState({ name: file.name, httpError: String(err?.message || err) });
    }
  }

  return (
    <div>
      <input type="file" onChange={onFile} style={{ fontSize: 15 }} />
      {state?.busy && <p style={{ color: "#4b5568" }}>Checking {state.name}...</p>}
      {state && !state.busy && (
        <div style={box}>
          {state.httpError ? (
            <p style={{ margin: 0, color: "#991b1b" }}>{state.httpError}</p>
          ) : state.status === "recorded" ? (
            <>
              <p style={{ margin: "0 0 6px", fontWeight: 800, color: "#166534", fontSize: 18 }}>✓ This exact file was recorded on {state.on}</p>
              <p style={{ margin: "0 0 6px", color: "#374151" }}>
                Its fingerprint has been on Cardano since then, so the file hasn&apos;t been changed.
                {state.confirmed ? " We read it back from the blockchain just now." : ""}
              </p>
              <a href={state.url} target="_blank" rel="noopener noreferrer" style={{ color: "#166534" }}>See the Cardano record</a>
            </>
          ) : state.status === "waiting" ? (
            <p style={{ margin: 0, color: "#8a6d1d" }}>This file was saved on {state.on}. Its fingerprint goes on Cardano in the next batch, usually within an hour. Check back soon.</p>
          ) : (
            <p style={{ margin: 0, color: "#374151" }}>
              No record of this exact file. Either it was never saved in Nightlane, or it has been changed since (even one letter
              changes the fingerprint).
            </p>
          )}
          {state.sha256 && <p style={{ margin: "10px 0 0", fontSize: 12, color: "#8a92a0", wordBreak: "break-all" }}>Fingerprint (SHA-256): {state.sha256}</p>}
        </div>
      )}
    </div>
  );
}
