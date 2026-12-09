// Public page for Nightlane Pool [NLANE], Rob's Cardano stake pool.
// The pool facts here must match the on-chain registration (pledge, cost,
// margin) and public/pool.json. If the pool is updated on-chain, update this.

export const metadata = {
  title: "Nightlane Pool [NLANE] | Cardano stake pool",
  description:
    "Nightlane Pool [NLANE] is a Cardano stake pool run by a working truck dispatcher in Durango, Colorado. Low fees, two relays in two regions, cold key on a hardware wallet.",
};

const POOL_ID = "pool1yd0l00uu54mdrhakflfh4dqxzqtfsv2zqxlzww3e27xk2962mhj";

// One-tap delegation for the GameChanger wallet. Built from
// docs/pool/nlane-delegate.gcscript (the wallet's own "Delegate to pool"
// example with NLANE's pool key hash 235ff7bf...8d65), gzip + base64url
// encoded. public/delegate-nlane-qr.svg is a QR code of this same link.
const GC_DELEGATE_URL =
  "https://wallet.gamechanger.finance/api/2/run/1-H4sIAAAAAAAC_61UwU7jMBD9FSsXQKoqSmkLe4valUC7qhDbC6o4TOJJajW1u_YEGlX59x0nDSRQYLXaU-vxmzczzy-zD0hRhsG3YIYZpkAoyIjl_Gc4__4Y9AKJLrZqS8poxoSRyckDZAMuTG5FOAt9cK7SFWWgUdwZkzUkPWFzLaJC3JtIhFaBNj0BYg5PhXhCQgtagJaCbB6vhVRuCxSv0AqlxSzn25TxU5MZC9L0xUNT0BEUzoOqFp4hy5AqIj6LmEnjFeei2HIvji8KQWqDfZ4Jd1tjKXQ8kAQCjlj8nSvLKuwDbcj_1HyLYou3PPgyiHKr0TI0VQkFj2Uv0EjPxq4XkDLPBpTmQMBx4hyO1LJV3MS5nnNjpL_JwFVAlsVHJW5RS9SxQufP7_JrWJxbi5pCKS26NjBFmnbvmBvqv7c6MS3oBmJrGspgz5nhK-6Uj6cnMbD2_XZP_W7lk7Oz0lfwsv7A4gbcqlXhoOcTZLk_XgxHSTKJkusYRpOxHMgkGl8mcjiB6PJ8PDgfjK-vhoPLi_NBhBeTIQyvR5MrOR4FZekFwlQ5suDNN0VLrToxH1WiYrYgl4sPl2ulJV_-IljjfSuZIds8OnR7g7vD8EenbSnXZ4sxZXpIPPGDl_6TqLz_L03NXlL_X0udp_iCqYVspqHdZ66LcpXJZjO0cFV8sWPg5-uDdpV3X4XhYss68L7Vt-9dtdj7CN19hgr72AtMtaqqkSAnM80QdNPCfccUjOGVg2VlNadSfWRMH16wQP7RCVSG8g7tRjlX5yeQOTxIuOw0x6F-RzuO8Ai-S787XB5tFB0rWF3UJSvad6ztTus3ZL5Ead5XxUef-r7ZB5954-1nXla76xmsDL9Oblu0k1TzeNfiXXtj_LVHvQ5HUo4K_GLrsvwDQndO-9gGAAA?networkTag=mainnet";

const wrap = { maxWidth: 760, margin: "0 auto" };
const p = { color: "#374151", fontSize: 15, lineHeight: 1.65, margin: "0 0 12px" };
const h2 = { color: "#14181f", fontSize: 20, margin: "28px 0 10px" };
const th = { textAlign: "left", padding: "8px 10px", borderBottom: "1px solid #e5e7eb", color: "#6b7280", fontSize: 13, fontWeight: 600, width: "38%" };
const td = { padding: "8px 10px", borderBottom: "1px solid #e5e7eb", color: "#14181f", fontSize: 15 };
const mono = { fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 13, wordBreak: "break-all" };
const box = { background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: 10, padding: "14px 16px", margin: "8px 0 16px" };

const FACTS = [
  ["Ticker", "NLANE"],
  ["Fixed fee per epoch", "170 ADA (the lowest Cardano allows)"],
  ["Margin", "1%"],
  ["Pledge", "800 ADA, from the operator's own hardware wallet"],
  ["Servers", "Block producer plus two relays, in the EU and the central US"],
  ["Pool cold key", "Kept on a Ledger hardware wallet, never on a server"],
];

