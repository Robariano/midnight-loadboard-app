// Twilio SMS helper — sends the driver their private coverage confirmation
// link automatically when a carrier assigns them to a load.
//
// Uses Twilio's REST API directly via fetch (no SDK dependency needed).
// Requires TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER —
// see .env.local.example.

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const fromNumber = process.env.TWILIO_PHONE_NUMBER;

// driver_contact is free text (phone or email — see supabase-schema.sql).
// Only attempt SMS when it actually looks like a phone number; email
// contacts are left as a TODO (would need an email service like Resend).
export function looksLikePhoneNumber(contact) {
  if (!contact || contact.includes("@")) return false;
  const digits = contact.replace(/\D/g, "");
  return digits.length >= 7;
}

// Best-effort normalizer for US numbers. Assumes +1 if no country code is present.
export function normalizeToE164(rawContact) {
  const trimmed = rawContact.trim();
  if (trimmed.startsWith("+")) return trimmed;
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return `+${digits}`;
}

async function sendSMS(toPhone, body) {
  if (!accountSid || !authToken || !fromNumber) {
    throw new Error(
      "Twilio is not configured — set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER."
    );
  }

  const resp = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${accountSid}:${authToken}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        To: toPhone,
        From: fromNumber,
        Body: body,
      }),
    }
  );

  const data = await resp.json();

  if (!resp.ok) {
    throw new Error(data.message || `Twilio request failed with status ${resp.status}`);
  }

  return { sid: data.sid, status: data.status };
}

export async function sendCoverageConfirmationSMS(driverPhone, driverName, confirmUrl) {
  const body =
    `Hi${driverName ? ` ${driverName}` : ""}, you've been assigned a load on Nightlane. ` +
    `Confirm your coverage here: ${confirmUrl} Reply STOP to opt out.`;
  return sendSMS(driverPhone, body);
}

// Warns a carrier their on-file insurance is about to expire (or already
// has), so their verified status doesn't silently lapse.
export async function sendInsuranceExpirationSMS(carrierPhone, companyName, expirationDate) {
  const body =
    `Nightlane: ${companyName}'s insurance on file expires ${expirationDate}. ` +
    `Upload updated proof of insurance to keep your verified status active.`;
  return sendSMS(carrierPhone, body);
}

// Alerts Rob the moment someone submits the "Need a Dispatcher?" form, so a
// serious lead doesn't sit unseen in the admin dashboard. Best-effort: the
// caller (app/api/dispatch-leads/route.js) wraps this in try/catch so a
// Twilio hiccup never breaks the lead's own form submission.
const dispatchAlertPhone = process.env.DISPATCH_LEAD_ALERT_PHONE || "+19709039226";

export async function sendDispatchLeadAlertSMS(lead) {
  const authorityNote = lead.hasOwnAuthority
    ? `has own authority (MC ${lead.mcNumber || "-"} / DOT ${lead.dotNumber || "-"}) - can sign directly`
    : `NO own authority - runs under ${lead.leasedUnderCompany || "unknown carrier"}`;
  const contact = lead.contactPhone || lead.contactEmail || "no contact given";
  const body =
    `New dispatch lead: ${lead.companyName} - ${authorityNote}. ` +
    `Contact: ${contact}. Check nightlaneloads.com/admin/dispatch-leads.`;
  return sendSMS(dispatchAlertPhone, body);
}

// Alerts Rob when a broker requests Nightwatch early access, same
// best-effort pattern as sendDispatchLeadAlertSMS above.
const nightwatchAlertPhone = process.env.DISPATCH_LEAD_ALERT_PHONE || "+19709039226";

export async function sendNightwatchLeadAlertSMS(lead) {
  const contact = lead.contactPhone || lead.contactEmail || "no contact given";
  const body =
    `Nightwatch early access request: ${lead.companyName}. ` +
    `Contact: ${contact}. Check nightlaneloads.com/admin/nightwatch-leads.`;
  return sendSMS(nightwatchAlertPhone, body);
}

// Authority Watch (app/api/authority-watch, app/api/cron/authority-watch).
function watchLabel(dotNumber, legalName) {
  return `DOT ${dotNumber}${legalName ? ` (${legalName})` : ""}`;
}

export async function sendAuthorityWatchWelcomeSMS(phone, dotNumber, legalName) {
  const body =
    `Nightlane Authority Watch is on for ${watchLabel(dotNumber, legalName)}. ` +
    `We check FMCSA's public record every morning and text you if your authority, ` +
    `out-of-service status or insurance changes. Reply STOP to opt out.`;
  return sendSMS(phone, body);
}

export async function sendAuthorityWatchAlertSMS(phone, dotNumber, legalName, problems) {
  const body =
    `Nightlane Authority Watch: FMCSA's public record for ${watchLabel(dotNumber, legalName)} changed: ` +
    `${problems.join("; ")}. Don't log in to Motus to fix it. Call FMCSA registration at ` +
    `800-832-5660 to open a ticket. Details: nightlaneloads.com/authority-watch Reply STOP to opt out.`;
  return sendSMS(phone, body);
}

export async function sendAuthorityWatchRecoveredSMS(phone, dotNumber, legalName, recovered) {
  const body =
    `Nightlane Authority Watch: good news for ${watchLabel(dotNumber, legalName)}: ` +
    `${recovered.join("; ")}. Reply STOP to opt out.`;
  return sendSMS(phone, body);
}

// A broker asked for a private coverage proof: text the carrier the
// approve/decline link right away, so the dispatcher doesn't have to
// copy it from the admin page. Only yes/no is ever shared with the broker.
export async function sendCoverageRequestSMS(carrierPhone, req, approveUrl) {
  const money = (n) => `$${Number(n || 0).toLocaleString("en-US")}`;
  const mins = [
    Number(req.min_liability) > 0 ? `liability ${money(req.min_liability)}+` : null,
    Number(req.min_cargo) > 0 ? `cargo ${money(req.min_cargo)}+` : null,
  ].filter(Boolean).join(", ");
  const what =
    req.kind === "vehicle" ? `that the vehicle with VIN ending ${String(req.vin).slice(-6)} is on your policy` :
    req.kind === "driver" ? `that ${req.driver_name} is on your policy` :
    `of your insurance${mins ? ` (${mins})` : ""}`;
  const body =
    `Nightlane: a broker asked for proof ${what} through ${req.covered_through}, request "${req.request_text}". ` +
    `Approve or decline: ${approveUrl} They only see yes or no, never your policy. Reply STOP to opt out.`;
  return sendSMS(normalizeToE164(carrierPhone), body);
}
