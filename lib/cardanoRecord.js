// Writes a carrier-check fingerprint (lib/carrierFingerprint.js) onto the
// Cardano blockchain as transaction metadata, so anyone can later prove the
// check happened on that date and hasn't been changed.
//
// OFF unless these are set (in Vercel, typed in by Rob himself):
//   CARDANO_NETWORK        "preprod" (free test network) or "mainnet"
//   CARDANO_WALLET_MNEMONIC  the site wallet's recovery words (a small,
//                            separate wallet used only for these records)
// plus at least one way to reach Cardano. They are tried in this order:
//   1. DANDELION_GRAPHQL_URL  a Dandelion node (main; preprod has a default)
//   2. DEMETER_BLOCKFROST_URL Demeter's Blockfrost-compatible API, the full
//      base URL from the Demeter console (ends in /api/v0). If Demeter gives a
//      separate key, put it in DEMETER_API_KEY.
//   3. BLOCKFROST_PROJECT_ID  blockfrost.io, until it shuts down
//      (preprod 30 Dec 2026, mainnet 31 Jan 2027)
//
// Each record is a tiny transaction that sends the wallet's own funds back to
// itself with the fingerprint attached; the only cost is the network fee
// (a fraction of a dollar on mainnet, free test ADA on preprod).
import * as CSL from "@emurgo/cardano-serialization-lib-nodejs";
import { mnemonicToEntropy } from "bip39";
import { fingerprintRecord } from "./carrierFingerprint";
import { dandelionRecordsForDot, dandelionStats, dandelionUrl, dandelionProtocolParams, dandelionUtxos, dandelionSubmit, dandelionTxMetadata, isBlankRecord } from "./dandelion";

// Metadata label for Nightlane records. Arbitrary but fixed, so explorers and
// our own verifier can find them.
export const METADATA_LABEL = 8420;

const BLOCKFROST = {
  preprod: "https://cardano-preprod.blockfrost.io/api/v0",
  mainnet: "https://cardano-mainnet.blockfrost.io/api/v0",
};
const EXPLORER = {
  preprod: "https://preprod.cardanoscan.io/transaction/",
  mainnet: "https://cardanoscan.io/transaction/",
};

export function cardanoConfig(env = process.env) {
  const network = env.CARDANO_NETWORK === "mainnet" ? "mainnet" : env.CARDANO_NETWORK === "preprod" ? "preprod" : null;
  // Pasted values sometimes carry extra page text; keep only the key itself
  // (Blockfrost keys are the network name plus 32 letters/digits) and only the
  // recovery words.
  const rawId = String(env.BLOCKFROST_PROJECT_ID || "");
  const projectId = (rawId.match(/\b(?:preprod|preview|mainnet)[A-Za-z0-9]{32}\b/) || [null])[0];
  const words = String(env.CARDANO_WALLET_MNEMONIC || "").toLowerCase().match(/[a-z]+/g) || [];
  const mnemonic = [12, 15, 18, 21, 24].includes(words.length) ? words.join(" ") : null;
  const dandelion = network ? dandelionUrl(network, env) : null;
  // Blockfrost-style APIs (same paths and answers), backup first.
  const rest = [];
  const demeterUrl = String(env.DEMETER_BLOCKFROST_URL || "").trim().replace(/\/+$/, "");
  if (/^https:\/\/\S+$/.test(demeterUrl)) {
    const key = String(env.DEMETER_API_KEY || "").trim();
    rest.push({ name: "demeter", base: demeterUrl, headers: key ? { "dmtr-api-key": key, project_id: key } : {} });
  }
  if (network && projectId) rest.push({ name: "blockfrost", base: BLOCKFROST[network], headers: { project_id: projectId } });
  return {
    enabled: !!(network && mnemonic && (dandelion || rest.length)), network, projectId, mnemonic, dandelion, rest,
    problems: [
      !network && "CARDANO_NETWORK should be preprod or mainnet",
      network && !dandelion && !rest.length && "no Cardano connection is set (DANDELION_GRAPHQL_URL, DEMETER_BLOCKFROST_URL or BLOCKFROST_PROJECT_ID)",
      !mnemonic && `CARDANO_WALLET_MNEMONIC should be 12-24 words (found ${words.length})`,
    ].filter(Boolean),
  };
}

export function explorerUrl(network, txHash) {
  return `${EXPLORER[network] || EXPLORER.preprod}${txHash}`;
}

