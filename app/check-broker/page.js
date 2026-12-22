"use client";
import DispatchNudge from "../shared/DispatchNudge";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

const inputStyle = {
    width: "100%",
    padding: "10px 12px",
    marginBottom: 14,
    background: "#f7f8fa",
    border: "1px solid #e2e5ea",
    borderRadius: 6,
    color: "#14181f",
    fontSize: 14,
};

function BrokerRatingForm({ dotNumber, onSubmitted }) {
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState("");
    const [raterName, setRaterName] = useState("");
    const [result, setResult] = useState(null);

  async function submit() {
        const res = await fetch("/api/broker-ratings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ dot_number: dotNumber, rating, comment, rater_name: raterName }),
        });
        const data = await res.json().catch(() => ({}));
        setResult(data);
        if (data.rating) onSubmitted();
  }

  if (result?.rating) {
        return <p style={{ color: "#166534", fontSize: 13 }}>Thanks — your rating was recorded.</p>;
  }

  return (
        <div style={{ borderTop: "1px solid #e2e5ea", paddingTop: 12, marginTop: 12 }}>
          <p style={{ fontSize: 13, color: "#14181f", marginBottom: 8 }}>Rate your experience with this company</p>
      {result?.error && <p style={{ color: "#991b1b", fontSize: 12, marginBottom: 8 }}>{result.error}</p>}
      <select value={rating} onChange={(e) => setRating(Number(e.target.value))} style={{
        padding: 8, marginBottom: 8, background: "#ffffff", border: "1px solid #e2e5ea",
        borderRadius: 6, color: "#14181f", fontSize: 13,
      }}>
        {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"*".repeat(n)} ({n})</option>)}
      </select>
      <input value={raterName} onChange={(e) => setRaterName(e.target.value)}
        placeholder="Your name (optional)"
        style={{ display: "block", width: "100%", padding: 8, marginBottom: 8, background: "#ffffff",
          border: "1px solid #e2e5ea", borderRadius: 6, color: "#14181f", fontSize: 13 }} />
      <textarea value={comment} onChange={(e) => setComment(e.target.value)}
        placeholder="How'd it go? (optional)" rows={2}
        style={{ display: "block", width: "100%", padding: 8, marginBottom: 8, background: "#ffffff",
          border: "1px solid #e2e5ea", borderRadius: 6, color: "#14181f", fontSize: 13, resize: "vertical" }} />
      <button onClick={submit} style={{
        background: "#166534", color: "#fff", border: "none", borderRadius: 6,
        padding: "8px 16px", fontSize: 13, fontWeight: 700, cursor: "pointer",
      }}>
        Submit rating
      </button>
      <p style={{ fontSize: 11, color: "#8a92a0", marginTop: 8 }}>
        Anyone can submit a rating here — this isn't tied to a verified transaction. Treat it as
        informal, crowd-sourced feedback, not a guarantee.
      </p>
    </div>
  );
}

// Default export wraps the real component in Suspense, since useSearchParams
// requires that boundary even in a fully client-rendered page like this one.
export default function CheckBroker() {
  return (
    <Suspense fallback={<p style={{ color: "#4b5568" }}>Loading...</p>}>
      <CheckBrokerInner />
    </Suspense>
  );
}

