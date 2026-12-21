import { getServiceClient } from "../../../../lib/supabase";
import { isAdminRequest } from "../../../../lib/admin-auth";
import { normalizeEntry } from "../../../../lib/laneRates";

// Lane Rate Log: admin only. Rows are typed in by Rob; nothing is scraped.
export async function GET(req) {
  if (!isAdminRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from("lane_rates")
    .select("*")
    .order("seen_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(2000);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ rows: data });
}

export async function POST(req) {
  if (!isAdminRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  let body;
  try { body = await req.json(); } catch { return Response.json({ error: "Bad request" }, { status: 400 }); }
  const result = normalizeEntry(body);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  const row = { ...result.row };
  if (!row.seen_date) delete row.seen_date; // let the database default to today
  const supabase = getServiceClient();
  const { data, error } = await supabase.from("lane_rates").insert(row).select().single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ row: data });
}
