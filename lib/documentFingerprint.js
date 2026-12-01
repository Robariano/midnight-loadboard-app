// Document fingerprints on Cardano.
//
// When a carrier saves a document in My Documents, Nightlane takes its SHA-256
// fingerprint and writes it on Cardano (metadata label 8420, kind "document")
// in the next batch. Only the fingerprint and the date go on-chain: no file,
// no name, no DOT, nothing that says whose it is or what it is. Anyone holding
// the same file can later recompute the fingerprint and see that this exact
// file existed on that date and hasn't been changed since.
import { createHash } from "crypto";
import { getServiceClient } from "./supabase";
import { cardanoConfig, explorerUrl, blockfrost, METADATA_LABEL } from "./cardanoRecord";
import { dandelionTxMetadata } from "./dandelion";

const TABLE = "cardano_record_queue";
// Queue rows for documents use this in the dot column (it's required).
export const DOCUMENT_DOT = "doc";

export function fingerprintBytes(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

export function documentEntry(sha256, on = new Date().toISOString().slice(0, 10)) {
  return { app: "nightlane", kind: "document", on, sha256 };
}

// Put a document's fingerprint in the Cardano batch queue. Never throws.
export async function queueDocumentFingerprint(sha256, { env = process.env } = {}) {
  try {
    const config = cardanoConfig(env);
    if (!config.enabled || !/^[0-9a-f]{64}$/.test(sha256)) return null;
    const entry = documentEntry(sha256);
    const supabase = getServiceClient();
    const { error } = await supabase.from(TABLE).insert({ dot: DOCUMENT_DOT, checked_on: entry.on, sha256, entry });
    if (error && error.code !== "23505") return null;
    const { flushIfDue } = await import("./cardanoBatch");
    await flushIfDue({ env }).catch(() => null);
    return { queued: true };
  } catch {
    return null;
  }
}

// Where a fingerprint stands: { status: "recorded", on, txHash, url, confirmed }
// | { status: "waiting", on } | { status: "unknown" }. "confirmed" means the
// transaction's metadata on Cardano was read back and holds this fingerprint.
export async function documentStatus(sha256, { env = process.env, confirm = false } = {}) {
  if (!/^[0-9a-f]{64}$/.test(String(sha256 || ""))) return { status: "unknown" };
  const supabase = getServiceClient();
  const { data } = await supabase.from(TABLE).select("checked_on, status, tx_hash")
    .eq("dot", DOCUMENT_DOT).eq("sha256", sha256).order("checked_on", { ascending: true }).limit(1).maybeSingle();
  if (!data) return { status: "unknown" };
  const config = cardanoConfig(env);
  if (data.status !== "sent" || !data.tx_hash) return { status: "waiting", on: data.checked_on };
  const out = { status: "recorded", on: data.checked_on, txHash: data.tx_hash, url: explorerUrl(config.network, data.tx_hash) };
  if (confirm && config.enabled) {
    try {
      // Dandelion first, then the Blockfrost-style backup.
      let md = null;
      if (config.dandelion) md = await dandelionTxMetadata({ network: config.network, txHash: data.tx_hash, env }).catch(() => null);
      if (!md && config.rest.length) {
        const rows = await blockfrost(config, `/txs/${data.tx_hash}/metadata`);
        md = (rows || []).find((r) => String(r.label) === String(METADATA_LABEL))?.json_metadata;
      }
      const entries = md?.kind === "carrier-check-batch" ? md.records || [] : [md];
      out.confirmed = entries.some((e) => e && e.kind === "document" && e.sha256 === sha256);
    } catch {
      out.confirmed = null;
    }
  }
  return out;
}
