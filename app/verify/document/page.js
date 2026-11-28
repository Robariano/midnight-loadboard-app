import DocumentChecker from "./Checker";

export const metadata = {
  title: "Check a document | Nightlane",
  description: "See whether a document saved in Nightlane is the exact, unchanged file, using its fingerprint on Cardano. The file never leaves your computer.",
};

export default function VerifyDocumentPage() {
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "32px 20px", color: "#14181f" }}>
      <h1 style={{ fontSize: 28, margin: "0 0 10px" }}>Check a document</h1>
      <p style={{ color: "#374151", lineHeight: 1.6 }}>
        When a carrier saves a paper in Nightlane (insurance, W-9, rate confirmation, delivery receipt), Nightlane writes its
        fingerprint on the Cardano blockchain. Pick the file below to see whether it&apos;s the exact one that was saved, and when.
      </p>
      <p style={{ color: "#374151", lineHeight: 1.6 }}>
        <b>Private:</b> your browser computes the fingerprint. The file itself is never uploaded, and the record on Cardano holds only
        the fingerprint and the date, not the file, its name or whose it is.
      </p>
      <DocumentChecker />
    </main>
  );
}
