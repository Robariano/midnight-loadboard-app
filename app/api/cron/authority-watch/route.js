import { getServiceClient } from "../../../../lib/supabase";
import { lookupCarrierByDot } from "../../../../lib/fmcsa";
import { sendAuthorityWatchAlertSMS, sendAuthorityWatchRecoveredSMS } from "../../../../lib/twilio";
import { sendAuthorityWatchAlertEmail, sendAuthorityWatchRecoveredEmail } from "../../../../lib/email";
import { watchStatus, compareStatus } from "../../../../lib/authorityWatch";
import { cardanoHealth } from "../../../../lib/cardanoRecord";
import { flushBatch } from "../../../../lib/cardanoBatch";
import { sendCardanoHealthAlertEmail, sendCoverageWatchEmail, sendMidnightHealthAlertEmail, sendPendingCancellationEmail } from "../../../../lib/email";
import { checkPendingCancellations, cancellationText } from "../../../../lib/insuranceCancel";
import { midnightHealth } from "../../../../lib/midnight/coverageProof";
import { dueReminders } from "../../../../lib/coverageWatch";
import { backfillCoverageReceipts } from "../../../../lib/coverageReceipt";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const baseUrl = process.env.APP_BASE_URL || "https://www.nightlaneloads.com";
const smsEnabled = process.env.NEXT_PUBLIC_AUTHORITY_WATCH_SMS === "true";
const BATCH = 60;          // subscriptions per run, oldest-checked first
const TIME_BUDGET_MS = 45_000;

function isAuthorized(req) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return false;
  return req.headers.get("authorization") === `Bearer ${cronSecret}`;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Runs daily (see vercel.json). Re-reads FMCSA's public data for each active
