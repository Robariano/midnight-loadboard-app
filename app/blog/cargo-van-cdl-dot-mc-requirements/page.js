import DispatchNudge from "../../shared/DispatchNudge";

export const metadata = {
  title: "Do You Need a CDL, DOT Number or MC to Run a Cargo Van? | Nightlane",
  description:
    "Starting a cargo van or Sprinter business? What you need to haul freight for brokers across state lines: CDL or not, USDOT and MC numbers, insurance minimums, and the 10,001-pound line that changes the rules.",
};

const h2 = { color: "#14181f", fontSize: 21, lineHeight: 1.3, margin: "32px 0 10px" };
const p = { color: "#374151", fontSize: 15, lineHeight: 1.75, margin: "0 0 14px" };
const li = { color: "#374151", fontSize: 15, lineHeight: 1.7, marginBottom: 8 };
const a = { color: "#1d4ed8" };
const td = { padding: "6px 10px", borderBottom: "1px solid #e2e5ea", fontSize: 14, color: "#374151", verticalAlign: "top" };
const th = { ...td, fontWeight: 700, color: "#14181f", textAlign: "left" };

export default function CargoVanRequirementsPost() {
  return (
    <article>
      <div style={{ background: "#14181f", borderRadius: 16, padding: "32px 28px", marginBottom: 28, color: "#fff" }}>
        <p style={{ fontSize: 12, fontWeight: 700, color: "#93c5fd", letterSpacing: "0.06em", textTransform: "uppercase", margin: "0 0 10px" }}>
          For Owner-Operators · Dec 27, 2026
        </p>
        <h1 style={{ fontSize: 26, lineHeight: 1.3, margin: "0 0 12px" }}>Do You Need a CDL, DOT Number or MC to Run a Cargo Van?</h1>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: "#c7ccd6", maxWidth: 580, margin: 0 }}>
          The short answer for hauling freight for brokers across state lines: no CDL, yes MC, and the van&apos;s weight rating decides the rest.
        </p>
      </div>

      <h2 style={h2}>First, find your van&apos;s GVWR</h2>
      <p style={p}>
        Almost every rule below depends on one number: your van&apos;s <b>gross vehicle weight rating (GVWR)</b>. It&apos;s
        on the sticker inside the driver&apos;s door. It&apos;s the most the van is rated to weigh loaded, not what it
        weighs empty. The line that matters is <b>10,001 pounds</b>. Most cargo vans (Transit 250, ProMaster 2500, Sprinter
        2500) are under it. Some heavier models, like certain Sprinter 3500s, are over it. Check yours before you register.
      </p>

      <h2 style={h2}>CDL: not for a cargo van</h2>
      <p style={p}>
        A commercial driver&apos;s license is required for vehicles rated 26,001 pounds or more, for hauling placarded
        hazardous materials, or for carrying 16 or more people. A cargo van hauling general freight doesn&apos;t need one.
        A regular driver&apos;s license is enough.
      </p>

      <h2 style={h2}>MC number: yes, if you haul for brokers</h2>
      <p style={p}>
        If you haul other people&apos;s freight for pay across state lines, you&apos;re a for-hire motor carrier, and that
        takes <b>operating authority</b> from FMCSA, the MC number. Brokers check it on every load: no active MC, no load.
        When you apply, FMCSA also gives you a USDOT number. To get the authority active you&apos;ll also need:
      </p>
      <ul style={{ paddingLeft: 20, margin: "0 0 14px" }}>
        <li style={li}><b>Liability insurance on file</b> with FMCSA (your insurer files it for you).</li>
        <li style={li}><b>A BOC-3</b>, which names a process agent in each state. Process agent companies file it for a small fee.</li>
      </ul>
      <p style={p}>
        Not sure which applies to you? FMCSA has a free step-by-step tool:{" "}
        <a href="https://www.fmcsa.dot.gov/registration/do-i-need-usdot-number" style={a} target="_blank" rel="noopener noreferrer">Do I Need a USDOT Number?</a>
      </p>

      <h2 style={h2}>Under or over 10,001 pounds: what changes</h2>
      <table style={{ borderCollapse: "collapse", margin: "0 0 14px", width: "100%", maxWidth: 600 }}>
        <thead>
          <tr><th style={th}></th><th style={th}>Under 10,001 lbs</th><th style={th}>10,001 lbs or more</th></tr>
        </thead>
        <tbody>
          <tr><td style={td}>Federal minimum liability (general freight)</td><td style={td}>$300,000</td><td style={td}>$750,000</td></tr>
          <tr><td style={td}>DOT medical card</td><td style={td}>Not required federally</td><td style={td}>Required</td></tr>
          <tr><td style={td}>USDOT number on the van&apos;s doors</td><td style={td}>Not required federally</td><td style={td}>Required</td></tr>
          <tr><td style={td}>Hours-of-service logs / ELD</td><td style={td}>Not required federally</td><td style={td}>Required (with some exceptions)</td></tr>
          <tr><td style={td}>CDL</td><td style={td}>No</td><td style={td}>No (until 26,001 lbs)</td></tr>
        </tbody>
      </table>
      <p style={p}>
        Your state can add its own rules, so check with your state&apos;s DOT too, especially if you run inside one state only.
      </p>

      <h2 style={h2}>Insurance brokers actually ask for</h2>
      <p style={p}>
        The federal minimum and what brokers want aren&apos;t the same. Many brokers ask for <b>$1,000,000 in auto
        liability and $100,000 in cargo</b>, even for vans. Before you buy coverage, look at a few broker setup packets
        or ask your agent what limits get you the most loads. Make sure your van&apos;s VIN and every driver are on the
        policy. If they&apos;re not, a claim can be denied.
      </p>

      <h2 style={h2}>After you&apos;re active</h2>
      <p style={p}>
        A brand-new MC is the hardest part. Plenty of brokers won&apos;t book a carrier for the first few months. Here&apos;s{" "}
        <a href="/blog/new-authority-brokers-wont-work-with-me" style={a}>why, and how to get loads anyway</a>. And before
        you book anything, <a href="/blog/how-to-check-a-freight-broker" style={a}>check the broker</a> and{" "}
        <a href="/blog/is-this-cargo-van-load-worth-it" style={a}>run the numbers on the load</a>.
      </p>

      <DispatchNudge
        title="Just got your MC?"
        body="Steady Wake Dispatch works with brand-new cargo van authorities: which brokers will set you up, the setup packets, and loads that pay the van."
      />

      <p style={{ color: "#6b7280", fontSize: 12, lineHeight: 1.6, marginTop: 28 }}>
        Rules can change and some have exceptions. This article is general information, not legal advice. Check FMCSA
        and your state before you register or haul.
      </p>
    </article>
  );
}
