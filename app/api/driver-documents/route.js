import { getServiceClient } from "../../../lib/supabase";
import { getCarrierIdFromRequest } from "../../../lib/carrier-auth";
import { documentStatus, fingerprintBytes, queueDocumentFingerprint } from "../../../lib/documentFingerprint";
import { freshFileUrl } from "../../../lib/documentFiles";

// Private, per-carrier document storage. A driver uploads a file once and
// gets a reliable, timestamped record of it - fast, no wallet, no minting.
// Only the logged-in carrier can see or add to their own documents.

export async function GET(req) {
  const carrierId = getCarrierIdFromRequest(req);
  if (!carrierId) return Response.json({ error: "Not logged in." }, { status: 401 });

  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from("driver_documents")
    .select("*")
    .eq("carrier_id", carrierId)
    .order("submitted_at", { ascending: false });

  if (error) return Response.json({ error: error.message }, { status: 500 });

  // Attach each document's send history (who it's been emailed to, and when)
  // so the carrier has the same "sent to X on Y" record as the share links.
  const documentIds = (data || []).map((d) => d.id);
  let sendsByDocument = {};
  if (documentIds.length) {
    const { data: sends } = await supabase
      .from("document_sends")
      .select("id, document_id, recipient_email, recipient_label, note, sent_at")
      .in("document_id", documentIds)
      .order("sent_at", { ascending: false });
    for (const s of sends || []) {
      if (!sendsByDocument[s.document_id]) sendsByDocument[s.document_id] = [];
      sendsByDocument[s.document_id].push(s);
    }
  }

  const chain = await Promise.all((data || []).map((d) => (d.sha256 ? documentStatus(d.sha256).catch(() => null) : null)));
  const links = await Promise.all((data || []).map((d) => freshFileUrl(supabase, d.file_url)));
  const documents = (data || []).map((d, i) => ({ ...d, file_url: links[i], chain: chain[i], sends: sendsByDocument[d.id] || [] }));
  return Response.json({ documents });
}

// Types that must never be stored as files on Nightlane's servers because they
// carry tax IDs or Social Security numbers. These can only be saved as a
// fingerprint, with the file kept on the carrier's own device.
const FINGERPRINT_ONLY_TYPES = ["W-9"];

export async function POST(req) {
  const carrierId = getCarrierIdFromRequest(req);
  if (!carrierId) return Response.json({ error: "Not logged in." }, { status: 401 });

  const formData = await req.formData();
  const file = formData.get("file");
  const documentType = String(formData.get("document_type") || "").trim();
  const notes = String(formData.get("notes") || "").trim();
  const supabase = getServiceClient();

  // Fingerprint only: the browser computed the SHA-256 and kept the file. We
  // store the type, name, notes and fingerprint, and no file at all.
  const localSha = String(formData.get("sha256") || "").trim().toLowerCase();
  if (!file && localSha) {
    if (!documentType) return Response.json({ error: "A document type is required." }, { status: 400 });
    if (!/^[0-9a-f]{64}$/.test(localSha)) return Response.json({ error: "That fingerprint isn't valid." }, { status: 400 });
    const originalName = String(formData.get("original_filename") || "").trim().slice(0, 200) || null;
    const { data, error } = await supabase
      .from("driver_documents")
      .insert({
        carrier_id: carrierId,
        document_type: documentType,
        file_url: "",
        original_filename: originalName,
        notes: notes || null,
      })
      .select()
      .single();
    if (error) return Response.json({ error: error.message }, { status: 500 });
    const { error: shaError } = await supabase.from("driver_documents").update({ sha256: localSha }).eq("id", data.id);
    if (!shaError) {
      data.sha256 = localSha;
      await queueDocumentFingerprint(localSha);
    }
    return Response.json({ document: data }, { status: 201 });
  }

  if (!file || !documentType) {
    return Response.json({ error: "A file and document type are required." }, { status: 400 });
  }
  if (FINGERPRINT_ONLY_TYPES.includes(documentType)) {
    return Response.json({ error: "For your security, a W-9 can only be saved as a fingerprint. Keep the file on your device." }, { status: 400 });
  }

  const filePath = `${carrierId}/${Date.now()}-${file.name}`;
  const sha256 = fingerprintBytes(Buffer.from(await file.arrayBuffer()));

  const { error: uploadError } = await supabase.storage
    .from("driver-documents")
    .upload(filePath, file);

  if (uploadError) return Response.json({ error: uploadError.message }, { status: 500 });

  const { data, error } = await supabase
    .from("driver_documents")
    .insert({
      carrier_id: carrierId,
      document_type: documentType,
      file_url: `path:${filePath}`,      original_filename: file.name,
      notes: notes || null,
    })
    .select()
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });

  // Fingerprint: saved with the document (needs the sha256 column, see
  // supabase-migration-document-fingerprints.sql) and queued for Cardano.
  const { error: shaError } = await supabase.from("driver_documents").update({ sha256 }).eq("id", data.id);
  if (!shaError) {
    data.sha256 = sha256;
    await queueDocumentFingerprint(sha256);
  }
  data.file_url = await freshFileUrl(supabase, data.file_url);
  return Response.json({ document: data }, { status: 201 });
}
