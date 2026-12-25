import crypto from "crypto";
import { getServiceClient } from "../../../../lib/supabase";
import { isAdminRequest } from "../../../../lib/admin-auth";
import { normalizeRequest, LINK_DAYS } from "../../../../lib/agentConfirm";

// Agent-confirm requests: admin only.
export async function GET(req) {
  if (!isAdminRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from("agent_confirms")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ rows: data });
}

export async function POST(req) {
  if (!isAdminRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  let body;
  try { body = await req.json(); } catch { return Response.json({ error: "Bad request" }, { status: 400 }); }
  const result = normalizeRequest(body);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  const row = {
    ...result.row,
    token: crypto.randomBytes(24).toString("base64url"),
    expires_at: new Date(Date.now() + LINK_DAYS * 24 * 60 * 60 * 1000).toISOString(),
  };
  const supabase = getServiceClient();
  const { data, error } = await supabase.from("agent_confirms").insert(row).select().single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ row: data });
}
