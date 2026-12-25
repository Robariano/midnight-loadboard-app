import { getServiceClient } from "../../lib/supabase";
import { VERDICTS, VERDICT_COLORS, youtubeId, reviewTripLink, equipmentLabel, fmtReviewDate } from "../../lib/loadReviews";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Cargo Van Load Reviews | Nightlane",
  description:
    "Real cargo van loads broken down by a dispatcher: miles, pay, rate per mile and whether to take it. Past examples with videos.",
};

const money = (n) => "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 });

async function getReviews() {
  try {
    const supabase = getServiceClient();
    const { data, error } = await supabase
      .from("load_reviews")
      .select("id, review_date, origin_city, origin_state, dest_city, dest_state, miles, pay_usd, weight_lbs, equipment, verdict, counter_usd, note, video_url")
      .eq("published", true)
      .order("review_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error("[load-reviews] fetch failed:", err.message);
    return null;
  }
}

function Review({ r }) {
  const vid = youtubeId(r.video_url);
  const rpm = Number(r.miles) > 0 ? Number(r.pay_usd) / Number(r.miles) : 0;
  return (
    <div style={{ border: "1px solid #e2e5ea", borderRadius: 12, overflow: "hidden", background: "#fff", display: "flex", flexDirection: "column" }}>
      {vid && (
        <a href={r.video_url} target="_blank" rel="noopener noreferrer" style={{ display: "block", position: "relative", aspectRatio: "16 / 9", background: "#14181f" }}>
          <img src={`https://i.ytimg.com/vi/${vid}/hqdefault.jpg`} alt="Watch the video" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          <span style={{ position: "absolute", left: 10, bottom: 10, background: "rgba(0,0,0,0.75)", color: "#fff", fontSize: 13, fontWeight: 700, padding: "4px 10px", borderRadius: 6 }}>▶ Watch</span>
        </a>
      )}
      <div style={{ padding: 14, display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
        <div style={{ fontSize: 12, color: "#6b7280" }}>Example from {fmtReviewDate(r.review_date)}. No longer available.</div>
        <div style={{ fontSize: 17, fontWeight: 700, color: "#14181f" }}>
          {r.origin_city}, {r.origin_state} → {r.dest_city}, {r.dest_state}
        </div>
        <div style={{ fontSize: 14, color: "#14181f" }}>
          {Number(r.miles).toLocaleString("en-US")} mi · {money(r.pay_usd)} · <strong>${rpm.toFixed(2)}/mi</strong>
        </div>
        <div style={{ fontSize: 12, color: "#6b7280" }}>
          {equipmentLabel(r.equipment)}{r.weight_lbs ? ` · ${Number(r.weight_lbs).toLocaleString("en-US")} lbs` : ""}
        </div>
        <div>
          <span style={{ display: "inline-block", fontSize: 13, fontWeight: 700, color: "#fff", background: VERDICT_COLORS[r.verdict] || "#374151", padding: "3px 10px", borderRadius: 999 }}>
            {VERDICTS[r.verdict] || r.verdict}
            {r.verdict === "counter" && r.counter_usd ? ` at ${money(r.counter_usd)}` : ""}
          </span>
        </div>
        {r.note && <p style={{ fontSize: 14, color: "#374151", margin: "2px 0 0", lineHeight: 1.5 }}>{r.note}</p>}
        <a href={reviewTripLink(r)} style={{ marginTop: "auto", paddingTop: 8, fontSize: 14, fontWeight: 600, color: "#1d4ed8" }}>
          Plan this trip: miles, fuel, stops →
        </a>
      </div>
    </div>
  );
}

export default async function LoadReviews() {
  const reviews = await getReviews();
  return (
    <div>
      <h1 style={{ color: "#14181f", marginBottom: 6 }}>Cargo Van Load Reviews</h1>
      <p style={{ color: "#4b5568", marginTop: 0, marginBottom: 20 }}>
        Real loads, broken down by a dispatcher: the miles, the pay, the rate per mile, and whether I'd take it.
        These are past examples for learning. None of them are available to book.
      </p>

      {reviews === null && <p style={{ color: "#991b1b" }}>Reviews couldn't load right now. Try again in a minute.</p>}
      {reviews && reviews.length === 0 && <p style={{ color: "#4b5568" }}>No reviews yet. The first ones are on the way.</p>}

      {reviews && reviews.length > 0 && (
        <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))" }}>
          {reviews.map((r) => <Review key={r.id} r={r} />)}
        </div>
      )}

      <div style={{ marginTop: 28, background: "#eef6f0", border: "1px solid #c6e3cf", borderRadius: 10, padding: "14px 16px" }}>
        <p style={{ margin: 0, color: "#14181f", fontSize: 14, lineHeight: 1.6 }}>
          <strong>Brokers:</strong> post your cargo van loads free on Nightlane. <a href="/post-load" style={{ color: "#1d4ed8" }}>Post a load →</a>
          <br />
          <strong>Owner-operators:</strong> want someone checking every load and broker for you? <a href="/dispatch" style={{ color: "#1d4ed8" }}>Steady Wake Dispatch, first load free →</a>
          <br />
          More videos on YouTube: <a href="https://www.youtube.com/@nightlaneloads" target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8" }}>@nightlaneloads</a>
        </p>
      </div>
    </div>
  );
}