// Standard Cardano wallet keys (CIP-1852, account 0, first address), the same
// address Eternl, Lace or GameChanger shows for these recovery words.
export function walletFromMnemonic(mnemonic, network) {
  const entropy = Buffer.from(mnemonicToEntropy(mnemonic.trim().split(/\s+/).join(" ")), "hex");
  const root = CSL.Bip32PrivateKey.from_bip39_entropy(entropy, Buffer.from(""));
  const harden = (n) => 0x80000000 + n;
  const account = root.derive(harden(1852)).derive(harden(1815)).derive(harden(0));
  const paymentKey = account.derive(0).derive(0);
  const stakeKey = account.derive(2).derive(0);
  const networkId = network === "mainnet" ? CSL.NetworkInfo.mainnet().network_id() : CSL.NetworkInfo.testnet_preprod().network_id();
  const address = CSL.BaseAddress.new(
    networkId,
    CSL.Credential.from_keyhash(paymentKey.to_public().to_raw_key().hash()),
    CSL.Credential.from_keyhash(stakeKey.to_public().to_raw_key().hash()),
  ).to_address();
  return { address, bech32: address.to_bech32(), signingKey: paymentKey.to_raw_key() };
}

// The metadata we attach: the record's facts (so anyone can recompute the
// fingerprint) plus the fingerprint itself. Cardano metadata has no booleans
// or nulls and caps strings at 64 bytes, so flags are 1/0, long names are
// split into chunks, and empty values are left out.
const chunk = (str, size = 60) => (str.match(new RegExp(`.{1,${size}}`, "g")) || []);

export function recordMetadata({ hash, record }) {
  const facts = {
    v: record.v,
    name: chunk(record.name),
    allowed: record.allowedToOperate ? 1 : 0,
    oos: record.outOfService ? 1 : 0,
    auth: record.authorities.map((a) => String(a).slice(0, 60)),
    authUnknown: record.authorityUnknown ? 1 : 0,
    cargo: record.cargoInsurance ? 1 : 0,
  };
  if (record.bipdInsurance !== null && record.bipdInsurance !== undefined) facts.bipd = record.bipdInsurance;
  if (record.powerUnits !== null && record.powerUnits !== undefined) facts.pu = record.powerUnits;
  return { app: "nightlane", kind: "carrier-check", dot: record.dot, on: record.checkedOn, sha256: hash, facts };
}

// Rebuild the exact record that was hashed from on-chain metadata, or null for
// early records that carried only the fingerprint.
export function recordFromMetadata(md) {
  const f = md?.facts;
  if (!f) return null;
  return {
    v: Number(f.v),
    dot: String(md.dot),
    name: (Array.isArray(f.name) ? f.name : [f.name || ""]).join(""),
    allowedToOperate: Number(f.allowed) === 1,
    outOfService: Number(f.oos) === 1,
    authorities: Array.isArray(f.auth) ? f.auth.map(String) : [],
    authorityUnknown: Number(f.authUnknown) === 1,
    bipdInsurance: f.bipd === undefined ? null : f.bipd,
    cargoInsurance: Number(f.cargo) === 1,
    powerUnits: f.pu === undefined ? null : Number(f.pu),
    checkedOn: String(md.on),
  };
}

// A transaction under label 8420 holds either one record (kind
// "carrier-check") or a batch of them (kind "carrier-check-batch", with the
// same per-record fields inside "records"). Batching many checks into one
// transaction costs far less than one transaction per check. Returns the
// records as single-record objects either way.
export function expandRecords(md) {
  if (!md || md.app !== "nightlane") return [];
  if (md.kind === "carrier-check-batch") {
    return (Array.isArray(md.records) ? md.records : [])
      .filter((r) => r && r.dot && r.sha256 && (!r.kind || r.kind === "carrier-check"))
      .map((r) => ({ app: "nightlane", kind: "carrier-check", ...r }));
  }
  return md.dot ? [md] : [];
}

// Batch layout: { app, kind: "carrier-check-batch", v: 1, records: [ ... ] },
// where each entry is a single record's metadata without "app". Entries keep
// their own kind: "carrier-check", or "document" (a My Documents fingerprint:
// just { kind, on, sha256 }, see lib/documentFingerprint.js).
export function batchMetadata(entries) {
  return {
    app: "nightlane",
    kind: "carrier-check-batch",
    v: 1,
    records: entries.map(({ app, ...rest }) => ({ kind: "carrier-check", ...rest })),
  };
}