function CheckBrokerInner() {
    const searchParams = useSearchParams();
    const [numberType, setNumberType] = useState("dot");
    const [numberValue, setNumberValue] = useState("");
    const [status, setStatus] = useState(null);
    const [snapshot, setSnapshot] = useState(null);
    const [chainRecord, setChainRecord] = useState(null);
    const [matches, setMatches] = useState(null);
    const [ratingsData, setRatingsData] = useState(null);
    const [error, setError] = useState(null);

  async function loadRatings(dotNumber) {
        const res = await fetch(`/api/broker-ratings?dot_number=${encodeURIComponent(dotNumber)}`);
        const data = await res.json().catch(() => ({}));
        setRatingsData(data);
  }

  async function runCheck(type, value) {
        setStatus("checking");
        setError(null);
        setSnapshot(null);
        setChainRecord(null);
        setMatches(null);
        setRatingsData(null);
        const body = type === "dot" ? { dot_number: value } : type === "mc" ? { mc_number: value } : { name: value };
        const res = await fetch("/api/check-broker", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.matches) {
                setMatches(data.matches);
                setStatus("done");
        } else if (res.ok) {
                setSnapshot(data.snapshot);
                setChainRecord(data.chain || null);
                setStatus("done");
                if (data.snapshot?.dotNumber) loadRatings(String(data.snapshot.dotNumber));
        } else {
                setError(data.error || "Something went wrong.");
                setStatus("error");
        }
  }

  async function handleCheck(e) {
        e.preventDefault();
        await runCheck(numberType, numberValue);
  }

  // Lets a link from elsewhere on the site (e.g. a carrier's public
  // profile) jump straight here pre-filled and already run - so "check
  // this carrier's FMCSA safety record" is one click, not "copy the DOT
  // number, come here, paste it, hit check."
  useEffect(() => {
        const dot = searchParams.get("dot");
        const mc = searchParams.get("mc");
        if (dot) {
                setNumberType("dot");
                setNumberValue(dot);
                runCheck("dot", dot);
        } else if (mc) {
                setNumberType("mc");
                setNumberValue(mc);
                runCheck("mc", mc);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
        <div>
          <h1 style={{ color: "#14181f" }}>Check FMCSA Registration</h1>
      <p style={{ color: "#4b5568", marginBottom: 24 }}>
        Confirm any DOT or MC number is real, active, and registered with FMCSA — free, no account
        needed. Works either direction: a driver confirming a broker before taking a load, or a
        broker confirming a carrier before dispatching one to it. This confirms registration status
        only, not reputation or payment history — always use your own judgment alongside this check.
      </p>

      <form onSubmit={handleCheck}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
          <button type="button" onClick={() => setNumberType("dot")} style={{
            flex: 1, padding: "8px", borderRadius: 6, cursor: "pointer",
            border: numberType === "dot" ? "2px solid #1d4ed8" : "1px solid #e2e5ea",
            background: numberType === "dot" ? "#eef2ff" : "#f7f8fa",
            color: "#14181f", fontWeight: 700, fontSize: 13,
          }}>
            I have their DOT number
          </button>
          <button type="button" onClick={() => setNumberType("mc")} style={{
            flex: 1, padding: "8px", borderRadius: 6, cursor: "pointer",
            border: numberType === "mc" ? "2px solid #1d4ed8" : "1px solid #e2e5ea",
            background: numberType === "mc" ? "#eef2ff" : "#f7f8fa",
            color: "#14181f", fontWeight: 700, fontSize: 13,
          }}>
            I have their MC number
          </button>
          <button type="button" onClick={() => setNumberType("name")} style={{
            flex: 1, padding: "8px", borderRadius: 6, cursor: "pointer",
            border: numberType === "name" ? "2px solid #1d4ed8" : "1px solid #e2e5ea",
            background: numberType === "name" ? "#eef2ff" : "#f7f8fa",
            color: "#14181f", fontWeight: 700, fontSize: 13,
          }}>
            I only have their name
          </button>
        </div>

        <label style={{ display: "block", fontSize: 13, color: "#4b5568", marginBottom: 4 }}>
          {numberType === "dot" ? "DOT Number" : numberType === "mc" ? "MC Number" : "Company Name"}
        </label>
        <input
          style={inputStyle}
          type="text"
          value={numberValue}
          onChange={(e) => setNumberValue(e.target.value)}
          placeholder={numberType === "dot" ? "e.g. 123456" : numberType === "mc" ? "e.g. 654321" : "e.g. Giltner Logistics"}
        />
        <button type="submit" disabled={status === "checking"} style={{
          width: "100%", padding: "14px", background: "#1d4ed8", color: "#fff",
          border: "none", borderRadius: 8, fontWeight: 700, fontSize: 15, cursor: "pointer",
        }}>
          {status === "checking" ? "Checking..." : numberType === "name" ? "Search This Name" : "Check This Number"}
        </button>
      </form>

      {error && <p style={{ color: "#991b1b", marginTop: 16 }}>{error}</p>}

      {matches && (
        <div style={{ marginTop: 20 }}>
          <p style={{ fontSize: 14, color: "#14181f", fontWeight: 700, margin: "0 0 8px" }}>
            {matches.length} match{matches.length === 1 ? "" : "es"} on file with FMCSA. Tap the right company to check it:
          </p>
          {matches.map((m) => (
            <button
              key={m.dotNumber}
              type="button"
              onClick={() => { setNumberType("dot"); setNumberValue(m.dotNumber); runCheck("dot", m.dotNumber); }}
              style={{
                display: "block", width: "100%", textAlign: "left", marginBottom: 8, padding: "10px 12px",
                background: "#f7f8fa", border: "1px solid #e2e5ea", borderRadius: 8, cursor: "pointer", color: "#14181f",
              }}
            >
              <span style={{ fontWeight: 700, fontSize: 14 }}>{m.legalName || "Name not on file"}</span>
              {m.dbaName && <span style={{ fontSize: 12, color: "#4b5568" }}> (DBA {m.dbaName})</span>}
              <span style={{ display: "block", fontSize: 12, color: "#4b5568", marginTop: 2 }}>
                DOT {m.dotNumber}{m.city || m.state ? ` \u00b7 ${[m.city, m.state].filter(Boolean).join(", ")}` : ""}
              </span>
            </button>
          ))}
          <p style={{ fontSize: 12, color: "#8a92a0", marginTop: 4 }}>
            Match the city and state to the load post or the company's signature before trusting a result.
          </p>
        </div>
      )}

      {snapshot && (
        <div style={{
          marginTop: 20, background: "#f7f8fa", border: "1px solid #e2e5ea",
          borderRadius: 10, padding: "16px 18px",
        }}>
          <p style={{ fontWeight: 700, fontSize: 16, margin: "0 0 4px", color: "#14181f" }}>
            {snapshot.legalName || "Name not on file"}
          </p>
          {snapshot.dbaName && (
            <p style={{ fontSize: 13, color: "#4b5568", margin: "0 0 10px" }}>DBA: {snapshot.dbaName}</p>
          )}

          <p style={{ margin: "6px 0", fontSize: 14 }}>
            <strong>Trucking (carrier) authority:</strong>{" "}
            {(() => {
              const brokerOnly =
                snapshot.authorities?.length > 0 &&
                snapshot.authorities.every((a) => /broker/i.test(a.type || ""));
              const hasCarrierAuthority = snapshot.authorities?.some((a) => !/broker/i.test(a.type || ""));
              // Only for-hire authority counts as "Active". An active USDOT
              // number alone (allowToOperate) is not operating authority.
              if (hasCarrierAuthority) {
                return <span style={{ color: "#166534" }}>Active</span>;
              }
              if (snapshot.authorityUnknown) {
                return (
                  <span style={{ color: "#4b5568" }}>
                    Couldn&apos;t confirm right now. Check SAFER below before deciding.
                  </span>
                );
              }
              if (brokerOnly) {
                return (
                  <span style={{ color: "#166534" }}>
                    None, which is normal for a broker (brokers arrange loads and don&apos;t haul them)
                  </span>
                );
              }
              return (
                <span style={{ color: "#92400e" }}>
                  Not authorized for for-hire interstate loads.
                  {snapshot.allowToOperate ? " The USDOT number is active, which is enough only for private or in-state hauling." : ""}
                  {" "}Confirm on SAFER below before deciding.
                </span>
              );
            })()}
          </p>
          <p style={{ margin: "6px 0", fontSize: 14 }}>
            <strong>Out of service:</strong>{" "}
            <span style={{ color: snapshot.outOfService ? "#991b1b" : "#166534" }}>
              {snapshot.outOfService ? `Yes (${snapshot.outOfServiceDate || "date unknown"})` : "No"}
            </span>
          </p>

          <SnapshotDetails snapshot={snapshot} />

          <div style={{ marginTop: 10 }}>
            <strong style={{ fontSize: 14 }}>Authority on file:</strong>{" "}
            {snapshot.authorities?.length > 0 ? (
              <ul style={{ margin: "4px 0 0", paddingLeft: 20 }}>
                {snapshot.authorities.map((a, i) => (
                  <li key={i} style={{ fontSize: 13, color: "#166534" }}>
                    {a.type} — Active
                  </li>
                ))}
              </ul>
            ) : (
              <span style={{ fontSize: 13, color: "#4b5568" }}>
                {snapshot.authorityUnknown
                  ? "Couldn't load the authority list right now. See the SAFER link below for the full list."
                  : "None on file with FMCSA"}
              </span>
            )}
          </div>

          {snapshot.dotNumber && (
            <p style={{ margin: "10px 0 0", fontSize: 13 }}>
              <a
                href={`https://safer.fmcsa.dot.gov/query.asp?searchtype=ANY&query_type=queryCarrierSnapshot&query_param=USDOT&query_string=${encodeURIComponent(snapshot.dotNumber)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Double-check on FMCSA SAFER (official record) →
              </a>
              {" · "}
              <a href={`/verify?dot=${encodeURIComponent(snapshot.dotNumber)}`}>
                {chainRecord?.queued ? "Saving to the Cardano blockchain (in the next batch)" : chainRecord ? "Saved on the Cardano blockchain ✓" : "Cardano records"} →
              </a>
            </p>
          )}

          {snapshot.address && (
            <p style={{ margin: "10px 0 0", fontSize: 13, color: "#4b5568" }}>{snapshot.address}</p>
          )}

          {ratingsData && (
            <div style={{ marginTop: 14, borderTop: "1px solid #e2e5ea", paddingTop: 12 }}>
              <p style={{ fontSize: 14, fontWeight: 700, color: "#14181f", marginBottom: 6 }}>
                Community feedback{ratingsData.count > 0 ? ` — ${ratingsData.average.toFixed(1)} / 5 (${ratingsData.count} rating${ratingsData.count === 1 ? "" : "s"})` : ""}
              </p>
              {ratingsData.count === 0 && (
                <p style={{ fontSize: 13, color: "#4b5568" }}>No ratings yet — be the first to share your experience.</p>
              )}
              {ratingsData.ratings?.map((r) => (
                <div key={r.id} style={{ marginBottom: 8, fontSize: 13 }}>
                  <span style={{ color: "#166534" }}>{"*".repeat(r.rating)}</span>{" "}
                  <span style={{ color: "#8a92a0" }}>{new Date(r.created_at).toLocaleDateString()}</span>
                  {r.rater_name && <span style={{ color: "#4b5568" }}> — {r.rater_name}</span>}
                  {r.comment && <p style={{ margin: "2px 0 0", color: "#14181f" }}>{r.comment}</p>}
                </div>
              ))}
              <BrokerRatingForm
                dotNumber={String(snapshot.dotNumber)}
                onSubmitted={() => loadRatings(String(snapshot.dotNumber))}
              />
            </div>
          )}

          <p style={{ marginTop: 14, fontSize: 12, color: "#888" }}>
            Pulled live from FMCSA's public records. This confirms the entity is registered and
            its authority status — it does not confirm reputation, payment history, or that
            you're speaking to a legitimate representative of this company. For a broker or
            carrier you haven't worked with before, also check their payment history — services
            like{" "}
            <a href="https://www.ansonia.com" target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8" }}>
              Ansonia
            </a>
            ,{" "}
            <a href="https://www.transcredit.com" target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8" }}>
              TransCredit
            </a>
            , or a DAT broker credit report track how reliably they actually pay. Always verify
            independently (call their listed number, check their insurance or bond directly)
            before trusting a load.
          </p>
        </div>
      )}

      {snapshot && (
        <DispatchNudge
          title="Checking brokers before every load?"
          body="Steady Wake Dispatch checks every broker on FMCSA before booking, negotiates the rate and handles the setup paperwork, so you can drive."
        />
      )}

      <div style={{ marginTop: 24, background: "#fff4e5", border: "1px solid #f3d19e", borderRadius: 12, padding: "16px 20px" }}>
        <p style={{ color: "#14181f", fontWeight: 700, fontSize: 14, margin: "0 0 6px" }}>
          Ran into fraud or an unsafe operator?
        </p>
        <p style={{ color: "#4b5568", fontSize: 13, lineHeight: 1.6, margin: "0 0 10px" }}>
          Drivers, carriers, and brokers can report unsafe carriers, broker fraud, or being pressured to
          break safety rules (like driving without proper coverage) directly to FMCSA.
        </p>
        <a href="https://nccdb.fmcsa.dot.gov/" target="_blank" rel="noopener noreferrer"
          style={{ color: "#1d4ed8", fontWeight: 700, fontSize: 13, textDecoration: "none" }}>
          File a complaint with FMCSA &rarr;
        </a>
        <p style={{ color: "#8a92a0", fontSize: 11, margin: "8px 0 0" }}>
          Opens FMCSA&apos;s National Consumer Complaint Database. Nightlane is not affiliated with FMCSA.
        </p>
      </div>
    </div>
  );
}

const money = (n) => `$${Number(n).toLocaleString("en-US")}`;
const pct = (n) => `${Number(n).toFixed(1)}%`;

function formatPhone(p) {
  const d = String(p || "").replace(/\D/g, "");
  const ten = d.length === 11 && d.startsWith("1") ? d.slice(1) : d;
  return ten.length === 10 ? `(${ten.slice(0, 3)}) ${ten.slice(3, 6)}-${ten.slice(6)}` : p;
}

// Phone, insurance/bond and safety numbers from FMCSA's record, so a broker
// or carrier check is one stop instead of SAFER/Motus plus L&I.
function SnapshotDetails({ snapshot }) {
  const brokerOnly =
    snapshot.authorities?.length > 0 && snapshot.authorities.every((a) => /broker/i.test(a.type || ""));
  const isBroker = snapshot.authorities?.some((a) => /broker/i.test(a.type || ""));
  const hasCarrier = snapshot.authorities?.some((a) => !/broker/i.test(a.type || ""));
  const s = snapshot.safety;
  const good = { color: "#166534" };
  const bad = { color: "#991b1b" };
  const p = { margin: "6px 0", fontSize: 14 };
  const sub = { fontSize: 12, color: "#4b5568" };

  return (
    <>
      <p style={p}>
        <strong>Phone on file with FMCSA:</strong>{" "}
        {snapshot.telephone ? (
          formatPhone(snapshot.telephone)
        ) : (
          <a href={`https://motus.dot.gov/customer/${encodeURIComponent(snapshot.dotNumber)}/account`} target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8", fontSize: 13 }}>
            see it on FMCSA Motus →
          </a>
        )}
        <br />
        <span style={sub}>
          Scammers use real company names with their own phone numbers. If the number that called or emailed you
          doesn&apos;t match this one, call this number to confirm before you book.
        </span>
      </p>

      {hasCarrier && (
        <p style={p}>
          <strong>Liability insurance on file:</strong>{" "}
          {snapshot.bipdInsuranceOnFile ? (
            <span style={good}>
              Yes{snapshot.bipdInsuranceAmount ? `, ${money(snapshot.bipdInsuranceAmount)}` : ""}
              {snapshot.bipdRequiredAmount ? ` (${money(snapshot.bipdRequiredAmount)} required)` : ""}
            </span>
          ) : (
            <span style={bad}>None on file. Don&apos;t book or haul until this is fixed.</span>
          )}
        </p>
      )}

      {isBroker && snapshot.bondKnown && (
        <p style={p}>
          <strong>Broker bond or trust on file:</strong>{" "}
          {snapshot.bondInsuranceOnFile ? (
            <span style={good}>Yes{snapshot.bondInsuranceAmount ? `, ${money(snapshot.bondInsuranceAmount)}` : ""}</span>
          ) : (
            <span style={bad}>None on file. The bond is what pays carriers if a broker doesn&apos;t.</span>
          )}
        </p>
      )}

      {snapshot.dotNumber && (
        <p style={{ margin: "2px 0 6px", fontSize: 12 }}>
          <a href="https://li-public.fmcsa.dot.gov" target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8" }}>
            See the insurance company and policy on FMCSA Licensing &amp; Insurance →
          </a>{" "}
          <span style={sub}>(Carrier Search, then DOT {snapshot.dotNumber}, then Active/Pending Insurance)</span>
        </p>
      )}

      {s && !brokerOnly && (
        <div style={{ margin: "10px 0 6px", fontSize: 14 }}>
          <strong>Safety, last 24 months:</strong>
          <ul style={{ margin: "4px 0 0", paddingLeft: 20, fontSize: 13 }}>
            {s.vehicleInspections !== null && (
              <li>
                Truck inspections: {s.vehicleInspections}
                {s.vehicleOosRate !== null && `, ${pct(s.vehicleOosRate)} put out of service`}
                {s.vehicleOosNational !== null && ` (national ${pct(s.vehicleOosNational)})`}
              </li>
            )}
            {s.driverInspections !== null && (
              <li>
                Driver inspections: {s.driverInspections}
                {s.driverOosRate !== null && `, ${pct(s.driverOosRate)} put out of service`}
                {s.driverOosNational !== null && ` (national ${pct(s.driverOosNational)})`}
              </li>
            )}
            {s.crashTotal !== null && (
              <li>
                Crashes: {s.crashTotal}
                {(s.fatalCrashes !== null || s.injuryCrashes !== null || s.towCrashes !== null) &&
                  ` (${s.fatalCrashes ?? 0} fatal, ${s.injuryCrashes ?? 0} injury, ${s.towCrashes ?? 0} tow-away)`}
              </li>
            )}
          </ul>
          <span style={sub}>Lower out-of-service rates are better. Crash counts don&apos;t say who was at fault.</span>
        </div>
      )}
    </>
  );
}
