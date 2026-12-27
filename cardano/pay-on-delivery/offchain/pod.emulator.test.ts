// End-to-end test on Mesh's local ledger (no network, fake USDM, test keys).
// Run: npx tsx pod.emulator.test.ts

import assert from "node:assert/strict";
import {
  ForgeScript,
  MeshWallet,
  TxBuilder,
  mint,
  resolveScriptHash,
  stringToHex,
  type UTxO,
} from "@meshsdk/core";
import { TxEmulator } from "@meshsdk/tx-emulator";
import {
  attestorFromSeed,
  lockParts,
  podScript,
  refundParts,
  releaseParts,
  signProof,
  type Escrow,
} from "./pod.ts";

const wallet = () => new MeshWallet({ networkId: 0, key: { type: "mnemonic", words: MeshWallet.brew() as string[] } });

const results: [string, boolean][] = [];
async function check(name: string, fn: () => Promise<void>) {
  try { await fn(); results.push([name, true]); }
  catch (e) { results.push([name, false]); console.error(name, e); }
}

const emulator = await TxEmulator.create({ validator: "scalus", network: "preprod" });
const builder = new TxBuilder({ network: "preprod", provider: emulator });

const broker = wallet(), carrier = wallet(), stranger = wallet();
const [brokerAddr, carrierAddr] = [await broker.getChangeAddress(), await carrier.getChangeAddress()];
emulator.fund(brokerAddr, { lovelace: 100_000_000n });
emulator.fund(carrierAddr, { lovelace: 20_000_000n });
emulator.fund(await stranger.getChangeAddress(), { lovelace: 20_000_000n });

// Mock USDM minted by the broker's own key (test token only).
const forge = ForgeScript.withOneSignature(brokerAddr);
const usdmPolicy = resolveScriptHash(forge);
const minted = await builder.build(
  mint.native({ script: forge, assets: { [stringToHex("USDM")]: 10_000_000_000n } }),
  { payer: broker },
);
await minted.sign(); await minted.submit();

const nightlane = attestorFromSeed(Buffer.alloc(32, 7));
const impostor = attestorFromSeed(Buffer.alloc(32, 9));

function newEscrow(loadId: string): Escrow {
  const now = emulator.time;
  return {
    loadId, brokerAddress: brokerAddr, carrierAddress: carrierAddr,
    usdmPolicy, usdmName: "USDM", amount: 1_500_000_000n, // 1,500 USDM
    releaseAfter: now + 3_600_000, deadline: now + 7 * 86_400_000,
    attestorPubKey: nightlane.pubKeyHex,
  };
}

async function lock(e: Escrow): Promise<UTxO> {
  const built = await builder.build(lockParts(builder, e), { payer: broker });
  await built.sign(); await built.submit();
  const at = emulator.utxos({ address: builder.scriptAddress(podScript()) });
  return at[at.length - 1];
}

async function tryBuild(parts: unknown, payer: MeshWallet): Promise<boolean> {
  try {
    const built = await builder.build(parts as never, { payer });
    await built.sign();
    const r = await emulator.simulate(built.signedTx!);
    return r.accepted;
  } catch { return false; }
}

const e1 = newEscrow("LOAD-0001");
const u1 = await lock(e1);

await check("lock puts 1,500 USDM at the script", async () => {
  const q = u1.output.amount.find((a) => a.unit === usdmPolicy + stringToHex("USDM"))?.quantity;
  assert.equal(q, "1500000000");
});

await check("release refused during objection window", async () => {
  assert.equal(await tryBuild(releaseParts(e1, u1, signProof(nightlane.key, e1.loadId, u1)), carrier), false);
});

emulator.advanceTo({ time: e1.releaseAfter + 120_000 });

await check("release refused with impostor's proof", async () => {
  assert.equal(await tryBuild(releaseParts(e1, u1, signProof(impostor.key, e1.loadId, u1)), carrier), false);
});

await check("release refused with proof for another load", async () => {
  assert.equal(await tryBuild(releaseParts(e1, u1, signProof(nightlane.key, "LOAD-0002", u1)), carrier), false);
});

await check("refund refused before deadline", async () => {
  assert.equal(await tryBuild(refundParts(e1, u1), broker), false);
});

await check("release pays the carrier with Nightlane's proof", async () => {
  const built = await builder.build(releaseParts(e1, u1, signProof(nightlane.key, e1.loadId, u1)) as never, { payer: carrier });
  await built.sign(); await built.submit();
  const got = emulator.utxos({ address: carrierAddr })
    .flatMap((u) => u.output.amount)
    .filter((a) => a.unit === usdmPolicy + stringToHex("USDM"))
    .reduce((s, a) => s + BigInt(a.quantity), 0n);
  assert.equal(got, 1_500_000_000n);
});

const e2 = newEscrow("LOAD-0002");
const u2 = await lock(e2);
emulator.advanceTo({ time: e2.deadline + 120_000 });

await check("refund refused for a stranger", async () => {
  assert.equal(await tryBuild(refundParts({ ...e2, brokerAddress: await stranger.getChangeAddress() }, u2), stranger), false);
});

await check("broker refunds after deadline", async () => {
  assert.equal(await tryBuild(refundParts(e2, u2), broker), true);
});

for (const [n, ok] of results) console.log(ok ? "PASS" : "FAIL", n);
console.log(`${results.filter((r) => r[1]).length}/${results.length} passed`);
process.exit(results.every((r) => r[1]) ? 0 : 1);
