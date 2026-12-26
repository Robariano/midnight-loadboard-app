"use client";
import { usePathname } from "next/navigation";
import { BLOG_POSTS } from "../../lib/blogPosts";

// "More posts" under every article: up to 3 others, same topic first.
export default function MorePosts() {
  const path = usePathname();
  const current = BLOG_POSTS.find((p) => p.href === path);
  if (!current) return null;
  const others = BLOG_POSTS.filter((p) => p.href !== path);
  const picks = [...others.filter((p) => p.tag === current.tag), ...others.filter((p) => p.tag !== current.tag)].slice(0, 3);
  return (
    <aside aria-label="More posts" style={{ marginTop: 36, borderTop: "1px solid #e2e5ea", paddingTop: 20 }}>
      <p style={{ fontSize: 13, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.05em", margin: "0 0 12px" }}>
        More posts
      </p>
      {picks.map((p) => (
        <a key={p.href} href={p.href} style={{
          display: "block", textDecoration: "none", background: "#f7f8fa", border: "1px solid #e2e5ea",
          borderRadius: 10, padding: 14, marginBottom: 10,
        }}>
          <span style={{ display: "block", color: "#1d4ed8", fontWeight: 700, fontSize: 15, lineHeight: 1.4 }}>{p.title}</span>
          <span style={{ display: "block", color: "#4b5568", fontSize: 13, lineHeight: 1.5, marginTop: 4 }}>{p.blurb}</span>
        </a>
      ))}
      <a href="/blog" style={{ color: "#1d4ed8", fontSize: 14 }}>All posts →</a>
      <a href="/get-verified" style={{
        display: "block", textDecoration: "none", marginTop: 18, background: "#eff4ff", border: "1px solid #c7d7fe",
        borderRadius: 10, padding: 14,
      }}>
        <span style={{ display: "block", color: "#14181f", fontWeight: 700, fontSize: 15 }}>Carriers: get one link brokers trust</span>
        <span style={{ display: "block", color: "#4b5568", fontSize: 13, lineHeight: 1.5, marginTop: 4 }}>
          Stop texting your COI and CDL to strangers. Get verified free and send brokers one page showing your authority,
          agent-confirmed insurance and reviewed documents. →
        </span>
      </a>
    </aside>
  );
}
