import SliceForm from "./_SliceForm";
import { wrap, p, h1, h2, small, eyebrow, tagline } from "./_styles";

export const metadata = {
  title: "Slice | Keep your pool. Add a slice for mine.",
  description:
    "No switching, no smart contract, no new token. Just your wallet. A free page for small Cardano stake pools: ask delegators to keep their current pool and add a small slice for yours, with wallet-by-wallet steps and a QR code.",
  openGraph: { title: 'Slice: keep your pool, add a slice for mine', description: 'A free page for small Cardano stake pools. No switching, no smart contract, no token. Wallet-by-wallet steps and a QR code.' },
  twitter: { card: "summary_large_image", title: 'Slice: keep your pool, add a slice for mine', description: 'A free page for small Cardano stake pools. No switching, no smart contract, no token. Wallet-by-wallet steps and a QR code.' },
};

export default function SlicePage() {
  return (
    <div style={wrap}>
      <p style={eyebrow}>Free tool for small Cardano pools (beta)</p>
      <h1 style={h1}>Keep your pool. Add a slice for mine.</h1>
      <p style={tagline}>No switching, no smart contract, no new token. Just your wallet.</p>
      <p style={p}>
        Most ADA holders are already staked and happy with their pool, so asking them to switch rarely works. Cardano
        lets one wallet stake to more than one pool. Slice gives your pool a page that asks for a small slice instead,
        with simple steps for each wallet and a QR code to share.
      </p>
      <h2 style={h2}>Make your pool&apos;s page</h2>
      <SliceForm />
      <p style={small}>
        The page shows your pool&apos;s ticker and status straight from the Cardano chain. Slice never asks for
        recovery words or passwords and never touches anyone&apos;s ADA. People stake in their own wallet.
      </p>
      <h2 style={h2}>Example</h2>
      <p style={p}>
        <a href="/slice/pool1yd0l00uu54mdrhakflfh4dqxzqtfsv2zqxlzww3e27xk2962mhj">Nightlane Pool [NLANE]</a>, run by
        the truck dispatcher who started Slice.
      </p>
      <p style={small}>
        Slice is free for every pool. If it helped you, you can{" "}
        <a href="/slice/pool1yd0l00uu54mdrhakflfh4dqxzqtfsv2zqxlzww3e27xk2962mhj">add a slice for NLANE</a> as a thank-you. Totally optional.
      </p>
    </div>
  );
}
