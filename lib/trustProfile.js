// The checks shown on a carrier's public Nightlane link, in one place so
// they can be tested. Only positive or neutral facts are shown in detail:
// a failed check shows as "not confirmed" rather than repeating private
// details (VINs, driver names, agent answers) on a public page.

const DAY = 86400000;

function fmt(d) {
  if (!d) return "";
  const dt = new Date(d);
  return Number.isNaN(dt.getTime()) ? "" : dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

// Count "yes" answers for keys starting with a prefix ("vin:" or "driver:").
function countYes(answers, keys, prefix) {
  const total = keys.length;
  const yes = keys.filter((k) => String(answers?.[`${prefix}${k}`] || "").toLowerCase() === "yes").length;
  return { yes, total };
}

export function buildTrust({ carrier, snapshot, checkedAt, agentConfirm, now = Date.now() }) {
  const items = [];

  // 1. FMCSA authority
  if (snapshot) {
    const ok = snapshot.allowToOperate && !snapshot.outOfService;
    items.push({
      key: "authority",
      label: "Authority active with FMCSA",
      status: ok ? "ok" : "warn",
      detail: ok
        ? `Authorized to operate${checkedAt ? `, checked ${fmt(checkedAt)}` : ""}.`
        : "FMCSA does not show this carrier as authorized to operate. Check FMCSA before booking.",
    });
    items.push({
      key: "fmcsa_insurance",
      label: "Insurance on file with FMCSA",
      status: snapshot.bipdInsuranceOnFile ? "ok" : "warn",
      detail: snapshot.bipdInsuranceOnFile
        ? "FMCSA shows liability insurance on file."
        : "FMCSA does not show liability insurance on file.",
    });
  } else {
    items.push({ key: "authority", label: "Authority active with FMCSA", status: "missing", detail: "Not checked yet. Use the FMCSA check below." });
  }

  // 2. Insurance confirmed by the agent (only shown with the carrier's consent)
  const ac = agentConfirm;
  const policyYes = ac && ac.consent_on_file && ac.answered_at && String(ac.answers?.policy || "").toLowerCase() === "yes";
  const through = ac?.policy_through ? new Date(`${ac.policy_through}T23:59:59Z`).getTime() : 0;
  if (policyYes && through >= now) {
    const vans = countYes(ac.answers, ac.vins || [], "vin:");
    const drivers = countYes(ac.answers, ac.drivers || [], "driver:");
    const parts = [];
    if (vans.total) parts.push(`${vans.yes} of ${vans.total} ${vans.total === 1 ? "truck" : "trucks"}`);
    if (drivers.total) parts.push(`${drivers.yes} of ${drivers.total} ${drivers.total === 1 ? "driver" : "drivers"}`);
    const fresh = now - new Date(ac.answered_at).getTime() <= 90 * DAY;
    items.push({
      key: "agent",
      label: "Insurance confirmed by the agent",
      status: fresh ? "ok" : "warn",
      detail:
        `The insurance agent confirmed the policy is active on ${fmt(ac.answered_at)}, good through ${fmt(ac.policy_through)}` +
        (parts.length ? `, with ${parts.join(" and ")} listed` : "") +
        "." + (fresh ? "" : " That was over 90 days ago; ask for a fresh confirmation."),
    });
  } else {
    items.push({
      key: "agent",
      label: "Insurance confirmed by the agent",
      status: "missing",
      detail: "Not confirmed with the agent yet. Brokers can request a private yes/no coverage check.",
    });
  }

  // 3. Documents reviewed by Nightlane
  const docsOk = carrier?.verified_status === "verified";
  items.push({
    key: "documents",
    label: "Documents reviewed",
    status: docsOk ? "ok" : "missing",
    detail: docsOk
      ? `W-9, authority letter and certificate of insurance reviewed by Nightlane${carrier.verified_date ? ` on ${fmt(carrier.verified_date)}` : ""}.`
      : "Documents not reviewed yet.",
  });

  const okCount = items.filter((i) => i.status === "ok").length;
  return { items, okCount, total: items.length };
}
