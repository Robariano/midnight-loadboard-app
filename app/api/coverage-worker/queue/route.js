import { getServiceClient } from "../../../../lib/supabase";
import { isCoverageWorker } from "../../../../lib/midnight/coverageRequests";

export const dynamic = "force-dynamic";

// A request left "proving" this long was cut off (the worker was closed or
// crashed mid-proof). It goes back in the queue; the worker first checks
// Midnight, so one that did land is just marked proved, never proved twice.
const STUCK_MINUTES = 15;

// Nightlane's proving worker picks up carrier-approved requests here, plus
// any stuck mid-proof.
export async function GET(req) {
  if (!isCoverageWorker(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const stuckBefore = new Date(Date.now() - STUCK_MINUTES * 60 * 1000).toISOString();
  const { data, error } = await getServiceClient()
    .from("coverage_requests")
    .select("*") // includes kind and vin once supabase-migration-vehicle-requests.sql has run
    .or(`status.eq.approved,and(status.eq.proving,updated_at.lt.${stuckBefore})`)
    .order("approved_at", { ascending: true })
    .limit(10);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ requests: data });
}
