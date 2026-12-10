// Where a saved document's file lives in Supabase storage, and short-lived
// links to it. New uploads store "path:<storage path>" in file_url instead of
// a long-lived signed link, so a copied database holds no working file links.
// Older rows still hold a signed link; the path is read out of it.
const BUCKET = "driver-documents";

export function storagePathOf(fileUrl) {
  const s = String(fileUrl || "");
  if (!s) return null;
  if (s.startsWith("path:")) return s.slice(5);
  const m = s.match(/\/object\/sign\/driver-documents\/([^?]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

// A fresh signed link that expires after `seconds` (default one hour).
// Returns "" for fingerprint-only documents, which have no file.
export async function freshFileUrl(supabase, fileUrl, seconds = 60 * 60) {
  const path = storagePathOf(fileUrl);
  if (!path) return "";
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, seconds);
  if (!error) return data.signedUrl;
  // Couldn't sign a new link: fall back to an older stored link if there is one.
  return String(fileUrl).startsWith("http") ? fileUrl : "";
}

export { BUCKET as DOCUMENT_BUCKET };
