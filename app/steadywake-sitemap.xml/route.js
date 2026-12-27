// Sitemap for steadywakedispatch.com (submitted in that site's Search Console).
// The Nightlane sitemap at /sitemap.xml lists only nightlaneloads.com pages.
const BASE = "https://www.steadywakedispatch.com";
const PAGES = ["", "/services", "/about", "/contact", "/four-corners", "/cargo-van", "/privacy"];

export function GET() {
  const today = new Date().toISOString().slice(0, 10);
  const urls = PAGES.map(
    (p) => `  <url><loc>${BASE}${p}</loc><lastmod>${today}</lastmod><changefreq>${p === "" ? "weekly" : "monthly"}</changefreq></url>`
  ).join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
