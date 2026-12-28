import NightwatchLeadForm from "./_NightwatchLeadForm";

export const metadata = {
  title: "Nightwatch for Brokers | Nightlane",
  description:
    "Coming soon: continuous carrier verification for brokers — FMCSA authority, insurance, and safety data checked continuously, cross-referenced against flagged operators. Request early access.",
};

const cardStyle = {
  background: "#f7f8fa",
  border: "1px solid #e2e5ea",
  borderRadius: 12,
  padding: 20,
};

const features = [
  {
    title: "Live, not one-time",
    body: "Authority, insurance, and safety status get re-checked continuously — not just when a carrier first signs up. A lapsed policy shows up right away, not at pickup.",
  },
  {
    title: "Chameleon cross-check",
    body: "New registrants get compared against every carrier already flagged for fraud — a shared address, phone, owner, or insurer surfaces immediately.",
  },
  {
    title: "Driver-level coverage, every load",
    body: "Most vetting stops at the company. Nightwatch confirms the actual driver is covered under the carrier's policy before pickup, using our Confirm Coverage tool, already live on Nightlane.",
  },
  {
    title: "Audit trail",
    body: "Every profile check gets timestamped — a documented, repeatable process brokers can point to if a carrier selection is ever questioned.",
  },
  {
    title: "One status, not a stack of PDFs",
    body: "Verified, Expiring, or Flagged — a single badge instead of opening a certificate and judging it yourself.",
  },
  {
    title: "Inside your TMS",
    body: "Planned: a connection (API) so your TMS checks a carrier automatically the moment you add them, with no extra tab to open. Tell us which TMS you use in the form below; we'll build it with the first brokers who ask.",
  },
];

