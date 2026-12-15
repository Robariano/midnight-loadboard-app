// Email fallback helper - sends the driver their private coverage
// confirmation link when driver_contact is an email address instead of a
// phone number (SMS is handled separately in lib/twilio.js).
//
// Uses Resend's REST API directly via fetch (no SDK dependency needed),
// matching the pattern used in lib/twilio.js. Requires RESEND_API_KEY and
// RESEND_FROM_EMAIL - see .env.local.example.

const resendApiKey = process.env.RESEND_API_KEY;
const fromEmail = process.env.RESEND_FROM_EMAIL;
const baseUrl = process.env.APP_BASE_URL || "https://www.nightlaneloads.com";

export function looksLikeEmail(contact) {
        if (!contact) return false;
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.trim());
}

async function sendEmail(to, subject, text, html) {
        if (!resendApiKey || !fromEmail) {
                  throw new Error(
                              "Resend is not configured - set RESEND_API_KEY and RESEND_FROM_EMAIL."
                            );
        }

  const resp = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                        Authorization: `Bearer ${resendApiKey}`,
                        "Content-Type": "application/json",
            },
            body: JSON.stringify({ from: fromEmail, to, subject, text, html }),
  });

  const data = await resp.json();

  if (!resp.ok) {
            throw new Error(data.message || `Resend request failed with status ${resp.status}`);
  }

  return { id: data.id };
}

export async function sendCoverageConfirmationEmail(driverEmail, driverName, confirmUrl) {
        const greeting = driverName ? `Hi ${driverName},` : "Hi,";
        const subject = "Confirm your coverage - Nightlane";
        const text =
                  `${greeting}\n\n` +
                  `You've been assigned a load on Nightlane. Please confirm your ` +
                  `insurance coverage for this trip using the private link below:\n\n` +
                  `${confirmUrl}\n\n` +
                  `This link is private to you and cannot be seen or changed by the carrier.`;

  const html =
            `<p>${greeting}</p>` +
            `<p>You've been assigned a load on Nightlane. Please confirm your ` +
            `insurance coverage for this trip using the private link below:</p>` +
            `<p><a href="${confirmUrl}">${confirmUrl}</a></p>` +
            `<p style="color:#888;font-size:13px;">This link is private to you and cannot be seen or changed by the carrier.</p>`;

  return sendEmail(driverEmail, subject, text, html);
}

export async function sendInsuranceExpirationEmail(carrierEmail, companyName, expirationDate, carrierId) {
        const reverifyUrl = `${baseUrl}/reverify/${carrierId}`;
        const subject = "Your insurance on file is expiring - Nightlane";
        const text =
                  `Hi,\n\n${companyName}'s insurance on file with Nightlane expires ${expirationDate}. ` +
                  `Submit an updated certificate here to keep your verified status active:\n\n${reverifyUrl}\n\n` +
                  `Log in to your account to submit it. If it lapses, your verification will be ` +
                  `paused until it's updated.`;
        const html =
                  `<p>Hi,</p>` +
                  `<p><strong>${companyName}</strong>'s insurance on file with Nightlane expires ` +
                  `<strong>${expirationDate}</strong>. Submit an updated certificate here to keep your verified ` +
                  `status active:</p>` +
                  `<p><a href="${reverifyUrl}">${reverifyUrl}</a></p>` +
                  `<p style="color:#888;font-size:13px;">Log in to your account to submit it. If it ` +
                  `lapses, your verification will be paused until it's updated.</p>`;

  return sendEmail(carrierEmail, subject, text, html);
}

