import { lookupCarrierByDot, lookupCarrierByMc, searchCarriersByName } from "../../../lib/fmcsa";
import { checkRateLimit } from "../../../lib/rate-limit";
import { recordCheckIfNeeded } from "../../../lib/cardanoRecord";
import { isAdminRequest } from "../../../lib/admin-auth";
import { getServiceClient } from "../../../lib/supabase";
import { isRealCompany, logCheck } from "../../../lib/checkLog";

export const runtime = "nodejs";

// For the Check Log: Rob's own checks (logged in to admin) vs everyone else's.
const sourceOf = (req) => {
  try { return isAdminRequest(req) ? "admin" : "website"; } catch { return "website"; }
};

// Public broker/carrier lookup - anyone can check whether a DOT or MC
// number belongs to a real, active entity on file with FMCSA. Reuses the
// same lookup functions already used for the admin carrier review screen -
// FMCSA's registration database covers carriers, brokers, and freight
// forwarders under the same system, so this works for broker numbers too.
export async function POST(req) {
  const rateLimit = await checkRateLimit(req, "check_broker", { maxPerWindow: 15, windowMinutes: 60 });
  if (!rateLimit.allowed) {
    return Response.json(
      { error: `Too many checks from this network. Try again in ${rateLimit.retryAfterMinutes} minute${rateLimit.retryAfterMinutes === 1 ? "" : "s"}.` },
      { status: 429 }
    );
  }

  const body = await req.json();
  const dotNumber = String(body.dot_number || "").trim();
  const mcNumber = String(body.mc_number || "").trim();
  const name = String(body.name || "").trim();

  if (!dotNumber && !mcNumber && name) {
    if (name.length < 3) {
      return Response.json({ error: "Enter at least 3 letters of the company name." }, { status: 400 });
    }
    try {
      const matches = await searchCarriersByName(name);
      if (matches.length === 0) {
        return Response.json(
          { error: `No FMCSA companies found matching "${name}". Try fewer words (for example, just the first word of the name).` },
          { status: 404 }
        );
      }
      return Response.json({ matches });
    } catch (err) {
      return Response.json({ error: "Couldn't reach FMCSA right now. Try again in a moment." }, { status: 502 });
    }
  }

  if (!dotNumber && !mcNumber) {
    return Response.json({ error: "Enter a DOT number, MC number, or company name to check." }, { status: 400 });
  }

  try {
    const snapshot = dotNumber
      ? await lookupCarrierByDot(dotNumber)
      : await lookupCarrierByMc(mcNumber);

    await logCheck(getServiceClient(), { source: sourceOf(req), dot: dotNumber, mc: mcNumber, snapshot });

    if (!isRealCompany(snapshot)) {
      return Response.json(
        { error: `No FMCSA record found for ${dotNumber ? "DOT " + dotNumber : "MC " + mcNumber}. Double-check the number.` },
        { status: 404 }
      );
    }
    // Tamper-proof record of this check on Cardano (once per DOT per day).
    const chain = snapshot.dotNumber ? await recordCheckIfNeeded(snapshot) : null;
    return Response.json({ snapshot, chain });
  } catch (err) {
    return Response.json({ error: "Couldn't reach FMCSA right now. Try again in a moment." }, { status: 502 });
  }
}
