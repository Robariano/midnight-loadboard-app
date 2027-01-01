// The page is a client component, so its search and share titles live here.
const title = "Will It Fit My Van? Free Cargo Van Load Checker";
const description =
  "Type in the size, weight, miles and pay. See if the load fits your cargo van, what it really pays per mile with empty miles, and what to ask for. Free, no account.";

export const metadata = {
  title: `${title} | Nightlane`,
  description,
  openGraph: { title, description, url: "https://www.nightlaneloads.com/will-it-fit" },
  twitter: { card: "summary_large_image", title, description },
};

export default function WillItFitLayout({ children }) {
  return children;
}