export async function sendReverificationRequiredEmail(carrierEmail, companyName, carrierId) {
        const reverifyUrl = `${baseUrl}/reverify/${carrierId}`;
        const subject = "Your verification has been paused - Nightlane";
        const text =
                  `Hi,\n\n${companyName}'s insurance on file with Nightlane has expired, so your verified ` +
                  `status has been paused - you won't be able to claim new loads until it's renewed.\n\n` +
                  `Submit an updated certificate here to restore your verification:\n\n${reverifyUrl}\n\n` +
                  `Log in to your account to submit it. We review updates within 24-48 hours.`;
        const html =
                  `<p>Hi,</p>` +
                  `<p><strong>${companyName}</strong>'s insurance on file with Nightlane has expired, so ` +
                  `your verified status has been paused - you won't be able to claim new loads until it's renewed.</p>` +
                  `<p>Submit an updated certificate here to restore your verification:</p>` +
                  `<p><a href="${reverifyUrl}">${reverifyUrl}</a></p>` +
                  `<p style="color:#888;font-size:13px;">Log in to your account to submit it. We ` +
                  `review updates within 24-48 hours.</p>`;

  return sendEmail(carrierEmail, subject, text, html);
}

export async function sendPasswordResetEmail(carrierEmail, companyName, resetUrl) {
        const subject = "Reset your password - Nightlane";
        const text =
                  `Hi,\n\n` +
                  `We received a request to reset the password for ${companyName}'s Nightlane account. ` +
                  `Use the link below to set a new password - it expires in 1 hour:\n\n${resetUrl}\n\n` +
                  `If you didn't request this, you can safely ignore this email.`;
        const html =
                  `<p>Hi,</p>` +
                  `<p>We received a request to reset the password for <strong>${companyName}</strong>'s Midnight ` +
                  `Loadboard account. Use the link below to set a new password - it expires in 1 hour:</p>` +
                  `<p><a href="${resetUrl}">${resetUrl}</a></p>` +
                  `<p style="color:#888;font-size:13px;">If you didn't request this, you can safely ignore this email.</p>`;

  return sendEmail(carrierEmail, subject, text, html);
}

export async function sendLoadPostedEmail(shipperEmail, pickupCity, deliveryCity, manageUrl) {
        const subject = "Your load is posted - Nightlane";
        const text =
                  `Hi,\n\n` +
                  `Your load from ${pickupCity} to ${deliveryCity} is live on Nightlane. ` +
                  `Verified carriers can now see and claim it.\n\n` +
                  `Use this private link any time to check its status, update the rate/notes, or cancel it:\n\n${manageUrl}\n\n` +
                  `Keep this link - it's the only way to manage this load since posting doesn't require an account.`;
        const html =
                  `<p>Hi,</p>` +
                  `<p>Your load from <strong>${pickupCity}</strong> to <strong>${deliveryCity}</strong> is live on ` +
                  `Nightlane. Verified carriers can now see and claim it.</p>` +
                  `<p>Use this private link any time to check its status, update the rate/notes, or cancel it:</p>` +
                  `<p><a href="${manageUrl}">${manageUrl}</a></p>` +
                  `<p style="color:#888;font-size:13px;">Keep this link - it's the only way to manage this load since ` +
                  `posting doesn't require an account.</p>`;

  return sendEmail(shipperEmail, subject, text, html);
}

export async function sendCoverageFlagNoticeEmail(carrierEmail, companyName) {
        const subject = "A coverage check on your account was flagged - Nightlane";
        const text =
                  `Hi,\n\n` +
                  `A driver recently confirmed they were NOT covered under your active insurance policy ` +
                  `for a load assigned through ${companyName}'s Nightlane account. This has been ` +
                  `logged as an open flag on your account.\n\n` +
                  `This is a notice, not a revocation - your verified status hasn't changed. Repeated flags ` +
                  `can lead to your verification being revoked, so if this was a mistake or has already been ` +
                  `corrected, reply to this email or contact disputes@nightlaneloads.com to explain.`;
        const html =
                  `<p>Hi,</p>` +
                  `<p>A driver recently confirmed they were <strong>NOT</strong> covered under your active insurance ` +
                  `policy for a load assigned through <strong>${companyName}</strong>'s Nightlane account. ` +
                  `This has been logged as an open flag on your account.</p>` +
                  `<p><strong>This is a notice, not a revocation</strong> - your verified status hasn't changed. ` +
                  `Repeated flags can lead to your verification being revoked, so if this was a mistake or has ` +
                  `already been corrected, reply to this email or contact ` +
                  `<a href="mailto:disputes@nightlaneloads.com">disputes@nightlaneloads.com</a> to explain.</p>`;

  return sendEmail(carrierEmail, subject, text, html);
}

