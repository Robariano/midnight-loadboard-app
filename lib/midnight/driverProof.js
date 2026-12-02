// Reads Nightlane's driver-proof contract on Midnight (read-only): "this
// driver is on the carrier's policy through this date". Same indexer and
// network settings as the coverage proof (coverageProof.js).
import { ContractState } from "@midnight-ntwrk/compact-runtime";
import { contractStateHex } from "./indexerState.js";
import { ledger, pureCircuits } from "./driver-proof-contract/index.js";
import { coverageConfig, requestIdOf } from "./coverageProof.js";

// Set MIDNIGHT_DRIVER_CONTRACT (or fill this in) after deploy:driver.
const ADDRESSES = {
  mainnet: "ef75176963512470912981d1802ca3507a2769f6681cca8f05d1f9cc65f11bfc",
};

export function driverConfig(env = process.env) {
  const base = coverageConfig(env);
  return { ...base, contractAddress: env.MIDNIGHT_DRIVER_CONTRACT || ADDRESSES[base.network] || null };
}

/** Same normalization as the worker: ASCII, upper case, single spaces, 2-32 chars. */
export function normalizeDriverName(name) {
  const v = String(name || "").normalize("NFKD").replace(/[^\x20-\x7e]/g, "").trim().replace(/\s+/g, " ").toUpperCase();
  return v.length >= 2 && v.length <= 32 ? v : null;
}

/** The same commitment the contract stores (hex). */
export function nameCommitmentHex(name) {
  const v = normalizeDriverName(name);
  if (!v) return null;
  const bytes = new Uint8Array(32);
  bytes.set(Buffer.from(v, "ascii"));
  return Buffer.from(pureCircuits.nameCommitment(bytes)).toString("hex");
}

async function fetchLedger(config) {
  if (!config.contractAddress) throw new Error(`No driver-proof contract on ${config.network}.`);
  const hex = await contractStateHex(config, config.contractAddress);
  return ledger(ContractState.deserialize(Buffer.from(hex, "hex")).data);
}

// { found, proof } for one request on the driver contract.
export async function checkDriverRequest(text, { env = process.env } = {}) {
  const config = driverConfig(env);
  if (!config.contractAddress) return { config, found: false, proof: null };
  const state = await fetchLedger(config);
  const id = requestIdOf(text);
  if (!state.proofs.member(id)) return { config, found: false, proof: null };
  const p = state.proofs.lookup(id);
  return {
    config,
    found: true,
    proof: {
      dot: String(p.dot),
      nameCommitment: Buffer.from(p.nameCommitment).toString("hex"),
      coveredThrough: new Date(Number(p.coveredThrough) * 1000).toISOString().slice(0, 10),
      attestorId: Number(p.attestorId),
    },
  };
}

// How many driver requests are answered (0 when there's no driver contract).
export async function driverStats({ env = process.env } = {}) {
  const config = driverConfig(env);
  if (!config.contractAddress) return { config, total: 0 };
  const state = await fetchLedger(config);
  return { config, total: Number(state.proofs.size()) };
}