// Pure transaction building (no network), so it can be tested offline.
// params: Blockfrost /epochs/latest/parameters shape. utxos: Blockfrost
// /addresses/{addr}/utxos shape.
export function buildSignedRecordTx({ wallet, params, utxos, metadata, pickRandom = true, extraOutputs = [] }) {
  const cfg = CSL.TransactionBuilderConfigBuilder.new()
    .fee_algo(CSL.LinearFee.new(CSL.BigNum.from_str(String(params.min_fee_a)), CSL.BigNum.from_str(String(params.min_fee_b))))
    .pool_deposit(CSL.BigNum.from_str(String(params.pool_deposit)))
    .key_deposit(CSL.BigNum.from_str(String(params.key_deposit)))
    .max_value_size(Number(params.max_val_size))
    .max_tx_size(Number(params.max_tx_size))
    .coins_per_utxo_byte(CSL.BigNum.from_str(String(params.coins_per_utxo_size ?? params.coins_per_utxo_word)))
    .build();
  const tb = CSL.TransactionBuilder.new(cfg);

  const inputs = CSL.TransactionUnspentOutputs.new();
  for (const u of utxos) {
    const lovelace = (u.amount || []).find((a) => a.unit === "lovelace");
    if (!lovelace) continue;
    // Only plain-ADA outputs, so we never move tokens by accident.
    if ((u.amount || []).length !== 1) continue;
    const input = CSL.TransactionInput.new(CSL.TransactionHash.from_hex(u.tx_hash), u.output_index ?? u.tx_index);
    const output = CSL.TransactionOutput.new(wallet.address, CSL.Value.new(CSL.BigNum.from_str(String(lovelace.quantity))));
    inputs.add(CSL.TransactionUnspentOutput.new(input, output));
  }
  if (inputs.len() === 0) throw new Error("The record wallet has no plain ADA to pay the network fee.");
  if (pickRandom) {
    // Spend one random coin (of at least 1.5 ADA) instead of the biggest, so
    // records made seconds apart don't all try to spend the same coin.
    const usable = [];
    for (let i = 0; i < inputs.len(); i++) {
      const u = inputs.get(i);
      if (Number(u.output().amount().coin().to_str()) >= 1_500_000) usable.push(u);
    }
    if (usable.length === 0) throw new Error("The record wallet has no coin big enough for a record.");
    const u = usable[Math.floor(Math.random() * usable.length)];
    tb.add_regular_input(wallet.address, u.input(), u.output().amount());
  } else {
    tb.add_inputs_from(inputs, CSL.CoinSelectionStrategyCIP2.LargestFirst);
  }
  for (const out of extraOutputs) {
    tb.add_output(CSL.TransactionOutput.new(wallet.address, CSL.Value.new(CSL.BigNum.from_str(String(out)))));
  }

  if (metadata) {
  const general = CSL.GeneralTransactionMetadata.new();
  general.insert(
    CSL.BigNum.from_str(String(METADATA_LABEL)),
    CSL.encode_json_str_to_metadatum(JSON.stringify(metadata), CSL.MetadataJsonSchema.BasicConversions),
  );
  const aux = CSL.AuxiliaryData.new();
  aux.set_metadata(general);
  tb.set_auxiliary_data(aux);
  }

  tb.add_change_if_needed(wallet.address);
  const unsigned = tb.build_tx();

  const fixed = CSL.FixedTransaction.from_bytes(unsigned.to_bytes());
  fixed.sign_and_add_vkey_signature(wallet.signingKey);
  return { cbor: Buffer.from(fixed.to_bytes()), txHash: fixed.transaction_hash().to_hex(), fee: unsigned.body().fee().to_str() };
}

