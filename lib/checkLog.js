// Check Log: which companies get checked on Nightlane and where the check came
// from. Saves nothing about the person checking (no IP, no device, no name).

export const SOURCE_LABELS = { website: "Website", ai_tool: "AI tool", admin: "You" };

const digits = (v) => String(v || "").replace(/\D/g, "").slice(0, 9) || null;

// FMCSA can answer for a number nobody holds with an empty company. A real
// company always has a legal name.
export const isRealCompany = (snapshot) => Boolean(String(snapshot?.legalName || "").trim());

export function checkLogRow({ source, dot, mc, snapshot }) {
  const found = isRealCompany(snapshot);
  return {
    source,
    dot_number: digits(dot) || (found ? digits(snapshot.dotNumber) : null),
    mc_number: digits(mc),
    company_name: found ? String(snapshot.legalName).trim().slice(0, 200) : null,
    found,
  };
}

// Never throws and never holds up a check for more than timeoutMs: if the
// table is missing or slow, the visitor still gets their answer.
export async function logCheck(supabase, details, { timeoutMs = 1500 } = {}) {
  let timer;
  try {
    const insert = Promise.resolve(supabase.from("check_log").insert(checkLogRow(details)))
      .then(({ error }) => {
        if (error) console.error("[check-log] not saved:", error.message);
        return !error;
      });
    insert.catch(() => {});
    return await Promise.race([
      insert,
      new Promise((resolve) => { timer = setTimeout(() => resolve(false), timeoutMs); }),
    ]);
  } catch (e) {
    console.error("[check-log] not saved:", e?.message || e);
    return false;
  } finally {
    clearTimeout(timer);
  }
}
