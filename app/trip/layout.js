// The Trip Planner page is a client component, so its search and share titles live here.
export const metadata = {
  title: "Free Trip Planner for Cargo Vans & Hotshots: Miles, Fuel & What You Keep | Nightlane",
  description:
    "Put in pickup, delivery, where your van is and the pay. See real miles, deadhead, this week's gas or diesel price, what's left after fuel, and where to stop overnight. Free, no account.",
  openGraph: {
    title: "Free Trip Planner: is this load worth it?",
    description: "Real miles, deadhead, this week's fuel price, what's left after fuel, and overnight stops. Free, no account.",
    url: "https://www.nightlaneloads.com/trip",
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Trip Planner: is this load worth it?",
    description: "Real miles, deadhead, this week's fuel price, what's left after fuel, and overnight stops. Free, no account.",
  },
};

export default function TripLayout({ children }) {
  return children;
}
