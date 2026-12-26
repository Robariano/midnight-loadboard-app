"use client";
import { useMemo, useState } from "react";
import { parseCoiText, runChecks, classifyPdfSource, itemsToText } from "../../lib/coiParse";

// COI checker: Rob drops in a certificate of insurance (PDF) and gets the
// beginner-mistake checks before booking: name vs FMCSA, dates vs delivery,
// auto liability and cargo amounts, the truck's VIN, and where the COI came
// from. The PDF is read in the browser and never uploaded or saved; only the
// DOT/MC goes to the server, for the FMCSA name.

const PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174";

function loadPdfJs() {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = `${PDFJS}/pdf.min.js`;
    s.onload = () => {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = `${PDFJS}/pdf.worker.min.js`;
      resolve(window.pdfjsLib);
    };
    s.onerror = () => reject(new Error("Couldn't load the PDF reader."));
    document.head.appendChild(s);
  });
}

// The PDF's hidden "made with" fields. Best effort: blanks on failure.
async function pdfMeta(doc) {
  try {
    const { info = {}, metadata } = await doc.getMetadata();
    return {
      producer: info.Producer || "",
      creator: info.Creator || "",
      creatorTool: metadata?.get?.("xmp:creatortool") || "",
      created: info.CreationDate || "",
      modified: info.ModDate || "",
    };
  } catch {
    return {};
  }
}

async function pdfText(file) {
  const pdfjs = await loadPdfJs();
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const meta = await pdfMeta(doc);
  let text = "";
  for (let p = 1; p <= Math.min(doc.numPages, 5); p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    text += itemsToText(content.items) + "\n";
  }
  return { text, meta };
}

const input = {
  width: "100%", padding: 12, background: "#f7f8fa", border: "1px solid #e2e5ea",
  borderRadius: 8, color: "#14181f", fontSize: 16, boxSizing: "border-box",
};
const label = { display: "block", fontSize: 13, color: "#4b5568", margin: "10px 0 4px" };
const card = { marginTop: 16, background: "#fff", border: "1px solid #e2e5ea", borderRadius: 12, padding: 16 };
const h2 = { margin: "0 0 4px", fontSize: 17, color: "#14181f" };
const ICON = { ok: "✅", warn: "⚠️", bad: "❌" };
const COLOR = { ok: "#166534", warn: "#92400e", bad: "#991b1b" };

function Field({ name, value, onChange, type = "text", placeholder, hint }) {
  return (
    <label style={{ display: "block" }}>
      <span style={label}>{name}</span>
      <input type={type} value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} style={input} />
      {hint && <span style={{ display: "block", fontSize: 12, color: "#6b7280", marginTop: 3 }}>{hint}</span>}
    </label>
  );
}

const SOURCES = [
  ["agent", "Agent's email"],
  ["driver", "From the driver"],
  ["unsure", "Not sure"],
];