export async function sendDocumentEmail(recipientEmail, companyName, documentType, fileUrl, note) {
        const subject = `${documentType} from ${companyName} - Nightlane`;
        const text =
                  `Hi,\n\n${companyName} sent you a document via Nightlane:\n\n` +
                  `${documentType}\n${fileUrl}\n\n` +
                  (note ? `Note from ${companyName}: ${note}\n\n` : "") +
                  `This link is private and specific to this document. It works for 7 days.`;
        const html =
                  `<p>Hi,</p>` +
                  `<p><strong>${companyName}</strong> sent you a document via Nightlane:</p>` +
                  `<p><strong>${documentType}</strong><br><a href="${fileUrl}">${fileUrl}</a></p>` +
                  (note ? `<p>Note from ${companyName}: ${note}</p>` : "") +
                  `<p style="color:#888;font-size:13px;">This link is private and specific to this document. It works for 7 days.</p>`;

  return sendEmail(recipientEmail, subject, text, html);
}

export async function sendCarrierRevokedEmail(carrierEmail, companyName) {
        const subject = "Your verified status has been revoked - Nightlane";
        const text =
                  `Hi,\n\n` +
                  `${companyName}'s verified status on Nightlane has been revoked, and your company ` +
                  `now appears on our public Revoked Credentials page.\n\n` +
                  `If you believe this is a mistake, or you've corrected the underlying issue, contact ` +
                  `disputes@nightlaneloads.com. You can reapply for verification at any time once the ` +
                  `issue is resolved.`;
        const html =
                  `<p>Hi,</p>` +
                  `<p><strong>${companyName}</strong>'s verified status on Nightlane has been revoked, ` +
                  `and your company now appears on our public ` +
                  `<a href="https://www.nightlaneloads.com/revoked-carriers">Revoked Credentials</a> page.</p>` +
                  `<p>If you believe this is a mistake, or you've corrected the underlying issue, contact ` +
                  `<a href="mailto:disputes@nightlaneloads.com">disputes@nightlaneloads.com</a>. ` +
                  `You can reapply for verification at any time once the issue is resolved.</p>`;

  return sendEmail(carrierEmail, subject, text, html);
}

// Keeps the shipper in the loop as their load moves through tracking,
// without them having to remember to check their private link. Fires
// best-effort from the carrier's "mark picked up / in transit / delivered"
// actions - same pattern as the other load emails in this file.
const STATUS_COPY = {
        picked_up: {
                  subject: "Your load has been picked up",
                  headline: "has been picked up",
                  detail: "The assigned carrier has picked up the freight and tracking is underway.",
        },
        in_transit: {
                  subject: "Your load is in transit",
                  headline: "is in transit",
                  detail: "The assigned carrier has marked this load as moving toward delivery.",
        },
        delivered: {
                  subject: "Your load has been delivered",
                  headline: "has been delivered",
                  detail: "The assigned carrier has marked this load as delivered. You can leave them a rating from your private link below.",
        },
};

export async function sendLoadStatusUpdateEmail(shipperEmail, pickupCity, deliveryCity, status, manageUrl) {
        const copy = STATUS_COPY[status];
        if (!copy) return; // unknown status - nothing sensible to say, just skip

  const subject = `${copy.subject} - Nightlane`;
        const text =
                  `Hi,\n\n` +
                  `Your load from ${pickupCity} to ${deliveryCity} ${copy.headline}. ${copy.detail}\n\n` +
                  `Check its full status any time using your private link:\n\n${manageUrl}`;
        const html =
                  `<p>Hi,</p>` +
                  `<p>Your load from <strong>${pickupCity}</strong> to <strong>${deliveryCity}</strong> ${copy.headline}. ` +
                  `${copy.detail}</p>` +
                  `<p>Check its full status any time using your private link:</p>` +
                  `<p><a href="${manageUrl}">${manageUrl}</a></p>`;

  return sendEmail(shipperEmail, subject, text, html);
}

