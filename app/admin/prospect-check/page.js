"use client";
import { useState } from "react";

const input = {
  width: "100%", padding: 14, background: "#f7f8fa", border: "1px solid #e2e5ea",
  borderRadius: 8, color: "#14181f", fontSize: 18, boxSizing: "border-box",
};
const row = { display: "flex", justifyContent: "space-between", gap: 12, padding: "8px 0", borderBottom: "1px solid #eef0f3", fontSize: 15 };

// Plain-words read of the snapshot: who is this, and is it worth a call?
function verdict(s, dockets) {
  if (s.outOfService) return { color: "#991b1b", text: "Out of service. Skip for now." };
  if (!s.allowToOperate) return { color: "#991b1b", text: "Not authorized to operate. Can't haul for brokers right now." };
  if (!dockets?.length && s.authorities?.some((a) => a.type === "Property")) {
    return { color: "#92400e", text: "FMCSA shows for-hire authority, but no MC number came back. Tap SAFER below to see the MC before you skip." };
  }
  if (!dockets?.length) {
    return { color: "#991b1b", text: "No MC number. Probably local, in-state or hauling its own goods. Can't book broker loads, so skip." };
  }
  const pu = s.powerUnits;
  if (pu === 1) return { color: "#166534", text: "1 truck. Likely an owner-operator. Good prospect." };
  if (pu >= 2 && pu <= 5) return { color: "#166534", text: `${pu} trucks. Small fleet. Good prospect.` };
  if (pu >= 6 && pu <= 20) return { color: "#92400e", text: `${pu} trucks. Mid-size. May have their own dispatcher.` };
  if (pu > 20) return { color: "#6b7280", text: `${pu} trucks. Big carrier. Probably skip. (If the door says "Leased to", the driver may be an owner-operator under this company.)` };
  if (pu === 0) return { color: "#92400e", text: "0 trucks on file. Could be new or a small van. Brokers may flag this." };
  return { color: "#6b7280", text: "Truck count not on file." };
}

function YesNo({ ok, yes = "Yes", no = "No" }) {
  return <span style={{ fontWeight: 700, color: ok ? "#166534" : "#991b1b" }}>{ok ? yes : no}</span>;
}

export default function ProspectCheck() {
  const [kind, setKind] = useState("dot");
  const [number, setNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  async function check(e) {
    e.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/admin/prospect-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, number }),
      });
      const data = await res.json().catch(() => ({}));
      setResult(res.ok ? data : { error: data.error || "Something went wrong.", needsLogin: res.status === 401 });
    } catch {
      setResult({ error: "Something went wrong. Check your connection and try again." });
    }
    setBusy(false);
  }

  const s = result?.snapshot;
  const v = s && verdict(s, result.dockets);
  const name = s && (s.dbaName ? `${s.legalName} (${s.dbaName})` : s.legalName);
  const authLabel = s && (s.authorityUnknown ? "Unknown" : s.authorities.map((a) => a.type).join(", ") || "None");

  return (
    <div style={{ maxWidth: 480 }}>
      <p style={{ margin: "0 0 8px" }}><a href="/admin/carriers" style={{ color: "#1d4ed8" }}>&larr; Admin</a></p>
      <h1 style={{ color: "#14181f", margin: "0 0 6px" }}>Prospect check</h1>
      <p style={{ color: "#4b5568", margin: "0 0 16px", fontSize: 14 }}>
        Type the number from a truck door or your call list. Nothing is saved.
      </p>

      <form onSubmit={check}>
        <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
          {["dot", "mc"].map((t) => (
            <button key={t} type="button" onClick={() => setKind(t)} style={{
              flex: 1, padding: 12, borderRadius: 8, fontWeight: 700, cursor: "pointer", fontSize: 15,
              border: kind === t ? "2px solid #1d4ed8" : "1px solid #e2e5ea",
              background: kind === t ? "#eff4ff" : "#fff", color: "#14181f",
            }}>{t === "dot" ? "USDOT" : "MC"}</button>
          ))}
        </div>
        <input value={number} onChange={(e) => setNumber(e.target.value)} inputMode="numeric"
          placeholder={kind === "dot" ? "USDOT number" : "MC number"} style={input} />
        <button type="submit" disabled={busy || !number.trim()} style={{
          width: "100%", padding: 14, marginTop: 10, background: "#1d4ed8", color: "#fff",
          border: "none", borderRadius: 8, fontWeight: 700, fontSize: 16, cursor: "pointer", opacity: busy ? 0.6 : 1,
        }}>{busy ? "Checking…" : "Check"}</button>
      </form>

      {result?.error && (
        <p style={{ color: "#991b1b", marginTop: 14 }}>
          {result.error}{" "}
          {result.needsLogin && <a href="/admin" style={{ color: "#1d4ed8" }}>Log in &rarr;</a>}
        </p>
      )}

      {s && (
        <div style={{ marginTop: 18, background: "#f7f8fa", border: "1px solid #e2e5ea", borderRadius: 12, padding: 16 }}>
          <p style={{ margin: "0 0 4px", fontWeight: 700, fontSize: 17, color: "#14181f" }}>{name || "Name not on file"}</p>
          <p style={{ margin: "0 0 12px", fontWeight: 700, color: v.color }}>{v.text}</p>
          <div style={row}><span>Trucks (power units)</span><b>{s.powerUnits ?? "?"}</b></div>
          <div style={row}><span>Drivers</span><b>{s.drivers ?? "?"}</b></div>
          <div style={row}><span>Allowed to operate</span><YesNo ok={s.allowToOperate} /></div>
          <div style={row}><span>Out of service</span><YesNo ok={!s.outOfService} yes="No" no="YES" /></div>
          <div style={row}><span>Authority</span><b>{authLabel}</b></div>
          <div style={row}><span>MC number</span><b>{result.dockets?.length ? result.dockets.join(", ") : "None found"}</b></div>
          <div style={row}><span>Liability insurance on file</span>
            <YesNo ok={s.bipdInsuranceOnFile} yes={s.bipdInsuranceAmount ? `$${s.bipdInsuranceAmount.toLocaleString("en-US")}` : "Yes"} />
          </div>
          <div style={row}><span>USDOT</span><b>{s.dotNumber}</b></div>
          {s.address && <div style={row}><span>Based in</span><b style={{ textAlign: "right" }}>{s.address}</b></div>}
          {s.telephone && (
            <div style={{ ...row, borderBottom: "none" }}><span>Phone on file</span>
              <a href={`tel:${s.telephone}`} style={{ color: "#1d4ed8", fontWeight: 700 }}>{s.telephone}</a>
            </div>
          )}
          <p style={{ margin: "12px 0 0", fontSize: 13 }}>
            <a href={`https://safer.fmcsa.dot.gov/query.asp?searchtype=ANY&query_type=queryCarrierSnapshot&query_param=USDOT&query_string=${encodeURIComponent(s.dotNumber)}`}
              target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8" }}>Open on SAFER &rarr;</a>
          </p>
          <p style={{ margin: "8px 0 0", fontSize: 12, color: "#6b7280" }}>
            From FMCSA records today. Insurance on file isn&apos;t proof of active coverage.
          </p>
        </div>
      )}
    </div>
  );
}
