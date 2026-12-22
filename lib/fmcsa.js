// Thin wrapper around FMCSA's public QCMobile API (SAFER data) so the admin
// carrier review screen can show live registration/safety data next to
// whatever the carrier submitted, instead of Rob cross-checking FMCSA's site
// by hand for every application.
//
// Requires a free FMCSA developer WebKey (Login.gov account -> "Get a new
// WebKey" at https://mobile.fmcsa.dot.gov/QCDevsite/logingovInfo). Set it as
// FMCSA_WEB_KEY in .env.local and in Vercel, same as the Twilio vars.
//
// Docs: https://mobile.fmcsa.dot.gov/QCDevsite/docs/qcApi

const BASE_URL = "https://mobile.fmcsa.dot.gov/qc/services";

function getWebKey() {
  const key = process.env.FMCSA_WEB_KEY;
  if (!key) {
    throw new Error("FMCSA_WEB_KEY is not configured.");
  }
  return key;
}

async function fmcsaGet(path) {
  const webKey = getWebKey();
  const url = `${BASE_URL}${path}${path.includes("?") ? "&" : "?"}webKey=${encodeURIComponent(webKey)}`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });

  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`FMCSA API error ${res.status} for ${path}`);
  }
  return res.json();
}

// FMCSA's QCMobile feed often leaves operating authority out entirely for
// newer carriers (no status codes on the carrier record, nothing usable from
// /authority) while SAFER's Company Snapshot correctly shows them as
// AUTHORIZED. When the feed gives no authority signal at all, read SAFER's
// public snapshot page instead. Returns { authorities, mcNumbers } or null
// if SAFER can't be reached/parsed (callers treat null as "unknown").
const SAFER_SNAPSHOT_URL =
  "https://safer.fmcsa.dot.gov/query.asp?searchtype=ANY&query_type=queryCarrierSnapshot&query_param=USDOT&query_string=";

export function parseSaferAuthority(html) {
  const text = String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ");
  // The legend near the top of the page also contains "Operating Authority
  // Status"; the real value is the one followed by a colon.
  const m = text.match(/Operating Authority Status:\s*(.+?)\s*(?:\*Please Note|For Licensing|MC\/MX\/FF Number)/i);
  if (!m) return null;
  const status = m[1].trim();
  const mcNumbers = ((text.match(/MC\/MX\/FF Number\(s\):\s*([A-Z0-9\-, ]+?)\s{1,}(?:COMPANY|Legal Name|$)/i) || [])[1] || "")
    .split(/[ ,]+/).filter((x) => /^(MC|MX|FF)-\d+$/i.test(x));
  if (!/^AUTHORIZED FOR/i.test(status)) return { authorities: [], mcNumbers, status };
  const authorities = [];
  if (/Motor Carrier of Property/i.test(status)) authorities.push({ type: "Property", active: true });
  if (/Motor Carrier of Passengers?/i.test(status)) authorities.push({ type: "Passenger", active: true });
  if (/Motor Carrier of Household Goods/i.test(status)) authorities.push({ type: "Household Goods", active: true });
  if (/Broker/i.test(status)) authorities.push({ type: "Broker", active: true });
  return { authorities, mcNumbers, status };
}

// The QCMobile feed has no phone number; the SAFER snapshot does
// ("Phone: (412) 444-8989"). Returns "(412) 444-8989" or null.
export function parseSaferPhone(html) {
  const text = String(html || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/gi, " ").replace(/\s+/g, " ");
  const m = text.match(/Phone:\s*(\(\d{3}\)\s*\d{3}-\d{4})/i);
  return m ? m[1].replace(/\)\s*/, ") ") : null;
}

