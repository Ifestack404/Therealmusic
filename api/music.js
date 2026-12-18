// Aggregated music search: iTunes catalog (free, no key, 30s previews + artwork)
// merged with Spotify results when the Spotify app owner has Premium.
// Spotify's API cannot dump its whole catalog — search is the only route,
// so we search broadly across genres to surface as much music as possible.
export default async function handler(req, res) {
  const q = (req.query.q || "afrobeats").toString().slice(0, 80);
  if (req.query.type === "artist") {
    try {
      const r = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=musicArtist&limit=20&country=${req.query.country === "US" ? "US" : "NG"}`);
      const data = await r.json();
      const artists = (data.results || []).map((a) => ({
        id: a.artistId, name: a.artistName, genre: a.primaryGenreName || "Music", url: a.artistViewUrl,
      }));
      // attach artwork from each artist's top track
      await Promise.all(artists.slice(0, 12).map(async (a) => {
        try {
          const tr = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(a.name)}&media=music&entity=song&limit=1&country=NG`);
          const td = await tr.json();
          a.image = (td.results?.[0]?.artworkUrl100 || "").replace("100x100", "400x400");
        } catch {}
      }));
      return res.status(200).json({ artists });
    } catch { return res.status(200).json({ artists: [] }); }
  }
  const country = req.query.country === "US" ? "US" : "NG";
  const terms = q === "__charts__"
    ? (country === "US"
        ? ["top hits 2026", "hip hop", "pop", "country music", "rnb", "rock", "edm", "latin hits"]
        : ["afrobeats", "amapiano", "hip hop", "rnb", "gospel", "edm", "pop hits", "lofi"])
    : [q];
  const seen = new Set();
  const tracks = [];
  await Promise.all(terms.map(async (term) => {
    try {
      const r = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=25&country=${country}`);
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
