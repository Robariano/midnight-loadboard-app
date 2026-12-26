export const metadata = {
  title: "Blog | Nightlane",
  description: "Articles for owner-operators and brokers: getting started with a new authority, carrier vetting and fraud.",
};

// Newest first. Add a row here when a post is added under app/blog/.
const posts = [
  {
    href: "/blog/how-to-spot-a-double-broker",
    tag: "For Owner-Operators",
    date: "Dec 26, 2026",
    title: "How to Spot a Double Broker Before You Haul the Load",
    blurb: "How double brokering works, warning signs on the phone and the rate con, and what to check before you load.",
  },
  {
    href: "/blog/how-to-check-a-freight-broker",
    tag: "For Owner-Operators",
    date: "Dec 26, 2026",
    title: "How to Check a Freight Broker Before You Book",
    blurb: "Three free checks in about 60 seconds: name and phone, active broker authority, and a bond on file.",
  },
  {
    href: "/blog/never-send-your-cdl-to-a-recruiter",
    tag: "For Drivers",
    date: "Dec 26, 2026",
    title: "A Recruiter Wants a Photo of Your CDL? Read This First",
    blurb: "How the fake recruiter scam works, three checks before you send anything, and what a real company asks for.",
  },
  {
    href: "/blog/is-this-cargo-van-load-worth-it",
    tag: "For Owner-Operators",
    date: "Dec 25, 2026",
    title: "Is This Cargo Van Load Worth It? How to Run the Math in 1 Minute",
    blurb: "Deadhead, fuel and what's left after fuel, with a real $422 load and the free Trip Planner.",
  },
  {
    href: "/blog/how-to-spot-a-fake-certificate-of-insurance",
    tag: "Carrier Vetting",
    date: "Dec 25, 2026",
    title: "How to Spot a Fake Certificate of Insurance in 30 Seconds",
    blurb: "Three quick checks on every COI: who made the PDF, what doesn't line up, and calling the agent the right way.",
  },
  {
    href: "/blog/protect-your-certificate-of-insurance",
    tag: "Cargo Theft",
    date: "Nov 15, 2026",
    title: "How Cargo Thieves Use Stolen Insurance Certificates, and How to Protect Yours",
    blurb: "Why your COI is a target for carrier impersonation, and six ways owner-operators and brokers can protect themselves.",
  },
  {
    href: "/blog/new-authority-brokers-wont-work-with-me",
    tag: "For Owner-Operators",
    date: "Nov 14, 2026",
    title: "New Authority? Why Brokers Turn You Down, and How to Get Loads Anyway",
    blurb: "Why brokers set minimum authority ages, what they check in your packet, and six ways to start booking now.",
  },
  {
    href: "/blog/chameleon-carriers-tql-chrobinson-lawsuit",
    tag: "Broker Risk",
    date: "Oct 2, 2026",
    title: "The Vetting Blind Spot: What the TQL / C.H. Robinson Lawsuit Says About How Brokers Vet Carriers",
    blurb: "A federal racketeering complaint puts a number on the cost of one-time carrier vetting.",
  },
];

export default function BlogIndex() {
  return (
    <div>
      <h1 style={{ color: "#14181f", marginBottom: 20 }}>Blog</h1>
      {posts.map((post) => (
        <a key={post.href} href={post.href} style={{
          display: "block", textDecoration: "none", background: "#f7f8fa", border: "1px solid #e2e5ea",
          borderRadius: 12, padding: 18, marginBottom: 12,
        }}>
          <span style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#6b7280", marginBottom: 6 }}>
            {post.tag} · {post.date}
          </span>
          <span style={{ display: "block", color: "#1d4ed8", fontWeight: 700, fontSize: 16, lineHeight: 1.4, marginBottom: 6 }}>
            {post.title}
          </span>
          <span style={{ display: "block", color: "#4b5568", fontSize: 14, lineHeight: 1.5 }}>{post.blurb}</span>
        </a>
      ))}
    </div>
  );
}
