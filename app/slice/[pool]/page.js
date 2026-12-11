import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { isPoolId } from "../../../lib/poolId";
import { koiosPool } from "../../../lib/koios";
import { wrap, p, h1, h2, mono, box, small } from "../_styles";

export const revalidate = 3600;

const BASE = "https://www.nightlaneloads.com";

function label(info) {
  if (info?.ticker) return `[${info.ticker}]`;
  return "this pool";
}

export async function generateMetadata({ params }) {
  const id = String(params.pool || "").toLowerCase();
  if (!isPoolId(id)) return { title: "Slice" };
  const info = await koiosPool(id);
  const name = info?.ticker ? `${info.name || info.ticker} [${info.ticker}]` : "a small Cardano pool";
  return {
    title: `Add a slice for ${name} | Slice`,
    description: `Keep your current Cardano pool and add a small slice for ${name}. Wallet-by-wallet steps.`,
  };
}

export default async function SlicePoolPage({ params }) {
  const id = String(params.pool || "").toLowerCase();
  if (!isPoolId(id)) notFound();
  const info = await koiosPool(id);
  const pageUrl = `${BASE}/slice/${id}`;
  const qr = await QRCode.toString(pageUrl, { type: "svg", margin: 2, errorCorrectionLevel: "M" });
  const qrData = `data:image/svg+xml;utf8,${encodeURIComponent(qr)}`;
  const who = label(info);
  const retired = info?.status && info.status !== "registered";

  return (
    <div style={wrap}>
      <p style={{ ...small, marginBottom: 4 }}>Slice (beta), a free tool for small Cardano pools</p>
      <h1 style={h1}>Keep your pool. Add a slice for {who}.</h1>
      <p style={{ ...p, fontWeight: 700 }}>No switching, no smart contract, no new token. Just your wallet.</p>
      {info?.name ? <p style={{ ...p, fontWeight: 600 }}>{info.name}</p> : null}
      {retired ? (
        <p style={{ ...p, color: "#991b1b" }}>
          Cardano shows this pool as {info.status}. Don&apos;t stake to it until it&apos;s registered again.
        </p>
      ) : null}
      <p style={p}>
        You don&apos;t have to leave the pool you have now. Cardano lets one wallet stake to more than one pool: put a
        small part of your ADA in a second staking account and point that account to {who}. Your ADA never leaves
        your wallet, and you can change it any time.
      </p>

      <div style={box}>
        <div style={{ fontSize: 13, color: "#6b7280", marginBottom: 4 }}>Pool ID (search this in your wallet)</div>
        <div style={mono}>{id}</div>
        {info ? (
          <div style={{ fontSize: 13, color: "#374151", marginTop: 8 }}>
            {/* Live stake and delegator counts from Koios can lag by days, so they
                aren't shown here; the explorer links below have current figures. */}
            {[
              info.margin != null ? `${(info.margin * 100).toFixed(2).replace(/\.00$/, "")}% margin` : null,
              info.fixedCost != null ? `${Math.round(info.fixedCost)} ADA fixed fee` : null,
              info.pledge != null ? `${Math.round(info.pledge).toLocaleString("en-US")} ADA pledge` : null,
            ].filter(Boolean).join(" · ")}
          </div>
        ) : (
          <div style={{ fontSize: 13, color: "#6b7280", marginTop: 8 }}>Pool details couldn&apos;t be loaded right now.</div>
        )}
        <div style={{ fontSize: 13, marginTop: 8 }}>
          Live stake and delegators:{" "}
          <a href={`https://pool.pm/${id}`} target="_blank" rel="noopener noreferrer">pool.pm</a>
          {" · "}
          <a href={`https://cexplorer.io/pool/${id}`} target="_blank" rel="noopener noreferrer">Cexplorer</a>
        </div>
      </div>

      <h2 style={h2}>How to add a slice</h2>
      <ul style={{ ...p, paddingLeft: 20 }}>
        <li style={{ marginBottom: 8 }}>
          <strong>Lace:</strong> go to Staking and choose Browse pools. Select the pool you have now and {who}, then
          confirm. Lace shows the fee and any deposit before you sign.
        </li>
        <li style={{ marginBottom: 8 }}>
          <strong>Eternl, Yoroi and other wallets:</strong> add a second account in the same wallet, move the amount
          you want into it, then stake that account to {who} using the pool ID above.
        </li>
        <li style={{ marginBottom: 8 }}>
          <strong>GameChanger (advanced):</strong> under Multi-Delegation, add a Multi Delegation child wallet and
          choose Save, not Apply. Saving stores your settings on Cardano and needs about 20 ADA in the wallet, part of
          which stays with the saved settings. Then move the amount you want to the new address and delegate it to{" "}
          {who}. If GameChanger warns about possible loss of funds, stop.
        </li>
      </ul>

      <h2 style={h2}>New to staking?</h2>
      <p style={p}>
        If your wallet isn&apos;t staked to any pool yet, you don&apos;t need a slice. You can stake your whole wallet
        to {who}, or split it between {who} and a bigger pool so rewards come more steadily. Either way:
      </p>
      <ul style={{ ...p, paddingLeft: 20 }}>
        <li style={{ marginBottom: 8 }}>Your ADA stays in your wallet. You can spend or move it any time.</li>
        <li style={{ marginBottom: 8 }}>
          Staking needs a one-time 2 ADA deposit (you get it back if you stop) and a small network fee.
        </li>
        <li style={{ marginBottom: 8 }}>
          Rewards start about 15 to 20 days after you stake, then arrive every 5 days when the pool makes blocks.
          Small pools may skip some epochs.
        </li>
        <li style={{ marginBottom: 8 }}>
          In Lace: go to Staking, choose Browse pools, search for {who}, and follow the steps.
        </li>
      </ul>

      <p style={small}>
        Brand-new pools may not show up in every wallet&apos;s pool search right away, including Lace. If you
        can&apos;t find {who} by name or pool ID, try another wallet.
      </p>

      <h2 style={h2}>What it costs</h2>
      <p style={p}>
        Each new staking account needs a 2 ADA deposit, which you get back if you ever close it, plus a small network
        fee. Some wallets add their own small fee or contribution, and your wallet shows it before you sign.
      </p>

      <h2 style={h2}>Stay safe</h2>
      <ul style={{ ...p, paddingLeft: 20 }}>
        <li>Never type your recovery words or password into any website. Only your wallet asks to sign.</li>
        <li>Before you sign, check that the pool ID in your wallet matches the one on this page.</li>
        <li>Rewards depend on the pool making blocks and aren&apos;t guaranteed. This isn&apos;t financial advice.</li>
      </ul>

      <h2 style={h2}>Share this page</h2>
      <div style={{ ...box, textAlign: "center" }}>
        <img src={qrData} alt={`QR code that opens the Slice page for ${who}`} width={200} height={200} />
        <div style={{ ...mono, marginTop: 8 }}>{pageUrl}</div>
        <div style={{ marginTop: 8 }}>
          <a href={qrData} download={`slice-${info?.ticker || "pool"}-qr.svg`} style={{ fontWeight: 700 }}>
            Download QR code
          </a>
        </div>
      </div>

      <p style={small}>
        Slice pages are made from public chain data. Anyone can make one for any pool, so check the pool yourself
        before staking. <a href="/slice">Make a Slice page for your pool</a>.
      </p>
      {id !== "pool1yd0l00uu54mdrhakflfh4dqxzqtfsv2zqxlzww3e27xk2962mhj" && (
        <p style={small}>
          Slice is free. If it helped you, you can also{" "}
          <a href="/slice/pool1yd0l00uu54mdrhakflfh4dqxzqtfsv2zqxlzww3e27xk2962mhj">add a slice for NLANE</a>, the pool of the dispatcher who built it. Totally optional.
        </p>
      )}
    </div>
  );
}
