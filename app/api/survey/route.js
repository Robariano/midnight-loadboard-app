import { getServiceClient } from "../../../lib/supabase";
import { checkRateLimit } from "../../../lib/rate-limit";
import { normalizeSurvey } from "../../../lib/carrierSurvey";

// Public: saves one anonymous carrier survey answer.
export async function POST(req) {
  let body;
  try { body = await req.json(); } catch { return Response.json({ error: "Bad request" }, { status: 400 }); }
  const result = normalizeSurvey(body);
  if (result.spam) return Response.json({ ok: true }); // pretend it worked
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });

  try {
    const limit = await checkRateLimit(req, "carrier_survey", { maxPerWindow: 5, windowMinutes: 60 });
    if (!limit.allowed) return Response.json({ error: "Thanks, we already have your answers." }, { status: 429 });
  } catch (err) {
    console.error("[survey] rate limit check failed:", err.message);
  }

  const { error } = await getServiceClient().from("carrier_survey_responses").insert(result.row);
  if (error) {
    console.error("[survey] insert failed:", error.message);
    return Response.json({ error: "Couldn't save your answers. Please try again." }, { status: 500 });
  }
  return Response.json({ ok: true });
}
