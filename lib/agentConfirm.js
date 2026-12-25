// Agent-confirm links. Pure functions, no database: easy to test.
// Rob creates a request; the insurance agent opens a private link and answers
// Yes / No / Not sure for each question. Nothing here proves who opened the
// link: that's why Rob sends it only to a number or email from the insurer.

export const ANSWERS = { yes: "Yes", no: "No", unsure: "Not sure" };
export const LINK_DAYS = 14;

const clean = (v, max = 120) => String(v ?? "").trim().replace(/\s+/g, " ").slice(0, max);
const money = (v) => {
  const n = parseFloat(String(v ?? "").replace(/[$,\s]/g, ""));
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
};
const isDate = (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);

export function cleanVin(v) {
  return String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

// Validates the admin form. Returns { ok, row } or { ok: false, error }.
export function normalizeRequest(input = {}) {
  const carrier_name = clean(input.carrier_name);
  const dot = clean(input.dot, 12).replace(/\D/g, "") || null;
  const agent_name = clean(input.agent_name) || null;
  const agent_phone = clean(input.agent_phone, 30) || null;
  const agent_email = clean(input.agent_email, 120).toLowerCase() || null;
  const policy_through = isDate(input.policy_through) ? input.policy_through : null;
  const vins = [...new Set(String(input.vins || "").split(/[\s,;]+/).map(cleanVin).filter(Boolean))];
  const drivers = [...new Set(String(input.drivers || "").split(/[\n,;]+/).map((d) => clean(d, 60)).filter(Boolean))];

  if (!carrier_name) return { ok: false, error: "Enter the carrier's name as it appears on the policy." };
  if (!policy_through) return { ok: false, error: "Enter the date the coverage needs to run through." };
  if (!agent_phone && !agent_email) return { ok: false, error: "Enter the agent's phone or email (from the insurer, not the carrier)." };
  if (agent_email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(agent_email)) return { ok: false, error: "That email doesn't look right." };
  const badVin = vins.find((v) => v.length !== 17);
  if (badVin) return { ok: false, error: `VIN ${badVin} isn't 17 characters.` };
  if (vins.length > 10 || drivers.length > 10) return { ok: false, error: "Up to 10 vans and 10 drivers per link." };
  if (input.consent_on_file !== true) return { ok: false, error: "Only send this when the carrier has given written OK to contact their agent." };

  return {
    ok: true,
    row: {
      carrier_name, dot, agent_name, agent_phone, agent_email, policy_through,
      min_liability: money(input.min_liability),
      min_cargo: money(input.min_cargo),
      vins, drivers,
      consent_on_file: true,
    },
  };
}

const fmtDate = (d) => {
  const [y, m, day] = String(d).slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day)).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
};
const fmtUsd = (n) => "$" + Number(n).toLocaleString("en-US");

// The questions the agent answers, in order.
export function buildQuestions(r) {
  const q = [];
  const through = fmtDate(r.policy_through);
  q.push({ key: "policy", text: `Is ${r.carrier_name}${r.dot ? ` (USDOT ${r.dot})` : ""}'s commercial auto policy active through ${through}?` });
  if (r.min_liability) q.push({ key: "liability", text: `Is auto liability at least ${fmtUsd(r.min_liability)}?` });
  if (r.min_cargo) q.push({ key: "cargo", text: `Is cargo coverage at least ${fmtUsd(r.min_cargo)}?` });
  for (const v of r.vins || []) q.push({ key: `vin:${v}`, text: `Is the vehicle with VIN ${v} listed on the policy?` });
  for (const d of r.drivers || []) q.push({ key: `driver:${d}`, text: `Is ${d} a listed driver on the policy?` });
  return q;
}

// Checks the agent's submission against the questions.
export function normalizeAnswers(r, body = {}) {
  const questions = buildQuestions(r);
  const given = body.answers || {};
  const answers = {};
  for (const { key } of questions) {
    const a = given[key];
    if (!ANSWERS[a]) return { ok: false, error: "Please answer every question." };
    answers[key] = a;
  }
  const answered_name = clean(body.name, 80);
  if (answered_name.length < 2) return { ok: false, error: "Please type your name." };
  return {
    ok: true,
    update: {
      answers,
      answered_name,
      answered_agency: clean(body.agency, 120) || null,
      answered_note: clean(body.note, 500) || null,
    },
  };
}

// "waiting" | "expired" | "confirmed" (all yes) | "problem" (any no) | "partial" (some not sure)
export function status(r, now = new Date()) {
  if (!r.answered_at) return new Date(r.expires_at) < now ? "expired" : "waiting";
  const vals = Object.values(r.answers || {});
  if (vals.includes("no")) return "problem";
  if (vals.includes("unsure")) return "partial";
  return "confirmed";
}

// The text Rob sends the agent (by text message or email).
export function inviteText(r, link) {
  const hi = r.agent_name ? `Hi ${r.agent_name.split(" ")[0]}, ` : "Hi, ";
  return `${hi}this is Rob Ariano with Steady Wake Dispatch. I dispatch for ${r.carrier_name}${r.dot ? ` (USDOT ${r.dot})` : ""}, and they've given written permission for me to confirm their coverage with you. Could you answer a few Yes/No questions here? It takes about a minute: ${link} Thank you!`;
}