// One call to a Blockfrost-style API: Demeter first, then Blockfrost while it
// lasts. A 404 is a real answer ("nothing there"), so it isn't retried
// elsewhere; any other failure moves on to the next provider.
export async function blockfrost(config, path, init = {}) {
  const providers = config.rest || [];
  if (!providers.length) throw new Error(`No Blockfrost-style API is set (${path}).`);
  const errors = [];
  for (const p of providers) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10000);
    try {
      const res = await fetch(`${p.base}${path}`, {
        ...init,
        headers: { ...p.headers, ...(init.headers || {}) },
        cache: "no-store",
        signal: ctrl.signal,
      });
      const text = await res.text();
      if (res.status === 404) throw Object.assign(new Error(`${p.name} ${path} failed (404): ${text.slice(0, 200)}`), { final: true });
      if (!res.ok) throw new Error(`${p.name} ${path} failed (${res.status}): ${text.slice(0, 200)}`);
      return text ? JSON.parse(text) : null;
    } catch (e) {
      if (e.final) throw e;
      errors.push(e.name === "AbortError" ? `${p.name} ${path} timed out` : e.message);
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(errors.join(" | "));
}

// Fee settings and the record wallet's coins: Dandelion first, then the
// Blockfrost-style backup.
async function paramsAndCoins(config, env, wallet) {
  const errors = [];
  if (config.dandelion) {
    try {
      const [params, utxos] = await Promise.all([
        dandelionProtocolParams({ network: config.network, env }),
        dandelionUtxos({ network: config.network, address: wallet.bech32, env }),
      ]);
      return { params, utxos, via: "dandelion" };
    } catch (e) {
      errors.push(e.message);
    }
  }
  if (config.rest.length) {
    try {
      const [params, utxos] = await Promise.all([
        blockfrost(config, "/epochs/latest/parameters"),
        blockfrost(config, `/addresses/${wallet.bech32}/utxos?count=100`).catch(notFoundIsEmpty),
      ]);
      return { params, utxos, via: "backup" };
    } catch (e) {
      errors.push(e.message);
    }
  }
  throw new Error(errors.join(" | ") || "No Cardano connection is set.");
}

// Send a signed transaction: Dandelion first, then the backup. Sending the
// same signed transaction twice is harmless (it can only land once).
async function submitSigned(config, env, cbor) {
  const errors = [];
  if (config.dandelion) {
    try {
      await dandelionSubmit({ network: config.network, cbor, env });
      return "dandelion";
    } catch (e) {
      errors.push(`dandelion: ${e.message}`);
    }
  }
  if (config.rest.length) {
    try {
      await blockfrost(config, "/tx/submit", { method: "POST", headers: { "Content-Type": "application/cbor" }, body: cbor });
      return "backup";
    } catch (e) {
      errors.push(e.message);
    }
  }
  throw new Error(errors.join(" | ") || "No Cardano connection is set.");
}

// Full flow: fetch params and coins, build, sign, submit. Returns the
// transaction hash and an explorer link.
export async function recordOnCardano({ hash, record }, env = process.env) {
  return submitMetadata(recordMetadata({ hash, record }), env);
}