export default function PoolPage() {
  return (
    <div style={wrap}>
      <p style={{ ...p, fontSize: 13, color: "#6b7280", marginBottom: 4 }}>Cardano stake pool</p>
      <h1 style={{ color: "#14181f", marginBottom: 6 }}>Nightlane Pool [NLANE]</h1>
      <p style={{ ...p, fontSize: 18, color: "#14181f", fontStyle: "italic" }}>If you got it, a truck brought it.</p>

      <p style={p}>
        Nightlane Pool is run by Rob Ariano, a working truck dispatcher in Durango, Colorado. It&apos;s the same
        operator behind Nightlane&apos;s carrier checks, which are recorded on Cardano so anyone can verify them.
        The pool helps keep Cardano running, and staking with it helps keep the network spread out across many
        independent operators instead of a few big ones.
      </p>

      <p style={p}>
        I pledge my own ADA to this pool the same way I give every new carrier their first load free: I go first.
        A new pool has to earn trust before anyone stakes with it, just like a new dispatcher has to earn trust
        before a carrier runs a load with him.
      </p>

      <h2 style={h2}>Pool details</h2>
      <table style={{ borderCollapse: "collapse", width: "100%", marginBottom: 12 }}>
        <tbody>
          {FACTS.map(([k, v]) => (
            <tr key={k}><th style={th} scope="row">{k}</th><td style={td}>{v}</td></tr>
          ))}
        </tbody>
      </table>
      <p style={{ ...p, marginBottom: 4 }}>Pool ID:</p>
      <div style={box}><span style={mono}>{POOL_ID}</span></div>

      <h2 style={h2}>How to stake with NLANE</h2>
      <p style={p}>
        Open your Cardano wallet (Lace, Eternl, Yoroi, or another), go to staking, and search for{" "}
        <strong>NLANE</strong> or paste the pool ID above. Then confirm the delegation in your wallet.
      </p>
      <p style={{ ...p, fontSize: 13, color: "#6b7280" }}>
        NLANE is a new pool. As of December 2026 some wallets, including Lace, may not list it in their pool search
        yet. If you can&apos;t find it, use the GameChanger button below or another wallet such as Eternl.
      </p>
      <p style={p}>
        <strong>Using the GameChanger wallet?</strong> Tap the button or scan the code. Your wallet opens with
        the delegation ready. Check that it says <strong>NLANE</strong>, then sign. GameChanger shows the costs before you sign: a 2 ADA deposit if this wallet has never staked (you get it back if you stop), a small network fee, and a small contribution GameChanger adds for the node that runs the wallet.
      </p>
      <div style={{ ...box, textAlign: "center" }}>
        <a
          href={GC_DELEGATE_URL}
          target="_blank"
          rel="noopener noreferrer"
          style={{ display: "inline-block", background: "#14181f", color: "#fff", padding: "12px 20px", borderRadius: 8, fontWeight: 700, textDecoration: "none" }}
        >
          Delegate to NLANE with GameChanger
        </a>
        <div style={{ marginTop: 14 }}>
          <img src="/delegate-nlane-qr.svg" alt="QR code: delegate to NLANE with the GameChanger wallet" width={240} height={240} />
        </div>
      </div>
      <p style={p}>
        Your ADA never leaves your wallet. You can spend it or move your stake to another pool any time. Rewards,
        when the pool makes blocks, are paid automatically to your wallet&apos;s rewards balance.
      </p>

      <h2 style={h2}>Already staked with another pool?</h2>
      <p style={p}>
        You don&apos;t have to leave it. Cardano lets one wallet split its ADA across more than one pool. Keep your
        current pool and add NLANE for a slice.
      </p>
      <ul style={{ ...p, paddingLeft: 20 }}>
        <li>
          <strong>Lace:</strong> go to Staking, choose <strong>Browse pools</strong>, select your current pool and{" "}
          <strong>NLANE</strong>, then confirm. Lace shows the fee and any deposit before you sign.
        </li>
        <li>
          <strong>Eternl, Yoroi and other wallets:</strong> add a second account in the same wallet, move the amount
          you want into it, and stake that account to <strong>NLANE</strong>.
        </li>
      </ul>
      <p style={p}>
        Each extra staking account needs a 2 ADA deposit, which comes back if you ever close it, plus a small network
        fee. Your ADA never leaves your wallet.
      </p>
      <p style={p}>
        Run a small pool yourself? <a href="/slice">Make a free Slice page</a> that asks people to add a small slice
        for your pool.
      </p>

      <h2 style={h2}>The honest part</h2>
      <p style={p}>
        NLANE is a new, small pool. Cardano picks block makers in proportion to how much ADA is staked with each
        pool, so a small pool makes blocks rarely and its rewards come in lumps rather than every epoch. A big
        pool pays steadier. If you want to support an independent operator with a real-world business on
        Cardano, NLANE is that. If you want the steadiest rewards, a large pool is the safer pick. Either way,
        your ADA stays yours.
      </p>

      <h2 style={h2}>Check it yourself</h2>
      <p style={p}>
        You don&apos;t have to take this page&apos;s word for any of it. Look up the pool ID on a Cardano explorer:{" "}
        <a href={`https://cardanoscan.io/pool/${POOL_ID}`} target="_blank" rel="noopener noreferrer">Cardanoscan</a>
        {" · "}
        <a href={`https://pool.pm/${POOL_ID}`} target="_blank" rel="noopener noreferrer">pool.pm</a>.
        The pool&apos;s public info file is at{" "}
        <a href="/pool.json"><span style={mono}>/pool.json</span></a>.
      </p>

      <h2 style={h2}>Share NLANE</h2>
      <p style={p}>
        Know someone who holds ADA? This QR code opens this page, so they can read about the pool and stake from
        any wallet. Use it on cards, flyers or videos.
      </p>
      <div style={{ ...box, textAlign: "center" }}>
        <img src="/nlane-qr.png" alt="QR code that opens nightlaneloads.com/pool" width={200} height={200} />
        <div style={{ marginTop: 10 }}>
          <a href="/nlane-qr.png" download="nlane-pool-qr.png" style={{ fontWeight: 700 }}>
            Download QR code
          </a>
        </div>
      </div>

      <p style={{ ...p, fontSize: 13, color: "#6b7280", marginTop: 28 }}>
        Staking ADA isn&apos;t a bank deposit or an investment product. Rewards aren&apos;t guaranteed and can
        vary from epoch to epoch.
      </p>
    </div>
  );
}
