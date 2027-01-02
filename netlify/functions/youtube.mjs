// GET /api/youtube?playlists=ID1,ID2
// Returns the latest videos from each CRE8 YouTube playlist as JSON.
// Netlify's CDN keeps the result for an hour, so YouTube is asked at most
// about once an hour, and visitors always get a fast cached copy.
import { fetchPlaylists, PLAYLIST_ID, MAX_PLAYLISTS } from "../lib/youtube-feed.mjs";

export default async (req) => {
  const ids = [...new Set((new URL(req.url).searchParams.get("playlists") || "").split(","))]
    .map((s) => s.trim())
    .filter((s) => PLAYLIST_ID.test(s))
    .slice(0, MAX_PLAYLISTS);

  if (!ids.length) {
    return Response.json({ error: "Pass ?playlists=ID1,ID2" }, { status: 400 });
  }

  const data = await fetchPlaylists(ids);
  const ok = Object.keys(data.playlists).length > 0;

  return Response.json(data, {
    status: ok ? 200 : 502,
    headers: ok
      ? {
          "Cache-Control": "public, max-age=300",
          "Netlify-CDN-Cache-Control": "public, durable, s-maxage=3600, stale-while-revalidate=86400",
        }
      : { "Cache-Control": "no-store" },
  });
};

export const config = { path: "/api/youtube" };
