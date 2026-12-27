// Off-chain helpers for the USDM pay-on-delivery escrow (Mesh SDK 2.x TxBuilder).
// TESTNET ONLY. Nightlane never holds a key that can move the escrowed funds:
// the attestor key only signs the delivery proof, and the contract can only
// pay the carrier named in the datum.

import { createPrivateKey, createPublicKey, sign, type KeyObject } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  applyParamsToScript,
  deserializeAddress,
  guard,
  mConStr0,
  mConStr1,
  mConStr2,
  output,
  spend,
  stringToHex,
  validity,
  type PlutusScript,
  type TxBuilder,
  type UTxO,
} from "@meshsdk/core";

const blueprint = JSON.parse(
  readFileSync(new URL("../plutus.json", import.meta.url), "utf8"),
);

/** The compiled pay_on_delivery spend validator (Plutus V3). */
export function podScript(): PlutusScript {
  const v = blueprint.validators.find(
    (x: { title: string }) => x.title === "pay_on_delivery.pay_on_delivery.spend",
  );
  return { code: applyParamsToScript(v.compiledCode, []), version: "V3" };
}

export type Escrow = {
  loadId: string; // plain text, e.g. "LOAD-0001"
  brokerAddress: string;
  carrierAddress: string;
  usdmPolicy: string; // hex
  usdmName: string; // plain text, e.g. "USDM"
  amount: bigint; // base units (6 decimals)
  releaseAfter: number; // POSIX ms, end of the objection window
  deadline: number; // POSIX ms, refund allowed after this
  attestorPubKey: string; // hex, 32-byte ed25519 public key
};

const pkh = (addr: string) => deserializeAddress(addr).pubKeyHash;

export function escrowDatum(e: Escrow) {
  return mConStr0([
    stringToHex(e.loadId),
    pkh(e.brokerAddress),
    pkh(e.carrierAddress),
    e.usdmPolicy,
    stringToHex(e.usdmName),
    e.amount,
    e.releaseAfter,
    e.deadline,
    e.attestorPubKey,
  ]);
}

/** Bytes Nightlane signs: "NLPOD1" ++ load_id ++ tx id ++ output index (2 bytes BE). */
export function proofMessage(loadId: string, txHash: string, outputIndex: number): Buffer {
  const idx = Buffer.alloc(2);
  idx.writeUInt16BE(outputIndex);
  return Buffer.concat([
    Buffer.from("NLPOD1"),
    Buffer.from(loadId),
    Buffer.from(txHash, "hex"),
    idx,
  ]);
}

/** Nightlane-side: sign the proof only after delivery is confirmed (receiver + BOL). */
export function signProof(key: KeyObject, loadId: string, utxo: UTxO): string {
  return sign(null, proofMessage(loadId, utxo.input.txHash, utxo.input.outputIndex), key).toString("hex");
}

/** Ed25519 key from a 32-byte seed (tests only; production key lives on hardware). */
export function attestorFromSeed(seed: Buffer): { key: KeyObject; pubKeyHex: string } {
  const der = Buffer.concat([Buffer.from("302e020100300506032b657004220420", "hex"), seed]);
  const key = createPrivateKey({ key: der, format: "der", type: "pkcs8" });
  const spki = createPublicKey(key).export({ format: "der", type: "spki" }) as Buffer;
  return { key, pubKeyHex: spki.subarray(-32).toString("hex") };
}

const usdmUnit = (e: Escrow) => e.usdmPolicy + stringToHex(e.usdmName);

/** Broker locks the load pay at the script. */
export function lockParts(builder: TxBuilder, e: Escrow) {
  return output({
    address: builder.scriptAddress(podScript()),
    value: { lovelace: 2_000_000n, [usdmUnit(e)]: e.amount },
    datum: { type: "inline", data: escrowDatum(e) },
  });
}

/** Release to the carrier with Nightlane's proof. Anyone may submit (carrier usually). */
export function releaseParts(e: Escrow, escrowUtxo: UTxO, proofHex: string) {
  return [
    spend.plutus({
      utxo: escrowUtxo,
      script: podScript(),
      redeemer: { data: mConStr0([proofHex]) },
    }),
    output({
      address: e.carrierAddress,
      value: { lovelace: 2_000_000n, [usdmUnit(e)]: e.amount },
      // Tag the payout with this escrow's UTxO (stops double-satisfaction).
      datum: {
        type: "inline",
        data: mConStr0([escrowUtxo.input.txHash, escrowUtxo.input.outputIndex]),
      },
    }),
    validity({ from: e.releaseAfter + 1_000 }),
  ];
}

/** Broker takes the money back after the deadline. */
export function refundParts(e: Escrow, escrowUtxo: UTxO) {
  return [
    spend.plutus({ utxo: escrowUtxo, script: podScript(), redeemer: { data: mConStr1([]) } }),
    guard.pubKey({ address: e.brokerAddress }),
    validity({ from: e.deadline + 1_000 }),
  ];
}

/** Broker and carrier cancel together. */
export function cancelParts(e: Escrow, escrowUtxo: UTxO) {
  return [
    spend.plutus({ utxo: escrowUtxo, script: podScript(), redeemer: { data: mConStr2([]) } }),
    guard.pubKey({ address: e.brokerAddress }),
    guard.pubKey({ address: e.carrierAddress }),
  ];
}
