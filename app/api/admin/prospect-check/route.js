import { isAdminRequest } from "../../../../lib/admin-auth";
import { lookupCarrierByDot, dotForMc, docketNumbersForDot } from "../../../../lib/fmcsa";

// Admin-only quick lookup for prospecting: type any DOT or MC number (a truck
// seen at a dock, a name on the call list) and get the FMCSA facts that
// matter before calling. Nothing is saved; no signup for the carrier.
export async function POST(req) {
  if (!isAdminRequest(req)) {
    return Response.json({ error: "Please log in to admin first." }, { status: 401 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }

  const kind = body?.kind === "mc" ? "mc" : "dot";
  const number = String(body?.number || "").replace(/\D/g, "");
  if (!number || number.length > 9) {
    return Response.json({ error: `Enter a ${kind.toUpperCase()} number (digits only).` }, { status: 400 });
  }

  try {
    const dot = kind === "mc" ? await dotForMc(number) : number;
    if (!dot) {
      return Response.json({ error: `No carrier found for MC ${number}.` }, { status: 404 });
    }
    const [snapshot, dockets] = await Promise.all([
      lookupCarrierByDot(dot),
      docketNumbersForDot(dot).catch(() => []),
    ]);
    if (!snapshot) {
      return Response.json({ error: `No FMCSA record found for DOT ${dot}.` }, { status: 404 });
    }
    return Response.json({ snapshot, dockets });
  } catch (err) {
    return Response.json({ error: "FMCSA didn't answer. Try again in a minute, or use SAFER." }, { status: 502 });
  }
}