export default function CoiCheckTool({ mode = "admin" }) {
  const isPublic = mode === "public";
  const [kind, setKind] = useState("dot");
  const [number, setNumber] = useState("");
  const [carrier, setCarrier] = useState(null);
  const [lookupMsg, setLookupMsg] = useState("");

  const [pickupDate, setPickupDate] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [autoNeeded, setAutoNeeded] = useState("1,000,000");
  const [cargoNeeded, setCargoNeeded] = useState("100,000");
  const [truckVin, setTruckVin] = useState("");
  const [drivers, setDrivers] = useState("");

  const [fileUrl, setFileUrl] = useState("");
  const [readMsg, setReadMsg] = useState("");
  const [source, setSource] = useState("");
  const [f, setF] = useState(null);
  const set = (k) => (v) => setF((prev) => ({ ...(prev || {}), [k]: v }));

  const fmcsaNames = carrier ? [carrier.legalName, carrier.dbaName].filter(Boolean) : [];

  async function lookup(e) {
    e.preventDefault();
    setLookupMsg("Looking up…");
    setCarrier(null);
    try {
      const res = isPublic
        ? await fetch("/api/check-broker", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(kind === "dot" ? { dot_number: number.trim() } : { mc_number: number.trim() }),
          })
        : await fetch("/api/admin/prospect-check", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ kind, number }),
          });
      const data = await res.json().catch(() => ({}));
      if (!isPublic && res.status === 401) return setLookupMsg("Please log in to admin first.");
      if (!res.ok) return setLookupMsg(data.error || "Couldn't look that up.");
      setCarrier(data.snapshot);
      setLookupMsg("");
    } catch {
      setLookupMsg("Couldn't reach FMCSA. Try again in a minute.");
    }
  }

  async function onFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    setFileUrl(URL.createObjectURL(file));
    setReadMsg("Reading the COI…");
    try {
      const { text, meta } = await pdfText(file);
      const parsed = parseCoiText(text, fmcsaNames);
      setF({
        insuredName: parsed.insuredName,
        issued: parsed.issued,
        latestStart: parsed.latestStart,
        earliestEnd: parsed.earliestEnd,
        autoLimit: parsed.autoLimit ? parsed.autoLimit.toLocaleString("en-US") : "",
        cargoLimit: parsed.cargoLimit ? parsed.cargoLimit.toLocaleString("en-US") : "",
        vins: parsed.vins,
        agentPhone: parsed.agentPhone,
        text: parsed.text,
        pdfSource: classifyPdfSource(meta),
      });
      setReadMsg(parsed.readable
        ? "Read it. Check each box below against the PDF and fix anything that's off."
        : "This PDF is a scanned picture, so it can't be read. Type the details from the PDF into the boxes below.");
    } catch (err) {
      setF((prev) => prev || { vins: [] });
      setReadMsg(`${err.message || "Couldn't read that file."} Type the details from the PDF into the boxes below.`);
    }
  }

  const checks = useMemo(() => {
    if (!f) return null;
    return runChecks({ ...f, fmcsaNames, pickupDate, deliveryDate, autoNeeded, cargoNeeded, truckVin, drivers, source });
  }, [f, fmcsaNames.join("|"), pickupDate, deliveryDate, autoNeeded, cargoNeeded, truckVin, drivers, source]);

  const worst = checks && (checks.some((c) => c.level === "bad") ? "bad" : checks.some((c) => c.level === "warn") ? "warn" : "ok");
  const verdict = {
    bad: "Don't book yet. Fix the red items with the agent first.",
    warn: "Looks OK on paper. Check the yellow items before you book.",
    ok: "Looks good on paper.",
  }[worst];

  return (
    <div style={{ maxWidth: 520 }}>
      {!isPublic && (
        <>
          <p style={{ margin: "0 0 8px" }}><a href="/admin/carriers" style={{ color: "#1d4ed8" }}>&larr; Admin</a></p>
          <h1 style={{ color: "#14181f", margin: "0 0 6px" }}>COI check</h1>
          <p style={{ color: "#4b5568", margin: 0, fontSize: 14 }}>
            Catch insurance mistakes before you book. The PDF stays on your device and nothing is saved.
          </p>
        </>
      )}

      <div style={card}>
        <p style={h2}>1. Which carrier?</p>
        <form onSubmit={lookup}>
          <div style={{ display: "flex", gap: 8, margin: "8px 0" }}>
            {["dot", "mc"].map((t) => (
              <button key={t} type="button" onClick={() => setKind(t)} style={{
                flex: 1, padding: 10, borderRadius: 8, fontWeight: 700, cursor: "pointer", fontSize: 15,
                border: kind === t ? "2px solid #1d4ed8" : "1px solid #e2e5ea",
                background: kind === t ? "#eff4ff" : "#fff", color: "#14181f",
              }}>{t === "dot" ? "USDOT" : "MC"}</button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <input value={number} onChange={(e) => setNumber(e.target.value)} inputMode="numeric"
              placeholder={kind === "dot" ? "USDOT number" : "MC number"} style={input} />
            <button type="submit" disabled={!number.trim()} style={{
              padding: "0 16px", background: "#1d4ed8", color: "#fff", border: "none", borderRadius: 8, fontWeight: 700, cursor: "pointer",
            }}>Look up</button>
          </div>
        </form>
        {lookupMsg && <p style={{ margin: "8px 0 0", fontSize: 14, color: "#991b1b" }}>{lookupMsg}</p>}
        {carrier && (
          <p style={{ margin: "10px 0 0", fontSize: 15 }}>
            FMCSA name: <b>{carrier.legalName}</b>{carrier.dbaName ? <> (DBA <b>{carrier.dbaName}</b>)</> : null}
          </p>
        )}
      </div>

      <div style={card}>
        <p style={h2}>2. The load</p>
        <Field name="Pickup date" type="date" value={pickupDate} onChange={setPickupDate} />
        <Field name="Delivery date" type="date" value={deliveryDate} onChange={setDeliveryDate} />
        <Field name="Auto liability the broker needs ($)" value={autoNeeded} onChange={setAutoNeeded} />
        <Field name="Cargo the broker needs ($)" value={cargoNeeded} onChange={setCargoNeeded} />
        <Field name="Every truck you dispatch for them (VINs)" value={truckVin} onChange={setTruckVin}
          placeholder="VIN 1, VIN 2" hint="Separate with commas. Each one must be on their policy." />
        <Field name="Every driver (names)" value={drivers} onChange={setDrivers}
          placeholder="Christopher Smith, Second Driver" hint="Separate with commas. Each one must be a listed driver." />
      </div>

      <div style={card}>
        <p style={h2}>3. The COI</p>
        <input type="file" accept="application/pdf,.pdf" onChange={onFile} style={{ margin: "8px 0", fontSize: 15 }} />
        {fileUrl && (
          <p style={{ margin: "0 0 6px", fontSize: 14 }}>
            <a href={fileUrl} target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8", fontWeight: 700 }}>Open the PDF to compare &rarr;</a>
          </p>
        )}
        {readMsg && <p style={{ margin: "0 0 6px", fontSize: 14, color: "#4b5568" }}>{readMsg}</p>}
        {!f && (
          <button type="button" onClick={() => setF({ vins: [] })} style={{ marginTop: 4, background: "none", border: "none", color: "#1d4ed8", padding: 0, cursor: "pointer", fontSize: 14 }}>
            No PDF? Type the details in yourself &rarr;
          </button>
        )}

        <span style={label}>Where did this COI come from?</span>
        <div style={{ display: "flex", gap: 6 }}>
          {SOURCES.map(([k, t]) => (
            <button key={k} type="button" onClick={() => setSource(k)} style={{
              flex: 1, padding: 10, borderRadius: 8, fontWeight: 700, cursor: "pointer", fontSize: 13,
              border: source === k ? "2px solid #1d4ed8" : "1px solid #e2e5ea",
              background: source === k ? "#eff4ff" : "#fff", color: "#14181f",
            }}>{t}</button>
          ))}
        </div>

        {f && (
          <>
            <Field name="Insured name on the COI" value={f.insuredName} onChange={set("insuredName")} />
            <Field name="Date the COI was issued" type="date" value={f.issued} onChange={set("issued")} />
            <Field name="Policy starts (latest start date)" type="date" value={f.latestStart} onChange={set("latestStart")} />
            <Field name="Policy expires (earliest expiration)" type="date" value={f.earliestEnd} onChange={set("earliestEnd")} />
            <Field name="Auto liability ($)" value={f.autoLimit} onChange={set("autoLimit")} hint="Combined single limit" />
            <Field name="Cargo ($)" value={f.cargoLimit} onChange={set("cargoLimit")} hint="Often under Motor Truck Cargo or Other" />
            <span style={label}>VINs on the COI</span>
            <p style={{ margin: 0, fontSize: 15 }}>{f.vins?.length ? f.vins.join(", ") : "None found"}</p>
            {f.agentPhone && (
              <>
                <span style={label}>Agent phone printed on the COI</span>
                <p style={{ margin: 0, fontSize: 15 }}>
                  <a href={`tel:${f.agentPhone}`} style={{ color: "#1d4ed8", fontWeight: 700 }}>{f.agentPhone}</a>
                  <span style={{ display: "block", fontSize: 12, color: "#6b7280", marginTop: 3 }}>
                    A fake COI can carry a fake number. On a first load, look the agency up yourself too.
                  </span>
                </p>
              </>
            )}
            <Field
              name="Agent's real phone (look it up yourself)"
              value={f.realAgentPhone}
              onChange={set("realAgentPhone")}
              placeholder="(555) 555-1234"
              hint="From the insurance company's website or agent finder, never from the COI or the carrier."
            />
            {f.pdfSource && (
              <>
                <span style={label}>PDF made with</span>
                <p style={{ margin: 0, fontSize: 15 }}>{f.pdfSource.madeWith || "Not recorded in the file"}</p>
              </>
            )}
          </>
        )}
      </div>

      {checks && (
        <div style={{ ...card, borderColor: COLOR[worst] }}>
          <p style={{ ...h2, color: COLOR[worst] }}>{verdict}</p>
          <ul style={{ listStyle: "none", padding: 0, margin: "10px 0 0" }}>
            {checks.map((c, i) => (
              <li key={i} style={{ display: "flex", gap: 8, padding: "6px 0", borderBottom: "1px solid #eef0f3", fontSize: 14, color: COLOR[c.level] }}>
                <span>{ICON[c.level]}</span><span>{c.text}</span>
              </li>
            ))}
          </ul>
          <p style={{ margin: "10px 0 0", fontSize: 12, color: "#6b7280" }}>
            This reads the COI. It doesn&apos;t prove the policy is active today; only the agent can confirm that.
          </p>
        </div>
      )}
    </div>
  );
}
