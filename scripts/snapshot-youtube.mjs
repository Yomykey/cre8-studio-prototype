// Saves a copy of the YouTube playlists to data/youtube.json.
// The Listen page uses this copy if the live feed can't be reached
// (and when previewing locally without Netlify).
//
//   node scripts/snapshot-youtube.mjs PLAYLIST_ID PLAYLIST_ID ...
import { writeFile } from "node:fs/promises";
import { fetchPlaylists, PLAYLIST_ID } from "../netlify/lib/youtube-feed.mjs";

const ids = process.argv.slice(2).filter((s) => PLAYLIST_ID.test(s));
if (!ids.length) {
  console.error("Usage: node scripts/snapshot-youtube.mjs PLAYLIST_ID [PLAYLIST_ID ...]");
  process.exit(1);
}

const data = await fetchPlaylists(ids);
const out = new URL("../data/youtube.json", import.meta.url);
await writeFile(out, JSON.stringify(data, null, 1) + "\n");
for (const [id, p] of Object.entries(data.playlists)) console.log(`${id}  ${p.title}: ${p.videos.length} videos`);
for (const [id, e] of Object.entries(data.errors)) console.error(`${id}  FAILED: ${e}`);
