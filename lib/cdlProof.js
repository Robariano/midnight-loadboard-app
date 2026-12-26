// Private CDL proof: DEMO ONLY.
// A driver's state driving record is turned into yes/no answers a recruiter can
// see, without the license number, birthday or home address.
// This version uses made-up sample records and accepts no real uploads. It is
// not a background check and must not be used for real hiring decisions until
// the legal questions (FCRA, DPPA) are answered.

export const PROOF_DAYS = 30;

// Made-up drivers. Every name, number and address here is fictional.
export const SAMPLE_RECORDS = [
  {
    id: "sample-a",
    label: "Sample driver A (everything current)",
    name: "Sample Driver A",
    licenseNumber: "X0000001",
    birthDate: "1980-01-01",
    address: "100 Example Street, Anytown, CO 80000",
    state: "CO",
    licenseClass: "A",
    status: "VALID",
    expires: "2029-06-30",
    medicalCertStatus: "CERTIFIED",
    medicalExpires: "2027-09-15",
    violations: 0,
  },
  {
    id: "sample-b",
    label: "Sample driver B (license suspended)",
    name: "Sample Driver B",
    licenseNumber: "X0000002",
    birthDate: "1975-05-05",
    address: "200 Fictional Road, Anytown, TX 70000",
    state: "TX",
    licenseClass: "A",
    status: "SUSPENDED",
    expires: "2028-03-31",
    medicalCertStatus: "CERTIFIED",
    medicalExpires: "2027-02-01",
    violations: 3,
  },
  {
    id: "sample-c",
    label: "Sample driver C (medical card expired)",
    name: "Sample Driver C",
    licenseNumber: "X0000003",
    birthDate: "1990-10-10",
    address: "300 Placeholder Ave, Anytown, NM 87000",
    state: "NM",
    licenseClass: "A",
    status: "VALID",
    expires: "2030-01-31",
    medicalCertStatus: "NOT CERTIFIED",
    medicalExpires: "2026-11-30",
    violations: 1,
  },
];

const day = (s) => new Date(`${s}T23:59:59Z`).getTime();

// The only three answers a recruiter sees.
export function evaluateRecord(rec, now = Date.now()) {
  const classA = rec.licenseClass === "A";
  const valid = rec.status === "VALID" && day(rec.expires) >= now;
  const medicalCurrent = rec.medicalCertStatus === "CERTIFIED" && day(rec.medicalExpires) >= now;
  return { classA, valid, medicalCurrent, allClear: classA && valid && medicalCurrent };
}

// The private fields, in a fixed order, for the fingerprint.
export function canonicalRecord(rec) {
  return [rec.state, rec.licenseNumber, rec.birthDate, rec.licenseClass, rec.status, rec.expires, rec.medicalCertStatus, rec.medicalExpires].join("|");
}

// What goes in the shareable link: answers, dates and a fingerprint. No private fields.
export function buildProof(rec, fingerprint, now = Date.now()) {
  const answers = evaluateRecord(rec, now);
  return {
    v: 1,
    demo: true,
    state: rec.state,
    classA: answers.classA,
    valid: answers.valid,
    medicalCurrent: answers.medicalCurrent,
    issued: now,
    expires: now + PROOF_DAYS * 86400000,
    fp: fingerprint,
  };
}

const b64url = (s) => (typeof btoa === "function" ? btoa(s) : Buffer.from(s, "binary").toString("base64")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64url = (s) => {
  const t = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  return typeof atob === "function" ? atob(t) : Buffer.from(t, "base64").toString("binary");
};

export function encodeProof(proof) {
  return b64url(JSON.stringify(proof));
}

// Returns the proof or null if the link is broken or carries anything unexpected.
export function decodeProof(token) {
  try {
    const p = JSON.parse(unb64url(String(token || "")));
    const allowed = ["v", "demo", "state", "classA", "valid", "medicalCurrent", "issued", "expires", "fp"];
    if (!p || p.v !== 1 || Object.keys(p).some((k) => !allowed.includes(k))) return null;
    for (const k of ["classA", "valid", "medicalCurrent"]) if (typeof p[k] !== "boolean") return null;
    if (!Number.isFinite(p.issued) || !Number.isFinite(p.expires)) return null;
    return p;
  } catch {
    return null;
  }
}

export function proofStatus(proof, now = Date.now()) {
  if (!proof) return "broken";
  if (now > proof.expires) return "expired";
  return proof.classA && proof.valid && proof.medicalCurrent ? "clear" : "flagged";
}
