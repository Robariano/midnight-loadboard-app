# Nightlane coverage proof (Midnight)

A carrier proves **"my insurance meets your minimum and is good through your delivery date"** to a broker or dispatcher, **without handing over its certificate of insurance (COI)**.

This is Nightlane's Midnight Build Club goal 1. Public FMCSA facts stay on Cardano (label 8420); what has to stay private goes on Midnight.

## The problem

Brokers need proof of a carrier's liability and cargo coverage before booking. Today that means emailing a COI to strangers. COIs get stolen and used by cargo thieves to impersonate real carriers, so careful carriers hesitate to send them, and dispatchers hesitate to ask.

## How it works

1. **Nightlane confirms coverage once**, directly with the carrier's insurance agent, and signs the facts: DOT number, liability limit, cargo limit, expiry, a random nonce, and a hash of the carrier's own key. The carrier keeps that signed attestation privately. It is never published.
2. **A broker asks** "at least $1,000,000 liability and $100,000 cargo through Friday?" The carrier runs `proveCoverage` with those numbers. Inside the zero-knowledge proof, the contract checks Nightlane's signature, the minimums, the dates, and that the attestation wasn't revoked.
3. **Only the answer is recorded**: this DOT met these minimums through this date, attested by Nightlane, for this request. The real limits, insurer, policy number and exact expiry never appear on-chain.

**A stolen attestation is useless.** It is bound to the carrier's secret key, so a thief can't prove anything with it. A stolen paper COI, by contrast, is exactly what cargo thieves use today.

If a policy is cancelled, Nightlane **revokes** the attestation and it can no longer be used.

## What's here

| File | What it is |
|---|---|
| `contract/coverage-proof.compact` | The contract (Compact language 0.28, toolchain 0.36.1) |
| `contract/schnorr.compact` | Signature check, from Midnight's official zk-loan example (Apache-2.0, see `LICENSE-APACHE-2.0`), with one helper added |
| `scripts/deploy.ts` | Deploys to Preview or Preprod and registers Nightlane as attestor |
| `src/` | Network config, wallet and providers, adapted from the zk-loan example (Apache-2.0) |
| `test/coverage-proof.test.mjs` | 12 simulator tests: honest proofs pass; low limits, expired dates, stolen or edited attestations, unregistered attestors, revoked attestations and repeat requests all fail |

Circuits: `proveCoverage` (carrier), and `registerAttestor`, `removeAttestor`, `revokeAttestation`, `rotateAdmin` (Nightlane admin).

## Run it

Requires the Compact toolchain 0.36 (`compact update 0.36`; Midnight's guidance for Mainnet, Preview and Preprod as of November 2026) and Node 22+. On Windows, use WSL (Ubuntu).

```
npm install
npm run compile:fast   # compile without proving keys
npm test               # simulator tests
npm run typecheck
```

## Deploy to Midnight Preview

1. Start a proof server (Docker):
   `docker run -d --name midnight-proof-server -p 127.0.0.1:6300:6300 midnightntwrk/proof-server:9.0.2 midnight-proof-server`
2. `npm run compile` (full compile with proving keys; downloads Midnight's parameters the first time).
3. `npm run deploy:preview`

The first deploy creates `.env.preview` (gitignored) with fresh test-network secrets: a deployer wallet seed, Nightlane's admin key, Nightlane's attestor key and the private-state password. Keep that file; it is what lets you run the admin circuits later.

A new deployer wallet has no tNIGHT, so the script prints its address and the faucet link (https://midnight-tmnight-preview.nethermind.dev/) and waits. Request tNIGHT for that address; the script then registers it for DUST (fees), waits for DUST, deploys, registers Nightlane as attestor 1, checks both on-chain and writes `deployments/preview.json`.

Preview uses Midnight's own public endpoints, so no Blockfrost project is needed. Preprod (`MIDNIGHT_NETWORK=preprod`) needs `BLOCKFROST_PROJECT_ID` from a Blockfrost Midnight Preprod project.

## Use it (pilot flow)

All three steps run from this folder, with the proof server running.

1. **Carrier creates its key** (once). The secret stays in `carriers/<name>.json`; only the public key goes to Nightlane.
   `npm run carrier:new -- monarch`
2. **Nightlane attests the coverage** after confirming it with the carrier's insurance agent. Off-chain, no fees. Writes a private file for the carrier in `attestations/`.
   `npm run attest -- --carrier monarch --dot 3349902 --liability 1000000 --cargo 100000 --expires 2027-06-30`
3. **Carrier answers a broker's request** ("MC 123456 load 4471: $1M liability, $100K cargo through Nov 28"). Builds the zero-knowledge proof locally; only the answer goes on-chain. Nightlane's wallet pays the fee in the pilot.
   `npm run prove -- --carrier monarch --attestation attestations/3349902-2027-06-30.json --request "MC 123456 load 4471" --liability 1000000 --cargo 100000 --through 2026-11-28`
4. **Broker checks** (read-only, no wallet):
   `npm run check -- "MC 123456 load 4471"`  or `npm run check` for every answer.

`carriers/` and `attestations/` hold private data and are gitignored.

## Website flow (pilot)

Brokers use **nightlaneloads.com/coverage-check**: they ask for a proof (request name, carrier DOT, minimums, date) and later look up the answer. Nightlane texts the carrier its private approve link (from `/admin/coverage-requests`). When the carrier approves, the worker on Nightlane's computer builds the proof:

```
npm run worker            # keeps checking every 30 seconds
npm run worker -- --once  # handles what's waiting, then stops
```

The worker needs the proof server running, a carrier enrolled for that DOT (`carrier:new` + `attest`), and `COVERAGE_WORKER_SECRET`: the first run creates it in `.env.preview` and tells you to add the same value in Vercel. The site needs the `coverage_requests` table (`supabase-migration-coverage-requests.sql` at the repo root).

## Status

- Contract compiles and passes its simulator tests.
- **Live on Midnight mainnet** since 2026-11-21: contract `8d75b4b12ee4239e0c07c59d54bcaf52b87dec4341097ef7bd309e769be873f6`, and version 2 (adds the FMCSA authority check) at `5708a96e180397f267c5646993aea5799b99cfa0c9635b4ab366ed60ba45a956` (addresses also in `lib/midnight/coverageProof.js`). Pilot through Steady Wake Dispatch; no outside security audit.
- Tested first on Midnight Preview (since 2026-11-18): contract `9ccc58c5193805c62f09e8d596e450c8996220a8d7391587f0467fd5cfc94e99`, Nightlane registered as attestor 1 (see `deployments/preview.json`). New versions go to Preview before mainnet.
- **Indexer deadline:** the site reads mainnet through Blockfrost's Midnight indexer, which closes 2027-01-31. Set a replacement (`MIDNIGHT_COVERAGE_INDEXER`, plus `MIDNIGHT_COVERAGE_INDEXER_BACKUP`) before then.
