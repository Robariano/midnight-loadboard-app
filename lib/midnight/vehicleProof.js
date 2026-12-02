// Reads Nightlane's vehicle-proof contract on Midnight (read-only): "this van
// (by VIN) is on the carrier's policy through this date". Same indexer and
// network settings as the coverage proof (coverageProof.js).
import { ContractState } from "@midnight-ntwrk/compact-runtime";
import { contractStateHex } from "./indexerState.js";
import { ledger, pureCircuits } from "./vehicle-proof-contract/index.js";
import { coverageConfig, requestIdOf } from "./coverageProof.js";

// Deployed 11/26/2026 on mainnet. No preview deployment.
const ADDRESSES = {
  mainnet: "1625d818d6353fa1abd9d5105f7fe675c4afbc1281ba390ddcff506643ca99cc",
};

export function vehicleConfig(env = process.env) {
  const base = coverageConfig(env);
  return { ...base, contractAddress: env.MIDNIGHT_VEHICLE_CONTRACT || ADDRESSES[base.network] || null };
}

/** Upper-cased, validated 17-character VIN, or null. */
export function normalizeVin(vin) {
  const v = String(vin || "").trim().toUpperCase().replace(/\s+/g, "");
  return /^[A-HJ-NPR-Z0-9]{17}$/.test(v) ? v : null;
}

/** The same commitment the contract stores (hex). */
export function vinCommitmentHex(vin) {
  const v = normalizeVin(vin);
  if (!v) return null;
  return Buffer.from(pureCircuits.vinCommitment(new Uint8Array(Buffer.from(v, "ascii")))).toString("hex");
}

async function fetchLedger(config) {
  if (!config.contractAddress) throw new Error(`No vehicle-proof contract on ${config.network}.`);
  const hex = await contractStateHex(config, config.contractAddress);
  return ledger(ContractState.deserialize(Buffer.from(hex, "hex")).data);
}

// { found, proof } for one request on the vehicle contract.
export async function checkVehicleRequest(text, { env = process.env } = {}) {
  const config = vehicleConfig(env);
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
      vinCommitment: Buffer.from(p.vinCommitment).toString("hex"),
      coveredThrough: new Date(Number(p.coveredThrough) * 1000).toISOString().slice(0, 10),
      attestorId: Number(p.attestorId),
    },
  };
}

// How many van requests are answered (0 when there's no vehicle contract).
export async function vehicleStats({ env = process.env } = {}) {
  const config = vehicleConfig(env);
  if (!config.contractAddress) return { config, total: 0 };
  const state = await fetchLedger(config);
  return { config, total: Number(state.proofs.size()) };
}
