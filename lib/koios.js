// Read one transaction's label-8420 metadata and sender addresses from Koios,
// a public Cardano API that Nightlane doesn't run. Used by /api/verify-tx
// (the /verify/how checker) and by the AI tools at /api/mcp.
const KOIOS = {
  mainnet: "https://api.koios.rest/api/v1",
  preprod: "https://preprod.koios.rest/api/v1",
};

// Nightlane's record wallet(s). A record only counts as Nightlane's if the
// transaction was sent from one of these.
export const NIGHTLANE_WALLETS = {
  mainnet: ["addr1qytk2zvppcytejkh09p358qkn6mm3fxc2vg2qlehj6kexj50qpvpl7qvswxtuj4g7vawuq98qpd452akzulurtfyrzss5mpx8p"],
  preprod: [],
};

export class KoiosError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function koiosTx(tx, network = "mainnet") {
  const net = network === "preprod" ? "preprod" : "mainnet";
  const hash = String(tx || "").toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(hash)) throw new KoiosError("That isn't a transaction hash.", 400);
  let res;
  try {
    res = await fetch(`${KOIOS[net]}/tx_info`, {
      method: "POST",
      headers: { "Content-Type": "application/json", accept: "application/json" },
      body: JSON.stringify({ _tx_hashes: [hash], _inputs: true, _metadata: true }),
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
  } catch {
    throw new KoiosError("Couldn't reach Koios right now. Try again, or copy it from Cardanoscan.", 502);
  }
  if (!res.ok) throw new KoiosError(`Koios answered ${res.status}. Try again, or copy it from Cardanoscan.`, 502);
  const rows = await res.json();
  const row = Array.isArray(rows) ? rows[0] : null;
  if (!row) throw new KoiosError("Cardano doesn't show that transaction (yet).", 404);
  const metadata = row.metadata?.["8420"] ?? null;
  if (!metadata) throw new KoiosError("That transaction has nothing under label 8420.", 404);
  const senders = [...new Set((row.inputs || []).map((i) => i?.payment_addr?.bech32).filter(Boolean))];
  return { network: net, tx: hash, metadata, senders, blockTime: row.tx_timestamp ? new Date(row.tx_timestamp * 1000).toISOString() : null };
}

// Public facts about one stake pool (ticker, name, status, live stake and
// delegators) from Koios. Returns null if Koios can't be reached or doesn't
// know the pool, so pages can still render without it.
// Reads a pool's published metadata file (small, short timeout). Many pools
// still host it on plain http, so http is allowed; only ticker and name are read.
// Only ticker and name are used, as plain text.
async function poolMetaFromUrl(url) {
  try {
    if (typeof url !== "string" || !/^https?:\/\//i.test(url)) return null;
    const res = await fetch(url, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(4000),
      next: { revalidate: 86400 },
    });
    if (!res.ok) return null;
    const text = await res.text();
    if (text.length > 4096) return null; // pool metadata is at most 512 bytes
    const j = JSON.parse(text);
    const clean = (v, max) => (typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, "").trim().slice(0, max) : null);
    const ticker = clean(j.ticker, 5);
    const name = clean(j.name, 50);
    return ticker || name ? { ticker, name } : null;
  } catch {
    return null;
  }
}

export async function koiosPool(poolId) {
  try {
    const res = await fetch(`${KOIOS.mainnet}/pool_info`, {
      method: "POST",
      headers: { "Content-Type": "application/json", accept: "application/json" },
      body: JSON.stringify({ _pool_bech32_ids: [String(poolId)] }),
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const rows = await res.json();
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row) return null;
    const lovelace = (v) => (v == null ? null : Number(v) / 1e6);
    // Koios sometimes has no copy of a pool's metadata (meta_json null) even
    // though the pool published it. Fall back to reading the pool's own
    // metadata file so the page can still show its name and ticker.
    const meta =
      row.meta_json ||
      (await poolMetaFromUrl(row.meta_url)) ||
      (row.pool_id_hex && row.meta_hash
        ? await poolMetaFromUrl(`https://smash.cardano-mainnet.iohk.io/api/v1/metadata/${row.pool_id_hex}/${row.meta_hash}`)
        : null);
    return {
      ticker: meta?.ticker || null,
      name: meta?.name || null,
      status: row.pool_status || null,
      liveStake: lovelace(row.live_stake),
      delegators: row.live_delegators ?? null,
      margin: row.margin ?? null,
      fixedCost: lovelace(row.fixed_cost),
      pledge: lovelace(row.pledge),
    };
  } catch {
    return null;
  }
}
