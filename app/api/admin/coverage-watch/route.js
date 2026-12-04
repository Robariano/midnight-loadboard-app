import { getServiceClient } from "../../../../lib/supabase";
import { isAdminRequest } from "../../../../lib/admin-auth";
import { clean, cleanDate } from "../../../../lib/coverageWatch";

// Admin-only: list and add Coverage Watch rows (insurance date reminders).
export async function GET(req) {
  if (!isAdminRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from("coverage_watches")
    .select("id, carrier_name, dot_number, policy_expires, confirmed_through, note, alerts_sent, active, updated_at")
    .order("active", { ascending: false })
    .order("carrier_name", { ascending: true })
    .limit(200);

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ watches: data });
}

export async function POST(req) {
  if (!isAdminRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const carrier_name = clean(body.carrier_name, 100);
  if (!carrier_name) return Response.json({ error: "Add the carrier's name." }, { status: 400 });

  const policy_expires = cleanDate(body.policy_expires);
  const confirmed_through = cleanDate(body.confirmed_through);
  if (policy_expires === undefined || confirmed_through === undefined) {
    return Response.json({ error: "Dates must look like 2027-07-23." }, { status: 400 });
  }
  if (!policy_expires && !confirmed_through) {
    return Response.json({ error: "Add at least one date." }, { status: 400 });
  }

  const dot = clean(body.dot_number, 12);
  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from("coverage_watches")
    .insert({
      carrier_name,
      dot_number: dot ? dot.replace(/\D/g, "") || null : null,
      policy_expires,
      confirmed_through,
      note: clean(body.note, 300),
    })
    .select("id")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true, watch: data });
}
