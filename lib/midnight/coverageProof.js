// Reads Nightlane's coverage-proof contract on Midnight (read-only).
//
// A carrier proves "my insurance meets this broker's minimum through this
// date" without sharing its COI (midnight/coverage-proof). This module lets
// the website show those answers: it fetches the contract's public state from
// a Midnight indexer and decodes it with the compiled contract. No wallet, no
// fees, nothing private.
import { createHash } from "node:crypto";
import { ContractState } from "@midnight-ntwrk/compact-runtime";
import { contractStateHex } from "./indexerState.js";
import { ledger as ledgerV1 } from "./coverage-proof-contract/index.js";
import { ledger as ledgerV2 } from "./coverage-proof-v2-contract/index.js";

const NETWORKS = {
  preview: {
    indexer: "https://indexer.preview.midnight.network/api/v4/graphql",
    contractAddress: "9ccc58c5193805c62f09e8d596e450c8996220a8d7391587f0467fd5cfc94e99",
  },
  // Deployed 11/21/2026. The indexer needs a Blockfrost Midnight Mainnet key,
  // so MIDNIGHT_COVERAGE_INDEXER must be set (it is never committed).
  mainnet: {
    indexer: null,
    contractAddress: "8d75b4b12ee4239e0c07c59d54bcaf52b87dec4341097ef7bd309e769be873f6",
    // Version 2 (FMCSA authority check). Set after deploy, or use
    // MIDNIGHT_COVERAGE_CONTRACT_V2.
    contractAddressV2: "5708a96e180397f267c5646993aea5799b99cfa0c9635b4ab366ed60ba45a956",
  },
};

export function coverageConfig(env = process.env) {
  const network = env.MIDNIGHT_COVERAGE_NETWORK || "preview";
  const base = NETWORKS[network] || {};
  return {
    network,
    indexer: env.MIDNIGHT_COVERAGE_INDEXER || base.indexer,
    // Optional second indexer (another provider), tried when the first fails.
    // Blockfrost is the only public Midnight mainnet indexer today and is
    // winding down its Cardano service, so this keeps a switch ready.
    indexerBackup: env.MIDNIGHT_COVERAGE_INDEXER_BACKUP || null,
    contractAddress: env.MIDNIGHT_COVERAGE_CONTRACT || base.contractAddress,
    contractAddressV2: env.MIDNIGHT_COVERAGE_CONTRACT_V2 || base.contractAddressV2 || null,
  };
}

// Same id the CLI and coverage requests use: SHA-256 of the request text,
// trimmed, lower-cased, with runs of spaces collapsed.
export function requestIdOf(text) {
  const norm = String(text).trim().replace(/\s+/g, " ").toLowerCase();
  return new Uint8Array(createHash("sha256").update(norm).digest());
}

async function fetchLedger(config, address = config.contractAddress, ledger = ledgerV1) {
  const hex = await contractStateHex(config, address);
  return ledger(ContractState.deserialize(Buffer.from(hex, "hex")).data);
}

const toProof = (p) => ({
  dot: String(p.dot),
  minLiability: Number(p.minLiability),
  minCargo: Number(p.minCargo),
  coveredThrough: new Date(Number(p.coveredThrough) * 1000).toISOString().slice(0, 10),
  attestorId: Number(p.attestorId),
  // Version 2 only: when Nightlane last saw FMCSA authority active, and the
  // fingerprint of that check's public Cardano record.
  authorityCheckedOn: p.authorityCheckedAt ? new Date(Number(p.authorityCheckedAt) * 1000).toISOString().slice(0, 10) : null,
  authorityRecord: p.authorityRecord ? Buffer.from(p.authorityRecord).toString("hex") : null,
});

// Both contract versions, newest first (version 1 keeps its earlier proofs).
async function ledgers(config) {
  const list = [];
  if (config.contractAddressV2) list.push(await fetchLedger(config, config.contractAddressV2, ledgerV2));
  list.push(await fetchLedger(config));
  return list;
}

// { found, proof } for one request, plus how many requests are answered.
export async function checkCoverageRequest(text, { env = process.env } = {}) {
  const config = coverageConfig(env);
  const states = await ledgers(config);
  const id = requestIdOf(text);
  const total = states.reduce((n, s) => n + Number(s.proofs.size()), 0);
  for (const state of states) {
    if (state.proofs.member(id)) return { config, total, found: true, proof: toProof(state.proofs.lookup(id)) };
  }
  return { config, total, found: false, proof: null };
}

export async function coverageStats({ env = process.env } = {}) {
  const config = coverageConfig(env);
  const states = await ledgers(config);
  return { config, total: states.reduce((n, s) => n + Number(s.proofs.size()), 0), attestors: Number(states[0].attestors.size()) };
}

// One answered request from the contract, for the clearly-labeled sample on the
// coverage check (Preview test network). Request names are stored only as
// hashes, so the sample shows the answer, not the name.
export async function sampleCoverageProof({ env = process.env } = {}) {
  const config = coverageConfig(env);
  const state = await fetchLedger(config);
  let proof = null;
  for (const [, value] of state.proofs) {
    proof = toProof(value);
    break;
  }
  return { config, total: Number(state.proofs.size()), found: Boolean(proof), proof };
}

// Daily health check (run from the Authority Watch cron), like cardanoHealth.
// Read-only and free: reads the coverage contract's public state from each
// configured indexer on its own, so a dead backup is noticed even while the
// main one works. Returns plain-English problems; empty means all good.
const BLOCKFROST_MIDNIGHT_CLOSES = "2027-01-31";
export async function midnightHealth({ env = process.env, today = new Date() } = {}) {
  const config = coverageConfig(env);
  const problems = [];
  const read = async (indexer) => {
    const states = await ledgers({ ...config, indexer, indexerBackup: null });
    return states.reduce((n, s) => n + Number(s.proofs.size()), 0);
  };
  const short = (e) => String(e?.message || e).slice(0, 120);
  let proofs = null;

  if (!config.indexer) {
    problems.push(`No Midnight indexer is set for ${config.network} (MIDNIGHT_COVERAGE_INDEXER in Vercel), so the Private Coverage Check can't show answers.`);
  } else {
    try {
      proofs = await read(config.indexer);
    } catch (e) {
      problems.push(`The main Midnight connection isn't answering, so the Private Coverage Check ${config.indexerBackup ? "is running on the backup" : "can't show answers right now"}. (${short(e)})`);
    }
  }
  if (config.indexerBackup) {
    try {
      const n = await read(config.indexerBackup);
      if (proofs === null) proofs = n;
    } catch (e) {
      problems.push(`The backup Midnight connection isn't answering. (${short(e)})`);
    }
  } else if (config.network === "mainnet" && today.toISOString().slice(0, 10) >= "2027-01-01") {
    // Before January this is a known, planned item, so it doesn't email daily.
    problems.push(`No backup Midnight connection is set (MIDNIGHT_COVERAGE_INDEXER_BACKUP). Blockfrost's Midnight service closes ${BLOCKFROST_MIDNIGHT_CLOSES}; switch to the replacement before then.`);
  }
  return { ok: problems.length === 0, problems, network: config.network, proofs };
}
