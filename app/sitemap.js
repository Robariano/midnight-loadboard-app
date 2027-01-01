// List of public pages for search engines (served at /sitemap.xml).
const BASE = "https://www.nightlaneloads.com";

const PAGES = [
  "", "/check-broker", "/confirm-coverage", "/roadside", "/trip", "/will-it-fit", "/load-reviews", "/videos", "/carriers", "/loads",
  "/get-verified", "/post-load", "/nightwatch", "/revoked-carriers",
  "/authority-watch", "/eld-check", "/coi-check", "/blog", "/about", "/verify", "/verify/midnight", "/coverage-check", "/blog/new-authority-brokers-wont-work-with-me", "/blog/protect-your-certificate-of-insurance", "/blog/how-to-spot-a-fake-certificate-of-insurance", "/blog/is-this-cargo-van-load-worth-it", "/blog/never-send-your-cdl-to-a-recruiter", "/blog/how-to-check-a-freight-broker", "/blog/how-to-spot-a-double-broker", "/blog/what-does-a-cargo-van-dispatcher-cost", "/blog/cargo-van-cdl-dot-mc-requirements", "/blog/slow-week-cargo-van-loads-winter", "/blog/authority-looks-newer-motus",
  "/blog/chameleon-carriers-tql-chrobinson-lawsuit", "/pool", "/slice", "/terms-of-service", "/privacy-policy",
];

export default function sitemap() {
  return PAGES.map((p) => ({
    url: `${BASE}${p}`,
    lastModified: new Date(),
    changeFrequency: p === "" ? "weekly" : "monthly",
    priority: p === "" ? 1 : 0.7,
  }));
}
