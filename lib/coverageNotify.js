import { sendCoverageRequestSMS, looksLikePhoneNumber } from "./twilio";
import { sendCoverageAnswerEmail } from "./email";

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

// Email the broker where to see the answer once a request is proven. Only if
// the request's contact holds an email address (it may also hold a name or a
// phone number; phones are not texted). Best effort: returns true if sent.
export async function emailBrokerAnswer(req) {
  try {
    const m = String(req?.broker_contact || "").match(/[^\s@,;<>()"']+@[^\s@,;<>()"']+\.[A-Za-z]{2,}/);
    if (!m || !req?.request_text) return false;
    const url = `${SITE}/coverage-check?q=${encodeURIComponent(req.request_text)}`;
    await sendCoverageAnswerEmail(m[0], req.request_text, url);
    return true;
  } catch (err) {
    console.error("Broker answer email failed:", err.message);
    return false;
  }
}
