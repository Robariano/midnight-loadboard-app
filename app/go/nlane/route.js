import { GC_DELEGATE_URL } from "../../../lib/nlaneDelegate";

// Short address for NLANE's QR code: forwards to the GameChanger delegate link.
export function GET() {
  return Response.redirect(GC_DELEGATE_URL, 302);
}
