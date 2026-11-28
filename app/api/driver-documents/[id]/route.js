import { getServiceClient } from "../../../../lib/supabase";
import { getCarrierIdFromRequest } from "../../../../lib/carrier-auth";

const DOCUMENT_TYPES = ["Bill of Lading", "Rate Confirmation", "Lumper Receipt", "Invoice", "Proof of Delivery", "Inspection Report", "Insurance Certificate", "W-9", "MC Authority Letter", "Notice of Assignment (Factoring)", "Medical Card", "Carrier Profile", "Other"];

async function ownDocument(supabase, carrierId, id) {
  const { data } = await supabase.from("driver_documents").select("id, carrier_id, file_url").eq("id", id).maybeSingle();
  return data && data.carrier_id === carrierId ? data : null;
}

// Logged-in carrier: change a saved document's type or notes.
export async function PATCH(req, { params }) {
  const carrierId = getCarrierIdFromRequest(req);
  if (!carrierId) return Response.json({ error: "Not logged in." }, { status: 401 });
  const supabase = getServiceClient();
  const doc = await ownDocument(supabase, carrierId, params.id);
  if (!doc) return Response.json({ error: "Document not found." }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const update = {};
  if (body.document_type !== undefined) {
    if (!DOCUMENT_TYPES.includes(body.document_type)) return Response.json({ error: "Unknown document type." }, { status: 400 });
    update.document_type = body.document_type;
  }
  if (body.notes !== undefined) update.notes = String(body.notes).trim().slice(0, 500) || null;
  if (!Object.keys(update).length) return Response.json({ error: "Nothing to change." }, { status: 400 });

  const { error } = await supabase.from("driver_documents").update(update).eq("id", doc.id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}

// Logged-in carrier: delete a saved document and its file. Its fingerprint on
// Cardano stays (nothing on a blockchain can be erased), but it holds only a
// hash and a date, so without the file it reveals nothing.
export async function DELETE(req, { params }) {
  const carrierId = getCarrierIdFromRequest(req);
  if (!carrierId) return Response.json({ error: "Not logged in." }, { status: 401 });
  const supabase = getServiceClient();
  const doc = await ownDocument(supabase, carrierId, params.id);
  if (!doc) return Response.json({ error: "Document not found." }, { status: 404 });

  await supabase.from("document_sends").delete().eq("document_id", doc.id);
  const { error } = await supabase.from("driver_documents").delete().eq("id", doc.id);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const m = String(doc.file_url || "").match(/\/object\/sign\/driver-documents\/([^?]+)/);
  if (m) await supabase.storage.from("driver-documents").remove([decodeURIComponent(m[1])]).catch(() => null);
  return Response.json({ ok: true });
}
