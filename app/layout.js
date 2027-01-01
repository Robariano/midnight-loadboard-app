import { headers } from "next/headers";

// steadywakedispatch.com is Rob's separate dispatch business. It is served
// from this same app (see middleware.js), but it must never show the
// Nightlane header or chrome, so the two businesses stay fully separate.
const STEADY_WAKE_HOSTS = new Set(["steadywakedispatch.com", "www.steadywakedispatch.com"]);

function isSteadyWakeHost() {
  try {
    const host = (headers().get("host") || "").split(":")[0].toLowerCase();
    return STEADY_WAKE_HOSTS.has(host);
  } catch {
    return false;
  }
}

const navLink = { color: "#1d4ed8", fontSize: 13, fontWeight: 700, textDecoration: "none" };
const footLink = { color: "#4b5568" };

// Link previews (X, Facebook, texts). Each business gets its own card, so a
// steadywakedispatch.com link never shows Nightlane's name. Pages can still
// set their own title/description/openGraph; these are the defaults.
const NIGHTLANE_SHARE = {
  base: "https://www.nightlaneloads.com",
  siteName: "Nightlane",
  title: "Nightlane - Carrier Verification & Load Management",
  description:
    "Free tools for owner-operators and brokers: broker checks, Authority Watch, ELD revoked check, and private insurance proofs. Carrier checks are recorded on Cardano.",
};
const STEADY_WAKE_SHARE = {
  base: "https://www.steadywakedispatch.com",
  siteName: "Steady Wake Dispatch",
  title: "Steady Wake Dispatch",
  description:
    "Cargo van dispatch, plus hotshot and more, in the Four Corners and Texas. Every broker checked, every carrier's insurance confirmed. Your first load is free.",
};

export function generateMetadata() {
  const s = isSteadyWakeHost() ? STEADY_WAKE_SHARE : NIGHTLANE_SHARE;
  return {
    metadataBase: new URL(s.base),
    title: s.title,
    description: s.description,
    openGraph: { type: "website", siteName: s.siteName, title: s.title, description: s.description },
    twitter: { card: "summary_large_image", title: s.title, description: s.description },
  };
}
export default function RootLayout({ children }) {
  if (isSteadyWakeHost()) {
    return (
      <html lang="en">
        <body style={{ margin: 0, background: "#e6d8b9", color: "#2a1d12" }}>{children}</body>
      </html>
    );
  }
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          background: "#ffffff",
          color: "#14181f",
          fontFamily: "Helvetica, Arial, sans-serif",
          minHeight: "100vh",
        }}
      >
        <header
          style={{
            background: "#ffffff",
            borderBottom: "1px solid #e2e5ea",
            padding: "14px 24px",
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px 24px",
          }}
        >
          <a href="/" style={{ color: "#14181f", fontWeight: 700, fontSize: 18, textDecoration: "none" }}>
            Nightlane
          </a>
          {/* Short on purpose: the free tools owner-operators come for, then the
              dispatch offer. Everything else lives in the footer. */}
          <nav style={{ marginLeft: "auto", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 18px" }}>
            <a href="/loads" style={navLink}>Find Loads</a>
            <a href="/check-broker" style={navLink}>Check a Broker</a>
            <a href="/authority-watch" style={navLink}>Authority Watch</a>
            <a href="/account" style={{ ...navLink, color: "#14181f" }}>Log In</a>
            <a href="/dispatch" style={{
              color: "#ffffff", background: "#1d4ed8", fontSize: 13, fontWeight: 700,
              textDecoration: "none", padding: "8px 14px", borderRadius: 8,
            }}>
              Need a Dispatcher?
            </a>
          </nav>
        </header>
        <main style={{ maxWidth: 720, margin: "0 auto", padding: "40px 24px" }}>{children}</main>
        <footer style={{ maxWidth: 720, margin: "0 auto", padding: "24px 24px 32px", fontSize: 12, color: "#6b7280", borderTop: "1px solid #e2e5ea", lineHeight: 2 }}>
          <div>
            <b style={{ color: "#4b5568" }}>Free tools:</b>{" "}
            <a href="/eld-check" style={footLink}>ELD Revoked Check</a>{" · "}
            <a href="/coi-check" style={footLink}>COI Check</a>{" · "}
            <a href="/confirm-coverage" style={footLink}>Confirm Coverage</a>{" · "}
            <a href="/my-documents" style={footLink}>My Documents</a>{" · "}
            <a href="/trip" style={footLink}>Trip Planner</a>{" · "}
            <a href="/will-it-fit" style={footLink}>Will It Fit My Van?</a>{" · "}
            <a href="/load-reviews" style={footLink}>Load Reviews</a>{" · "}
            <a href="/roadside" style={footLink}>Roadside &amp; Repair</a>{" · "}
            <a href="/revoked-carriers" style={footLink}>Revoked Credentials</a>{" · "}
            <a href="/blog" style={footLink}>Blog</a>{" · "}
            <a href="/verify" style={footLink}>Permanent Check Records</a>{" · "}
            <a href="/pool" style={footLink}>Nightlane Pool [NLANE]</a>{" · "}
            <a href="/coverage-check" style={footLink}>Private Coverage Check</a>{" · "}
            <a href="/about" style={footLink}>About</a>{" · "}
            <a href="/videos" style={footLink}>Videos</a>{" · "}
            <a href="https://www.youtube.com/@nightlaneloads" style={footLink} rel="me noreferrer" target="_blank">YouTube</a>
          </div>
          <div>
            <b style={{ color: "#4b5568" }}>Carriers &amp; brokers:</b>{" "}
            <a href="/carriers" style={footLink}>Carriers</a>{" · "}
            <a href="/get-verified" style={footLink}>Get Verified</a>{" · "}
            <a href="/post-load" style={footLink}>Post a Load</a>{" · "}
            <a href="/nightwatch" style={footLink}>Nightwatch (for brokers)</a>
          </div>
          <div>
            These tools are free. If they helped you and you hold ADA, 
            <a href="/slice/pool1yd0l00uu54mdrhakflfh4dqxzqtfsv2zqxlzww3e27xk2962mhj" style={{ ...footLink, fontWeight: 700 }}>add a slice for NLANE</a>. Totally optional.
          </div>
          <div>
            <a href="/privacy-policy" style={footLink}>Privacy Policy &amp; SMS Consent</a>
            {" · "}
            <a href="/terms-of-service" style={footLink}>Terms of Service</a>
          </div>
        </footer>
      </body>
    </html>
  );
}
