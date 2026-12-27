import { isAdminRequest } from "../../../../lib/admin-auth";
import { fetchNewCarriers, cleanStates } from "../../../../lib/newCarriers";

// Admin-only: brand-new small carriers from FMCSA's census, for Rob to call.
// Nothing is saved and nothing is sent to the carriers.
export const dynamic = "force-dynamic";

export async function GET(req) {
  if (!isAdminRequest(req)) {
    return Response.json({ error: "Please log in to admin first." }, { status: 401 });
  }
  const q = new URL(req.url).searchParams;
  const states = cleanStates(q.get("states"));
  const days = Math.min(Math.max(Number.parseInt(q.get("days"), 10) || 60, 7), 180);
  const maxTrucks = Math.min(Math.max(Number.parseInt(q.get("maxTrucks"), 10) || 3, 1), 20);
  try {
    const carriers = await fetchNewCarriers({ states, days, maxTrucks });
    return Response.json({ states, days, maxTrucks, carriers });
  } catch (e) {
    // Admin-only page, so show FMCSA's actual answer (e.g. "HTTP 429") to tell
    // "busy / needs a token" apart from "down".
    const detail = String(e?.message || e).slice(0, 120);
    return Response.json(
      { error: `FMCSA's data site didn't answer (${detail}). It gets busy; try again in a few minutes.` },
      { status: 502 },
    );
  }
}
