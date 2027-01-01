import { getServiceClient } from "../../../../lib/supabase";
import { isAdminRequest } from "../../../../lib/admin-auth";

export const dynamic = "force-dynamic";

// Check Log: admin only. Newest 300 checks, plus 30-day counts by source.
export async function GET(req) {
  if (!isAdminRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const supabase = getServiceClient();
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const countFor = (source) => supabase.from("check_log")
    .select("id", { count: "exact", head: true }).eq("source", source).gte("created_at", since);
  const [list, website, aiTool, admin] = await Promise.all([
    supabase.from("check_log").select("*").order("created_at", { ascending: false }).limit(300),
    countFor("website"), countFor("ai_tool"), countFor("admin"),
  ]);
  const error = list.error || website.error || aiTool.error || admin.error;
  if (error) {
    const missing = /check_log/.test(error.message || "") || ["42P01", "PGRST205"].includes(error.code);
    return Response.json({ error: missing ? "The log isn't set up yet. Run supabase-migration-check-log.sql in Supabase." : "Couldn't load the log." }, { status: 500 });
  }
  return Response.json({ rows: list.data, last30: { website: website.count, ai_tool: aiTool.count, admin: admin.count } });
}
