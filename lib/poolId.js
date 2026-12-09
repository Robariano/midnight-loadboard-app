// Checks a Cardano stake pool ID in bech32 form ("pool1..."): the right
// prefix, a valid checksum and a 28-byte pool key hash. No network calls.
const CHARSET = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";
const GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];

function polymod(values) {
  let chk = 1;
  for (const v of values) {
    const top = chk >> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ v;
    for (let i = 0; i < 5; i++) if ((top >> i) & 1) chk ^= GEN[i];
  }
  return chk;
}

function hrpExpand(hrp) {
  const out = [];
  for (const c of hrp) out.push(c.charCodeAt(0) >> 5);
  out.push(0);
  for (const c of hrp) out.push(c.charCodeAt(0) & 31);
  return out;
}

// Returns the pool key hash as hex, or null if the ID isn't a valid pool ID.
export function poolKeyHash(id) {
  const s = String(id || "").trim().toLowerCase();
  if (!/^pool1[0-9a-z]{6,90}$/.test(s)) return null;
  const data = [];
  for (const c of s.slice(5)) {
    const v = CHARSET.indexOf(c);
    if (v < 0) return null;
    data.push(v);
  }
  if (polymod([...hrpExpand("pool"), ...data]) !== 1) return null;
  const words = data.slice(0, -6);
  let acc = 0, bits = 0;
  const bytes = [];
  for (const w of words) {
    acc = (acc << 5) | w;
    bits += 5;
    while (bits >= 8) {
      bits -= 8;
      bytes.push((acc >> bits) & 0xff);
    }
  }
  if (bytes.length !== 28) return null;
  return bytes.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function isPoolId(id) {
  return poolKeyHash(id) !== null;
}
