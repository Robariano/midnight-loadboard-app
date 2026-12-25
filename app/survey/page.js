"use client";
import { useEffect, useState } from "react";
import { SURVEY_QUESTIONS, OPEN_QUESTION } from "../../lib/carrierSurvey";

const box = { border: "1px solid #e2e5ea", borderRadius: 8, padding: "14px 16px", marginBottom: 12, background: "#fff" };
const qText = { fontSize: 15, fontWeight: 600, color: "#14181f", margin: "0 0 10px" };
const opt = { display: "flex", alignItems: "center", gap: 8, padding: "6px 0", fontSize: 15, color: "#14181f", cursor: "pointer" };
const field = { width: "100%", boxSizing: "border-box", padding: 10, border: "1px solid #d4d8de", borderRadius: 6, fontSize: 15, fontFamily: "inherit" };

export default function CarrierSurvey() {
  const [answers, setAnswers] = useState({});
  const [source, setSource] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const src = new URLSearchParams(window.location.search).get("src");
    if (src) setSource(src);
  }, []);

  const set = (k, v) => setAnswers((a) => ({ ...a, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/survey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...answers, source }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Something went wrong. Please try again.");
      setDone(true);
      window.scrollTo(0, 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <main style={{ maxWidth: 680, margin: "0 auto", padding: "48px 20px" }}>
        <h1 style={{ fontSize: 30, margin: "0 0 12px" }}>Thank you.</h1>
        <p style={{ fontSize: 17, color: "#374151", lineHeight: 1.5 }}>
          Your answers are saved. Once enough carriers have answered, the results will be shared back with the groups where this survey was posted.
        </p>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 680, margin: "0 auto", padding: "40px 20px 60px" }}>
      <h1 style={{ fontSize: 30, margin: "0 0 8px" }}>Carrier survey</h1>
      <p style={{ fontSize: 17, color: "#374151", lineHeight: 1.5, margin: "0 0 6px" }}>
        Fraud, slow pay and insurance checks. About 3 minutes.
      </p>
      <p style={{ fontSize: 14, color: "#6b7280", lineHeight: 1.5, margin: "0 0 24px" }}>
        Anonymous: no names, MC numbers or company names. Skip any question you like. Results will be shared back with the groups.
      </p>

      <form onSubmit={submit}>
        {SURVEY_QUESTIONS.map((q, i) => (
          <fieldset key={q.id} style={{ ...box, margin: "0 0 12px" }}>
            <legend style={{ ...qText, padding: 0, float: "left", width: "100%" }}>{i + 1}. {q.text}</legend>
            <div style={{ clear: "both" }}>
              {q.options.map((o) => (
                <label key={o} style={opt}>
                  <input type="radio" name={q.id} value={o} checked={answers[q.id] === o} onChange={() => set(q.id, o)} style={{ width: 18, height: 18 }} />
                  {o}
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        <div style={box}>
          <label htmlFor="q10" style={{ ...qText, display: "block" }}>10. {OPEN_QUESTION.text}</label>
          <textarea id="q10" rows={4} maxLength={1500} style={field} value={answers.q10 || ""} onChange={(e) => set("q10", e.target.value)} />
        </div>

        <div style={box}>
          <label htmlFor="contact" style={{ ...qText, display: "block" }}>Optional: your email or phone</label>
          <p style={{ fontSize: 13, color: "#6b7280", margin: "0 0 8px" }}>
            Only if you’d like the results or a 10-minute follow-up call. Never shared or sold.
          </p>
          <input id="contact" maxLength={200} style={field} value={answers.contact || ""} onChange={(e) => set("contact", e.target.value)} autoComplete="email" />
        </div>

        {/* Hidden from people; bots fill it in. */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={answers.website || ""} onChange={(e) => set("website", e.target.value)} style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }} />

        {error && <p style={{ color: "#991b1b", background: "#fdecec", border: "1px solid #f5c2c2", padding: "10px 12px", borderRadius: 6 }}>{error}</p>}

        <button type="submit" disabled={sending} style={{ width: "100%", padding: "13px 16px", background: "#14181f", color: "#fff", border: 0, borderRadius: 6, fontSize: 16, fontWeight: 600, cursor: "pointer" }}>
          {sending ? "Sending…" : "Send my answers"}
        </button>
      </form>
    </main>
  );
}
