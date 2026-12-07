// Public Cardano receipts for answered Midnight coverage requests.
//
// When Nightlane's worker proves a broker's request on Midnight (insurance,
// van or driver), a small receipt also goes on Cardano (metadata label 8420,
// kind "coverage-receipt") in the next batch. The receipt says only: this
// request was answered YES on this date, proven on Midnight. It holds the same
// request id the Midnight contract already shows publicly (the SHA-256 of the
// request text), never the request text, DOT, limits, policy or names.
//
// Today Nightlane writes the receipt itself, so it is signed by Nightlane's
// wallet. Later a cross-chain messenger (VIA Labs) could carry the same yes/no
// from the Midnight contract to Cardano without Nightlane in the middle; the
// receipt layout stays the same.
import { getServiceClient } from "./supabase";
import { cardanoConfig, explorerUrl } from "./cardanoRecord";

const TABLE = "cardano_record_queue";
// Queue rows for receipts use this in the dot column (it's required).
export const RECEIPT_DOT = "receipt";
const PROOF_TYPE = { coverage: "insurance", vehicle: "vehicle", driver: "driver" };

export function receiptEntry({ requestKey, kind = "coverage", on = new Date().toISOString().slice(0, 10) }) {
  return {
    app: "nightlane",
    kind: "coverage-receipt",
    v: 1,
    on,
    req: requestKey,
    ans: 1,
    proof: PROOF_TYPE[kind] || "insurance",
    chain: "midnight",
  };
}

// Queue one receipt for a proved request row ({ request_key, kind, proved_at }).
// Never throws; returns null if Cardano records are off or the row is unusable.
export async function queueCoverageReceipt(row, { env = process.env, flush = true } = {}) {
  try {
    const config = cardanoConfig(env);
    const key = String(row?.request_key || "");
    if (!config.enabled || !/^[0-9a-f]{64}$/.test(key)) return null;
    const on = String(row.proved_at || new Date().toISOString()).slice(0, 10);
    const entry = receiptEntry({ requestKey: key, kind: row.kind || "coverage", on });
    const supabase = getServiceClient();
    const { error } = await supabase.from(TABLE).insert({ dot: RECEIPT_DOT, checked_on: on, sha256: key, entry });
    // 23505 = already queued or written (same request, same day); that's fine.
    if (error && error.code !== "23505") return null;
    if (flush) {
      const { flushIfDue } = await import("./cardanoBatch");
      await flushIfDue({ env }).catch(() => null);
    }
    return { queued: true };
  } catch {
    return null;
  }
}

// The receipt for a request, if any: { pending: true } while it waits for the
// next batch, or { txHash, url } once it's on Cardano.
export async function findCoverageReceipt(requestKey, { env = process.env } = {}) {
  try {
    const { data } = await getServiceClient().from(TABLE).select("status, tx_hash, checked_on")
      .eq("dot", RECEIPT_DOT).eq("sha256", requestKey).order("checked_on", { ascending: true }).limit(1).maybeSingle();
    if (!data) return null;
    if (data.status === "sent" && data.tx_hash) return { on: data.checked_on, txHash: data.tx_hash, url: explorerUrl(cardanoConfig(env).network, data.tx_hash) };
    return { on: data.checked_on, pending: true };
  } catch {
    return null;
  }
}

// Daily catch-up: queue receipts for proved requests that don't have one yet
// (requests proved before receipts existed, or a queue insert that failed).
export async function backfillCoverageReceipts({ env = process.env, limit = 200 } = {}) {
  const supabase = getServiceClient();
  const { data: rows, error } = await supabase.from("coverage_requests").select("*")
    .eq("status", "proved").order("proved_at", { ascending: true }).limit(limit);
  if (error || !rows?.length) return { queued: 0 };
  const { data: have } = await supabase.from(TABLE).select("sha256").eq("dot", RECEIPT_DOT)
    .in("sha256", rows.map((r) => r.request_key).filter(Boolean));
  const done = new Set((have || []).map((h) => h.sha256));
  let queued = 0;
  for (const r of rows) {
    if (!r.request_key || done.has(r.request_key)) continue;
    if (await queueCoverageReceipt(r, { env, flush: false })) queued += 1;
  }
  return { queued };
}
