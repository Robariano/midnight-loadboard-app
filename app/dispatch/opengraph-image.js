import { shareCard, shareSize, shareContentType } from "../../lib/shareCard";

export const alt = "Steady Wake Dispatch";
export const size = shareSize;
export const contentType = shareContentType;

export default function Image() {
  return shareCard({
    eyebrow: "Steady Wake Dispatch",
    title: "Your first load is free",
    subtitle: "Cargo van dispatch, plus hotshot and more. Every broker checked, every carrier's insurance confirmed.",
    footer: "steadywakedispatch.com · (970) 903-9226",
    theme: "steadyWake",
  });
}
