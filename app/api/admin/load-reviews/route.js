import { getServiceClient } from "../../../../lib/supabase";
import { isAdminRequest } from "../../../../lib/admin-auth";
import { normalizeReview } from "../../../../lib/loadReviews";

// Load Reviews: admin only. Each new review also goes into the Lane Rate Log
// unless add_to_lane_log is false.
export async function GET(req) {
  if (!isAdminRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from("load_reviews")
    .select("*")
    .order("review_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ rows: data });
}

export async function POST(req) {
  if (!isAdminRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  let body;
  try { body = await req.json(); } catch { return Response.json({ error: "Bad request" }, { status: 400 }); }
  const result = normalizeReview(body);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });

  const review = { ...result.review };
  if (!review.review_date) delete review.review_date; // database default: today
  const supabase = getServiceClient();
  const { data, error } = await supabase.from("load_reviews").insert(review).select().single();
  if (error) return Response.json({ error: error.message }, { status: 500 });

  let laneLogged = false;
  if (body.add_to_lane_log !== false) {
    const lane = { ...result.laneRow };
    if (!lane.seen_date) delete lane.seen_date;
    const { error: laneErr } = await supabase.from("lane_rates").insert(lane);
    laneLogged = !laneErr;
    if (laneErr) console.error("[load-reviews] lane log insert failed:", laneErr.message);
  }
  return Response.json({ row: data, laneLogged });
}