// Writes any Nightlane label-8420 metadata (one record or a batch).
export async function submitMetadata(metadata, env = process.env) {
  const config = cardanoConfig(env);
  if (!config.enabled) return { skipped: true, reason: "Cardano recording is not set up.", problems: config.problems };
  const wallet = walletFromMnemonic(config.mnemonic, config.network);
  const { params, utxos } = await paramsAndCoins(config, env, wallet);
  let lastError;
  for (let attempt = 0; attempt < 3; attempt++) {
    // A coin just spent by another record may still look unspent for a few
    // seconds; a fresh random pick usually lands on a free one.
    const { cbor, txHash, fee } = buildSignedRecordTx({ wallet, params, utxos, metadata });
    try {
      const via = await submitSigned(config, env, cbor);
      return { txHash, fee, network: config.network, url: explorerUrl(config.network, txHash), via };
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError;
}

// Nightlane's records for one DOT number, newest first. Anyone can write
// metadata under any label, so each record only counts if (1) it was sent
// from Nightlane's own wallet and (2) its facts hash to its fingerprint.
// source: "auto" (Dandelion, then the backup), "dandelion", or "blockfrost"
// (the Blockfrost-style backup only: Demeter, then Blockfrost).
export async function listRecordsForDot(dot, { max = 10, scanPages = 3, env = process.env, source = "auto" } = {}) {
  const config = cardanoConfig(env);
  if (!config.enabled) return { enabled: false, records: [] };
  const clean = String(dot || "").replace(/\D/g, "");
  const wallet = walletFromMnemonic(config.mnemonic, config.network);
  let found;
  let used = "dandelion";
  let mainError = null;
  if (source !== "blockfrost" && config.dandelion) {
    try {
      found = await dandelionRecordsForDot({ network: config.network, dot: clean, walletBech32: wallet.bech32, max, env });
    } catch (e) {
      if (source === "dandelion") throw e;
      mainError = e.message;
    }
  } else if (source === "dandelion") {
    throw new Error("No Dandelion GraphQL node is set for this network.");
  }
  if (!found) {
    // Backup: the same records through a Blockfrost-style API.
    used = config.rest[0]?.name || "blockfrost";
    found = await blockfrostRecordsForDot(config, wallet, clean, { max, scanPages });
  }
  const records = found.map(({ txHash, md, blockTime, fromNightlane }) => {
    const record = recordFromMetadata(md);
    const hashMatches = record ? fingerprintRecord(record) === md.sha256 : null;
    return {
      txHash, url: explorerUrl(config.network, txHash), checkedOn: md.on, sha256: md.sha256,
      record, fromNightlane, hashMatches, blockTime,
    };
  });
  return { enabled: true, network: config.network, wallet: wallet.bech32, source: used, mainError, records };
}

async function blockfrostRecordsForDot(config, wallet, clean, { max, scanPages }) {
  const found = [];
  for (let page = 1; page <= scanPages && found.length < max; page++) {
    const rows = await blockfrost(config, `/metadata/txs/labels/${METADATA_LABEL}?order=desc&count=100&page=${page}`).catch((e) => {
      if (String(e.message).includes("(404)")) return [];
      throw e;
    });
    for (const row of rows || []) {
      for (const md of expandRecords(row.json_metadata)) {
        if (String(md.dot) === clean && !found.some((f) => f.txHash === row.tx_hash && f.md.sha256 === md.sha256)) found.push({ txHash: row.tx_hash, md });
      }
      if (found.length >= max) break;
    }
    if (!rows || rows.length < 100) break;
  }
  // Look each transaction up once, even when it holds several of this DOT's records.
  const txInfo = new Map();
  for (const txHash of new Set(found.map((f) => f.txHash))) {
    txInfo.set(txHash, Promise.all([
      blockfrost(config, `/txs/${txHash}/utxos`),
      blockfrost(config, `/txs/${txHash}`),
    ]));
  }
  return Promise.all(found.map(async ({ txHash, md }) => {
    const [utxos, tx] = await txInfo.get(txHash);
    return {
      txHash, md,
      fromNightlane: (utxos?.inputs || []).length > 0 && utxos.inputs.every((i) => i.address === wallet.bech32),
      blockTime: tx?.block_time ? new Date(tx.block_time * 1000).toISOString() : null,
    };
  }));
}

// Called after a public carrier check: record it on Cardano once per DOT per
// day, plus again whenever the carrier's facts change that day. On mainnet
// this only runs when CARDANO_AUTO_RECORD=1, since
// every record costs a real (small) fee. Never throws and gives up after a
// few seconds, so a slow network can't hold up the check itself.
// Records sent in the last few minutes, by "dot|date". A new record takes ~20-60s
// to show up in Blockfrost's metadata index, so without this a second check of
// the same carrier in that window would record it twice.
const recentSubmissions = new Map();
function rememberRecent(key, value) {
  recentSubmissions.set(key, { ...value, at: Date.now() });
  for (const [k, v] of recentSubmissions) if (Date.now() - v.at > 10 * 60 * 1000) recentSubmissions.delete(k);
}

// The row (from Blockfrost's label-8420 list) that already holds this exact
// check, single or inside a batch.
export function findTodaysRecord(rows, fp) {
  return (rows || []).find((r) => expandRecords(r.json_metadata).some((md) =>
    String(md.dot) === fp.record.dot && md.on === fp.record.checkedOn && md.sha256 === fp.hash));
}

// Today's record of this exact check, if it's already on Cardano:
// { txHash } or null. Dandelion first, then the Blockfrost-style backup.
export async function findTodaysRecordOnChain(config, fp, env = process.env) {
  if (config.dandelion) {
    try {
      const wallet = walletFromMnemonic(config.mnemonic, config.network);
      const rows = await dandelionRecordsForDot({ network: config.network, dot: fp.record.dot, walletBech32: wallet.bech32, max: 20, env });
      const hit = rows.find((r) => r.md.on === fp.record.checkedOn && r.md.sha256 === fp.hash);
      return hit ? { txHash: hit.txHash } : null;
    } catch {
      // fall through to the backup
    }
  }
  if (!config.rest.length) return null;
  const rows = await blockfrost(config, `/metadata/txs/labels/${METADATA_LABEL}?order=desc&count=100`).catch(() => []);
  const today = findTodaysRecord(rows, fp);
  return today ? { txHash: today.tx_hash } : null;
}

export async function recordCheckIfNeeded(snapshot, { env = process.env, timeoutMs = 7000 } = {}) {
  // No legal name means no such company: nothing worth a permanent record.
  if (!String(snapshot?.legalName || "").trim()) return null;
  const config = cardanoConfig(env);
  if (!config.enabled) return null;
  if (config.network === "mainnet" && env.CARDANO_AUTO_RECORD !== "1") return null;
  const work = (async () => {
    const { fingerprintSnapshot } = await import("./carrierFingerprint");
    const fp = fingerprintSnapshot(snapshot);
    // Batching (default): put the check in the queue; the queue is written to
    // Cardano in one transaction per batch (see lib/cardanoBatch.js). Falls
    // back to one transaction per check if the queue table isn't set up.
    if (env.CARDANO_BATCH !== "0") {
      const { queueCheck } = await import("./cardanoBatch");
      const queued = await queueCheck(fp, { env, config }).catch(() => null);
      if (queued) return queued;
    }
    // Skip only if today's record already holds these exact facts. If the
    // carrier's status changed since (authority pulled, insurance dropped),
    // the fingerprint differs and a new record is written right away.
    const today = await findTodaysRecordOnChain(config, fp, env);
    if (today) return { existing: true, txHash: today.txHash, url: explorerUrl(config.network, today.txHash) };
    const key = `${fp.record.dot}|${fp.record.checkedOn}|${fp.hash}`;
    const recent = recentSubmissions.get(key);
    if (recent && Date.now() - recent.at < 10 * 60 * 1000) return { existing: true, pending: true, txHash: recent.txHash, url: recent.url };
    const res = await recordOnCardano(fp, env);
    if (res.skipped) return null;
    rememberRecent(key, { txHash: res.txHash, url: res.url });
    statsCache = { at: 0, value: null };
    return { existing: false, txHash: res.txHash, url: res.url };
  })();
  const timeout = new Promise((resolve) => setTimeout(() => resolve(null), timeoutMs));
  try {
    return await Promise.race([work.catch(() => null), timeout]);
  } catch {
    return null;
  }
}

// Usage numbers for the verify page: how many genuine Nightlane records exist
// and how many different carriers they cover. Counts only label-8420 records
// whose transaction came from Nightlane's wallet. Cached for 5 minutes per
// server instance to stay well inside Blockfrost's free limits.
let statsCache = { at: 0, value: null };
export async function recordStats({ env = process.env, maxPages = 10, source = "auto" } = {}) {
  if (source === "auto" && statsCache.value && Date.now() - statsCache.at < 60 * 1000) return statsCache.value;
  const config = cardanoConfig(env);
  if (!config.enabled) return null;
  const wallet = walletFromMnemonic(config.mnemonic, config.network);
  let counts = null;
  let used = "dandelion";
  if (source !== "blockfrost" && config.dandelion) {
    try {
      counts = await dandelionStats({ network: config.network, walletBech32: wallet.bech32, env });
    } catch (e) {
      if (source === "dandelion") throw e;
    }
  } else if (source === "dandelion") {
    throw new Error("No Dandelion GraphQL node is set for this network.");
  }
  if (!counts) {
    // Backup: same counts through a Blockfrost-style API.
    used = config.rest[0]?.name || "blockfrost";
    try {
      counts = await blockfrostStats(config, wallet, maxPages);
    } catch (e) {
      if (source === "blockfrost") throw e;
      return statsCache.value; // both down: keep showing the last known numbers
    }
  }
  const value = { ...counts, network: config.network, source: used };
  if (source === "auto") statsCache = { at: Date.now(), value };
  return value;
}

const notFoundIsEmpty = (e) => {
  if (String(e.message).includes("(404)")) return [];
  throw e;
};

async function blockfrostStats(config, wallet, maxPages) {
  const walletTxs = new Set();
  for (let page = 1; page <= maxPages; page++) {
    const rows = await blockfrost(config, `/addresses/${wallet.bech32}/transactions?count=100&page=${page}`).catch(notFoundIsEmpty);
    for (const r of rows || []) walletTxs.add(r.tx_hash);
    if (!rows || rows.length < 100) break;
  }
  let records = 0;
  const carriers = new Set();
  for (let page = 1; page <= maxPages; page++) {
    const rows = await blockfrost(config, `/metadata/txs/labels/${METADATA_LABEL}?count=100&page=${page}`).catch(notFoundIsEmpty);
    for (const r of rows || []) {
      if (!walletTxs.has(r.tx_hash)) continue;
      for (const md of expandRecords(r.json_metadata)) {
        if (isBlankRecord(md)) continue;
        records++;
        carriers.add(String(md.dot));
      }
    }
    if (!rows || rows.length < 100) break;
  }
  return { records, carriers: carriers.size };
}

// One-time setup: split the wallet into many small coins (default 20 x 4 ADA)
// so several records can be written at the same moment.
export async function splitWalletCoins({ count = 20, lovelaceEach = 4_000_000, env = process.env } = {}) {
  const config = cardanoConfig(env);
  if (!config.enabled) return { skipped: true, problems: config.problems };
  const wallet = walletFromMnemonic(config.mnemonic, config.network);
  const { params, utxos } = await paramsAndCoins(config, env, wallet);
  const { cbor, txHash, fee } = buildSignedRecordTx({
    wallet, params, utxos, metadata: null, pickRandom: false, extraOutputs: Array(count).fill(lovelaceEach),
  });
  await submitSigned(config, env, cbor);
  return { txHash, fee, coins: count, url: explorerUrl(config.network, txHash) };
}

// Daily health check (run from the Authority Watch cron). Returns a list of
// plain-English problems; empty means everything is fine. Costs nothing: it
// only reads, never writes a record.
export async function cardanoHealth({ env = process.env } = {}) {
  const config = cardanoConfig(env);
  if (!config.enabled) return { ok: false, problems: [`Cardano records are switched off: ${config.problems.join("; ")}.`] };
  const wallet = walletFromMnemonic(config.mnemonic, config.network);
  const problems = [];
  const unit = config.network === "mainnet" ? "ADA" : "test ADA";
  const minAda = Number(env.CARDANO_LOW_BALANCE_ADA) || (config.network === "mainnet" ? 10 : 50);
  const lovelaceOf = (utxos) => (utxos || []).reduce((sum, u) => sum + Number((u.amount || []).find((a) => a.unit === "lovelace")?.quantity || 0), 0);
  let balanceAda = null;

  // Main: Dandelion.
  if (!config.dandelion) {
    problems.push("No Dandelion node is set (DANDELION_GRAPHQL_URL in Vercel), so Cardano records run on the backup only.");
  } else {
    try {
      balanceAda = lovelaceOf(await dandelionUtxos({ network: config.network, address: wallet.bech32, env })) / 1e6;
    } catch (e) {
      problems.push(`The main Cardano connection (Dandelion) isn't answering. Records still work if the backup is fine. (${String(e.message).slice(0, 120)})`);
    }
  }

  // Backup: each Blockfrost-style API, checked on its own.
  const demeter = config.rest.find((p) => p.name === "demeter");
  if (!demeter) {
    problems.push("No Demeter backup is set (DEMETER_BLOCKFROST_URL in Vercel). Blockfrost, the old backup, stops on 31 January 2027.");
  }
  for (const p of config.rest) {
    try {
      const utxos = await blockfrost({ ...config, rest: [p] }, `/addresses/${wallet.bech32}/utxos?count=100`).catch(notFoundIsEmpty);
      if (balanceAda === null) balanceAda = lovelaceOf(utxos) / 1e6;
    } catch (e) {
      // Blockfrost is shutting down; only Demeter failing is worth an alert.
      if (p.name === "demeter") problems.push(`The Demeter backup isn't answering. (${String(e.message).slice(0, 120)})`);
    }
  }

  if (balanceAda === null) {
    problems.push("No Cardano connection answered, so new carrier checks aren't being saved to Cardano right now.");
  } else if (balanceAda < minAda) {
    problems.push(`The site wallet is low: ${balanceAda.toFixed(2)} ${unit} left (alert level ${minAda}). Each record costs about 0.18. Top it up so new records keep saving.`);
  }
  return {
    ok: problems.length === 0, problems, network: config.network, balanceAda,
    main: config.dandelion ? "dandelion" : null, backups: config.rest.map((p) => p.name),
  };
}
