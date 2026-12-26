import DispatchNudge from "../../shared/DispatchNudge";

export const metadata = {
  title: "How to Spot a Double Broker Before You Haul the Load | Nightlane",
  description:
    "Double brokering leaves carriers hauling for free. Here's how it works, the warning signs on the phone and on the rate con, and what to check before you load.",
};

const h2 = { color: "#14181f", fontSize: 21, lineHeight: 1.3, margin: "32px 0 10px" };
const p = { color: "#374151", fontSize: 15, lineHeight: 1.75, margin: "0 0 14px" };
const li = { color: "#374151", fontSize: 15, lineHeight: 1.7, marginBottom: 8 };
const a = { color: "#1d4ed8" };

export default function DoubleBrokerPost() {
  return (
    <article>
      <div style={{ background: "#14181f", borderRadius: 16, padding: "32px 28px", marginBottom: 28, color: "#fff" }}>
        <p style={{ fontSize: 12, fontWeight: 700, color: "#93c5fd", letterSpacing: "0.06em", textTransform: "uppercase", margin: "0 0 10px" }}>
          For Owner-Operators · Dec 26, 2026
        </p>
        <h1 style={{ fontSize: 26, lineHeight: 1.3, margin: "0 0 12px" }}>How to Spot a Double Broker Before You Haul the Load</h1>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: "#c7ccd6", maxWidth: 580, margin: 0 }}>
          You deliver, you send the invoice, and nobody pays. Here&apos;s how double brokering works and how to catch
          it before you load.
        </p>
      </div>

      <p style={p}>
        I made <a href="https://www.youtube.com/watch?v=i495dpxTaRA" style={a} target="_blank" rel="noreferrer">a video about this</a>.
        This is the written version, with the checklist I use before I book a load for a carrier.
      </p>

      <h2 style={h2}>How it works</h2>
      <p style={p}>
        A real broker books a load with a &quot;carrier&quot; that is really a scammer. The scammer turns around and
        re-posts the same load, often posing as the real broker, and books you. You haul it. The real broker pays the
        scammer, the scammer disappears, and you&apos;re left with an invoice nobody will pay. Sometimes the load itself
        gets stolen.
      </p>

      <h2 style={h2}>Warning signs on the phone</h2>
      <ul style={{ paddingLeft: 20, margin: "0 0 14px" }}>
        <li style={li}>The rate is well above what the lane usually pays.</li>
        <li style={li}>They&apos;re in a hurry and push you to load before the paperwork is right.</li>
        <li style={li}>They only use a cell phone or a free email account, never the company&apos;s main line or website email.</li>
        <li style={li}>They ask you not to contact the shipper, or to use a different name at pickup.</li>
      </ul>

      <h2 style={h2}>Warning signs on the rate con</h2>
      <ul style={{ paddingLeft: 20, margin: "0 0 14px" }}>
        <li style={li}>The company name or MC on the rate con doesn&apos;t match the one you checked.</li>
        <li style={li}>The phone or email on the rate con is different from what FMCSA has on file.</li>
        <li style={li}>The shipper&apos;s paperwork at pickup shows a different broker or carrier than yours.</li>
        <li style={li}>Payment instructions point to a factoring company or bank account you&apos;ve never heard of for that broker.</li>
      </ul>

      <h2 style={h2}>What to check before you load</h2>
      <ul style={{ paddingLeft: 20, margin: "0 0 14px" }}>
        <li style={li}>
          <b>Check the broker on FMCSA:</b> active broker authority, a bond on file, and how long they&apos;ve been
          around. My <a href="/blog/how-to-check-a-freight-broker" style={a}>3-check guide</a> walks through it, or use the{" "}
          <a href="/check-broker" style={a}>free broker check</a>.
        </li>
        <li style={li}>
          <b>Call the broker back</b> at the phone number FMCSA has on file and confirm the load number and the person
          you talked to.
        </li>
        <li style={li}>
          <b>Read the bill of lading at pickup.</b> If it names a different broker or carrier, stop and call your
          broker&apos;s main line before you leave.
        </li>
        <li style={li}><b>Never pay a fee</b> to get a load, and never change where payment goes because of one email.</li>
      </ul>

      <h2 style={h2}>If it already happened</h2>
      <p style={p}>
        Save everything: the rate con, emails, texts, call log and bill of lading. Contact the real broker and the
        shipper named on the paperwork. You can file a complaint with FMCSA&apos;s National Consumer Complaint
        Database, and if the broker had a bond, you may be able to file a claim against it. For anything bigger, talk to
        a transportation attorney.
      </p>

      <DispatchNudge
        title="Want a dispatcher who checks every broker before booking?"
        body="Steady Wake Dispatch checks the broker on FMCSA and calls the number on file before every load."
      />

      <p style={{ color: "#6b7280", fontSize: 12, lineHeight: 1.6, marginTop: 28 }}>
        I&apos;m not a lawyer. This is general information, not legal advice. Always check FMCSA yourself.
      </p>
    </article>
  );
}
