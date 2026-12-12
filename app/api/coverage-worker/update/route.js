import { getServiceClient } from "../../../../lib/supabase";
import { isCoverageWorker } from "../../../../lib/midnight/coverageRequests";
import { queueCoverageReceipt } from "../../../../lib/coverageReceipt";
import { emailBrokerAnswer } from "../../../../lib/coverageNotify";

export const dynamic = "force-dynamic";

// proving -> proving: the worker picked a stuck request back up (see the queue
// route); it just refreshes updated_at so it isn't handed out again meanwhile.
const NEXT = { approved: ["proving", "failed"], proving: ["proving", "proved", "failed"] };

// The worker reports progress: proving -> proved, or failed with a reason.
export async function POST(req) {
  if (!isCoverageWorker(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const { id, status } = body || {};
  const from = Object.keys(NEXT).filter((k) => NEXT[k].includes(status));
  if (!id || !from.length) return Response.json({ error: "Bad update" }, { status: 400 });
  const now = new Date().toISOString();
  const { data, error } = await getServiceClient()
    .from("coverage_requests")
    .update({
      status,
      updated_at: now,
      error: status === "failed" ? String(body.error || "Unknown error").slice(0, 300) : null,
      ...(status === "proved" ? { proved_at: now } : {}),
    })
    .eq("id", id)
    .in("status", from)
    .select("*") // includes kind once supabase-migration-vehicle-requests.sql has run
    .maybeSingle();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  if (!data) return Response.json({ error: "Request not in a state that allows this." }, { status: 409 });
  // Proved on Midnight: also put a public yes/no receipt on Cardano (next batch).
  // Never blocks or fails the update; the daily cron catches any that miss.
  if (status === "proved") await queueCoverageReceipt(data).catch(() => null);
  // And tell the broker where to see the answer, if they left an email.
  if (status === "proved") await emailBrokerAnswer(data);
  return Response.json({ ok: true });
}
