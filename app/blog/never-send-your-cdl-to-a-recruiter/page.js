import DispatchNudge from "../../shared/DispatchNudge";

export const metadata = {
  title: "A Recruiter Wants a Photo of Your CDL? Read This First | Nightlane",
  description:
    "Fake trucking recruiters ask drivers to text photos of their CDL and medical card. Here's how the scam works, the three checks to run first, and what a real company asks for.",
};

const h2 = { color: "#14181f", fontSize: 21, lineHeight: 1.3, margin: "32px 0 10px" };
const p = { color: "#374151", fontSize: 15, lineHeight: 1.75, margin: "0 0 14px" };
const li = { color: "#374151", fontSize: 15, lineHeight: 1.7, marginBottom: 8 };
const a = { color: "#1d4ed8" };

export default function NeverSendCdlPost() {
  return (
    <article>
      <div style={{ background: "#14181f", borderRadius: 16, padding: "32px 28px", marginBottom: 28, color: "#fff" }}>
        <p style={{ fontSize: 12, fontWeight: 700, color: "#93c5fd", letterSpacing: "0.06em", textTransform: "uppercase", margin: "0 0 10px" }}>
          For Drivers · Dec 26, 2026
        </p>
        <h1 style={{ fontSize: 26, lineHeight: 1.3, margin: "0 0 12px" }}>A Recruiter Wants a Photo of Your CDL? Read This First</h1>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: "#c7ccd6", maxWidth: 580, margin: 0 }}>
          Your CDL has your license number, birthday and home address on it. That&apos;s most of what someone needs to
          open accounts in your name.
        </p>
      </div>

      <p style={p}>
        A &quot;recruiter&quot; called me about a driving job. Before he would even tell me the company name, he asked
        me to text a photo of my CDL and my medical card. I said no. I made{" "}
        <a href="https://youtube.com/shorts/Ydl7dxZhOzs" style={a} target="_blank" rel="noreferrer">a short video about it</a>,
        and this is the longer version.
      </p>

      <h2 style={h2}>How the scam works</h2>
      <p style={p}>
        Drivers who need work answer job posts fast. A fake recruiter offers good pay, then asks for &quot;just a few
        documents to get you started&quot;: a photo of your CDL, your medical card, sometimes your Social Security
        number. Once they have those, they can sell them, open credit in your name, or use your CDL to make a fake
        driver look real on someone else&apos;s paperwork.
      </p>

      <h2 style={h2}>Three checks before you send anything</h2>
      <ul style={{ paddingLeft: 20, margin: "0 0 14px" }}>
        <li style={li}>
          <b>Get the company name first.</b> A real recruiter will tell you who they hire for. If they won&apos;t say,
          stop there.
        </li>
        <li style={li}>
          <b>Look up their DOT number yourself.</b> Search the company on FMCSA&apos;s SAFER website, or use the{" "}
          <a href="/check-broker" style={a}>free Nightlane check</a>. Is the authority active? Does the address make
          sense? How long have they been around?
        </li>
        <li style={li}>
          <b>Call the main office from the number you find,</b> not the one the recruiter gave you. Ask if this person
          really recruits for them.
        </li>
      </ul>

      <h2 style={h2}>What a real company asks for</h2>
      <p style={p}>
        A real carrier does need your CDL and medical card. The law requires them to keep a file on every driver.
        The difference is <b>how</b> and <b>when</b>:
      </p>
      <ul style={{ paddingLeft: 20, margin: "0 0 14px" }}>
        <li style={li}>You know the company name and you&apos;ve checked it.</li>
        <li style={li}>You fill out a formal driver application, usually on their own website or in person, not a photo in a text message.</li>
        <li style={li}>They ask your permission to pull your driving record and run the background checks the rules require.</li>
        <li style={li}>Nobody rushes you or asks you to pay a fee to get hired.</li>
      </ul>

      <h2 style={h2}>Red flags</h2>
      <ul style={{ paddingLeft: 20, margin: "0 0 14px" }}>
        <li style={li}>They won&apos;t name the company, or the name doesn&apos;t match anything on FMCSA.</li>
        <li style={li}>They want your Social Security number by text or chat.</li>
        <li style={li}>Pay that&apos;s far above everything else you&apos;re seeing.</li>
        <li style={li}>Pressure: &quot;send it now or the spot goes to someone else.&quot;</li>
        <li style={li}>They only talk by text, WhatsApp or Facebook, never from a company phone or email.</li>
      </ul>

      <h2 style={h2}>If you already sent it</h2>
      <p style={p}>
        Don&apos;t panic, but act today. Report it at{" "}
        <a href="https://www.identitytheft.gov" style={a} target="_blank" rel="noreferrer">IdentityTheft.gov</a> (the
        FTC&apos;s site), which walks you through the next steps. Consider freezing your credit with the three credit
        bureaus, which is free. Keep an eye on your accounts, and tell your state&apos;s DMV if you think your license
        is being misused.
      </p>

      <h2 style={h2}>What I&apos;m building</h2>
      <p style={p}>
        A recruiter doesn&apos;t need your license number, birthday or address to start a conversation. They need
        three answers: Is it a valid Class A? Is it suspended? Is the medical card current? I&apos;m building a way for
        drivers to share just those yes/no answers with a link. It&apos;s not live yet, but you can{" "}
        <a href="/cdl-proof" style={a}>try the demo with made-up drivers</a>.
      </p>

      <DispatchNudge
        title="Owner-operator looking for steady loads?"
        body="Steady Wake Dispatch checks every broker before booking and never asks you to text your documents to strangers."
      />

      <p style={{ color: "#6b7280", fontSize: 12, lineHeight: 1.6, marginTop: 28 }}>
        This article is general information, not legal advice. If you think your identity was stolen, IdentityTheft.gov
        and your state&apos;s DMV are the places to start.
      </p>
    </article>
  );
}
