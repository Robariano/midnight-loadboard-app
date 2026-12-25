// Carrier survey: fraud, slow pay and insurance checks.
// Anonymous: no names, MC/DOT numbers or company names are asked for.
// Contact is optional and only used to send results or set up a call.

export const SURVEY_QUESTIONS = [
  { id: "q1", text: "What do you run?", options: ["Cargo van / Sprinter", "Box truck", "Semi", "Other"] },
  {
    id: "q2",
    text: "How long have you had your own authority (MC)?",
    options: ["Less than 1 year", "1–3 years", "3–5 years", "More than 5 years", "I run under someone else’s authority"],
  },
  {
    id: "q3",
    text: "In the last 12 months, how many times has a broker or shipper tried to scam you (double brokering, fake load, fake company)?",
    options: ["Never", "1–2 times", "3–5 times", "More than 5 times"],
  },
  { id: "q4", text: "Have you ever not been paid for a load you delivered?", options: ["Never", "Once", "2–3 times", "More than 3 times"] },
  { id: "q5", text: "On average, how long do brokers take to pay you?", options: ["Under 7 days", "7–15 days", "16–30 days", "31–60 days", "More than 60 days"] },
  { id: "q6", text: "Do you use factoring?", options: ["Yes, on every load", "Sometimes", "No"] },
  { id: "q7", text: "How often do you check a broker before booking (FMCSA, credit, reviews)?", options: ["Every load", "Most loads", "Sometimes", "Rarely or never"] },
  {
    id: "q8",
    text: "Has a broker or customer ever asked you to send your CDL, COI or other documents by text or email to someone you couldn’t verify?",
    options: ["Yes", "No", "Not sure"],
  },
  {
    id: "q9",
    text: "If you could be paid the same day the BOL is signed, would you use it?",
    options: ["Yes, even with a small fee", "Yes, only if it’s free", "Maybe", "No"],
  },
];

export const OPEN_QUESTION = { id: "q10", text: "What is the biggest problem you face finding or getting paid for loads?" };

const MAX_OPEN = 1500;
const MAX_CONTACT = 200;

// Checks a submitted survey. Returns { ok, row } or { ok: false, error }.
// `website` is a hidden field people never see; bots fill it in.
export function normalizeSurvey(body = {}) {
  if (String(body.website || "").trim()) return { ok: false, error: "spam", spam: true };
  const row = {};
  let answered = 0;
  for (const q of SURVEY_QUESTIONS) {
    const v = String(body[q.id] ?? "").trim();
    if (!v) { row[q.id] = null; continue; }
    if (!q.options.includes(v)) return { ok: false, error: `Pick one of the choices for question ${q.id.slice(1)}.` };
    row[q.id] = v;
    answered++;
  }
  const open = String(body.q10 ?? "").trim().slice(0, MAX_OPEN);
  const contact = String(body.contact ?? "").trim().slice(0, MAX_CONTACT);
  if (open) answered++;
  if (answered < 3) return { ok: false, error: "Please answer at least a few questions before sending." };
  row.q10 = open || null;
  row.contact = contact || null;
  row.source = String(body.source ?? "").replace(/[^a-z0-9_-]/gi, "").slice(0, 40) || null;
  return { ok: true, row };
}

// Counts answers per question: { q1: { total, counts: { option: n } }, ... }
export function tallySurvey(rows = []) {
  const out = {};
  for (const q of SURVEY_QUESTIONS) {
    const counts = Object.fromEntries(q.options.map((o) => [o, 0]));
    let total = 0;
    for (const r of rows) {
      if (r[q.id] && r[q.id] in counts) { counts[r[q.id]]++; total++; }
    }
    out[q.id] = { total, counts };
  }
  return out;
}
