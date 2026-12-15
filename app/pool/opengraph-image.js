import { shareCard, shareSize, shareContentType } from "../../lib/shareCard";

export const alt = "Nightlane Pool [NLANE] Cardano stake pool";
export const size = shareSize;
export const contentType = shareContentType;

export default function Image() {
  return shareCard({
    eyebrow: "Cardano stake pool · NLANE",
    title: "Staking that keeps free trucking tools running",
    subtitle: "Run by a truck dispatcher in Durango, CO. 170 fixed, 1% margin. Keep your pool, add a slice.",
    footer: "nightlaneloads.com/pool",
  });
}
