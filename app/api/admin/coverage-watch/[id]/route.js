import { getServiceClient } from "../../../../../lib/supabase";
import { isAdminRequest } from "../../../../../lib/admin-auth";
import { clean, cleanDate } from "../../../../../lib/coverageWatch";

// Admin-only: update a Coverage Watch row (new dates after re-confirming
// with the agent, a note, or turn reminders off/on for that carrier).
export async function PATCH(req, { params }) {
  if (!isAdminRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const update = { updated_at: new Date().toISOString() };

  for (const field of ["policy_expires", "confirmed_through"]) {
    if (field in body) {
      const v = cleanDate(body[field]);
      if (v === undefined) return Response.json({ error: "Dates must look like 2027-07-23." }, { status: 400 });
      update[field] = v;
    }
  }
  if ("note" in body) update.note = clean(body.note, 300);
  if ("carrier_name" in body) {
    const name = clean(body.carrier_name, 100);
    if (!name) return Response.json({ error: "The carrier needs a name." }, { status: 400 });
    update.carrier_name = name;
  }
  if (typeof body.active === "boolean") update.active = body.active;

  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from("coverage_watches")
    .update(update)
    .eq("id", params.id)
    .select("id")
    .single();

  if (error || !data) return Response.json({ error: error?.message || "Not found." }, { status: error ? 500 : 404 });
  return Response.json({ ok: true });
}
