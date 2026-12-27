import DispatchNudge from "../../shared/DispatchNudge";

export const metadata = {
  title: "Slow Week in a Cargo Van? Where to Find Loads in Winter | Nightlane",
  description:
    "Why van freight slows down after the holidays, and seven practical ways Sprinter, Transit and ProMaster owners keep loaded: where to wait, how to reload, and which cheap loads to skip.",
};

const h2 = { color: "#14181f", fontSize: 21, lineHeight: 1.3, margin: "32px 0 10px" };
const p = { color: "#374151", fontSize: 15, lineHeight: 1.75, margin: "0 0 14px" };
const li = { color: "#374151", fontSize: 15, lineHeight: 1.7, marginBottom: 8 };
const a = { color: "#1d4ed8" };

export default function SlowWeekPost() {
  return (
    <article>
      <div style={{ background: "#14181f", borderRadius: 16, padding: "32px 28px", marginBottom: 28, color: "#fff" }}>
        <p style={{ fontSize: 12, fontWeight: 700, color: "#93c5fd", letterSpacing: "0.06em", textTransform: "uppercase", margin: "0 0 10px" }}>
          For Owner-Operators · Dec 27, 2026
        </p>
        <h1 style={{ fontSize: 26, lineHeight: 1.3, margin: "0 0 12px" }}>
          Slow Week in a Cargo Van? Where to Find Loads in Winter
        </h1>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: "#c7ccd6", maxWidth: 580, margin: 0 }}>
          Why van freight dries up after the holidays, and what to do about it, from where you park to which loads to
          turn down.
        </p>
      </div>

      <p style={p}>
        Every winter the same posts show up in the van groups: &quot;Can&apos;t find a load in Utah,&quot; &quot;Anything
        out of Lexington?&quot;, &quot;New van, slow week, payment due.&quot; You&apos;re not doing anything wrong. Freight
        really does slow down. But some vans stay loaded through it, and it&apos;s usually because of a few habits.
      </p>

      <h2 style={h2}>Why it&apos;s slow right now</h2>
      <p style={p}>
        The holiday shipping rush ends before Christmas. After that, a lot of shippers and receivers close or run short
        staff until the new year, and retailers stop restocking. Fewer loads get posted, and the ones that do get
        covered fast. It usually picks back up in January, but you still have to get through the gap.
      </p>

      <h2 style={h2}>1. Wait where the freight is, not where you dropped</h2>
      <p style={p}>
        Small towns can go days without a van load. A big metro nearby almost always has something. If you deliver
        somewhere rural, it&apos;s often worth a short empty run to a bigger city rather than sitting. In Utah, that
        means Salt Lake City, not the rest of the state. Near Lexington, Louisville and Cincinnati are both close. Ask
        yourself: where are the warehouses, the airport cargo and the manufacturing near me?
      </p>

      <h2 style={h2}>2. Look for the reload before you deliver</h2>
      <p style={p}>
        Don&apos;t wait until you&apos;re empty to start searching. Once you know your delivery time, look for loads that
        pick up near the delivery city a couple of hours after it. The best loads in a slow week are gone by the time
        most vans start looking.
      </p>

      <h2 style={h2}>3. Search wider than you think</h2>
      <p style={p}>
        A 50-mile radius can show nothing while 100 to 150 miles shows several loads. Search more than one board, and
        post your van as available with where you&apos;ll be empty and when. Some brokers call trucks off the posted
        list before they ever post the load.
      </p>

      <h2 style={h2}>4. Call the brokers you&apos;ve already hauled for</h2>
      <p style={p}>
        A broker who liked your last load is the easiest call you can make. Tell them where you&apos;ll be empty and ask
        if they have anything. Slow weeks are when those relationships pay off.
      </p>

      <h2 style={h2}>5. Watch the weather</h2>
      <p style={p}>
        Winter storms close roads and strand freight, and when things reopen, shippers often need something moved
        fast. Vans that are safe, legal and nearby get those calls. Never drive in conditions you&apos;re not
        comfortable with to grab a load, though. No load is worth that.
      </p>

      <h2 style={h2}>6. Don&apos;t haul a load that loses money</h2>
      <p style={p}>
        When it&apos;s slow, cheap loads look better than they are. Before you say yes, add the empty miles to the paid
        miles and see what&apos;s left after fuel. Sometimes sitting one more day is cheaper than a load that barely
        covers fuel and puts you somewhere worse. The free <a href="/trip" style={a}>Trip Planner</a> does this math, and{" "}
        <a href="/blog/is-this-cargo-van-load-worth-it" style={a}>this post</a> walks through a real example.
      </p>

      <h2 style={h2}>7. Be extra careful who you book with</h2>
      <p style={p}>
        Scammers know vans are hungry in slow weeks. A load that pays well above what everything else pays, from a
        broker you&apos;ve never heard of, deserves a closer look. Check the broker first (
        <a href="/blog/how-to-check-a-freight-broker" style={a}>three free checks in about a minute</a>) and know{" "}
        <a href="/blog/how-to-spot-a-double-broker" style={a}>the signs of a double broker</a>.
      </p>

      <h2 style={h2}>The short version</h2>
      <ul style={{ paddingLeft: 20, margin: "0 0 14px" }}>
        <li style={li}>Move toward a big city instead of waiting in a small town.</li>
        <li style={li}>Start looking for the reload before you deliver.</li>
        <li style={li}>Widen your search and post your van.</li>
        <li style={li}>Call brokers you&apos;ve hauled for.</li>
        <li style={li}>Run the math, and check the broker, before you book.</li>
      </ul>

      <DispatchNudge
        title="Want help finding loads this week?"
        body="Steady Wake Dispatch works with Sprinters, Transits and ProMasters with their own MC, checks every broker before booking, and books nothing without your OK. Your first load is free."
      />

      <p style={{ color: "#6b7280", fontSize: 12, lineHeight: 1.6, marginTop: 28 }}>
        Freight volume changes by region and year; these are general tips, not a promise of loads. This article is
        general information, not financial or legal advice.
      </p>
    </article>
  );
}
