// Main reader and writer for Nightlane's Cardano records, using a Dandelion
// node's Cardano GraphQL MKII API (https://github.com/GameChangerFinance/dandelion-lite).
// Blockfrost is shutting down (mainnet closes 31 January 2027), so Dandelion is
// tried first everywhere; a Blockfrost-style API (Demeter, then Blockfrost
// while it lasts) is the backup. See lib/cardanoRecord.js.
//
// Preprod uses GameChanger's public Dandelion node by default. Set
// DANDELION_GRAPHQL_URL to use another node (required for mainnet, which has
// no default here).
const DEFAULT_GRAPHQL = {
  preprod: "https://ar03a.gamechanger.finance:2096/cardano-graphql-mk2/graphql",
};
// Every value goes in as a GraphQL variable, so the query text itself is
// fixed and nothing a visitor types can change it.
const LABEL = "8420";

// True for a record of a number no company holds: it has facts but no name.
// (Early fingerprint-only records have no facts and still count.)
export function isBlankRecord(md) {
  return Boolean(md?.facts) && ![].concat(md.facts.name || "").join("").trim();
}

// Same as expandRecords in lib/cardanoRecord.js (kept here so the two files
// don't import each other): one record or a batch of them, as single records.
function expandRecords(md) {
  if (!md || md.app !== "nightlane") return [];
  if (md.kind === "carrier-check-batch") {
    return (Array.isArray(md.records) ? md.records : [])
      .filter((r) => r && r.dot && r.sha256 && (!r.kind || r.kind === "carrier-check"))
      .map((r) => ({ app: "nightlane", kind: "carrier-check", ...r }));
  }
  return md.dot ? [md] : [];
}

export function dandelionUrl(network, env = process.env) {
  return env.DANDELION_GRAPHQL_URL || DEFAULT_GRAPHQL[network] || null;
}

async function gql(url, query, variables, timeoutMs = 6000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables }),
      cache: "no-store",
      signal: ctrl.signal,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json || json.errors) {
      const msg = json?.errors?.[0]?.message || `HTTP ${res.status}`;
      throw new Error(`Dandelion GraphQL failed: ${msg}`);
    }
    return json.data;
  } finally {
    clearTimeout(timer);
  }
}

// The API returns timestamps without a zone; they are UTC.
const toIso = (t) => (t ? new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(t) ? t : `${t}Z`).toISOString() : null);

const BY_DOT = `query NightlaneByDot($label: Word64Type!, $match: JSON!, $limit: Int) {
  transactions(limit: $limit, order_by: INCLUDED_AT_DESC, where: {
    transactionMetadata: { _some: { _and: [{ key: { _eq: $label } }, { value: { contains: $match } }] } }
  }) {
    hash
    includedAt
    inputs { address }
    metadata(where: { key: { _eq: $label } }) { value }
  }
}`;

// Nightlane records for one DOT, newest first, as { txHash, md, blockTime,
// fromNightlane }. The caller still checks each fingerprint.
export async function dandelionRecordsForDot({ network, dot, walletBech32, max = 10, env = process.env }) {
  const url = dandelionUrl(network, env);
  if (!url) throw new Error("No Dandelion GraphQL node is set for this network.");
  const clean = String(dot).replace(/\D/g, "");
  // Single records carry the DOT at the top; batches carry it inside "records".
  const [single, batched] = await Promise.all([
    gql(url, BY_DOT, { label: LABEL, match: { app: "nightlane", dot: clean }, limit: max }),
    gql(url, BY_DOT, { label: LABEL, match: { app: "nightlane", records: [{ dot: clean }] }, limit: max }),
  ]);
  const out = [];
  const seen = new Set();
  for (const t of [...(single?.transactions || []), ...(batched?.transactions || [])]) {
    const inputs = t.inputs || [];
    const fromNightlane = inputs.length > 0 && inputs.every((i) => i.address === walletBech32);
    for (const value of (t.metadata || []).map((m) => m.value)) {
      for (const md of expandRecords(value)) {
        const key = `${t.hash}|${md.sha256}`;
        if (String(md.dot) !== clean || seen.has(key)) continue;
        seen.add(key);
        out.push({ txHash: t.hash, md, blockTime: toIso(t.includedAt), fromNightlane });
      }
    }
  }
  out.sort((a, b) => String(b.blockTime).localeCompare(String(a.blockTime)));
  return out.slice(0, max);
}

const FROM_WALLET = `query NightlaneFromWallet($label: Word64Type!, $app: JSON!, $wallet: String!, $limit: Int) {
  transactions(limit: $limit, where: { _and: [
    { transactionMetadata: { _some: { _and: [{ key: { _eq: $label } }, { value: { contains: $app } }] } } },
    { inputs: { _some: { address: { _eq: $wallet } } } }
  ] }) {
    metadata(where: { key: { _eq: $label } }) { value }
  }
}`;