export async function sendLoadOnHoldEmail(shipperEmail, pickupCity, deliveryCity, manageUrl) {
        const subject = "Your load needs attention - Nightlane";
        const text =
                  `Hi,\n\n` +
                  `Your load from ${pickupCity} to ${deliveryCity} has been put on hold. The driver assigned ` +
                  `to it was not able to confirm they're covered under the carrier's active insurance policy ` +
                  `for this trip, so we've paused it rather than let it proceed.\n\n` +
                  `The load is no longer visible to other carriers while it's on hold. You can reopen it to ` +
                  `the board (so another verified carrier can claim it) using your private management link:\n\n` +
                  `${manageUrl}\n\n` +
                  `If you have questions about what happened, contact support@nightlaneloads.com.`;
        const html =
                  `<p>Hi,</p>` +
                  `<p>Your load from <strong>${pickupCity}</strong> to <strong>${deliveryCity}</strong> has been ` +
                  `put on hold. The driver assigned to it was not able to confirm they're covered under the ` +
                  `carrier's active insurance policy for this trip, so we've paused it rather than let it ` +
                  `proceed.</p>` +
                  `<p>The load is no longer visible to other carriers while it's on hold. You can reopen it to ` +
                  `the board (so another verified carrier can claim it) using your private management link:</p>` +
                  `<p><a href="${manageUrl}">${manageUrl}</a></p>` +
                  `<p style="color:#888;font-size:13px;">If you have questions about what happened, contact ` +
                  `<a href="mailto:support@nightlaneloads.com">support@nightlaneloads.com</a>.</p>`;

  return sendEmail(shipperEmail, subject, text, html);
}

// Lead alerts to Rob by email. Backup for the Twilio text alerts in
// lib/twilio.js, so a new lead still reaches him if texting is down
// (e.g. while A2P 10DLC registration is pending). Best-effort: callers
// wrap these in try/catch so they never break the visitor's submission.
const leadAlertEmail = process.env.DISPATCH_LEAD_ALERT_EMAIL || "rob@steadywakedispatch.com";

function escapeHtml(value) {
        return String(value ?? "").replace(/[&<>"']/g, (c) => ({
                  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
        }[c]));
}

function leadAlertBodies(heading, rows, adminPath) {
        const filled = rows.filter(([, v]) => v);
        const adminUrl = `${baseUrl}${adminPath}`;
        const text = [heading, "", ...filled.map(([k, v]) => `${k}: ${v}`), "", `See all leads: ${adminUrl}`].join("\n");
        const html =
                  `<h2 style="font-family:sans-serif">${escapeHtml(heading)}</h2>` +
                  `<table style="font-family:sans-serif;font-size:14px">` +
                  filled.map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#555"><b>${escapeHtml(k)}</b></td><td>${escapeHtml(v)}</td></tr>`).join("") +
                  `</table><p style="font-family:sans-serif"><a href="${adminUrl}">See all leads</a></p>`;
        return { text, html };
}

export async function sendDispatchLeadAlertEmail(lead) {
        const authority = lead.hasOwnAuthority
                  ? `Own authority (MC ${lead.mcNumber || "-"} / DOT ${lead.dotNumber || "-"}) - can sign directly`
                  : `No own authority - runs under ${lead.leasedUnderCompany || "unknown carrier"}`;
        const { text, html } = leadAlertBodies(
                  "New dispatch lead - reach out fast",
                  [
                            ["Name / company", lead.companyName],
                            ["Authority", authority],
                            ["Contact name", lead.contactName],
                            ["Phone", lead.contactPhone],
                            ["Email", lead.contactEmail],
                            ["Truck / lanes / notes", lead.notes],
                            ["Came from", lead.source],
                  ],
                  "/admin/dispatch-leads"
        );
        return sendEmail(leadAlertEmail, `New dispatch lead: ${lead.companyName}`, text, html);
}

