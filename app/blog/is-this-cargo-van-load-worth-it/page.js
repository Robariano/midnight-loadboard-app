import DispatchNudge from "../../shared/DispatchNudge";

export const metadata = {
  title: "Is This Cargo Van Load Worth It? How to Run the Math in 1 Minute | Nightlane",
  description:
    "Rate per mile isn't enough. How cargo van and Sprinter owner-operators can check deadhead, fuel and what's left after fuel before booking a load, with a real $422 example.",
};

const h2 = { color: "#14181f", fontSize: 21, lineHeight: 1.3, margin: "32px 0 10px" };
const p = { color: "#374151", fontSize: 15, lineHeight: 1.75, margin: "0 0 14px" };
const li = { color: "#374151", fontSize: 15, lineHeight: 1.7, marginBottom: 8 };
const a = { color: "#1d4ed8" };
const td = { padding: "6px 10px", borderBottom: "1px solid #e2e5ea", fontSize: 14, color: "#374151" };

export default function LoadMathPost() {
  return (
    <article>
      <div style={{ background: "#14181f", borderRadius: 16, padding: "32px 28px", marginBottom: 28, color: "#fff" }}>
        <p style={{ fontSize: 12, fontWeight: 700, color: "#93c5fd", letterSpacing: "0.06em", textTransform: "uppercase", margin: "0 0 10px" }}>
          For Owner-Operators · Dec 25, 2026
        </p>
        <h1 style={{ fontSize: 26, lineHeight: 1.3, margin: "0 0 12px" }}>Is This Cargo Van Load Worth It? How to Run the Math in 1 Minute</h1>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: "#c7ccd6", maxWidth: 580, margin: 0 }}>
          A load can look fine on the board and still lose you money. Here&apos;s the quick math I run before booking anything for a van.
        </p>
      </div>

      <h2 style={h2}>Rate per mile isn&apos;t the whole story</h2>
      <p style={p}>
        Load boards show you pay and miles. What they don&apos;t show is what you keep. Before booking, I look at four
        things:
      </p>
      <ol style={{ paddingLeft: 20, margin: "0 0 14px" }}>
        <li style={li}><b>Real miles</b>, by the roads a van takes, not a straight line.</li>
        <li style={li}><b>Deadhead</b>: the empty miles from where the van is now to the pickup. You pay for those too.</li>
        <li style={li}><b>Fuel</b>: total miles divided by your miles per gallon, times this week&apos;s price. Most cargo vans burn gas, not diesel.</li>
        <li style={li}><b>Time</b>: how many days the trip ties up the van, including rest stops and the trip home.</li>
      </ol>

      <h2 style={h2}>A real example: the $422 load</h2>
      <p style={p}>
        This one was posted on a load board as a shared load: Highlands Ranch, Colorado to North Bergen, New Jersey,
        1,774 miles, paying $422. Here&apos;s the math, using 18 miles per gallon and a gas price of $2.98 (the U.S.
        government&apos;s weekly average for the Rocky Mountain region, week of Dec 21, 2026):
      </p>
      <table style={{ borderCollapse: "collapse", margin: "0 0 14px", width: "100%", maxWidth: 520 }}>
        <tbody>
          <tr><td style={td}>Pay</td><td style={td}>$422</td></tr>
          <tr><td style={td}>Pay per mile</td><td style={td}>about 24¢</td></tr>
          <tr><td style={td}>Gas (1,774 mi ÷ 18 mpg × $2.98)</td><td style={td}>about $294</td></tr>
          <tr><td style={td}>Left after gas</td><td style={td}>about $128, or 7¢ a mile</td></tr>
        </tbody>
      </table>
      <p style={p}>
        And that assumes zero deadhead: the van was already sitting at the pickup. Add 50 empty miles to reach it
        and gas alone eats another $8 or so. It&apos;s also before tolls, food, wear on the van, insurance and
        getting back from New Jersey, and it ties up the van for about three days. My verdict was easy: pass. You can see the review on{" "}
        <a href="/load-reviews" style={a}>Load Reviews</a>.
      </p>

      <h2 style={h2}>Do it in one minute with the Trip Planner</h2>
      <p style={p}>
        I built a free <a href="/trip" style={a}>Trip Planner</a> so you don&apos;t have to do this on a calculator.
        Type the pickup, delivery, where the van is now and the pay. Leave the fuel price blank and it uses this
        week&apos;s government average for the region, gas for vans and diesel for hotshots and box trucks. It shows:
      </p>
      <ul style={{ paddingLeft: 20, margin: "0 0 14px" }}>
        <li style={li}>Loaded and deadhead miles on a map, with drive time</li>
        <li style={li}>Fuel cost and what&apos;s left after fuel, per mile</li>
        <li style={li}>Suggested breaks and overnight stops, with truck stops nearby</li>
        <li style={li}>A one-tap text to send the plan to your driver</li>
      </ul>
      <p style={p}>No account needed.</p>

      <h2 style={h2}>A simple rule of thumb</h2>
      <p style={p}>
        Look at what&apos;s left after fuel per total mile, including deadhead. If that number won&apos;t cover your
        fixed costs (insurance, van payment, phone, load board) plus a wage you&apos;d actually work for, counter or
        pass. A load that &quot;keeps the van moving&quot; at a loss just moves the van further from better freight.
      </p>

      <DispatchNudge
        title="Want someone running these numbers for you every morning?"
        body="Steady Wake Dispatch watches the board for cargo vans and Sprinters, runs the math before booking, and checks every broker."
      />

      <p style={{ color: "#6b7280", fontSize: 12, lineHeight: 1.6, marginTop: 28 }}>
        Fuel prices change weekly; the example uses the EIA weekly regional average for the week of Dec 21, 2026.
        This article is general information, not financial advice.
      </p>
    </article>
  );
}
