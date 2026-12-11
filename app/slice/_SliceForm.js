"use client";
import { useState } from "react";
import { isPoolId } from "../../lib/poolId";
import { mono } from "./_styles";

// Takes a pool ID and sends the operator to that pool's Slice page.
export default function SliceForm() {
  const [id, setId] = useState("");
  const [err, setErr] = useState("");
  function go(e) {
    e.preventDefault();
    const v = id.trim().toLowerCase();
    if (!isPoolId(v)) {
      setErr("That doesn't look like a Cardano pool ID. It starts with pool1 and is about 56 characters long.");
      return;
    }
    window.location.href = `/slice/${v}`;
  }
  return (
    <form onSubmit={go} style={{ margin: "8px 0 16px" }}>
      <label htmlFor="poolid" style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#4b5568", marginBottom: 6 }}>
        Your pool ID (bech32, starts with pool1)
      </label>
      <input
        id="poolid"
        value={id}
        onChange={(e) => { setId(e.target.value); setErr(""); }}
        placeholder="pool1..."
        autoComplete="off"
        spellCheck={false}
        style={{ ...mono, width: "100%", padding: 12, border: "1px solid #e2e5ea", borderRadius: 6, fontSize: 16 }}
      />
      {err ? <p style={{ color: "#991b1b", fontSize: 13, margin: "6px 0 0" }}>{err}</p> : null}
      <button type="submit" style={{ marginTop: 10, background: "#1d4ed8", color: "#fff", border: 0, padding: "12px 20px", borderRadius: 8, fontWeight: 700, cursor: "pointer" }}>
        Make my Slice page
      </button>
    </form>
  );
}