export async function sendNightwatchLeadAlertEmail(lead) {
        const { text, html } = leadAlertBodies(
                  "Nightwatch early access request",
                  [
                            ["Company", lead.companyName],
                            ["Phone", lead.contactPhone],
                            ["Email", lead.contactEmail],
                  ],
                  "/admin/nightwatch-leads"
        );
        return sendEmail(leadAlertEmail, `Nightwatch request: ${lead.companyName}`, text, html);
}

// Authority Watch emails. stopUrl is the subscriber's private unsubscribe link.
const saferLink = (dot) =>
  `https://safer.fmcsa.dot.gov/query.asp?searchtype=ANY&query_type=queryCarrierSnapshot&query_param=USDOT&query_string=${encodeURIComponent(dot)}`;
const escHtml = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const watchName = (dot, name) => `DOT ${dot}${name ? ` (${name})` : ""}`;
const motusTipsText =
  `What to do:\n- Check your status on SAFER: LINK\n- Don't log in to Motus to fix it yourself. ` +
  `Changes there have been triggering suspensions.\n- Call FMCSA's registration line at 800-832-5660 to open a support ticket.\n` +
  `- If your insurance is involved, ask your agent to confirm their filing with FMCSA.`;
const motusTipsHtml = (dot) =>
  `<ul><li>Check your status on <a href="${saferLink(dot)}">FMCSA SAFER</a>.</li>` +
  `<li><strong>Don't log in to Motus to fix it yourself.</strong> Changes there have been triggering suspensions.</li>` +
  `<li>Call FMCSA's registration line at <strong>800-832-5660</strong> to open a support ticket.</li>` +
  `<li>If your insurance is involved, ask your agent to confirm their filing with FMCSA.</li></ul>`;
const stopFooter = (stopUrl) =>
  `<p style="color:#888;font-size:12px;">Nightlane reads FMCSA's public data; it's not affiliated with FMCSA. ` +
  `Stop these alerts: <a href="${stopUrl}">${stopUrl}</a></p>`;

export async function sendAuthorityWatchWelcomeEmail(to, dotNumber, legalName, stopUrl) {
  const name = watchName(dotNumber, legalName);
  const subject = `Authority Watch is on for ${name} - Nightlane`;
  const text =
    `Hi,\n\nNightlane Authority Watch is now checking FMCSA's public record for ${name} every morning. ` +
    `If your operating status, out-of-service status, for-hire authority or liability insurance on file changes, ` +
    `we'll let you know.\n\nYou can confirm your status any time on SAFER: ${saferLink(dotNumber)}\n\n` +
    `Stop these alerts: ${stopUrl}`;
  const html =
    `<p>Hi,</p><p>Nightlane Authority Watch is now checking FMCSA's public record for <strong>${escHtml(name)}</strong> every morning. ` +
    `If your operating status, out-of-service status, for-hire authority or liability insurance on file changes, we'll let you know.</p>` +
    `<p>You can confirm your status any time on <a href="${saferLink(dotNumber)}">FMCSA SAFER</a>.</p>` +
    stopFooter(stopUrl);
  return sendEmail(to, subject, text, html);
}

export async function sendAuthorityWatchAlertEmail(to, dotNumber, legalName, problems, stopUrl) {
  const name = watchName(dotNumber, legalName);
  const subject = `Heads up: FMCSA record changed for ${name} - Nightlane`;
  const text =
    `Hi,\n\nThis morning's check of FMCSA's public record for ${name} found a change:\n\n` +
    problems.map((p) => `- ${p}`).join("\n") +
    `\n\nFMCSA's data feed can lag, so confirm before you cancel anything.\n\n` +
    motusTipsText.replace("LINK", saferLink(dotNumber)) +
    `\n\nStop these alerts: ${stopUrl}`;
  const html =
    `<p>Hi,</p><p>This morning's check of FMCSA's public record for <strong>${escHtml(name)}</strong> found a change:</p>` +
    `<ul>${problems.map((p) => `<li><strong>${p}</strong></li>`).join("")}</ul>` +
    `<p>FMCSA's data feed can lag, so confirm before you cancel anything.</p>` +
    `<p><strong>What to do:</strong></p>` + motusTipsHtml(dotNumber) + stopFooter(stopUrl);
  return sendEmail(to, subject, text, html);
}

