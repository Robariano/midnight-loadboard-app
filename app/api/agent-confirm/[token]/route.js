import { getServiceClient } from "../../../../lib/supabase";
import { getClientIp } from "../../../../lib/rate-limit";
import { buildQuestions, normalizeAnswers } from "../../../../lib/agentConfirm";

// Public: the insurance agent opens the private link and answers once.
const TOKEN_RE = /^[A-Za-z0-9_-]{20,64}$/;

async function load(token) {
  const supabase = getServiceClient();
  const { data } = await supabase.from("agent_confirms").select("*").eq("token", token).maybeSingle();
  return { supabase, row: data };
}

export async function GET(req, { params }) {
  if (!TOKEN_RE.test(params.token || "")) return Response.json({ error: "This link isn't valid." }, { status: 404 });
  const { row } = await load(params.token);
  if (!row) return Response.json({ error: "This link isn't valid." }, { status: 404 });
  if (row.answered_at) return Response.json({ done: true, answeredAt: row.answered_at });
  if (new Date(row.expires_at) < new Date()) return Response.json({ error: "This link has expired. Rob can send a new one." }, { status: 410 });
  // Only what the agent needs to answer: no internal notes.
  return Response.json({
    carrierName: row.carrier_name,
    dot: row.dot,
    questions: buildQuestions(row),
  });
}

export async function POST(req, { params }) {
  if (!TOKEN_RE.test(params.token || "")) return Response.json({ error: "This link isn't valid." }, { status: 404 });
  const { supabase, row } = await load(params.token);
  if (!row) return Response.json({ error: "This link isn't valid." }, { status: 404 });
  if (row.answered_at) return Response.json({ error: "These questions were already answered. Thank you!" }, { status: 409 });
  if (new Date(row.expires_at) < new Date()) return Response.json({ error: "This link has expired." }, { status: 410 });

  const body = await req.json().catch(() => ({}));
  const result = normalizeAnswers(row, body);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });

  // Only the first answer counts (guards against a double tap).
  const { data, error } = await supabase
    .from("agent_confirms")
    .update({ ...result.update, answered_at: new Date().toISOString(), answered_ip: getClientIp(req) })
    .eq("id", row.id)
    .is("answered_at", null)
    .select("id");
  if (error) return Response.json({ error: "Couldn't save. Please try again." }, { status: 500 });
  if (!data?.length) return Response.json({ error: "These questions were already answered. Thank you!" }, { status: 409 });
  return Response.json({ ok: true });
}
