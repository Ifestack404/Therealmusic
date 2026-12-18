// Aggregated music search: iTunes catalog (free, no key, 30s previews + artwork)
// merged with Spotify results when the Spotify app owner has Premium.
// Spotify's API cannot dump its whole catalog — search is the only route,
// so we search broadly across genres to surface as much music as possible.
export default async function handler(req, res) {
  const q = (req.query.q || "afrobeats").toString().slice(0, 80);
  const terms = q === "__charts__"
    ? ["afrobeats", "amapiano", "hip hop", "rnb", "gospel", "edm", "pop hits", "lofi"]
    : [q];
  const seen = new Set();
  const tracks = [];
  await Promise.all(terms.map(async (term) => {
    try {
      const r = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=25&country=NG`);
      const data = await r.json();
      for (const t of data.results || []) {
        if (!t.previewUrl || seen.has(t.trackId)) continue;
        seen.add(t.trackId);
        tracks.push({
          id: `itunes-${t.trackId}`, title: t.trackName, artist_name: t.artistName,
          genre: t.primaryGenreName || "Music",
          duration_seconds: Math.round((t.trackTimeMillis || 30000) / 1000),
          audio_url: t.previewUrl,
          image: (t.artworkUrl100 || "").replace("100x100", "400x400"),
          url: t.trackViewUrl, album: t.collectionName, source: "iTunes",
        });
      }
    } catch { /* one term failing should not kill the rest */ }
  }));
  res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
  return res.status(200).json({ tracks: tracks.slice(0, 60), query: q });
}