// Authority Watch and alerts on good-to-bad changes (and on recovery of
// anything we warned about). A drop is re-checked once before alerting, so a
// one-off blip in FMCSA's feed doesn't send a scary text.
export async function GET(req) {
  if (!isAuthorized(req)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const started = Date.now();
  const supabase = getServiceClient();

  const { data: watches, error } = await supabase
    .from("authority_watches")
    .select("id, dot_number, legal_name, phone, email, sms_consent, stop_token, last_status, open_issues")
    .eq("active", true)
    .order("last_checked_at", { ascending: true, nullsFirst: true })
    .limit(BATCH);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  // One FMCSA lookup per DOT, even if several people watch it.
  const byDot = new Map();
  for (const w of watches) {
    if (!byDot.has(w.dot_number)) byDot.set(w.dot_number, []);
    byDot.get(w.dot_number).push(w);
  }

  const results = [];
  for (const [dot, group] of byDot) {
    if (Date.now() - started > TIME_BUDGET_MS) break;
    const now = new Date().toISOString();

    let snapshot = null;
    try {
      snapshot = await lookupCarrierByDot(dot);
    } catch (err) {
      await supabase.from("authority_watches").update({ last_checked_at: now, last_check_error: err.message })
        .in("id", group.map((w) => w.id));
      results.push({ dot, error: err.message });
      continue;
    }
    if (!snapshot) {
      // A missing record is more likely a feed hiccup than a real change; note it, don't alert.
      await supabase.from("authority_watches").update({ last_checked_at: now, last_check_error: "No FMCSA record returned" })
        .in("id", group.map((w) => w.id));
      results.push({ dot, error: "not found" });
      continue;
    }

    let cur = watchStatus(snapshot);
    // If anyone in this group would get a warning, confirm with a second read first.
    if (group.some((w) => compareStatus(w.last_status, cur, w.open_issues || []).problems.length)) {
      await sleep(2000);
      try {
        const again = await lookupCarrierByDot(dot);
        if (again) { snapshot = again; cur = watchStatus(again); }
      } catch { /* keep the first read */ }
    }

    for (const w of group) {
      const { problems, recovered, openIssues } = compareStatus(w.last_status, cur, w.open_issues || []);
      const stopUrl = `${baseUrl}/authority-watch/stop/${w.stop_token}`;
      const sent = { sms: false, email: false };

      if (problems.length || recovered.length) {
        const p = problems.map((x) => x.text);
        const r = recovered.map((x) => x.text);
        if (smsEnabled && w.phone && w.sms_consent) {
          try {
            if (p.length) await sendAuthorityWatchAlertSMS(w.phone, dot, w.legal_name, p);
            if (r.length) await sendAuthorityWatchRecoveredSMS(w.phone, dot, w.legal_name, r);
            sent.sms = true;
          } catch (err) { console.error(`[authority-watch] SMS to watch ${w.id} failed:`, err.message); }
        }
        if (w.email) {
          try {
            if (p.length) await sendAuthorityWatchAlertEmail(w.email, dot, w.legal_name, p, stopUrl);
            if (r.length) await sendAuthorityWatchRecoveredEmail(w.email, dot, w.legal_name, r, stopUrl);
            sent.email = true;
          } catch (err) { console.error(`[authority-watch] email to watch ${w.id} failed:`, err.message); }
        }
      }

      // Don't treat a problem as delivered (and so never re-sent) if neither channel worked.
      const delivered = sent.sms || sent.email;
      const keepOpen = problems.length && !delivered
        ? openIssues.filter((k) => !problems.some((x) => x.key === k))
        : openIssues;

      await supabase.from("authority_watches").update({
        last_status: problems.length && !delivered ? w.last_status : cur,
        last_snapshot: snapshot,
        open_issues: keepOpen,
        last_checked_at: now,
        last_check_error: null,
        ...(problems.length || recovered.length ? { last_alert_at: delivered ? now : undefined } : {}),
      }).eq("id", w.id);

      results.push({ dot, watch: w.id, problems: problems.length, recovered: recovered.length, ...sent });
    }
  }

  // Once a day, remind Rob before a dispatched carrier's insurance dates
  // (Coverage Watch). One email for everything due; each reminder goes once.
  let coverage = null;
  try {
    coverage = await coverageReminders(supabase);
  } catch (e) {
    coverage = { error: String(e.message).slice(0, 200) };
  }

  // Same carriers: has an insurer filed a cancellation with FMCSA that hasn't
  // taken effect yet? Email Rob once per cancellation.
  let cancellations = null;
  try {
    cancellations = await coverageCancellations(supabase);
  } catch (e) {
    cancellations = { error: String(e.message).slice(0, 200) };
  }

  // Once a day, also check the Cardano records system and email Rob only if
  // something needs attention (low wallet, Dandelion or the Demeter backup down).
  let cardano = null;
  try {
    cardano = await Promise.race([cardanoHealth(), new Promise((r) => setTimeout(() => r(null), 10_000))]);
    if (cardano && !cardano.ok) await sendCardanoHealthAlertEmail(cardano.problems, cardano.network);
  } catch (e) {
    cardano = { ok: false, error: e.message };
  }
  // Same for Midnight: read the coverage-proof contract from each indexer and
  // email Rob only if one isn't answering (or, from January 2027, if there's
  // no backup before Blockfrost's Midnight service closes).
  let midnight = null;
  try {
    midnight = await Promise.race([midnightHealth(), new Promise((r) => setTimeout(() => r(null), 20_000))]);
    if (midnight && !midnight.ok) await sendMidnightHealthAlertEmail(midnight.problems, midnight.network);
  } catch (e) {
    midnight = { ok: false, error: e.message };
  }
  // Cardano receipts for proved coverage requests that don't have one yet
  // (queued here, written by the batch step just below).
  let receipts = null;
  try {
    receipts = await backfillCoverageReceipts();
  } catch (e) {
    receipts = { error: String(e.message).slice(0, 200) };
  }
  // Also write any carrier checks still waiting in the Cardano batch queue
  // (during the day batches go out as checks come in; this catches the rest).
  const batches = [];
  try {
    while (Date.now() - started < 52_000) {
      const res = await Promise.race([flushBatch(), new Promise((r) => setTimeout(() => r(null), 15_000))]);
      if (!res?.written) break;
      batches.push({ written: res.written, txHash: res.txHash });
    }
  } catch (e) {
    batches.push({ error: String(e.message).slice(0, 200) });
  }
  return Response.json({ checked: results.length, results, coverage, cancellations, cardano, midnight, receipts, batches });
}

async function coverageCancellations(supabase) {
  const t0 = Date.now();
  const { data: watches, error } = await supabase
    .from("coverage_watches")
    .select("id, carrier_name, dot_number, alerts_sent")
    .eq("active", true)
    .not("dot_number", "is", null);
  if (error) throw error;

  const items = [];
  const checked = [];
  const failed = [];
  for (const w of watches) {
    if (Date.now() - t0 > 15_000) break; // leave time for the jobs below; the rest go tomorrow
    let found;
    try {
      found = await checkPendingCancellations(w.dot_number, { timeoutMs: 8000 });
    } catch (e) {
      failed.push({ id: w.id, error: String(e.message).slice(0, 120) });
      continue; // FMCSA's data portal didn't answer: keep what we had, retry tomorrow
    }
    checked.push({ watch: w, found });
    const sent = new Set(w.alerts_sent || []);
    for (const c of found) {
      const key = `cancel:${c.type}:${c.cancelDate}`;
      if (!sent.has(key)) items.push({ ...c, key, watch: w });
    }
  }

  if (items.length) {
    await sendPendingCancellationEmail(items.map((i) => ({
      carrier_name: i.watch.carrier_name, dot_number: i.watch.dot_number,
      text: cancellationText(i),
    })));
  }

  // Save what FMCSA shows (for the admin page) and mark emails sent, only
  // after the email went out so a failed send retries tomorrow.
  const now = new Date().toISOString();
  for (const { watch: w, found } of checked) {
    const keys = items.filter((i) => i.watch.id === w.id).map((i) => i.key);
    const update = { pending_cancellations: found, cancellations_checked_at: now };
    if (keys.length) update.alerts_sent = [...(w.alerts_sent || []), ...keys].slice(-50);
    const { error: upErr } = await supabase.from("coverage_watches").update(update).eq("id", w.id);
    if (upErr && keys.length) {
      // Columns not added yet (migration not run): still record the email so it isn't repeated.
      await supabase.from("coverage_watches").update({ alerts_sent: update.alerts_sent }).eq("id", w.id);
    }
  }
  return { checked: checked.length, pending: items.length, failed };
}

async function coverageReminders(supabase) {
  const { data: watches, error } = await supabase
    .from("coverage_watches")
    .select("id, carrier_name, dot_number, policy_expires, confirmed_through, note, alerts_sent")
    .eq("active", true);
  if (error) throw error;

  const items = [];
  for (const w of watches) {
    for (const r of dueReminders(w)) items.push({ ...r, watch: w });
  }
  if (!items.length) return { due: 0 };

  await sendCoverageWatchEmail(items.map((i) => ({
    carrier_name: i.watch.carrier_name, dot_number: i.watch.dot_number,
    label: i.label, date: i.date, daysLeft: i.daysLeft, note: i.watch.note,
  })));

  // Mark sent only after the email went out, so a failed send retries tomorrow.
  for (const w of watches) {
    const keys = items.filter((i) => i.watch.id === w.id).map((i) => i.key);
    if (!keys.length) continue;
    await supabase.from("coverage_watches")
      .update({ alerts_sent: [...(w.alerts_sent || []), ...keys].slice(-50) })
      .eq("id", w.id);
  }
  return { due: items.length };
}