// Counts for the verify page: records sent from Nightlane's wallet and the
// number of different carriers they cover.
export async function dandelionStats({ network, walletBech32, env = process.env, limit = 5000 }) {
  const url = dandelionUrl(network, env);
  if (!url) throw new Error("No Dandelion GraphQL node is set for this network.");
  const data = await gql(url, FROM_WALLET, { label: LABEL, app: { app: "nightlane" }, wallet: walletBech32, limit });
  let records = 0;
  const carriers = new Set();
  for (const t of data?.transactions || []) {
    for (const value of (t.metadata || []).map((m) => m.value)) {
      for (const md of expandRecords(value)) {
        if (isBlankRecord(md)) continue;
        records++;
        carriers.add(String(md.dot));
      }
    }
  }
  return { records, carriers: carriers.size };
}

// ---- WRITING records ----
//
// These read the two things a record transaction needs (network fee settings
// and the record wallet's coins) and send the signed transaction, all through
// the Dandelion node. They return the same shapes as Blockfrost, so
// buildSignedRecordTx in lib/cardanoRecord.js works unchanged.
//
// Field names follow the Cardano GraphQL schema. Run them against a node
// before relying on them (DANDELION_GRAPHQL_URL must be set for mainnet).

const PARAMS = `query NightlaneParams {
  cardano { currentEpoch { protocolParams {
    minFeeA minFeeB keyDeposit poolDeposit maxValSize maxTxSize coinsPerUtxoByte
  } } }
}`;

export async function dandelionProtocolParams({ network, env = process.env }) {
  const url = dandelionUrl(network, env);
  if (!url) throw new Error("No Dandelion GraphQL node is set for this network.");
  const p = (await gql(url, PARAMS, {}))?.cardano?.currentEpoch?.protocolParams;
  if (!p) throw new Error("Dandelion returned no protocol parameters.");
  return {
    min_fee_a: p.minFeeA,
    min_fee_b: p.minFeeB,
    key_deposit: p.keyDeposit,
    pool_deposit: p.poolDeposit,
    max_val_size: p.maxValSize,
    max_tx_size: p.maxTxSize,
    coins_per_utxo_size: p.coinsPerUtxoByte,
  };
}

const UTXOS = `query NightlaneUtxos($address: String!, $limit: Int) {
  utxos(limit: $limit, where: { address: { _eq: $address } }) {
    txHash
    index
    value
    tokens { quantity }
  }
}`;

export async function dandelionUtxos({ network, address, env = process.env, limit = 100 }) {
  const url = dandelionUrl(network, env);
  if (!url) throw new Error("No Dandelion GraphQL node is set for this network.");
  const rows = (await gql(url, UTXOS, { address, limit }))?.utxos || [];
  // Blockfrost shape: { tx_hash, output_index, amount: [{ unit, quantity }] }.
  // Coins holding tokens get a token entry, so the builder skips them.
  return rows.map((u) => ({
    tx_hash: u.txHash,
    output_index: Number(u.index),
    amount: [
      { unit: "lovelace", quantity: String(u.value) },
      ...((u.tokens || []).length ? [{ unit: "token", quantity: "1" }] : []),
    ],
  }));
}

const SUBMIT = `mutation NightlaneSubmit($transaction: String!) {
  submitTransaction(transaction: $transaction) { hash }
}`;

// cbor: a Buffer with the signed transaction.
export async function dandelionSubmit({ network, cbor, env = process.env }) {
  const url = dandelionUrl(network, env);
  if (!url) throw new Error("No Dandelion GraphQL node is set for this network.");
  const data = await gql(url, SUBMIT, { transaction: Buffer.from(cbor).toString("hex") }, 15000);
  return data?.submitTransaction?.hash || null;
}

const TX_METADATA = `query NightlaneTxMetadata($hash: Hash32Hex!, $label: Word64Type!) {
  transactions(where: { hash: { _eq: $hash } }) {
    metadata(where: { key: { _eq: $label } }) { value }
  }
}`;

// The label-8420 metadata of one transaction, or null if the node doesn't
// have it (yet). Used to confirm a document fingerprint landed.
export async function dandelionTxMetadata({ network, txHash, env = process.env }) {
  const url = dandelionUrl(network, env);
  if (!url) throw new Error("No Dandelion GraphQL node is set for this network.");
  const data = await gql(url, TX_METADATA, { hash: String(txHash), label: LABEL });
  const tx = (data?.transactions || [])[0];
  return tx ? (tx.metadata || [])[0]?.value ?? null : null;
}
