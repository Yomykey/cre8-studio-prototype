// Reads public YouTube playlist feeds (no API key needed) and turns them
// into plain JSON for the Listen page. Used by the Netlify function and by
// scripts/snapshot-youtube.mjs, which saves the fallback copy.

// Only playlists owned by the CRE8 channel are served, so the function
// can't be used to read other people's playlists.
export const CRE8_CHANNEL_ID = "UCng4zPfg6Bcdq_r6qK5faOA";
export const PLAYLIST_ID = /^(PL|UU|OL)[A-Za-z0-9_-]{8,40}$/;
export const MAX_PLAYLISTS = 10;

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decode = (s = "") =>
  s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => {
    if (e[0] === "#") {
      const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e] ?? m;
  });

const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m ? decode(m[1].trim()) : "";
};

export function parseFeed(xml) {
  const head = xml.split("<entry>")[0];
  const videos = xml
    .split("<entry>")
    .slice(1)
    .map((entry) => ({
      id: tag(entry, "yt:videoId"),
      title: tag(entry, "title"),
      published: tag(entry, "published"),
      description: tag(entry, "media:description"),
    }))
    .filter((v) => /^[A-Za-z0-9_-]{11}$/.test(v.id));
  return {
    title: tag(head, "title").replace(/\s*\|\s*CRE8 Studios Network\s*$/i, ""),
    channelId: tag(head, "yt:channelId"),
    videos,
  };
}

export async function fetchPlaylist(id) {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(id)}`, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; cre8-studio-site)" },
  });
  if (!res.ok) throw new Error(`YouTube feed ${id}: HTTP ${res.status}`);
  const feed = parseFeed(await res.text());
  if (feed.channelId !== CRE8_CHANNEL_ID) throw new Error(`Playlist ${id} is not on the CRE8 channel`);
  return { title: feed.title, videos: feed.videos };
}

export async function fetchPlaylists(ids) {
  const playlists = {};
  const errors = {};
  await Promise.all(
    ids.map(async (id) => {
      try {
        playlists[id] = await fetchPlaylist(id);
      } catch (err) {
        errors[id] = String(err.message || err);
      }
    })
  );
  return { updated: new Date().toISOString(), playlists, errors };
}