export async function sendAuthorityWatchRecoveredEmail(to, dotNumber, legalName, recovered, stopUrl) {
  const name = watchName(dotNumber, legalName);
  const subject = `Good news: FMCSA record updated for ${name} - Nightlane`;
  const text =
    `Hi,\n\nThis morning's check of FMCSA's public record for ${name} shows:\n\n` +
    recovered.map((p) => `- ${p}`).join("\n") +
    `\n\nConfirm on SAFER: ${saferLink(dotNumber)}\n\nStop these alerts: ${stopUrl}`;
  const html =
    `<p>Hi,</p><p>This morning's check of FMCSA's public record for <strong>${escHtml(name)}</strong> shows:</p>` +
    `<ul>${recovered.map((p) => `<li>${p}</li>`).join("")}</ul>` +
    `<p>Confirm on <a href="${saferLink(dotNumber)}">FMCSA SAFER</a>.</p>` + stopFooter(stopUrl);
  return sendEmail(to, subject, text, html);
}

export async function sendCardanoHealthAlertEmail(problems, network) {
        const lines = problems.map((x) => `- ${x}`).join("\n");
        const text = `Nightlane's daily Cardano check found ${problems.length === 1 ? "a problem" : "some problems"} (${network}):\n\n${lines}\n\nCarrier checks themselves still work; this only affects saving or reading the Cardano records.\n\nVerify page: ${baseUrl}/verify`;
        const html = `<p style="font-family:sans-serif">Nightlane's daily Cardano check found ${problems.length === 1 ? "a problem" : "some problems"} (${escapeHtml(network || "")}):</p>` +
                  `<ul style="font-family:sans-serif">${problems.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>` +
                  `<p style="font-family:sans-serif">Carrier checks themselves still work; this only affects saving or reading the Cardano records.</p>` +
                  `<p style="font-family:sans-serif"><a href="${baseUrl}/verify">Verify page</a></p>`;
        return sendEmail(leadAlertEmail, "Nightlane Cardano check: needs attention", text, html);
}

export async function sendMidnightHealthAlertEmail(problems, network) {
        const lines = problems.map((x) => `- ${x}`).join("\n");
        const text = `Nightlane's daily Midnight check found ${problems.length === 1 ? "a problem" : "some problems"} (${network}):\n\n${lines}\n\nProofs already on Midnight are safe; this only affects reading them on the site (and making new ones if the node is down too).\n\nPrivate Coverage Check: ${baseUrl}/coverage-check`;
        const html = `<p style="font-family:sans-serif">Nightlane's daily Midnight check found ${problems.length === 1 ? "a problem" : "some problems"} (${escapeHtml(network || "")}):</p>` +
                  `<ul style="font-family:sans-serif">${problems.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>` +
                  `<p style="font-family:sans-serif">Proofs already on Midnight are safe; this only affects reading them on the site (and making new ones if the node is down too).</p>` +
                  `<p style="font-family:sans-serif"><a href="${baseUrl}/coverage-check">Private Coverage Check</a></p>`;
        return sendEmail(leadAlertEmail, "Nightlane Midnight check: needs attention", text, html);
}

