// Full-length music via Audius (free, open API — artists publish full tracks there).
// Unlike Spotify/iTunes previews, these stream complete songs.
export default async function handler(req, res) {
  const q = (req.query.q || "").toString().slice(0, 80);
  const genre = (req.query.genre || "").toString().slice(0, 40);
  const base = "https://api.audius.co/v1/tracks";
  const url = q
    ? `${base}/search?query=${encodeURIComponent(q)}&app_name=Soundforge`
    : `${base}/trending?limit=30${genre ? `&genre=${encodeURIComponent(genre)}` : ""}&app_name=Soundforge`;
  try {
    const r = await fetch(url);
    const data = await r.json();
    const tracks = (data.data || []).filter((t) => t.is_streamable !== false).map((t) => ({
      id: `audius-${t.id}`, title: t.title,
      artist_name: t.user?.name || "Audius artist",
      genre: t.genre || "Music", duration_seconds: t.duration || 0,
      audio_url: `https://api.audius.co/v1/tracks/${t.id}/stream?app_name=Soundforge`,
      image: t.artwork?.["480x480"] || t.artwork?.["150x150"] || "",
      url: `https://audius.co${t.permalink || ""}`,
      plays: t.play_count || 0, likes: t.favorite_count || 0, full: true, source: "Audius",
    }));
    res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate=86400");
    return res.status(200).json({ tracks });
  } catch {
    return res.status(200).json({ tracks: [] });
  }
}
