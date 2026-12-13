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

const titleCase = (t) => String(t || "").toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase())
  .replace(/\b(Llc|Inc|Ltd|Lp|Llp)\b/g, (m) => m.toUpperCase());

// Shown when FMCSA has no liability insurance on file for a carrier that's
// otherwise allowed to operate: a ready-made note for Rob to send himself
// (copy, or open his phone's texting app with it filled in). Nothing is sent
// automatically: cold texts from an automated system need the person's consent.
function InsuranceNote({ s }) {
  const [copied, setCopied] = useState(false);
  const company = titleCase(s.dbaName || s.legalName || "your company");
  const msg =
    `Hi, this is Rob with Steady Wake Dispatch in Durango. I was looking at ${company}'s FMCSA record, ` +
    `and it isn't showing liability insurance on file. Might be worth a quick call to your agent, because brokers check that. ` +
    `It's the kind of thing I watch for my carriers every day. 970-903-9226`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(msg);
    } catch {
      const t = document.createElement("textarea");
      t.value = msg;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  // FMCSA often has no phone; Rob can type or paste the one from his call list.
  const [phoneInput, setPhoneInput] = useState(s.telephone || "");
  const phone = String(phoneInput || "").replace(/[^\d+]/g, "");
  const btn = { padding: "8px 12px", borderRadius: 6, fontSize: 14, fontWeight: 700, textDecoration: "none", cursor: "pointer" };
  return (
    <div style={{ marginTop: 14, background: "#fef3e2", border: "1px solid #f5d999", borderRadius: 10, padding: 12 }}>
      <p style={{ margin: "0 0 6px", fontWeight: 700, color: "#92400e", fontSize: 14 }}>
        No liability insurance on file. A good reason to call.
      </p>
      <p style={{ margin: "0 0 4px", fontSize: 13, color: "#4b5568" }}>
        Call first. If they don&apos;t answer, send this yourself:
      </p>
      <p style={{ margin: "0 0 10px", fontSize: 14, color: "#14181f", lineHeight: 1.5, background: "#fff", borderRadius: 6, padding: 10 }}>{msg}</p>
      <label style={{ display: "block", fontSize: 13, color: "#4b5568", marginBottom: 10 }}>
        Their phone {s.telephone ? "(from FMCSA)" : "(FMCSA has none: paste it from your call list)"}
        <input
          type="tel"
          value={phoneInput}
          onChange={(e) => setPhoneInput(e.target.value)}
          placeholder="(505) 555-1234"
          style={{ display: "block", width: "100%", marginTop: 4, padding: 10, fontSize: 16, border: "1px solid #e2e5ea", borderRadius: 6, boxSizing: "border-box" }}
        />
      </label>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button type="button" onClick={copy} style={{ ...btn, background: "#1d4ed8", color: "#fff", border: "none" }}>
          {copied ? "Copied" : "Copy message"}
        </button>
        {phone.replace(/\D/g, "").length >= 10 && (
          <a href={`sms:${phone}?&body=${encodeURIComponent(msg)}`} style={{ ...btn, background: "#fff", color: "#1d4ed8", border: "1px solid #1d4ed8" }}>
            Open in Messages
          </a>
        )}
      </div>
      <p style={{ margin: "8px 0 0", fontSize: 12, color: "#6b7280" }}>
        FMCSA records can lag, so keep it friendly. Nothing is sent until you hit send.
      </p>
    </div>
  );
}

// FMCSA only grants for-hire authority after liability insurance is filed, so
// "authorized + no insurance on file" in the quick data feed is often a data
// gap, not a lapse. Point Rob to FMCSA's Licensing & Insurance (L&I) record
// before he tells anyone their insurance is missing.
function InsuranceCheckFirst({ dot }) {
  const li = `https://li-public.fmcsa.dot.gov/LIVIEW/pkg_carrquery.prc_carrlist?n_dotno=${encodeURIComponent(dot)}&s_prefix=MC&n_docketno=&s_legalname=&s_dbaname=&s_state=`;
  return (
    <div style={{ marginTop: 14, background: "#eef2ff", border: "1px solid #c7d2fe", borderRadius: 10, padding: 12 }}>
      <p style={{ margin: "0 0 6px", fontWeight: 700, color: "#1e3a8a", fontSize: 14 }}>
        Insurance isn&apos;t in FMCSA&apos;s quick data. Don&apos;t mention it.
      </p>
      <p style={{ margin: "0 0 8px", fontSize: 13, color: "#4b5568", lineHeight: 1.5 }}>
        This carrier has active for-hire authority, and FMCSA only grants that after insurance is filed.
        So &quot;No&quot; here is often a gap in FMCSA&apos;s quick data. Open their Licensing &amp; Insurance record:
        if it lists an active liability (BIPD) policy, they&apos;re fine and there&apos;s nothing to bring up.
      </p>
      <a href={li} target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8", fontWeight: 700, fontSize: 14 }}>
        Open FMCSA insurance record (L&amp;I) &rarr;
      </a>
    </div>
  );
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
            {!s.bipdInsuranceOnFile && s.authorities?.some((a) => a.type === "Property" && a.active)
              ? <span style={{ fontWeight: 700, color: "#6b7280" }}>Not in quick data</span>
              : <YesNo ok={s.bipdInsuranceOnFile} yes={s.bipdInsuranceAmount ? `$${s.bipdInsuranceAmount.toLocaleString("en-US")}` : "Yes"} />}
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
          {s.allowToOperate && !s.outOfService && !s.bipdInsuranceOnFile && (
            s.authorities?.some((a) => a.type === "Property" && a.active)
              ? <InsuranceCheckFirst dot={s.dotNumber} />
              : <InsuranceNote s={s} />
          )}
        </div>
      )}
    </div>
  );
}
