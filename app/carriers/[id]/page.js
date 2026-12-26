import { getServiceClient } from "../../../lib/supabase";
import { buildTrust } from "../../../lib/trustProfile";
import ShareLink from "./ShareLink";

// Public carrier profile — shows verification standing and shipper ratings.
// Deliberately public-safe: no contact info, no document links, no internal
// flag counts (same privacy stance as app/revoked-carriers/page.js).
export const revalidate = 30;

async function getCarrier(id) {
  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from("carriers")
    .select("id, company_name, dot_number, mc_number, verified_status, verified_date, fmcsa_snapshot, fmcsa_checked_at")
    .eq("id", id)
    .single();
  if (error || !data) return null;
  return data;
}

// Latest answered agent confirmation for this DOT (null if none or on error).
async function getAgentConfirm(dot) {
  if (!dot) return null;
  try {
    const supabase = getServiceClient();
    const { data } = await supabase
      .from("agent_confirms")
      .select("answers, answered_at, policy_through, vins, drivers, consent_on_file")
      .eq("dot", String(dot))
      .not("answered_at", "is", null)
      .order("answered_at", { ascending: false })
      .limit(1);
    return data?.[0] || null;
  } catch {
    return null;
  }
}

const TRUST_ICON = { ok: "✅", warn: "⚠️", missing: "⬜" };
const TRUST_COLOR = { ok: "#166534", warn: "#92400e", missing: "#6b7280" };

async function getRatings(id) {
  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from("carrier_ratings")
    .select("id, rating, comment, rater_name, created_at")
    .eq("carrier_id", id)
    .order("created_at", { ascending: false });
  if (error) return { ratings: [], average: null, count: 0 };
  const count = data.length;
  const average = count ? data.reduce((sum, r) => sum + r.rating, 0) / count : null;
  return { ratings: data, average, count };
}

const statusBadge = {
  verified: { bg: "#e9f7ef", color: "#166534", label: "Documents Reviewed" },
  pending: { bg: "#fef3e2", color: "#92400e", label: "Verification pending" },
  pending_reverification: { bg: "#fef3e2", color: "#92400e", label: "Re-verification pending" },
  revoked: { bg: "#fdecec", color: "#991b1b", label: "Revoked" },
};

function Stars({ value }) {
  const rounded = Math.round(value);
  return (
    <span style={{ color: "#92400e", fontSize: 16, letterSpacing: 1 }}>
      {"★".repeat(rounded)}
      <span style={{ color: "#e2e5ea" }}>{"★".repeat(5 - rounded)}</span>
    </span>
  );
}

