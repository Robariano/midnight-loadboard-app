import DispatchNudge from "../../shared/DispatchNudge";

export const metadata = {
  title: "What Does a Cargo Van Dispatcher Cost? Fees, Math and Red Flags | Nightlane",
  description:
    "Typical cargo van and Sprinter dispatch fees (percentage, flat weekly, or both), how to compare them on a real week, and the red flags to walk away from.",
};

const h2 = { color: "#14181f", fontSize: 21, lineHeight: 1.3, margin: "32px 0 10px" };
const p = { color: "#374151", fontSize: 15, lineHeight: 1.75, margin: "0 0 14px" };
const li = { color: "#374151", fontSize: 15, lineHeight: 1.7, marginBottom: 8 };
const a = { color: "#1d4ed8" };
const td = { padding: "6px 10px", borderBottom: "1px solid #e2e5ea", fontSize: 14, color: "#374151" };
const th = { ...td, fontWeight: 700, color: "#14181f", textAlign: "left" };

export default function DispatcherCostPost() {
  return (
    <article>
      <div style={{ background: "#14181f", borderRadius: 16, padding: "32px 28px", marginBottom: 28, color: "#fff" }}>
        <p style={{ fontSize: 12, fontWeight: 700, color: "#93c5fd", letterSpacing: "0.06em", textTransform: "uppercase", margin: "0 0 10px" }}>
          For Owner-Operators · Dec 27, 2026
        </p>
        <h1 style={{ fontSize: 26, lineHeight: 1.3, margin: "0 0 12px" }}>What Does a Cargo Van Dispatcher Cost?</h1>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: "#c7ccd6", maxWidth: 580, margin: 0 }}>
          The three ways dispatchers charge, how to compare them on a real week, and the red flags that should end the call.
        </p>
      </div>

      <h2 style={h2}>The three ways dispatchers charge</h2>
      <ol style={{ paddingLeft: 20, margin: "0 0 14px" }}>
        <li style={li}>
          <b>A percentage of each load.</b> The most common setup. Most dispatchers quote somewhere between 5% and 10%,
          and van and box truck quotes often land near the top of that range because the loads are smaller.
        </li>
        <li style={li}>
          <b>A flat weekly fee.</b> One price no matter how much you run. For vans you&apos;ll often see a few hundred
          dollars a week. It caps your cost on a big week, but you still pay on a slow one.
        </li>
        <li style={li}>
          <b>A mix of both.</b> A smaller weekly fee plus a smaller percentage. That&apos;s how I price Steady Wake
          Dispatch: $100 a week plus 5% of each load, first load free.
        </li>
      </ol>

      <h2 style={h2}>Ask what the percentage is taken from</h2>
      <p style={p}>
        &quot;8%&quot; doesn&apos;t mean much until you know 8% <i>of what</i>. Some dispatchers take it from the
        line-haul only. Others take it from everything the broker pays, including detention, layover and lumper
        reimbursement. On a load with a long detention, that difference is real money. Get the answer in writing.
      </p>

      <h2 style={h2}>Compare them on a real week</h2>
      <p style={p}>
        Headline numbers are hard to compare, so plug in what your van actually grosses. Here&apos;s what three common
        setups cost on a slow, an average and a good week of line-haul:
      </p>
      <table style={{ borderCollapse: "collapse", margin: "0 0 14px", width: "100%", maxWidth: 560 }}>
        <thead>
          <tr><th style={th}>Week grosses</th><th style={th}>8% only</th><th style={th}>$350/week flat</th><th style={th}>$100/week + 5%</th></tr>
        </thead>
        <tbody>
          <tr><td style={td}>$1,500</td><td style={td}>$120</td><td style={td}>$350</td><td style={td}>$175</td></tr>
          <tr><td style={td}>$3,000</td><td style={td}>$240</td><td style={td}>$350</td><td style={td}>$250</td></tr>
          <tr><td style={td}>$5,000</td><td style={td}>$400</td><td style={td}>$350</td><td style={td}>$350</td></tr>
        </tbody>
      </table>
      <p style={p}>
        No setup wins every week. A straight percentage is cheapest when you run light; a flat fee is cheapest when you
        run hard; a mix sits in between. The fee matters less than what the dispatcher gets you: one load a week that
        pays $150 more covers almost any of these.
      </p>

      <h2 style={h2}>Red flags: walk away if you hear these</h2>
      <ul style={{ paddingLeft: 20, margin: "0 0 14px" }}>
        <li style={li}><b>A big upfront or &quot;setup&quot; fee</b> before a single load is booked.</li>
        <li style={li}><b>They want the broker to pay them</b> instead of you. A dispatcher who collects the freight money and pays you is acting as a broker, which takes broker authority and a bond. Broker money should go to you or your factoring company.</li>
        <li style={li}><b>They ask for your FMCSA, bank or factoring logins.</b> A dispatcher never needs your passwords.</li>
        <li style={li}><b>Long contracts with a cancellation fee.</b> A good dispatcher keeps you because the loads are good.</li>
        <li style={li}><b>They book loads without your OK.</b> It&apos;s your authority and your van. Every load should be your call.</li>
        <li style={li}><b>They won&apos;t put the deal in writing.</b> Rate, what it&apos;s taken from, when it&apos;s due, and how to end it.</li>
      </ul>

      <h2 style={h2}>Questions to ask before you sign</h2>
      <ol style={{ paddingLeft: 20, margin: "0 0 14px" }}>
        <li style={li}>What&apos;s your fee, and is it taken from line-haul or the whole payment?</li>
        <li style={li}>When do I pay you: before or after the broker pays me?</li>
        <li style={li}>Do you charge for weeks I don&apos;t run?</li>
        <li style={li}>How many vans do you dispatch right now?</li>
        <li style={li}>How do you check a broker before booking? (<a href="/blog/how-to-check-a-freight-broker" style={a}>Here&apos;s what a good answer looks like</a>.)</li>
        <li style={li}>Do you work with new authorities? (<a href="/blog/new-authority-brokers-wont-work-with-me" style={a}>Why that matters</a>.)</li>
      </ol>

      <h2 style={h2}>Or dispatch yourself</h2>
      <p style={p}>
        Plenty of van owners book their own loads, and that&apos;s a fine choice if you have the time to sit on the
        boards and call brokers. Either way, run the numbers before you book: the free{" "}
        <a href="/trip" style={a}>Trip Planner</a> shows miles, deadhead, fuel and what&apos;s left after fuel, and{" "}
        <a href="/blog/is-this-cargo-van-load-worth-it" style={a}>this post</a> walks through a real example.
      </p>

      <DispatchNudge
        title="Want a dispatcher who specializes in cargo vans?"
        body="Steady Wake Dispatch works with Sprinters, Transits and ProMasters, including brand-new authorities, and checks every broker before booking."
      />

      <p style={{ color: "#6b7280", fontSize: 12, lineHeight: 1.6, marginTop: 28 }}>
        Fee ranges are typical quotes and vary by dispatcher, equipment and market. The table is example math, not a
        price list for anyone but Steady Wake Dispatch. This article is general information, not financial or legal advice.
      </p>
    </article>
  );
}
