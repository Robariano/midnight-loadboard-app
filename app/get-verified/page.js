"use client";
import { useState } from "react";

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

const labelStyle = { display: "block", fontSize: 13, color: "#4b5568", marginBottom: 4 };

const honeypotStyle = { position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 };

export default function GetVerified() {
      const [form, setForm] = useState({
              company_name: "",
              contact_email: "",
              contact_phone: "",
              dot_number: "",
              mc_number: "",
              cdl_class: "Class A",
              cdl_link: "",
              insurance_link: "",
              authority_link: "",
              insurance_expiration_date: "",
              password: "",
              website: "",
              agent_contact_consent: false,
      });
      const [confirmPassword, setConfirmPassword] = useState("");
      const [status, setStatus] = useState(null);
      const [error, setError] = useState(null);

  function update(field, value) {
          setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
          e.preventDefault();
          setError(null);
          if (form.password !== confirmPassword) {
                    setStatus("error");
                    setError("Passwords don't match.");
                    return;
          }
          setStatus("submitting");
          const res = await fetch("/api/carriers", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(form),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok) {
                    setStatus("success");
          } else {
                    setStatus("error");
                    setError(data.error || "Something went wrong - please try again.");
          }
  }

  if (status === "success") {
          return (
                    <div>
                      <h1>Submitted</h1>
              <p style={{ color: "#4b5568" }}>
              Your documents were submitted. We review everything within 24-48 hours. You'll hear from us at{" "}
              {form.contact_email}.
    </p>
            <p style={{ color: "#4b5568", marginTop: 12 }}>
          You're logged in with the account you just created - use it any time to claim loads or update your
                        documents.
              </p>
        <p style={{ marginTop: 16 }}>
          <a href="/loads" style={{ color: "#1d4ed8" }}>Browse loads</a>
              </p>
              </div>
    );
}

  return (
          <div>
            <h1 style={{ color: "#14181f", marginBottom: 8 }}>One link brokers trust</h1>
      <p style={{ color: "#374151", fontSize: 16, lineHeight: 1.6, margin: "0 0 14px" }}>
        Stop texting your insurance certificate and CDL to people you&apos;ve never met. Get verified once, and send
        brokers one Nightlane link that shows what&apos;s been checked, without handing over your documents.
      </p>
      <div style={{ border: "1px solid #e2e5ea", borderRadius: 12, padding: "12px 16px", margin: "0 0 14px", background: "#fff" }}>
        <p style={{ margin: "0 0 6px", fontSize: 12, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.05em" }}>What brokers see on your link</p>
        {[
          "Authority active with FMCSA",
          "Insurance on file with FMCSA",
          "Insurance confirmed by your agent, with your trucks and drivers listed (counts only, no VINs or names)",
          "Documents reviewed by Nightlane",
        ].map((t) => (
          <p key={t} style={{ margin: "4px 0", fontSize: 14, color: "#166534" }}>✅ <span style={{ color: "#14181f" }}>{t}</span></p>
        ))}
      </div>
      <p style={{ color: "#4b5568", marginBottom: 24, fontSize: 14, lineHeight: 1.6 }}>
        Free. No fees, no subscriptions. New authority welcome: you don&apos;t need history, just real, current
        documents. We review them once, and your link stays up to date.
      </p>
      <form onSubmit={handleSubmit}>
                    <label style={labelStyle}>Company / Full Name</label>
        <input style={inputStyle} required value={form.company_name}
          onChange={(e) => update("company_name", e.target.value)} />

                      <label style={labelStyle}>Email</label>
        <input style={inputStyle} type="email" required value={form.contact_email}
          onChange={(e) => update("contact_email", e.target.value)} />

                      <label style={labelStyle}>Password</label>
        <input style={inputStyle} type="password" required minLength={8} value={form.password}
          onChange={(e) => update("password", e.target.value)}
          placeholder="at least 8 characters" />

                      <label style={labelStyle}>Confirm Password</label>
        <input style={inputStyle} type="password" required minLength={8} value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)} />

                      <label style={labelStyle}>Phone</label>
        <input style={inputStyle} required type="tel" value={form.contact_phone}
          onChange={(e) => update("contact_phone", e.target.value)} />
        <p style={{ fontSize: 11, color: "#6b7280", marginTop: -4, marginBottom: 10 }}>
          We may text this number about your account (e.g. a reminder before your insurance on file
          expires). Msg &amp; data rates may apply. Reply STOP to opt out, HELP for help.
        </p>

                      <label style={labelStyle}>DOT Number</label>
        <input style={inputStyle} value={form.dot_number}
          onChange={(e) => update("dot_number", e.target.value)} />

                      <label style={labelStyle}>MC Number</label>
        <input style={inputStyle} value={form.mc_number}
          onChange={(e) => update("mc_number", e.target.value)} />

                      <label style={labelStyle}>CDL Class</label>
        <select style={inputStyle} value={form.cdl_class}
          onChange={(e) => update("cdl_class", e.target.value)}>
                        <option>Class A</option>
          <option>Class B</option>
          <option>Class C</option>
          <option>No CDL (non-CDL hotshot, box truck, van)</option>
              </select>

        <div style={{
          background: "#eef2ff", border: "1px solid #c7d2fe", borderRadius: 8,
          padding: "10px 14px", marginBottom: 14, fontSize: 13, color: "#374151", lineHeight: 1.5,
        }}>
          <b>Document links:</b> optional for now, but needed before we can verify you. Upload each file to
          Google Drive or Dropbox, set it to &quot;Anyone with the link,&quot; and paste the link here. Once
          you&apos;re verified, turn link sharing back off. Thieves use stolen insurance certificates to pose as
          real carriers, so don&apos;t leave yours open.
        </div>

        <label style={labelStyle}>Link to CDL (optional)</label>
        <input style={inputStyle} value={form.cdl_link}
          onChange={(e) => update("cdl_link", e.target.value)} />

                      <label style={labelStyle}>Link to Insurance Certificate (optional)</label>
        <input style={inputStyle} value={form.insurance_link}
          onChange={(e) => update("insurance_link", e.target.value)} />

                      <label style={labelStyle}>Insurance Expiration Date</label>
        <input style={inputStyle} type="date" value={form.insurance_expiration_date}
          onChange={(e) => update("insurance_expiration_date", e.target.value)} />

                      <label style={labelStyle}>Link to FMCSA / Operating Authority (optional)</label>
        <input style={inputStyle} value={form.authority_link}
          onChange={(e) => update("authority_link", e.target.value)} />

        <label style={{ display: "flex", gap: 10, alignItems: "flex-start", margin: "6px 0 16px", fontSize: 14, color: "#14181f", lineHeight: 1.5 }}>
          <input type="checkbox" required checked={form.agent_contact_consent}
            onChange={(e) => update("agent_contact_consent", e.target.checked)}
            style={{ marginTop: 4, width: 18, height: 18, flexShrink: 0 }} />
          <span>
            I allow Nightlane to contact my insurance agent or insurance company to confirm my coverage, drivers and
            vehicles. I can take this back any time by contacting Nightlane.
          </span>
        </label>

                      <input type="text" name="website" value={form.website} tabIndex={-1} autoComplete="off"
          aria-hidden="true" style={honeypotStyle}
          onChange={(e) => update("website", e.target.value)} />

                      <button type="submit" disabled={status === "submitting"}
                        style={{
                          width: "100%", padding: "14px", background: "#166534", color: "#fff",
                          border: "none", borderRadius: 8, fontWeight: 700, fontSize: 15, cursor: "pointer",
          }}>
{status === "submitting" ? "Submitting..." : "Submit for Verification"}
</button>
{status === "error" && (
              <p style={{ color: "#991b1b", marginTop: 12 }}>{error || "Something went wrong - please try again."}</p>
        )}
</form>
      <p style={{ color: "#4b5568", marginTop: 16, fontSize: 13 }}>
        Already have an account? <a href="/login" style={{ color: "#1d4ed8" }}>Log in</a>
            </p>
            </div>
  );
}
