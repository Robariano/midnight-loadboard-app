import DispatchNudge from "../../shared/DispatchNudge";

export const metadata = {
  title: "How to Check a Freight Broker Before You Book (3 Checks, 60 Seconds) | Nightlane",
  description:
    "Before you haul for a broker, check three things on FMCSA: the name and phone match, the broker authority is active, and there's a bond on file. Here's how, free.",
};

const h2 = { color: "#14181f", fontSize: 21, lineHeight: 1.3, margin: "32px 0 10px" };
const p = { color: "#374151", fontSize: 15, lineHeight: 1.75, margin: "0 0 14px" };
const li = { color: "#374151", fontSize: 15, lineHeight: 1.7, marginBottom: 8 };
const a = { color: "#1d4ed8" };

export default function CheckBrokerPost() {
  return (
    <article>
      <div style={{ background: "#14181f", borderRadius: 16, padding: "32px 28px", marginBottom: 28, color: "#fff" }}>
        <p style={{ fontSize: 12, fontWeight: 700, color: "#93c5fd", letterSpacing: "0.06em", textTransform: "uppercase", margin: "0 0 10px" }}>
          For Owner-Operators · Dec 26, 2026
        </p>
        <h1 style={{ fontSize: 26, lineHeight: 1.3, margin: "0 0 12px" }}>How to Check a Freight Broker Before You Book</h1>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: "#c7ccd6", maxWidth: 580, margin: 0 }}>
          Three checks, about 60 seconds, all free. They catch most fake brokers and double brokers before you
          haul a load you never get paid for.
        </p>
      </div>

      <p style={p}>
        I check every broker before I book a load for a carrier. It takes about a minute on FMCSA&apos;s free website,
        and I show the whole thing in{" "}
        <a href="https://www.youtube.com/watch?v=BhiUFPPHRDM" style={a} target="_blank" rel="noreferrer">this short video</a>.
        Here are the three things I look at.
      </p>

      <h2 style={h2}>Check 1: The name and phone match</h2>
      <p style={p}>
        Look the broker up by MC or DOT number on FMCSA&apos;s SAFER website, or use the{" "}
        <a href="/check-broker" style={a}>free Nightlane broker check</a>. Compare what FMCSA has on file with what
        the person on the phone or in the email told you:
      </p>
      <ul style={{ paddingLeft: 20, margin: "0 0 14px" }}>
        <li style={li}>Is the company name the same? Watch for names that are one letter off from a big, well-known broker.</li>
        <li style={li}>Does the email come from that company&apos;s own website domain, not a free email account?</li>
        <li style={li}>
          <b>Call the phone number on file with FMCSA</b>, not the one in the email signature, and confirm the load
          and the person you&apos;re talking to. Scammers copy real brokers&apos; names and MC numbers and only change the
          phone and email.
        </li>
      </ul>

      <h2 style={h2}>Check 2: Broker authority is active</h2>
      <p style={p}>
        A company can have a DOT number without being allowed to broker freight. You want to see <b>broker</b>{" "}
        authority, and you want it <b>active</b>. If it says inactive, revoked or not authorized, stop. Also look at
        how long they&apos;ve had it. A brand-new authority isn&apos;t automatically bad, but it&apos;s a reason to be careful
        and maybe ask for quick pay terms.
      </p>

      <h2 style={h2}>Check 3: There&apos;s a bond on file</h2>
      <p style={p}>
        Federal rules require brokers to keep a $75,000 surety bond or trust fund on file with FMCSA. It&apos;s there so
        carriers have something to claim against if a broker doesn&apos;t pay. On FMCSA&apos;s licensing and insurance
        page, look for an active bond or trust fund. If it&apos;s missing, or there&apos;s a pending cancellation, don&apos;t
        haul for them.
      </p>

      <h2 style={h2}>Red flags even when the checks pass</h2>
      <ul style={{ paddingLeft: 20, margin: "0 0 14px" }}>
        <li style={li}>A rate that&apos;s way above everything else on the board for that lane.</li>
        <li style={li}>They want you to pick up fast but won&apos;t send a rate confirmation until you&apos;re loaded.</li>
        <li style={li}>The pickup or delivery info changes after you&apos;re rolling.</li>
        <li style={li}>The rate con names a different company than the one you checked.</li>
        <li style={li}>
          Someone calls you saying they&apos;re the shipper or another broker on the same load. That can be double
          brokering. Read{" "}
          <a href="/blog/chameleon-carriers-tql-chrobinson-lawsuit" style={a}>more about how vetting gaps get exploited</a>.
        </li>
      </ul>

      <h2 style={h2}>Then run the load numbers</h2>
      <p style={p}>
        A real broker can still offer a bad load. Before you say yes, put it in the{" "}
        <a href="/trip" style={a}>free trip planner</a> to see real miles, this week&apos;s fuel price and what&apos;s left
        after fuel. And if you&apos;re a broker checking a carrier, use the{" "}
        <a href="/coi-check" style={a}>free COI check</a> on their insurance certificate.
      </p>

      <DispatchNudge
        title="Want a dispatcher who checks every broker for you?"
        body="Steady Wake Dispatch checks the broker's authority, bond and phone before every booking, and runs the load math so you don't haul for nothing."
      />

      <p style={{ color: "#6b7280", fontSize: 12, lineHeight: 1.6, marginTop: 28 }}>
        This article is general information, not legal advice. FMCSA records can lag behind real changes, so
        when something doesn&apos;t look right, call FMCSA or the broker&apos;s main office before you haul.
      </p>
    </article>
  );
}
