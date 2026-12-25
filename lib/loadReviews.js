// Load Reviews: the loads Rob breaks down in his videos, kept as past
// examples. Pure functions, no database: easy to test.
import { normalizeEntry, EQUIPMENT } from "./laneRates.js";
import { tripShareQuery } from "./trip.js";

export const VERDICTS = { pass: "Pass", take: "Worth taking", counter: "Counter" };
export const VERDICT_COLORS = { pass: "#b91c1c", take: "#15803d", counter: "#b45309" };

const isDate = (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);

// YouTube video id from a youtu.be, watch?v= or /shorts/ link, else null.
export function youtubeId(url) {
  if (!url) return null;
  let u;
  try { u = new URL(String(url).trim()); } catch { return null; }
  const host = u.hostname.replace(/^www\.|^m\./, "");
  let id = null;
  if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com") id = u.searchParams.get("v") || (u.pathname.match(/^\/(shorts|embed|live)\/([^/]+)/) || [])[2];
  return id && /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : null;
}

// Validate one review from the admin form.
// Returns { ok, review, laneRow } or { ok: false, error }.
export function normalizeReview(input = {}) {
  const lane = normalizeEntry({ ...input, status: "seen", source: "Load review video" });
  if (!lane.ok) return lane;
  const verdict = VERDICTS[input.verdict] ? input.verdict : "pass";
  const counter = input.counter_usd === "" || input.counter_usd == null ? null : Math.round(Number(input.counter_usd) * 100) / 100;
  if (verdict === "counter" && !(counter > 0)) return { ok: false, error: "Enter what you'd counter at." };
  const videoRaw = String(input.video_url || "").trim();
  const vid = videoRaw ? youtubeId(videoRaw) : null;
  if (videoRaw && !vid) return { ok: false, error: "Use a YouTube link (youtu.be/... or youtube.com/watch?v=...)." };
  const note = String(input.note || "").trim().replace(/\s+/g, " ").slice(0, 400) || null;
  const review_date = isDate(input.review_date) ? input.review_date : undefined;
  const { origin_city, origin_state, dest_city, dest_state, miles, pay_usd, weight_lbs, equipment } = lane.row;

  return {
    ok: true,
    review: {
      review_date, origin_city, origin_state, dest_city, dest_state, miles, pay_usd, weight_lbs, equipment,
      verdict,
      counter_usd: verdict === "counter" ? counter : null,
      note,
      video_url: vid ? `https://youtu.be/${vid}` : null,
      published: input.published === false ? false : true,
    },
    laneRow: { ...lane.row, seen_date: review_date, notes: note ? `Load review: ${note}`.slice(0, 300) : "Load review" },
  };
}

export const equipmentLabel = (k) => EQUIPMENT[k] || k;

// Link that opens the Trip Planner with this load filled in.
export function reviewTripLink(r) {
  return `/trip?${tripShareQuery({
    pickup: `${r.origin_city}, ${r.origin_state}`,
    delivery: `${r.dest_city}, ${r.dest_state}`,
    pay: String(Number(r.pay_usd)),
    vehicle: r.equipment === "box_truck" ? "box_truck" : "cargo_van",
  })}`;
}

export function fmtReviewDate(d) {
  const [y, m, day] = String(d).slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day)).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}
