// Plain-English write-up of Nightlane's private insurance, van and driver
// proofs on Midnight. Static. Mirrors midnight/coverage-proof/contract/*.compact;
// if the checks in proveCoverage change, update the list below.

export const metadata = {
  title: "How Nightlane's private insurance proofs work (Midnight) | Nightlane",
  description:
    "How a broker can confirm a carrier's insurance, van and driver coverage with a yes or no, without seeing the policy. Built on Midnight.",
};

// Same addresses as lib/midnight/coverageProof.js.
const MAINNET_V2 = "5708a96e180397f267c5646993aea5799b99cfa0c9635b4ab366ed60ba45a956";
const MAINNET_V1 = "8d75b4b12ee4239e0c07c59d54bcaf52b87dec4341097ef7bd309e769be873f6";
const PREVIEW = "9ccc58c5193805c62f09e8d596e450c8996220a8d7391587f0467fd5cfc94e99";
const SOURCE = "https://github.com/Robariano/midnight-loadboard-app/tree/main/midnight/coverage-proof/contract";

const h2 = { color: "#14181f", fontSize: 20, marginTop: 32, marginBottom: 8 };
const p = { color: "#374151", lineHeight: 1.65, margin: "0 0 12px" };
const li = { color: "#374151", lineHeight: 1.65, marginBottom: 6 };
const th = { textAlign: "left", padding: "8px 10px", fontSize: 13, color: "#4b5568", borderBottom: "1px solid #e2e5ea", background: "#f7f8fa" };
const td = { padding: "8px 10px", fontSize: 14, color: "#14181f", borderBottom: "1px solid #f0f1f4", verticalAlign: "top" };