// One SAFER fetch, used for the authority fallback and the phone number.
async function saferSnapshot(dotNumber) {
  try {
    const res = await fetch(SAFER_SNAPSHOT_URL + encodeURIComponent(dotNumber), {
      headers: { Accept: "text/html" },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const html = await res.text();
    return { authority: parseSaferAuthority(html), phone: parseSaferPhone(html) };
  } catch {
    return null;
  }
}

async function saferAuthority(dotNumber) {
  return (await saferSnapshot(dotNumber))?.authority ?? null;
}

// Looks up a carrier by DOT number and returns a normalized snapshot combining
// the base carrier record + operating authority status. Returns null if the
// DOT number doesn't resolve to a carrier on file.
function insuranceOnFile(v) {
  if (v === "Y") return true;
  const n = Number(v);
  return Number.isFinite(n) && n > 0;
}

// Safety and coverage numbers from the QCMobile carrier record. FMCSA
// reports insurance and bond amounts in thousands of dollars ("750" =
// $750,000). Missing fields stay null so the page can hide them.
function num(v) {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
function thousands(v) {
  const n = num(v);
  return n !== null && n > 0 ? n * 1000 : null;
}
export function coverageFrom(carrier = {}) {
  return {
    bipdRequiredAmount: thousands(carrier.bipdRequiredAmount),
    bondRequired: carrier.bondInsuranceRequired === "Y",
    bondKnown: carrier.bondInsuranceOnFile !== undefined && carrier.bondInsuranceOnFile !== null && carrier.bondInsuranceOnFile !== "",
    bondInsuranceOnFile: insuranceOnFile(carrier.bondInsuranceOnFile),
    bondInsuranceAmount: thousands(carrier.bondInsuranceOnFile),
  };
}
export function safetyFrom(carrier = {}) {
  const s = {
    driverInspections: num(carrier.driverInsp),
    driverOosRate: num(carrier.driverOosRate),
    driverOosNational: num(carrier.driverOosRateNationalAverage),
    vehicleInspections: num(carrier.vehicleInsp),
    vehicleOosRate: num(carrier.vehicleOosRate),
    vehicleOosNational: num(carrier.vehicleOosRateNationalAverage),
    crashTotal: num(carrier.crashTotal),
    fatalCrashes: num(carrier.fatalCrash),
    injuryCrashes: num(carrier.injCrash),
    towCrashes: num(carrier.towawayCrash),
  };
  return Object.values(s).some((v) => v !== null) ? s : null;
}

export async function lookupCarrierByDot(dotNumber) {
  const cleanDot = String(dotNumber || "").trim();
  if (!cleanDot) return null;

  const [carrierRes, authorityRes] = await Promise.all([
    fmcsaGet(`/carriers/${cleanDot}`),
    fmcsaGet(`/carriers/${cleanDot}/authority`).catch(() => null),
  ]);

  const carrier = carrierRes?.content?.carrier || carrierRes?.content || carrierRes;
  if (!carrier) return null;

  // content can come back as an array or a single object depending on how
  // many authority records the entity has.
  const rawAuthority = authorityRes?.content;
  const authorityList = Array.isArray(rawAuthority) ? rawAuthority : rawAuthority ? [rawAuthority] : [];

  // FMCSA's real shape here is a list of { carrierAuthority: {...} } objects,
  // each with separate Y/N flags for property, passenger, household goods,
  // and broker authority (plus a few status fields) - not a simple
  // type/status pair like we originally assumed. Flatten that into a clean
  // list of just the authority types this entity actually holds.
  const authorities = Array.isArray(authorityList)
    ? authorityList
        .map((a) => a.carrierAuthority || a)
        .filter(Boolean)
        .flatMap((ca) => [
          (ca.authorizedForProperty !== undefined || ca.commonAuthorityStatus !== undefined || ca.contractAuthorityStatus !== undefined) && {
            type: "Property",
            active:
              ca.authorizedForProperty === "Y" ||
              ca.commonAuthorityStatus === "A" ||
              ca.contractAuthorityStatus === "A",
          },
          ca.authorizedForPassenger !== undefined && { type: "Passenger", active: ca.authorizedForPassenger === "Y" },
          ca.authorizedForHouseholdGoods !== undefined && { type: "Household Goods", active: ca.authorizedForHouseholdGoods === "Y" },
          (ca.authorizedForBroker !== undefined || ca.brokerAuthorityStatus !== undefined) && {
            type: "Broker",
            active: ca.authorizedForBroker === "Y" || ca.brokerAuthorityStatus === "A",
          },
        ])
        .filter(Boolean)
        .filter((a) => a.active)
    : [];

  // The carrier record itself also carries authority status codes
  // (commonAuthorityStatus / contractAuthorityStatus / brokerAuthorityStatus,
  // "A" = active). Use them too, in case the separate /authority call fails
  // or comes back in a shape the parser above doesn't recognize.
  const types = new Set(authorities.map((a) => a.type));
  if (!types.has("Property") && (carrier.commonAuthorityStatus === "A" || carrier.contractAuthorityStatus === "A")) {
    authorities.push({ type: "Property", active: true });
  }
  if (!types.has("Broker") && carrier.brokerAuthorityStatus === "A") {
    authorities.push({ type: "Broker", active: true });
  }

  // No authority signal at all from the feed (no status codes, nothing from
  // /authority): fall back to SAFER. Explicit "N"/"I" codes are trusted as-is.
  // authorityUnknown = true means neither source could answer, so callers
  // (e.g. Authority Watch) shouldn't read an empty list as "authority lost".
  let authoritySource = "qcmobile";
  let authorityUnknown = false;
  const feedHasCodes = [carrier.commonAuthorityStatus, carrier.contractAuthorityStatus, carrier.brokerAuthorityStatus]
    .some((c) => c !== undefined && c !== null && c !== "");
  // No active authority in the feed: confirm with SAFER before saying "not
  // authorized". The feed's status codes can lag for newly granted MCs (it
  // can still say "N" after SAFER shows AUTHORIZED), and SAFER is the
  // official snapshot, so a SAFER "AUTHORIZED FOR" wins.
  // SAFER is fetched at most once: when the feed has no phone or no authority.
  const saferPage = !carrier.telephone || authorities.length === 0 ? await saferSnapshot(cleanDot) : null;
  if (authorities.length === 0) {
    const safer = saferPage?.authority ?? null;
    if (safer && safer.authorities.length) {
      authorities.push(...safer.authorities);
      authoritySource = "safer";
    } else if (!safer && !feedHasCodes) {
      authorityUnknown = true;
    } else if (safer && !feedHasCodes) {
      authoritySource = "safer";
    }
  }

  return {
    dotNumber: carrier.dotNumber ?? cleanDot,
    legalName: carrier.legalName || null,
    dbaName: carrier.dbaName || null,
    // FMCSA's QCMobile field is "allowedToOperate"; older code assumed
    // "allowToOperate". Accept either so a real active carrier isn't shown
    // as not authorized.
    allowToOperate: carrier.allowedToOperate === "Y" || carrier.allowToOperate === "Y",
    outOfService: carrier.outOfService === "Y",
    outOfServiceDate: carrier.outOfServiceDate || null,
    complaintCount: carrier.complaintCount ?? 0,
    address: [carrier.phyStreet, carrier.phyCity, carrier.phyState, carrier.phyZip]
      .filter(Boolean)
      .join(", "),
    telephone: carrier.telephone || saferPage?.phone || null,
    // Insurance-on-file flags from FMCSA's own record — separate from
    // whatever insurance document link the carrier submitted themselves.
    // Meant to catch identity-theft-style double-brokering (a fraudulent
    // party operating under a real, unknowing carrier's DOT/MC number):
    // the submitted insurance link can look fine while the actual DOT
    // number FMCSA has on file shows no active insurance, or the phone
    // number/address on file don't match what was submitted at all.
    // QCMobile reports these as the amount on file in thousands of dollars
    // (e.g. "750" = $750,000, "0" = none), not Y/N. Accept either form.
    bipdInsuranceOnFile: insuranceOnFile(carrier.bipdInsuranceOnFile),
    cargoInsuranceOnFile: insuranceOnFile(carrier.cargoInsuranceOnFile),
    bipdInsuranceAmount: Number(carrier.bipdInsuranceOnFile) > 0 ? Number(carrier.bipdInsuranceOnFile) * 1000 : null,
    ...coverageFrom(carrier),
    safety: safetyFrom(carrier),
    // Trucks/vans and drivers the carrier reported on its MCS-150. Many
    // broker vetting tools reject carriers showing 0 power units.
    powerUnits: Number.isFinite(Number(carrier.totalPowerUnits)) ? Number(carrier.totalPowerUnits) : null,
    drivers: Number.isFinite(Number(carrier.totalDrivers)) ? Number(carrier.totalDrivers) : null,
    authorityStatusCodes: {
      common: carrier.commonAuthorityStatus || null,
      contract: carrier.contractAuthorityStatus || null,
      broker: carrier.brokerAuthorityStatus || null,
    },
    authorities,
    authoritySource,
    authorityUnknown,
    checkedAt: new Date().toISOString(),
  };
}

export async function lookupCarrierByMc(mcNumber) {
  const cleanMc = String(mcNumber || "").replace(/\D/g, "").trim();
  if (!cleanMc) return null;

  const docketRes = await fmcsaGet(`/carriers/docket-number/${cleanMc}`);
  const matches = docketRes?.content;
  if (!matches || !Array.isArray(matches) || matches.length === 0) return null;

  const dotNumber = matches[0]?.carrier?.dotNumber || matches[0]?.dotNumber;
  if (!dotNumber) return null;

  return lookupCarrierByDot(dotNumber);
}

// Light lookups for the verify page: MC number -> DOT, and DOT -> its
// MC/MX/FF numbers, without pulling the full carrier snapshot.
export async function dotForMc(mcNumber) {
  const cleanMc = String(mcNumber || "").replace(/\D/g, "");
  if (!cleanMc) return null;
  const res = await fmcsaGet(`/carriers/docket-number/${cleanMc}`);
  const matches = Array.isArray(res?.content) ? res.content : res?.content ? [res.content] : [];
  const dot = matches[0]?.carrier?.dotNumber || matches[0]?.dotNumber;
  return dot ? String(dot) : null;
}

export async function docketNumbersForDot(dotNumber) {
  const cleanDot = String(dotNumber || "").replace(/\D/g, "");
  if (!cleanDot) return [];
  const res = await fmcsaGet(`/carriers/${cleanDot}/docket-numbers`).catch(() => null);
  const rows = Array.isArray(res?.content) ? res.content : res?.content ? [res.content] : [];
  const fromFeed = [...new Set(rows
    .map((r) => (r?.docketNumber ? `${String(r.prefix || "MC").toUpperCase()}-${r.docketNumber}` : null))
    .filter(Boolean))];
  if (fromFeed.length) return fromFeed;
  // FMCSA's feed often has no docket numbers for newer carriers, while SAFER's
  // Company Snapshot lists the MC. Fall back to SAFER before saying "none".
  const safer = await saferAuthority(cleanDot);
  return safer?.mcNumbers?.length ? [...new Set(safer.mcNumbers.map((m) => m.toUpperCase()))] : [];
}

// Name search: lets someone check a broker/carrier when all they have is the
// company name (e.g. a load board post that shows a name but no MC). Returns
// a short list of matches; the caller then runs the full DOT lookup on the
// one the user picks.
export async function searchCarriersByName(name, limit = 10) {
  const clean = String(name || "").trim();
  if (clean.length < 3) return [];

  const res = await fmcsaGet(`/carriers/name/${encodeURIComponent(clean)}?size=${limit}`);
  const list = Array.isArray(res?.content) ? res.content : [];

  return list
    .map((item) => item?.carrier || item)
    .filter((c) => c && c.dotNumber)
    .slice(0, limit)
    .map((c) => ({
      dotNumber: String(c.dotNumber),
      legalName: c.legalName || null,
      dbaName: c.dbaName || null,
      city: c.phyCity || null,
      state: c.phyState || null,
      allowToOperate: c.allowedToOperate === "Y" || c.allowToOperate === "Y",
    }));
}
