// Reads a Midnight contract's public state from an indexer (GraphQL, API v4).
//
// Asks with contractAction(address), the query in Midnight's published v4
// schema that every standard indexer serves, and falls back to the older
// contract(address) query some indexers also answer. Tries the main indexer,
// then the backup (MIDNIGHT_COVERAGE_INDEXER_BACKUP) if the main one is down.
// "Contract not found" is a real answer and is not retried elsewhere.
const QUERIES = [
  ["query($a: HexEncoded!) { contractAction(address: $a) { state } }", (d) => d?.contractAction?.state],
  ["query($a: HexEncoded!) { contract(address: $a) { state } }", (d) => d?.contract?.state],
];

export const NOT_FOUND = "Contract not found on the indexer.";

async function ask(indexer, query, address) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(indexer, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables: { a: address } }),
      cache: "no-store",
      signal: ctrl.signal,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json) throw Object.assign(new Error(`HTTP ${res.status}`), { outage: true });
    return json;
  } catch (e) {
    if (e.name === "AbortError") throw Object.assign(new Error("Indexer timed out."), { outage: true });
    if (e.outage) throw e;
    throw Object.assign(e, { outage: true });
  } finally {
    clearTimeout(timer);
  }
}

// Hex of the contract's state, from one indexer.
async function stateFrom(indexer, address) {
  let lastError = null;
  for (const [query, pick] of QUERIES) {
    const json = await ask(indexer, query, address);
    if (json.errors) {
      // Usually "unknown field": this indexer doesn't serve that query; try the next.
      lastError = new Error(json.errors[0]?.message || "Indexer error");
      continue;
    }
    const hex = pick(json.data);
    if (!hex) throw new Error(NOT_FOUND);
    return hex;
  }
  throw lastError || new Error("Indexer error");
}

export async function contractStateHex(config, address) {
  if (!config.indexer) throw new Error(`No Midnight indexer set for ${config.network}.`);
  try {
    return await stateFrom(config.indexer, address);
  } catch (e) {
    if (!config.indexerBackup || e.message === NOT_FOUND) throw e;
    return stateFrom(config.indexerBackup, address);
  }
}