export default function VerifyMidnight() {
  return (
    <div style={{ maxWidth: 760 }}>
      <h1 style={{ color: "#14181f", marginBottom: 6 }}>How the private insurance proofs work</h1>
      <p style={{ ...p, fontSize: 17 }}>
        A broker can confirm that a carrier&apos;s insurance meets the load&apos;s minimums, and that a van or driver is on
        the policy, with a simple yes or no. The broker never sees the policy, the insurer, the real limits or the
        certificate of insurance.
      </p>

      <div style={{ background: "#fef3e2", border: "1px solid #f5d999", borderRadius: 10, padding: "12px 16px", margin: "16px 0 8px" }}>
        <p style={{ margin: 0, fontSize: 14, color: "#92400e", lineHeight: 1.6 }}>
          <strong>Status: pilot.</strong> The coverage proof has been live on <strong>Midnight mainnet</strong> since
          November 21, 2026, after testing on Midnight&apos;s Preview network. It&apos;s in an early pilot through Steady
          Wake Dispatch. The contracts have not had an outside security audit. New versions are
          tested on Midnight&apos;s test networks before they go to mainnet.
        </p>
      </div>

      <h2 style={h2}>Why not just send the certificate?</h2>
      <p style={p}>
        Today a carrier emails its certificate of insurance (COI) to every broker. COIs get stolen, edited and used by cargo
        thieves to pose as real carriers. Careful carriers don&apos;t want to send them to strangers, and a PDF proves very
        little anyway: it can be made in a design app in five minutes. A private proof answers the broker&apos;s real
        question without handing over a document someone can steal or fake.
      </p>

      <h2 style={h2}>How it works, step by step</h2>
      <ol style={{ paddingLeft: 22, margin: 0 }}>
        <li style={li}>
          <strong>Nightlane calls the insurance agent.</strong> Before anything else, Rob confirms the coverage with the
          carrier&apos;s insurance agent, using a phone number from the insurance company, never one from the carrier or the
          certificate. He checks the policy is active and which vans and drivers are on it.
        </li>
        <li style={li}>
          <strong>Nightlane signs what the agent confirmed.</strong> The signed facts are the DOT number, liability limit,
          cargo limit, policy end date, a random number, and a fingerprint of the carrier&apos;s own key. The carrier keeps
          this privately. It is never published.
        </li>
        <li style={li}>
          <strong>A broker asks.</strong> On <a href="/coverage-check" style={{ color: "#1d4ed8" }}>Private Coverage Check</a>, the
          broker asks something like: &ldquo;at least $1,000,000 liability and $100,000 cargo, through Friday?&rdquo;
        </li>
        <li style={li}>
          <strong>The carrier approves, and a proof is built.</strong> The proof is made on Nightlane&apos;s own computer, not
          in the cloud, because Midnight recommends building proofs on a machine you trust. It checks everything listed below
          without revealing any of it.
        </li>
        <li style={li}>
          <strong>Only the answer is recorded on Midnight.</strong> &ldquo;This DOT met these minimums through this date, for
          this request, confirmed by Nightlane.&rdquo; The broker sees yes or no, the date and the status.
        </li>
      </ol>

      <h2 style={h2}>What the proof checks</h2>
      <p style={p}>The answer is only &ldquo;yes&rdquo; if every one of these is true. If any fails, no proof can be made.</p>
      <ul style={{ paddingLeft: 22, margin: 0 }}>
        <li style={li}>The facts carry a valid signature from Nightlane, registered in the contract.</li>
        <li style={li}>Nightlane hasn&apos;t withdrawn that confirmation (for example, after a cancellation).</li>
        <li style={li}>Nightlane has a recent FMCSA authority check showing the carrier can operate, and it isn&apos;t too old (current version).</li>
        <li style={li}>Liability is at least the broker&apos;s minimum.</li>
        <li style={li}>Cargo coverage is at least the broker&apos;s minimum.</li>
        <li style={li}>The policy lasts through the date the broker asked about.</li>
        <li style={li}>That date hasn&apos;t already passed.</li>
        <li style={li}>The same request hasn&apos;t already been answered.</li>
      </ul>

      <h2 style={h2}>What stays private, what&apos;s public</h2>
      <table style={{ width: "100%", borderCollapse: "collapse", margin: "4px 0 8px" }}>
        <thead>
          <tr><th style={th}>Never shown</th><th style={th}>Recorded on Midnight</th></tr>
        </thead>
        <tbody>
          <tr><td style={td}>Real liability and cargo limits</td><td style={td}>&ldquo;Met the minimums&rdquo; (the broker&apos;s numbers)</td></tr>
          <tr><td style={td}>Insurance company and policy number</td><td style={td}>The DOT number and the request name</td></tr>
          <tr><td style={td}>Exact policy end date</td><td style={td}>&ldquo;Covered through&rdquo; the broker&apos;s date</td></tr>
          <tr><td style={td}>The certificate of insurance</td><td style={td}>That Nightlane confirmed it</td></tr>
          <tr><td style={td}>Other vans and drivers on the policy</td><td style={td}>Only the van or driver the broker asked about</td></tr>
        </tbody>
      </table>
      <p style={{ ...p, fontSize: 13, color: "#6b7280" }}>
        Public FMCSA facts (authority, out-of-service status, insurance on file) go on Cardano instead, as permanent check
        records anyone can verify. <a href="/verify/how" style={{ color: "#1d4ed8" }}>How the Cardano records work →</a>
      </p>

      <h2 style={h2}>Vans and drivers too</h2>
      <p style={p}>
        The same pattern works for a single van or driver. The broker asks, &ldquo;is the van with this VIN on the policy
        through Friday?&rdquo; or &ldquo;is this driver listed?&rdquo; If the agent confirmed it, the answer is yes. A van or
        driver that is <em>not</em> on the policy has no confirmation, so no proof can be made, and the broker gets a clear
        no. The broker already knows the VIN or name it asked about; the rest of the policy stays private.
      </p>

      <h2 style={h2}>A stolen confirmation is useless</h2>
      <p style={p}>
        Each confirmation is tied to the carrier&apos;s own secret key. Someone who steals or copies it can&apos;t make a
        proof with it. A stolen paper COI, by contrast, is exactly what cargo thieves use today.
      </p>

      <h2 style={h2}>When a policy is cancelled</h2>
      <p style={p}>
        Nightlane checks FMCSA every day. If an insurer files a cancellation, Nightlane stops making proofs for that carrier
        and can withdraw its confirmation on Midnight, so it can no longer be used. If FMCSA shows the carrier&apos;s
        authority is no longer active, Nightlane clears its authority check and new proofs fail.
      </p>

      <h2 style={h2}>What a proof does not tell you</h2>
      <ul style={{ paddingLeft: 22, margin: 0 }}>
        <li style={li}>
          <strong>It&apos;s only as good as the agent call.</strong> The proof shows Nightlane confirmed the coverage with the
          agent. It is Nightlane&apos;s confirmation, not a statement from the insurance company.
        </li>
        <li style={li}>
          <strong>Coverage can change after the check.</strong> The daily FMCSA cancellation check narrows that gap, but
          doesn&apos;t close it completely.
        </li>
        <li style={li}>
          <strong>It isn&apos;t a substitute for your own rules.</strong> Use it alongside your own carrier checks. Nothing
          here is legal or insurance advice.
        </li>
      </ul>

      <h2 style={h2}>For developers</h2>
      <p style={p}>
        Coverage contract on Midnight mainnet, current version (with the FMCSA authority check):{" "}
        <code style={{ fontSize: 12, wordBreak: "break-all" }}>{MAINNET_V2}</code>
        <br />
        First mainnet version: <code style={{ fontSize: 12, wordBreak: "break-all" }}>{MAINNET_V1}</code>
        <br />
        Test version on Midnight Preview: <code style={{ fontSize: 12, wordBreak: "break-all" }}>{PREVIEW}</code>
        <br />
        Source code (Compact):{" "}
        <a href={SOURCE} target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8" }}>coverage, vehicle and driver proofs on GitHub</a>.
        The signature check comes from Midnight&apos;s official example code (Apache-2.0).
      </p>

      <div style={{ marginTop: 28, background: "#eef6f0", border: "1px solid #c6e3cf", borderRadius: 10, padding: "14px 16px" }}>
        <p style={{ margin: 0, color: "#14181f", fontSize: 14, lineHeight: 1.6 }}>
          <strong>Brokers:</strong> ask for a proof at <a href="/coverage-check" style={{ color: "#1d4ed8" }}>Private Coverage Check</a>.{" "}
          <strong>Carriers:</strong> <a href="/dispatch" style={{ color: "#1d4ed8" }}>Steady Wake Dispatch</a> confirms your coverage with your agent before every load.
        </p>
      </div>
    </div>
  );
}
