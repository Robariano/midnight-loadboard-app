// "Will It Fit My Van?" math. Pure functions, no network: easy to test.
// Answers the two questions a van driver has while the broker is on the
// phone: does the freight fit, and is the pay enough once empty miles count.

export const DEFAULT_VAN = { length: 144, width: 48, height: 72, maxWeight: 3000 };
export const DEFAULT_TARGET = 1.5;
const TIGHT_INCHES = 2;
const MAX_PIECES = 500;

// A positive number, or null when blank or not a number.
export function toNumber(v) {
  const s = String(v ?? "").replace(/[$,\s]/g, "");
  if (!/^\d*\.?\d+$|^\d+\.$/.test(s)) return null;
  const n = parseFloat(s);
  return n > 0 ? n : null;
}

// Inches from "108", "108 in", "9 ft", "9'" or 9'6". A plain number is inches.
export function toInches(v) {
  const s = String(v ?? "").trim().toLowerCase().replace(/[’′]/g, "'").replace(/[”″]/g, '"');
  const ft = s.match(/^(\d*\.?\d+)\s*(?:'|ft\.?|feet|foot)\s*(?:(\d*\.?\d+)\s*(?:"|in\.?|inches|inch)?)?$/);
  if (ft) {
    const n = parseFloat(ft[1]) * 12 + (ft[2] ? parseFloat(ft[2]) : 0);
    return n > 0 ? n : null;
  }
  return toNumber(s.replace(/\s*(?:"|in\.?|inches|inch)$/, ""));
}

// How many L x W pieces go on the floor, and where. Pieces stay upright but can
// be turned sideways. Tries rows across the van and columns along it, mixing
// both directions. x runs front to back, y runs side to side.
export function packFloor(van, l, w, limit = MAX_PIECES) {
  let best = [];
  const consider = (spots) => { if (spots.length > best.length) best = spots; };
  const fits = (space, size) => Math.floor(space / size + 1e-9);

  for (const [a, b] of [[l, w], [w, l]]) {
    // Rows: each row is `a` deep, then the leftover depth takes turned pieces.
    for (let rows = Math.min(fits(van.length, a), limit); rows >= 0; rows--) {
      const spots = [];
      for (let r = 0; r < rows && spots.length < limit; r++)
        for (let c = 0; c < fits(van.width, b) && spots.length < limit; c++)
          spots.push({ x: r * a, y: c * b, l: a, w: b });
      for (let r = 0; r < fits(van.length - rows * a, b) && spots.length < limit; r++)
        for (let c = 0; c < fits(van.width, a) && spots.length < limit; c++)
          spots.push({ x: rows * a + r * b, y: c * a, l: b, w: a });
      consider(spots);
      if (best.length >= limit) return best;
    }
    // Columns: the same idea, split side to side.
    for (let cols = Math.min(fits(van.width, b), limit); cols >= 0; cols--) {
      const spots = [];
      for (let c = 0; c < cols && spots.length < limit; c++)
        for (let r = 0; r < fits(van.length, a) && spots.length < limit; r++)
          spots.push({ x: r * a, y: c * b, l: a, w: b });
      for (let c = 0; c < fits(van.width - cols * b, a) && spots.length < limit; c++)
        for (let r = 0; r < fits(van.length, b) && spots.length < limit; r++)
          spots.push({ x: r * b, y: cols * b + c * a, l: b, w: a });
      consider(spots);
      if (best.length >= limit) return best;
    }
  }
  return best;
}

function capacity(van, { length, width, height, stack }) {
  if (height > van.height) return { total: 0, layers: 0, spots: [] };
  const spots = packFloor(van, length, width);
  const layers = stack ? Math.max(1, Math.floor(van.height / height + 1e-9)) : 1;
  return { total: spots.length * layers, layers, spots };
}

// load: { length, width, height, pieces, weight, stack } with null for unknown.
// status: "empty" | "no" | "ask" | "tight" | "yes"
export function checkFit(load, van = DEFAULT_VAN) {
  const { length, width, height, pieces, weight, stack = false } = load;
  if ([length, width, height, pieces, weight].every((x) => x == null))
    return { status: "empty", reasons: [], missing: [], spots: [] };

  const reasons = [];
  if (weight != null && weight > van.maxWeight)
    reasons.push(`Too heavy: ${fmt(weight)} lbs, and your limit is ${fmt(van.maxWeight)} lbs.`);
  if (height != null && height > van.height)
    reasons.push(`Too tall: ${fmt(height)} inches, and your van takes ${fmt(van.height)}.`);

  // Unknown sizes count as tiny, so a "no" here is a no whatever the broker adds.
  const known = { length: length ?? 0.5, width: width ?? 0.5 };
  const flat = packFloor(van, known.length, known.width, 1).length > 0;
  if (!flat) {
    const size = [length, width].filter((x) => x != null).map(fmt).join(" x ");
    reasons.push(`Too big for the floor: ${size} inches, and your floor is ${fmt(van.length)} x ${fmt(van.width)}.`);
  }

  const missing = [];
  if (pieces == null) missing.push("how many pieces or pallets");
  if (length == null) missing.push("the length");
  if (width == null) missing.push("the width");
  if (height == null) missing.push("the height");
  if (weight == null) missing.push("the total weight");

  const sized = length != null && width != null && height != null;
  const heightOk = height == null || height <= van.height;
  let cap = { total: 0, layers: 1, spots: [] };
  if (flat && heightOk && length != null && width != null) {
    // Stacking needs the height. Without it, only judge pieces kept on the floor.
    cap = capacity(van, { length, width, height: height ?? 1, stack: stack && height != null });
    const stackUnknown = stack && height == null;
    if (pieces != null && pieces > cap.total && !stackUnknown)
      reasons.push(`Too many: ${fmt(pieces)} pieces, and only ${fmt(cap.total)} fit${stack ? "" : " without stacking"}.`);
  }
  const onFloor = pieces == null ? 1 : Math.ceil(pieces / cap.layers);
  const spots = cap.spots.slice(0, onFloor);

  if (reasons.length) return { status: "no", reasons, missing, spots, capacity: cap.total, layers: cap.layers };
  if (missing.length) return { status: "ask", reasons, missing, spots, capacity: cap.total, layers: cap.layers };

  const snug = {
    length: van.length - TIGHT_INCHES,
    width: van.width - TIGHT_INCHES,
    height: van.height - TIGHT_INCHES,
  };
  const roomy = sized && capacity(snug, { length, width, height, stack }).total >= pieces;
  return { status: roomy ? "yes" : "tight", reasons, missing, spots, capacity: cap.total, layers: cap.layers };
}

// pay and miles can be null. Empty miles left blank count as zero.
export function checkPay({ pay, loaded, empty, target = DEFAULT_TARGET, countEmpty = true }) {
  if (loaded == null) return null;
  const total = loaded + (empty ?? 0);
  const paidMiles = countEmpty ? total : loaded;
  const ask = Math.ceil((paidMiles * target) / 5 - 1e-9) * 5; // rounded up to $5
  const out = { totalMiles: total, paidMiles, countsEmpty: paidMiles > loaded, ask, target };
  if (pay == null) return { ...out, status: "ask" };
  const perMile = pay / paidMiles;
  return {
    ...out,
    perLoadedMile: pay / loaded,
    perTotalMile: pay / total,
    status: perMile + 1e-9 >= target ? "good" : "low",
    short: Math.max(0, ask - pay),
  };
}

export const fmt = (n) => Number(n.toFixed(1)).toLocaleString("en-US");

function list(items) {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

// What to say to the broker next, or "" when there's nothing useful to say.
export function brokerText(fit, pay, van = DEFAULT_VAN) {
  if (fit.status === "no" || fit.status === "empty") return "";
  const parts = [];
  if (fit.missing.length)
    parts.push(
      `Can you tell me ${list(fit.missing)}? My cargo van's space is ${fmt(van.length)} long x ${fmt(van.width)} wide x ${fmt(van.height)} high, up to ${fmt(van.maxWeight)} lbs.`
    );
  if (pay && pay.status !== "good") {
    const why = pay.countsEmpty ? `${fmt(pay.paidMiles)} miles, counting the drive to pickup` : `${fmt(pay.paidMiles)} loaded miles`;
    const deal = fit.missing.length ? "If it fits, I need" : "It fits. I need";
    parts.push(`${deal} $${fmt(pay.ask)} for this one. That's ${why}.`);
  }
  return parts.join(" ");
}
