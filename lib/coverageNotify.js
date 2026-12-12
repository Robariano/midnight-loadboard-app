import { sendCoverageRequestSMS, looksLikePhoneNumber } from "./twilio";

const SITE = process.env.APP_BASE_URL || "https://www.nightlaneloads.com";

// Text the carrier the approve/decline link for a new coverage request.
// Best effort: returns true if a text went out, false otherwise (no carrier
// on file for that DOT, no phone, or Twilio failed). The request still shows
// on the admin Coverage Requests page either way.
export async function textCarrierApproveLink(supabase, req, approveToken) {
  try {
    const { data: carrier } = await supabase
      .from("carriers")
      .select("contact_phone")
      .eq("dot_number", req.dot_number)
      .neq("verified_status", "revoked")
      .not("contact_phone", "is", null)
      .limit(1)
      .maybeSingle();
    if (!carrier || !looksLikePhoneNumber(carrier.contact_phone)) return false;
    await sendCoverageRequestSMS(carrier.contact_phone, req, `${SITE}/coverage-approve/${approveToken}`);
    return true;
  } catch (err) {
    console.error("Coverage request text failed:", err.message);
    return false;
  }
}
