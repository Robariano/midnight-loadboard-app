import { tileUrl, hasTomTomKey } from "../../../../lib/tomtom";

// Map tiles for the Trip Planner, fetched on the server so the TomTom key
// never reaches the browser. Tiles rarely change, so the CDN caches them.
export async function GET(req) {
  if (!hasTomTomKey()) return new Response("not configured", { status: 503 });
  const { searchParams } = new URL(req.url);
  const z = parseInt(searchParams.get("z"), 10);
  const x = parseInt(searchParams.get("x"), 10);
  const y = parseInt(searchParams.get("y"), 10);
  const n = 2 ** z;
  if (!(z >= 0 && z <= 14) || !(x >= 0 && x < n) || !(y >= 0 && y < n))
    return new Response("bad tile", { status: 400 });

  const res = await fetch(tileUrl(z, x, y), { signal: AbortSignal.timeout(8000) }).catch(() => null);
  if (!res || !res.ok) return new Response("tile unavailable", { status: 502 });

  return new Response(res.body, {
    headers: {
      "Content-Type": res.headers.get("content-type") || "image/png",
      "Cache-Control": "public, max-age=86400, s-maxage=2592000, immutable",
    },
  });
}
