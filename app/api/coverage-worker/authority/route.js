import { lookupCarrierByDot } from "../../../../lib/fmcsa";
import { recordCheckIfNeeded } from "../../../../lib/cardanoRecord";
import { fingerprintSnapshot } from "../../../../lib/carrierFingerprint";
import { watchStatus } from "../../../../lib/authorityWatch";
import { isCoverageWorker } from "../../../../lib/midnight/coverageRequests";
import { checkPendingCancellations, cancellationText } from "../../../../lib/insuranceCancel";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// Fresh FMCSA check for Nightlane's proving worker. The worker copies the
// result into the coverage contract on Midnight (setAuthority / clearAuthority)
// before it makes an insurance proof, so a proof means authorized AND insured.
// The same check is written publicly on Cardano (label 8420) as usual.
export async function GET(req) {
  if (!isCoverageWorker(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const dot = String(new URL(req.url).searchParams.get("dot") || "").replace(/\D/g, "");
  if (!dot) return Response.json({ error: "dot is required" }, { status: 400 });

  let snapshot = null;
  try {
    snapshot = await lookupCarrierByDot(dot);
  } catch (e) {
    return Response.json({ error: `FMCSA lookup failed: ${e?.message || e}` }, { status: 502 });
  }
  if (!snapshot) return Response.json({ dot, found: false, active: false, reasons: ["FMCSA has no record for this DOT"] });

  const s = watchStatus(snapshot);
  const reasons = [
    !s.allowToOperate && "FMCSA does not show the carrier allowed to operate",
    s.outOfService && "FMCSA shows an out-of-service order",
    s.propertyAuthority === false && "FMCSA does not show active for-hire (property) authority",
  ].filter(Boolean);

  // An insurer that has filed a cancellation (not yet in effect, nothing
  // replacing it) means no new insurance proofs: the worker clears authority
  // on Midnight and refuses. If FMCSA's insurance data doesn't answer, the
  // other checks still decide, and the answer says the insurance check was
  // skipped.
  let pendingCancellations = null;
  try {
    pendingCancellations = await checkPendingCancellations(dot, { timeoutMs: 8000 });
    for (const c of pendingCancellations) reasons.push(cancellationText(c));
  } catch (e) {
    console.error(`[coverage-worker/authority] DOT ${dot}: insurance cancellation check skipped:`, e?.message || e);
  }

  const fp = fingerprintSnapshot(snapshot);
  // Written right away (not batched): the proof links to this record, so a
  // broker clicking through should find it. Costs one small network fee.
  const cardano = await recordCheckIfNeeded(snapshot, { env: { ...process.env, CARDANO_BATCH: "0" }, timeoutMs: 20000 }).catch(() => null);
  return Response.json({
    dot,
    found: true,
    active: reasons.length === 0,
    reasons,
    checkedAt: Math.floor(Date.now() / 1000),
    checkedOn: fp.record.checkedOn,
    sha256: fp.hash,
    cardano,
    pendingCancellations,
    insuranceCheck: pendingCancellations === null ? "skipped" : "done",
  });
}
