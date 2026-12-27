# USDM pay-on-delivery (testnet draft)

Referee design: the broker locks load pay in USDM; Nightlane only signs a delivery proof; the contract pays the carrier. Nightlane holds no key that can send funds anywhere except to the carrier named in the datum, and takes no split.

**Status:** compiles with Aiken v1.1.24; all 12 tests pass (`aiken check`). `lib/` holds a local copy of aiken-lang/stdlib v4.0.0 (Apache-2.0) because the GitHub package download is blocked in the drafting workspace. Testnet only. Not audited. Do not lock real funds.

## Paths
| Action | Who | When | Where the money goes |
|---|---|---|---|
| Release | Nightlane proof signature | after `release_after` (objection window) | full `amount` to the carrier |
| Refund | broker signs | after `deadline` | broker's choice |
| Cancel | broker and carrier both sign | any time | their choice |

Nightlane signs `"NLPOD1" ++ load_id ++ escrow tx id ++ output index (2 bytes, big-endian)` only after the receiver confirms delivery and the BOL fingerprint checks out.

## Off-chain (Mesh SDK 2.x)
`offchain/pod.ts` builds lock, release, refund and cancel transactions. `offchain/pod.emulator.test.ts` runs the whole flow on Mesh's local ledger (`@meshsdk/tx-emulator`, no network, mock USDM): `cd offchain && npm install && npx tsx pod.emulator.test.ts`. 8/8 pass.

## Next steps
1. Swap `lib/` back to the normal stdlib dependency once package downloads work.
2. Preprod USDM test token policy (or a mock token) for `usdm_policy`.
3. Point the off-chain code at Preprod through Demeter (Ogmios/Kupo), then the Midnight delivery circuit.
4. VIA Labs hook once their datum schema arrives (see comment in the validator).
5. Before mainnet: audit, lawyer, objection/dispute flow, signing key on hardware.