// Coverage Watch: remind Rob before a dispatched carrier's insurance dates.
// items: [{ carrier_name, dot_number, label, date, daysLeft, note }]
export async function sendCoverageWatchEmail(items) {
        const when = (n) => (n > 1 ? `in ${n} days` : n === 1 ? "tomorrow" : n === 0 ? "today" : "yesterday");
        const line = (i) => `${i.carrier_name}${i.dot_number ? ` (DOT ${i.dot_number})` : ""}: ${i.label} ${when(i.daysLeft)} (${i.date})`;
        const next = "What to do: call the carrier's insurance agent to confirm the policy is still active (or renewed), then update the dates on the Coverage Watch page. If you confirmed coverage again, sign a new Nightlane coverage confirmation so broker proofs keep working. Never confirm coverage you haven't checked with the agent.";
        const text = `Coverage reminder:\n\n${items.map((i) => `- ${line(i)}`).join("\n")}\n\n${next}\n\nCoverage Watch: ${baseUrl}/admin/coverage-watch`;
        const html = `<p style="font-family:sans-serif">Coverage reminder:</p>` +
                  `<ul style="font-family:sans-serif">${items.map((i) => `<li>${escapeHtml(line(i))}</li>`).join("")}</ul>` +
                  `<p style="font-family:sans-serif">${escapeHtml(next)}</p>` +
                  `<p style="font-family:sans-serif"><a href="${baseUrl}/admin/coverage-watch">Open Coverage Watch</a></p>`;
        const soonest = Math.min(...items.map((i) => i.daysLeft));
        return sendEmail(leadAlertEmail, `Nightlane: carrier insurance date ${when(soonest)}`, text, html);
}

// Coverage Watch: an insurer has filed a cancellation with FMCSA for a carrier
// Rob dispatches. items: [{ carrier_name, dot_number, text }] where text is
// cancellationText() from lib/insuranceCancel.js.
export async function sendPendingCancellationEmail(items) {
        const line = (i) => `${i.carrier_name}${i.dot_number ? ` (DOT ${i.dot_number})` : ""}: ${i.text}`;
        const next = "What happens now: Nightlane won't make new insurance proofs for this carrier, so brokers get \"not confirmed\". What to do: call the carrier and their insurance agent. If the carrier gets new insurance, confirm it with the new agent, sign a new Nightlane coverage confirmation and update the dates on the Coverage Watch page. Don't dispatch the carrier on a load that runs past the cancel date until it's sorted out.";
        const text = `Insurance cancellation filed with FMCSA:\n\n${items.map((i) => `- ${line(i)}`).join("\n")}\n\n${next}\n\nCoverage Watch: ${baseUrl}/admin/coverage-watch`;
        const html = `<p style="font-family:sans-serif"><b>Insurance cancellation filed with FMCSA:</b></p>` +
                  `<ul style="font-family:sans-serif">${items.map((i) => `<li>${escapeHtml(line(i))}</li>`).join("")}</ul>` +
                  `<p style="font-family:sans-serif">${escapeHtml(next)}</p>` +
                  `<p style="font-family:sans-serif"><a href="${baseUrl}/admin/coverage-watch">Open Coverage Watch</a></p>`;
        const names = [...new Set(items.map((i) => i.carrier_name))].join(", ");
        return sendEmail(leadAlertEmail, `Nightlane: insurance cancellation pending for ${names}`, text, html);
}

// Sent to the broker (the contact on a coverage request) once the carrier has
// approved and the answer is proven on Midnight. Says only where to look; the
// page itself shows the yes and the minimums the broker asked for.
export async function sendCoverageAnswerEmail(to, requestText, checkUrl) {
  const subject = `Coverage check answered: ${requestText} - Nightlane`;
  const text =
    `Hi,\n\nThe carrier approved your coverage check "${requestText}" and the answer is ready.\n\n` +
    `See it here: ${checkUrl}\n\n` +
    `The page shows whether the carrier meets the minimums you asked for, without the policy or insurer details. ` +
    `You can look it up again any time with the same words.\n\n` +
    `Nightlane is not an insurer and is not affiliated with FMCSA. Nightlane will never ask you for payment or login details by email.`;
  const html =
    `<p>Hi,</p><p>The carrier approved your coverage check <strong>${escHtml(requestText)}</strong> and the answer is ready.</p>` +
    `<p><a href="${checkUrl}">See the answer</a></p>` +
    `<p>The page shows whether the carrier meets the minimums you asked for, without the policy or insurer details. ` +
    `You can look it up again any time with the same words.</p>` +
    `<p style="color:#888;font-size:12px;">Nightlane is not an insurer and is not affiliated with FMCSA. ` +
    `Nightlane will never ask you for payment or login details by email.</p>`;
  return sendEmail(to, subject, text, html);
}