export default async function CarrierProfile({ params }) {
  const carrier = await getCarrier(params.id);

  if (!carrier) {
    return <p style={{ color: "#991b1b" }}>Carrier not found.</p>;
  }

  const { ratings, average, count } = await getRatings(params.id);
  const agentConfirm = await getAgentConfirm(carrier.dot_number);
  const trust = buildTrust({ carrier, snapshot: carrier.fmcsa_snapshot, checkedAt: carrier.fmcsa_checked_at, agentConfirm });
  const badge = statusBadge[carrier.verified_status] || statusBadge.pending;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
        <h1 style={{ color: "#14181f", margin: 0 }}>{carrier.company_name}</h1>
        <span style={{
          fontSize: 12, padding: "3px 10px", borderRadius: 20, fontWeight: 700,
          background: badge.bg, color: badge.color, whiteSpace: "nowrap",
        }}>
          {badge.label}
        </span>
      </div>
      <p style={{ color: "#4b5568", fontSize: 13, marginBottom: 24 }}>
        DOT {carrier.dot_number || "—"} · MC {carrier.mc_number || "—"}
      </p>
        {carrier.verified_status === "verified" && (
        <div style={{ marginTop: -18, marginBottom: 24 }}>
          <p style={{ color: "#8a92a0", fontSize: 12, margin: "0 0 8px" }}>
            This reflects the documents this carrier submitted to us — it is not an independent
            confirmation of ownership or an FMCSA verification.
          </p>
          {(carrier.dot_number || carrier.mc_number) && (
            <a
              href={`/check-broker?${carrier.dot_number ? `dot=${encodeURIComponent(carrier.dot_number)}` : `mc=${encodeURIComponent(carrier.mc_number)}`}`}
              style={{
                display: "inline-block", color: "#1d4ed8", fontSize: 13, fontWeight: 700,
                textDecoration: "none", border: "1px solid #1d4ed8", borderRadius: 6,
                padding: "6px 12px",
              }}
            >
              Check FMCSA safety record &rarr;
            </a>
          )}
        </div>
      )}

      <div style={{ border: "1px solid #e2e5ea", borderRadius: 12, padding: "14px 18px", marginBottom: 20, background: "#fff" }}>
        <p style={{ margin: "0 0 8px", fontWeight: 700, color: "#14181f", fontSize: 16 }}>
          What&apos;s been checked ({trust.okCount} of {trust.total})
        </p>
        {trust.items.map((i) => (
          <div key={i.key} style={{ padding: "8px 0", borderTop: "1px solid #f0f1f4" }}>
            <p style={{ margin: 0, fontWeight: 700, color: TRUST_COLOR[i.status], fontSize: 14 }}>{TRUST_ICON[i.status]} {i.label}</p>
            <p style={{ margin: "2px 0 0", color: "#4b5568", fontSize: 13, lineHeight: 1.5 }}>{i.detail}</p>
          </div>
        ))}
        <p style={{ margin: "10px 0 0", fontSize: 13 }}>
          {carrier.dot_number && (
            <a href={`/verify?dot=${encodeURIComponent(carrier.dot_number)}`} style={{ color: "#1d4ed8" }}>Permanent check records on Cardano →</a>
          )}
          {carrier.dot_number && " · "}
          <a href="/coverage-check" style={{ color: "#1d4ed8" }}>Brokers: request a private coverage check →</a>
        </p>
        <p style={{ margin: "8px 0 0", color: "#8a92a0", fontSize: 12, lineHeight: 1.5 }}>
          These are checks, not a guarantee. Always confirm insurance with the agent at a number you look up yourself before you book.
        </p>
      </div>

      <ShareLink path={`/carriers/${carrier.id}`} />

      <div style={{
        background: "#f7f8fa", border: "1px solid #e2e5ea", borderRadius: 12,
        padding: 20, marginBottom: 24,
      }}>
        {count === 0 ? (
          <p style={{ color: "#4b5568", margin: 0, fontSize: 14 }}>No ratings yet.</p>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Stars value={average} />
            <p style={{ color: "#14181f", fontWeight: 700, margin: 0, fontSize: 15 }}>
              {average.toFixed(1)} / 5
            </p>
            <p style={{ color: "#4b5568", margin: 0, fontSize: 13 }}>
              ({count} {count === 1 ? "rating" : "ratings"})
            </p>
          </div>
        )}
      </div>

      {ratings.length > 0 && (
        <div>
          <h2 style={{ color: "#14181f", fontSize: 16, marginBottom: 12 }}>Shipper reviews</h2>
          {ratings.map((r) => (
            <div key={r.id} style={{
              background: "#f7f8fa", border: "1px solid #e2e5ea", borderRadius: 10,
              padding: 14, marginBottom: 10,
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <Stars value={r.rating} />
                <span style={{ color: "#6b7280", fontSize: 12 }}>
                  {new Date(r.created_at).toLocaleDateString()}
                </span>
              </div>
              {r.comment && (
                <p style={{ color: "#14181f", fontSize: 13, margin: "0 0 4px", lineHeight: 1.6 }}>
                  {r.comment}
                </p>
              )}
              {r.rater_name && (
                <p style={{ color: "#6b7280", fontSize: 12, margin: 0 }}>— {r.rater_name}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