export default function Nightwatch() {
  return (
    <div>
      <div
        style={{
          background: "#14181f",
          borderRadius: 16,
          padding: "32px 28px",
          marginBottom: 28,
          color: "#fff",
        }}
      >
        <p style={{ fontSize: 12, fontWeight: 700, color: "#93c5fd", letterSpacing: "0.06em", textTransform: "uppercase", margin: "0 0 10px" }}>
          For Brokers · Coming Soon
        </p>
        <h1 style={{ fontSize: 28, lineHeight: 1.25, margin: "0 0 12px" }}>
          Nightwatch: continuous carrier verification, built for brokers.
        </h1>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: "#c7ccd6", maxWidth: 560, margin: 0 }}>
          We're building a tool that checks every carrier's FMCSA authority, insurance, and safety
          data continuously — and cross-references against carriers already flagged for fraud. One
          status instead of a stack of PDFs.
        </p>
      </div>

      <div style={{ ...cardStyle, marginBottom: 24, background: "#e8effc", borderColor: "#c9d8f5" }}>
        <p style={{ color: "#14181f", fontWeight: 700, fontSize: 15, marginBottom: 6 }}>
          New: Nightwatch Lite is live, and free
        </p>
        <p style={{ color: "#4b5568", fontSize: 14, lineHeight: 1.6, margin: "0 0 10px" }}>
          Check a carrier&apos;s FMCSA authority and insurance, text the driver to confirm they&apos;re covered,
          and keep a timestamped report of both. Tracking apps tell you where the truck is. Nightwatch
          Lite tells you whether the driver should have the load in the first place.
        </p>
        <a href="/nightwatch/check" style={{ color: "#1d4ed8", fontWeight: 700, fontSize: 14, textDecoration: "none" }}>
          Run a check &rarr;
        </a>
      </div>

      <div style={{ ...cardStyle, marginBottom: 24 }}>
        <p style={{ color: "#14181f", fontWeight: 700, fontSize: 15, marginBottom: 6 }}>
          Two more free checks for brokers
        </p>
        <p style={{ color: "#4b5568", fontSize: 14, lineHeight: 1.6, margin: "0 0 6px" }}>
          <a href="/coi-check" style={{ color: "#1d4ed8", fontWeight: 700, textDecoration: "none" }}>COI check</a>: drop in a carrier&apos;s
          certificate of insurance to see what program made the PDF and whether the limits, dates and agent phone line up. The
          PDF never leaves your device.
        </p>
        <p style={{ color: "#4b5568", fontSize: 14, lineHeight: 1.6, margin: 0 }}>
          <b style={{ color: "#14181f" }}>Ask carriers for their Nightlane link.</b> Verified carriers have one page showing FMCSA
          authority, insurance on file, insurance confirmed by their agent, and reviewed documents.{" "}
          <a href="/carriers" style={{ color: "#1d4ed8", fontWeight: 700, textDecoration: "none" }}>See verified carriers &rarr;</a>
        </p>
      </div>

      <div style={{ ...cardStyle, marginBottom: 24, borderLeft: "4px solid #f5a623" }}>
        <p style={{ color: "#14181f", fontWeight: 700, fontSize: 15, marginBottom: 10 }}>
          Why I built this
        </p>
        <p style={{ color: "#4b5568", fontSize: 14, lineHeight: 1.7, margin: 0 }}>
          A carrier once asked me to drive a load under insurance coverage that didn&apos;t check out. The
          story didn&apos;t add up, and I&apos;d have been the one exposed if something happened. Brokers face
          the same risk from the other side. Nightwatch is built so nobody finds out after the fact.
          <br />
          <span style={{ color: "#14181f", fontWeight: 700 }}>– Rob Ariano, founder</span>
        </p>
      </div>

      <div style={{ ...cardStyle, marginBottom: 24 }}>
        <p style={{ color: "#14181f", fontWeight: 700, fontSize: 15, marginBottom: 10 }}>
          Why it matters
        </p>
        <p style={{ color: "#4b5568", fontSize: 14, lineHeight: 1.7, margin: 0 }}>
          Cargo theft and fraud — double brokering, identity theft, fake documents — cost trucking up to
          $6.6 billion a year, more than $18 million a day (ATRI). New authority under 6 months old is where "chameleon" carriers hide after
          a shutdown. And brokers now face real legal exposure for not vetting carriers carefully.
        </p>
      </div>

      <p style={{ fontSize: 13, marginBottom: 24 }}>
        <a
          href="/blog/chameleon-carriers-tql-chrobinson-lawsuit"
          style={{ color: "#1d4ed8", fontWeight: 700, textDecoration: "none" }}
        >
          In the news: what a new RICO lawsuit against TQL and C.H. Robinson says about this
          problem &rarr;
        </a>
      </p>

      <p style={{ color: "#14181f", fontWeight: 700, fontSize: 16, marginBottom: 16 }}>What's coming</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 36 }}>
        {features.map((f) => (
          <div key={f.title} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
            <span style={{ color: "#1d4ed8", fontWeight: 700, marginTop: 1 }}>✓</span>
            <p style={{ color: "#4b5568", fontSize: 14, margin: 0, lineHeight: 1.6 }}>
              <span style={{ color: "#14181f", fontWeight: 700 }}>{f.title}.</span> {f.body}
            </p>
          </div>
        ))}
      </div>

      <h2 style={{ color: "#14181f", fontSize: 18, marginBottom: 4 }}>Want early access?</h2>
      <p style={{ color: "#4b5568", fontSize: 14, lineHeight: 1.6, marginBottom: 20, maxWidth: 560 }}>
        Leave your info below and we'll reach out first when Nightwatch launches.
      </p>

      <NightwatchLeadForm />

      <p style={{ fontSize: 11, color: "#8a92a0", marginTop: 24, lineHeight: 1.6 }}>
        Safety data will be sourced from FMCSA SAFER &amp; the Safety Measurement System, layered
        with our own identity and insurance checks. Nightlane is not affiliated with or
        endorsed by FMCSA.
      </p>
    </div>
  );
}
