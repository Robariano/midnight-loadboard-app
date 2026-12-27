import DispatchNudge from "../../shared/DispatchNudge";

export const metadata = {
  title: "How to Spot a Fake Certificate of Insurance in 30 Seconds | Nightlane",
  description:
    "Three quick checks brokers and dispatchers can run on every trucking certificate of insurance: who made the PDF, what doesn't line up, and calling the agent the right way.",
};

const h2 = { color: "#14181f", fontSize: 21, lineHeight: 1.3, margin: "32px 0 10px" };
const p = { color: "#374151", fontSize: 15, lineHeight: 1.75, margin: "0 0 14px" };
const li = { color: "#374151", fontSize: 15, lineHeight: 1.7, marginBottom: 8 };
const a = { color: "#1d4ed8" };

export default function SpotFakeCoiPost() {
  return (
    <article>
      <div style={{ background: "#14181f", borderRadius: 16, padding: "32px 28px", marginBottom: 28, color: "#fff" }}>
        <p style={{ fontSize: 12, fontWeight: 700, color: "#93c5fd", letterSpacing: "0.06em", textTransform: "uppercase", margin: "0 0 10px" }}>
          Carrier Vetting · Dec 25, 2026
        </p>
        <h1 style={{ fontSize: 26, lineHeight: 1.3, margin: "0 0 12px" }}>How to Spot a Fake Certificate of Insurance in 30 Seconds</h1>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: "#c7ccd6", maxWidth: 580, margin: 0 }}>
          A certificate is just a PDF. Anyone can make one look official. Here are the three checks I run on every carrier before a load is booked.
        </p>
      </div>

      <p style={p}>
        I&apos;m a dispatcher. Before I book a load for a carrier, I check their insurance, and I don&apos;t take the
        certificate at face value. A certificate of insurance (COI) is a summary someone typed up. It isn&apos;t the
        policy, and a faked or edited one can look exactly like the real thing. These checks take about 30 seconds,
        plus one phone call.
      </p>

      <p style={p}>
        Prefer to watch? Here&apos;s{" "}
        <a href="https://www.youtube.com/shorts/P7tUFsPW-s4" style={a} target="_blank" rel="noopener noreferrer">the 2-minute video version</a>{" "}
        using a made-up sample certificate.
      </p>

      <h2 style={h2}>Check 1: Who made the file?</h2>
      <p style={p}>
        Every PDF records the program that created it. In Chrome, open the PDF, click the three dots (⋮) at the top
        right and choose <b>Document properties</b>. In Adobe Reader, press <b>Ctrl+D</b>. Look at the
        <b> Application</b> and <b>PDF producer</b> lines.
      </p>
      <ul style={{ paddingLeft: 20, margin: "0 0 14px" }}>
        <li style={li}>
          <b>Agency software</b> (names like Applied Epic, AMS360, Vertafore, EZLynx or NowCerts) is what you usually
          see on a certificate that came from an insurance agent.
        </li>
        <li style={li}>
          <b>Canva, Photoshop, Word or an online PDF editor</b> is a red flag. It doesn&apos;t prove the certificate is
          fake, since some small agencies do odd things, but it means you look much closer.
        </li>
        <li style={li}>
          <b>&quot;Print to PDF&quot; or a scanner</b> often just means someone re-saved it. Not proof either way, so
          lean on checks 2 and 3.
        </li>
      </ul>

      <h2 style={h2}>Check 2: Look closely</h2>
      <p style={p}>Zoom in. Edited certificates usually give themselves away in the details:</p>
      <ul style={{ paddingLeft: 20, margin: "0 0 14px" }}>
        <li style={li}>A policy number or date in a slightly different font, or sitting a little off the line.</li>
        <li style={li}>A blurry or stretched insurer logo next to sharp text.</li>
        <li style={li}>Dates that don&apos;t make sense: an expiration before the effective date, or coverage that ends this week.</li>
        <li style={li}>Limits that don&apos;t match what the carrier told you, or cargo coverage missing.</li>
        <li style={li}>The van, VIN or drivers you&apos;re booking aren&apos;t listed, or the company name doesn&apos;t match FMCSA.</li>
      </ul>
      <p style={p}>
        Then compare the certificate with the carrier&apos;s FMCSA record. A{" "}
        <a href="/check-broker" style={a}>free Nightlane carrier check</a> shows whether FMCSA has insurance on file and
        whether the authority is active. Or drop the PDF into the{" "}
        <a href="/coi-check" style={a}>free COI check</a>, which shows what made the file and flags limits, dates
        and phone numbers that don&apos;t line up.
      </p>

      <h2 style={h2}>Check 3: Call the agent, the right way</h2>
      <p style={p}>
        This is the big one. <b>Never call the phone number printed on the certificate.</b> A fake certificate comes
        with a fake number, and someone will happily tell you the carrier is covered.
      </p>
      <p style={p}>
        Look up the insurance company yourself, call its main line, and ask for the agent on the carrier&apos;s policy.
        Then ask: Is the policy active today? Is this van (by VIN) on it? Are these drivers listed? Are the limits
        what the certificate says? Is there any pending cancellation?
      </p>
      <p style={p}>
        The first time I made that call for a carrier of mine, the van wasn&apos;t on the policy. Now every carrier gets
        that call before I book.
      </p>

      <h2 style={h2}>For carriers: make this easy for brokers</h2>
      <p style={p}>
        Honest carriers lose loads because brokers can&apos;t tell them apart from fakes. Have your agent send your COI
        straight to the broker, keep it off public groups, and read{" "}
        <a href="/blog/protect-your-certificate-of-insurance" style={a}>how cargo thieves use stolen certificates</a>.
        Brokers can also <a href="/verify/document" style={a}>check that a certificate is unchanged</a>, and carriers can
        prove coverage privately with a <a href="/coverage-check" style={a}>Private Coverage Check</a>.
      </p>

      <DispatchNudge
        title="Want a dispatcher who checks every broker and every certificate?"
        body="Steady Wake Dispatch calls the insurance agent at a number looked up independently, and checks every broker before booking."
      />

      <p style={{ color: "#6b7280", fontSize: 12, lineHeight: 1.6, marginTop: 28 }}>
        This article is general information, not legal or insurance advice. Program names are examples of what
        certificates commonly show, not endorsements.
      </p>
    </article>
  );
}
