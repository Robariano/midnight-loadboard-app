// Coverage Watch: which reminders are due for a carrier's insurance dates.
// Pure functions so the cron and the admin page agree on the math.

export const REMIND_DAYS = [30, 7, 0];

export const DATE_LABELS = {
  policy: "Insurance policy ends",
  confirmed: "Nightlane coverage confirmation ends",
};

const DAY_MS = 24 * 60 * 60 * 1000;

// Whole days from today (UTC date) until a YYYY-MM-DD date. Negative = past.
export function daysUntil(dateStr, today = new Date()) {
  if (!dateStr) return null;
  const t = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const [y, m, d] = dateStr.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - t) / DAY_MS);
}

// Reminders due now for one watch row, skipping ones already sent.
// For each date, only the closest threshold that has been reached is sent,
// so a row added 5 days before expiry gets the 7-day reminder, not three at once.
export function dueReminders(watch, today = new Date()) {
  const sent = new Set(watch.alerts_sent || []);
  const due = [];
  for (const [kind, field] of [["policy", "policy_expires"], ["confirmed", "confirmed_through"]]) {
    const date = watch[field];
    const left = daysUntil(date, today);
    if (left === null || left < -1) continue; // stop nagging once it is more than a day past
    const threshold = REMIND_DAYS.filter((n) => left <= n).pop();
    if (threshold === undefined) continue;
    const key = `${kind}:${date}:${threshold}`;
    if (sent.has(key)) continue;
    due.push({ kind, label: DATE_LABELS[kind], date, daysLeft: left, threshold, key });
  }
  return due;
}

export function clean(value, max) {
  if (typeof value !== "string") return null;
  const v = value.trim().slice(0, max);
  return v || null;
}

export function cleanDate(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  return /^\d{4}-\d{2}-\d{2}$/.test(value.trim()) ? value.trim() : undefined;
}
