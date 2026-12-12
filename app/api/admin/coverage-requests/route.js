import { getServiceClient } from "../../../../lib/supabase";
import { isAdminRequest } from "../../../../lib/admin-auth";
import { parseCoverageRequest } from "../../../../lib/midnight/coverageRequests";
import { textCarrierApproveLink } from "../../../../lib/coverageNotify";

export const dynamic = "force-dynamic";

// Admin-only list of coverage requests, with each carrier approve link.
export async function GET(req) {
  if (!isAdminRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { data, error } = await getServiceClient()
    .from("coverage_requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ requests: data });
}

// Admin-only: the dispatcher fills in a broker's request (their minimums and
// delivery date). It starts pending and the carrier gets the approve link by
// text: the carrier approves every check itself (Steady Wake carrier
// agreement, section 14.2). Once approved, the worker proves it.
export async function POST(req) {
  if (!isAdminRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const parsed = parseCoverageRequest(body);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });

  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from("coverage_requests")
    .insert(parsed.value)
    .select("id, request_text, approve_token")
    .single();
  if (error) {
    if (error.code === "23505") return Response.json({ error: "That request name is already used. Add the load number or date." }, { status: 409 });
    return Response.json({ error: "Couldn't save the request." }, { status: 500 });
  }
  const carrierTexted = await textCarrierApproveLink(supabase, parsed.value, data.approve_token);
  return Response.json({ ok: true, request: { id: data.id, request_text: data.request_text }, carrierTexted });
}
