import { getServiceClient } from "../../../../lib/supabase";
import { isAdminRequest } from "../../../../lib/admin-auth";

// Carrier survey answers: admin only.
export async function GET(req) {
  if (!isAdminRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { data, error } = await getServiceClient()
    .from("carrier_survey_responses")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(5000);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ rows: data });
}
