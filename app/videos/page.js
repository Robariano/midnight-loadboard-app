// All Nightlane YouTube videos in one place. Thumbnails come from YouTube's
// public image server and each card opens the video on YouTube, so nothing is
// embedded (no YouTube scripts or cookies on this page). Newest first.
export const metadata = {
  alternates: { canonical: "https://www.nightlaneloads.com/videos" },
  title: "Videos: Cargo Van Loads, Broker Checks and Scam Warnings | Nightlane",
  description:
    "Short videos from a cargo van dispatcher: spotting fake insurance certificates, recruiter scams, checking brokers, double brokers, and real cargo van load breakdowns.",
};

const VIDEOS = [
  { id: "d-DTjbsX79o", short: true, title: "How to Prove You Have a CDL Without Sending It", about: "A recruiter only needs three yes-or-no answers, not your license number, birthday or address. A demo of the free CDL proof tool I'm building.", read: "/blog/never-send-your-cdl-to-a-recruiter" },
  { id: "-ygG1foseWU", short: true, title: "What Should a Cargo Van Dispatcher Cost? (And When to Walk Away)", about: "Percentage, flat weekly fee, or both: how cargo van dispatchers charge, the one question to ask, and three red flags.", read: "/blog/what-does-a-cargo-van-dispatcher-cost" },
  { id: "P7tUFsPW-s4", short: true, title: "How to Spot a Fake Insurance Certificate in 30 Seconds", about: "Three checks before you trust a COI: who made the PDF, a close look, and calling the agent at a number you look up yourself.", read: "/blog/how-to-spot-a-fake-certificate-of-insurance", tool: ["/coi-check", "Try the free COI check"] },
  { id: "Ydl7dxZhOzs", short: true, title: "Never Send Your CDL by Text (Trucking Job Scam)", about: "A \"recruiter\" wants photos of your CDL and medical card before naming the company. Here's why that's how identity theft starts.", read: "/blog/never-send-your-cdl-to-a-recruiter" },
  { id: "i495dpxTaRA", short: false, title: "Double Brokers Are Stealing Your Pay. Here's How to Spot Them.", about: "The signs a load was re-brokered, and what to check before you haul it.", read: "/blog/how-to-spot-a-double-broker" },
  { id: "BhiUFPPHRDM", short: false, title: "How to Check a Freight Broker in 60 Seconds (FMCSA SAFER)", about: "Authority, bond and how long they've been around: the quick check before every load.", read: "/blog/how-to-check-a-freight-broker", tool: ["/check-broker", "Check a broker free"] },
  { id: "wj5QUkE2WuI", short: false, title: "Cargo Van Loads Out of Denver Today: Why I'd Pass on These", about: "Real loads off the board, broken down by miles, pay and what's left after gas.", read: "/load-reviews" },
  { id: "oSv-NawLl0M", short: false, title: "Why I'd Never Book This $422 Load (Cargo Van Math)", about: "1,774 miles for $422. Running the numbers shows why it's a pass.", read: "/blog/is-this-cargo-van-load-worth-it", tool: ["/trip", "Run your own load on the Trip Planner"] },
  { id: "4WQsvkWw_xc", short: true, title: "New Authority? Brokers Turning You Down?", about: "Why brokers say \"too new\" and what actually gets you loads on a new MC.", read: "/blog/new-authority-brokers-wont-work-with-me", tool: ["/get-verified", "Get one link brokers trust"] },
  { id: "_VwHGimUdfc", short: true, title: "Why I Built Nightlane", about: "From trucking to Cardano to dispatching: why Nightlane checks brokers, carriers and coverage.", read: "/about" },
];

const card = { background: "#fff", border: "1px solid #e2e5ea", borderRadius: 12, overflow: "hidden", display: "flex", flexDirection: "column" };
const link = { color: "#1d4ed8", fontSize: 14, fontWeight: 600, textDecoration: "none" };

export default function VideosPage() {
  return (
    <main style={{ maxWidth: 960, margin: "0 auto", padding: "32px 20px 48px" }}>
      <h1 style={{ color: "#14181f", fontSize: 28, margin: "0 0 8px" }}>Videos</h1>
      <p style={{ color: "#4b5568", fontSize: 15, lineHeight: 1.6, margin: "0 0 24px", maxWidth: 640 }}>
        Short videos from a cargo van dispatcher: scams to watch for, checking brokers, and real loads broken down.
        New ones go up on{" "}
        <a href="https://www.youtube.com/@nightlaneloads" target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8" }}>YouTube @nightlaneloads</a>.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 18 }}>
        {VIDEOS.map((v) => {
          const url = v.short ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`;
          return (
            <article key={v.id} style={card}>
              <a href={url} target="_blank" rel="noopener noreferrer" style={{ display: "block", position: "relative", aspectRatio: "16 / 9", background: "#14181f" }}>
                <img
                  src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`}
                  alt={`Watch: ${v.title}`}
                  loading="lazy"
                  style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                />
                <span style={{ position: "absolute", left: 10, bottom: 10, background: "rgba(0,0,0,0.75)", color: "#fff", fontSize: 12, fontWeight: 700, padding: "3px 8px", borderRadius: 6 }}>
                  ▶ {v.short ? "Short" : "Video"}
                </span>
              </a>
              <div style={{ padding: "12px 14px 14px", display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
                <h2 style={{ color: "#14181f", fontSize: 16, lineHeight: 1.35, margin: 0 }}>{v.title}</h2>
                <p style={{ color: "#4b5568", fontSize: 14, lineHeight: 1.55, margin: 0, flex: 1 }}>{v.about}</p>
                <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                  <a href={url} target="_blank" rel="noopener noreferrer" style={link}>Watch</a>
                  {v.read && <a href={v.read} style={link}>Read more</a>}
                  {v.tool && <a href={v.tool[0]} style={link}>{v.tool[1]}</a>}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
