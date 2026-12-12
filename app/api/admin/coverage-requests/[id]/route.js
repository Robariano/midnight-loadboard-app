import { getServiceClient } from "../../../../../lib/supabase";
import { isAdminRequest } from "../../../../../lib/admin-auth";

export const dynamic = "force-dynamic";

// Admin-only: the dispatcher can decline (cancel) a pending coverage-proof
// request, e.g. a duplicate or a broker Rob isn't booking with. Approving is
// the carrier's alone, through its own link (Steady Wake carrier agreement,
// section 14.2), so "approve" is refused here.
export async function PATCH(req, { params }) {
  if (!isAdminRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (body?.decision === "approve") {
    return Response.json({ error: "The carrier approves its own requests. Send it the approve link." }, { status: 403 });
  }
  const decision = body?.decision === "decline" ? "declined" : null;
  if (!decision) return Response.json({ error: "Only decline is allowed here." }, { status: 400 });

  const supabase = getServiceClient();
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("coverage_requests")
    .update({ status: decision, updated_at: now })
    .eq("id", params.id)
    .eq("status", "pending")
    .select("status")
    .maybeSingle();
  if (error) return Response.json({ error: "Couldn't save." }, { status: 500 });
  if (!data) return Response.json({ error: "This request was already answered." }, { status: 409 });
  return Response.json({ ok: true, status: data.status });
}
