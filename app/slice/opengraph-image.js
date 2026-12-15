import { shareCard, shareSize, shareContentType } from "../../lib/shareCard";

export const alt = "Slice: keep your pool, add a slice for mine";
export const size = shareSize;
export const contentType = shareContentType;

export default function Image() {
  return shareCard({
    eyebrow: "Slice · free for small Cardano pools",
    title: "Keep your pool. Add a slice for mine.",
    subtitle: "No switching, no smart contract, no token. Wallet-by-wallet steps and a QR code.",
    footer: "nightlaneloads.com/slice",
  });
}
