import { shareCard, shareSize, shareContentType } from "../lib/shareCard";

export const alt = "Nightlane: free tools for owner-operators";
export const size = shareSize;
export const contentType = shareContentType;

export default function Image() {
  return shareCard({
    eyebrow: "Nightlane",
    title: "Free tools for owner-operators",
    subtitle: "Broker checks, Authority Watch, ELD revoked check, and private insurance proofs.",
    footer: "nightlaneloads.com",
  });
}
