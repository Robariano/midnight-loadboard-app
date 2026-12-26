"use client";
import CoiCheckTool from "../shared/CoiCheckTool";

export default function PublicCoiCheck() {
  return (
    <main style={{ maxWidth: 560, margin: "0 auto", padding: "36px 20px 60px" }}>
      <h1 style={{ color: "#14181f", fontSize: 28, margin: "0 0 8px" }}>Free COI check</h1>
      <p style={{ color: "#374151", fontSize: 16, lineHeight: 1.55, margin: "0 0 6px" }}>
        Got a certificate of insurance from a carrier? Drop the PDF in. You&apos;ll see what program made it, whether
        the limits and dates fit your load, and whether the agent&apos;s phone number matches the real one.
      </p>
      <p style={{ color: "#166534", fontSize: 14, margin: "0 0 4px" }}>
        🔒 The PDF stays on your device. It&apos;s read in your browser and never uploaded or saved.
      </p>
      <CoiCheckTool mode="public" />
      <p style={{ color: "#6b7280", fontSize: 13, lineHeight: 1.6, marginTop: 24 }}>
        This reads the certificate; it can&apos;t prove the policy is active today. Always confirm with the agent at a
        number you look up yourself. New to this? Read{" "}
        <a href="/blog/how-to-spot-a-fake-certificate-of-insurance" style={{ color: "#1d4ed8" }}>how to spot a fake certificate in 30 seconds</a>.
      </p>
    </main>
  );
}
