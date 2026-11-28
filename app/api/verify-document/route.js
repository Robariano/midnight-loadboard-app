import { checkRateLimit } from "../../../lib/rate-limit";
import { documentStatus } from "../../../lib/documentFingerprint";

export const dynamic = "force-dynamic";

// Public: is this fingerprint on Cardano? The browser computes the SHA-256 of
// the file itself; only the fingerprint is sent here, never the file.
export async function GET(req) {
  const sha256 = String(new URL(req.url).searchParams.get("sha256") || "").toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(sha256)) return Response.json({ error: "A 64-character SHA-256 fingerprint is required." }, { status: 400 });
  const limit = await checkRateLimit(req, "verify_document", { maxPerWindow: 30, windowMinutes: 60 });
  if (!limit.allowed) return Response.json({ error: `Too many checks. Try again in ${limit.retryAfterMinutes} minutes.` }, { status: 429 });
  // A visit also sends out any batch that has waited long enough.
  await import("../../../lib/cardanoBatch").then((m) => m.flushIfDue()).catch(() => null);
  const status = await documentStatus(sha256, { confirm: true }).catch(() => ({ status: "unknown" }));
  return Response.json({ sha256, ...status });
}
