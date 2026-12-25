import { getServiceClient } from "../../../../../lib/supabase";
import { isAdminRequest } from "../../../../../lib/admin-auth";

// Hide/show a review on the public page.
export async function PATCH(req, { params }) {
  if (!isAdminRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!/^[0-9a-f-]{36}$/i.test(params.id || "")) return Response.json({ error: "Bad id" }, { status: 400 });
  const body = await req.json().catch(() => ({}));
  if (typeof body.published !== "boolean") return Response.json({ error: "published must be true or false" }, { status: 400 });
  const supabase = getServiceClient();
  const { error } = await supabase.from("load_reviews").update({ published: body.published }).eq("id", params.id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}

export async function DELETE(req, { params }) {
  if (!isAdminRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!/^[0-9a-f-]{36}$/i.test(params.id || "")) return Response.json({ error: "Bad id" }, { status: 400 });
  const supabase = getServiceClient();
  const { error } = await supabase.from("load_reviews").delete().eq("id", params.id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
