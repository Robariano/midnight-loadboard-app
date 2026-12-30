import DispatchNudge from "../../shared/DispatchNudge";

export const metadata = {
  title: "Authority Suddenly Looks Newer? The Motus Glitch, Explained | Nightlane",
  description:
    "Since FMCSA moved authority history into Motus on Christmas Eve 2026, many carriers show a break in authority that never happened. What changed, how to tell if it's you, and what to do before a broker turns you down.",
};

const h2 = { color: "#14181f", fontSize: 21, lineHeight: 1.3, margin: "32px 0 10px" };
const p = { color: "#374151", fontSize: 15, lineHeight: 1.75, margin: "0 0 14px" };
const li = { color: "#374151", fontSize: 15, lineHeight: 1.7, marginBottom: 8 };
const a = { color: "#1d4ed8" };

export default function MotusAuthorityPost() {
  return (
    <article>
      <div style={{ background: "#14181f", borderRadius: 16, padding: "32px 28px", marginBottom: 28, color: "#fff" }}>
        <p style={{ fontSize: 12, fontWeight: 700, color: "#93c5fd", letterSpacing: "0.06em", textTransform: "uppercase", margin: "0 0 10px" }}>
          For Owner-Operators · Dec 30, 2026
        </p>
        <h1 style={{ fontSize: 26, lineHeight: 1.3, margin: "0 0 12px" }}>
          Authority Suddenly Looks Newer? The Motus Glitch, Explained
        </h1>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: "#c7ccd6", maxWidth: 580, margin: 0 }}>
          A records move at FMCSA is making some carriers look like their authority lapsed when it never did. Here&apos;s
          what happened and what to do if a broker flags you.
        </p>
      </div>

      <p style={p}>
        If a broker or a vetting app told you this week that your authority is &quot;too new&quot; or had a break, and
        you know you kept your insurance and BOC-3 on file the whole time, you may not have done anything wrong.
      </p>

      <h2 style={h2}>What changed</h2>
      <p style={p}>
        FMCSA is moving carriers onto Motus, its new registration system. On Christmas Eve 2026 it finished moving the
        old authority history records over. In that move, one kind of record, the involuntary revocation, started showing
        up in a way that looks like a break in continuous authority. That affects tens of thousands of carriers,
        according to the carrier-vetting company Highway, as reported by Overdrive on Dec 29.
      </p>
      <p style={p}>
        In plain words: a carrier that got a revocation notice years ago, then filed new insurance or a new BOC-3 in time
        and was never actually shut down, can now look like its authority started over. Brokers use authority age as a
        quick fraud check, so an old, clean carrier can suddenly look brand new.
      </p>
      <p style={p}>
        Highway says it is using authority history as of Dec 23 until FMCSA fixes the issue, and that FMCSA expects to
        publish the fix in January 2027. Other vetting tools may handle it differently.
      </p>

      <h2 style={h2}>Is it you?</h2>
      <ul style={{ paddingLeft: 20, margin: "0 0 14px" }}>
        <li style={li}>Your authority is a year old or more, and you&apos;ve had an insurance change, lapse notice or BOC-3 change at some point.</li>
        <li style={li}>A broker or vetting app now shows your authority as newer than it is, or shows a gap.</li>
        <li style={li}>SAFER still shows you as authorized and your insurance on file.</li>
      </ul>
      <p style={p}>
        If you got your authority in the last few months, this glitch isn&apos;t your problem. Your history is short
        either way. (Brand-new authorities have their own challenge, covered in{" "}
        <a href="/blog/new-authority-brokers-wont-work-with-me" style={a}>this post</a>.)
      </p>

      <h2 style={h2}>What to do</h2>
      <ol style={{ paddingLeft: 20, margin: "0 0 14px" }}>
        <li style={li}>
          <strong>Check today&apos;s status first.</strong> Look yourself up on SAFER. If it shows you as authorized
          with insurance on file, you can operate. The problem is how your history looks, not whether you&apos;re legal.
        </li>
        <li style={li}>
          <strong>Gather proof of continuous coverage.</strong> Your insurance declarations pages and renewal dates, and
          your BOC-3 filing receipt. A call to your insurance agent can confirm there was no gap.
        </li>
        <li style={li}>
          <strong>Tell the broker plainly.</strong> &quot;FMCSA&apos;s Motus move on Dec 24 is showing false breaks in
          authority history. Here&apos;s my SAFER status and proof my insurance never lapsed.&quot; Many brokers already
          know about it.
        </li>
        <li style={li}>
          <strong>Contact the vetting platform.</strong> If Highway or another tool flags you, use their support.
          Highway has said it will work with carriers hit by this.
        </li>
        <li style={li}>
          <strong>Call FMCSA if your record looks wrong.</strong> The registration line is 800-832-5660. Write down the
          date, who you spoke with and what they said.
        </li>
      </ol>

      <h2 style={h2}>Why a dated record helps</h2>
      <p style={p}>
        This is exactly the kind of problem that dated proof solves. When a carrier is checked on Nightlane, it saves
        what FMCSA&apos;s public data showed that day (allowed to operate, active authority, insurance on file) to the
        Cardano blockchain, where it can&apos;t be edited later. If a carrier was checked before Dec 24, that record
        shows what FMCSA said back then. Anyone can look it up at{" "}
        <a href="/verify" style={a}>nightlaneloads.com/verify</a>.
      </p>
      <p style={p}>
        A record only shows what FMCSA&apos;s public data said on that date. It isn&apos;t a guarantee of current status,
        and it doesn&apos;t replace SAFER or your insurance agent. It&apos;s one more piece of proof you can hand a broker.
      </p>

      <h2 style={h2}>The short version</h2>
      <ul style={{ paddingLeft: 20, margin: "0 0 14px" }}>
        <li style={li}>FMCSA&apos;s Dec 24 records move is making some authorities look newer or broken.</li>
        <li style={li}>If SAFER shows you authorized with insurance on file, you can still run.</li>
        <li style={li}>Keep proof your insurance and BOC-3 never lapsed, and tell brokers about the glitch.</li>
        <li style={li}>FMCSA expects a fix in January 2027.</li>
      </ul>

      <DispatchNudge
        title="Getting turned down by brokers?"
        body="Steady Wake Dispatch works with cargo vans and box trucks, checks every broker before booking, and knows which brokers will work with your authority. Your first load is free."
      />

      <p style={{ color: "#6b7280", fontSize: 12, lineHeight: 1.6, marginTop: 28 }}>
        Sources: Overdrive, &quot;Highway Motus update impacts tens of thousands of carriers&quot; (Dec 29, 2026); FMCSA,{" "}
        <a href="https://www.fmcsa.dot.gov/regulations/federal-register-documents/2026-08334" style={a}>Availability of Motus, FMCSA&apos;s New Registration System</a>.
        Details may change as FMCSA updates Motus. This article is general information, not legal advice.
      </p>
    </article>
  );
}
