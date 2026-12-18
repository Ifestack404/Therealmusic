// Spotify Web API proxy (Client Credentials flow).
// Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in Vercel env vars.
// Keys stay server-side; the browser only calls /api/spotify.
let cached = { token: null, expires: 0 };
async function getToken() {
  if (cached.token && Date.now() < cached.expires) return cached.token;
  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!id || !secret) return null;
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: "Basic " + Buffer.from(`${id}:${secret}`).toString("base64"),
    },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) return null;
  const data = await res.json();
  cached = { token: data.access_token, expires: Date.now() + (data.expires_in - 60) * 1000 };
  return cached.token;
}
export default async function handler(req, res) {
  const token = await getToken();
  if (!token) return res.status(200).json({ configured: false, tracks: [] });
  const q = (req.query.q || "afrobeats").toString().slice(0, 80);
  const type = req.query.type === "artist" ? "artist" : "track";
  // Feb 2026 dev-mode rules: search limit max is 10 for new apps (was 50).
  const url = `https://api.spotify.com/v1/search?q=${encodeURIComponent(q)}&type=${type}&limit=10&market=NG`;
  const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) { const e = await r.text(); return res.status(200).json({ configured: true, error: r.status, detail: e.slice(0,300), tracks: [] }); }
  const data = await r.json();
  if (type === "artist") {
    return res.status(200).json({ configured: true, artists: (data.artists?.items || []).map((a) => ({
      id: a.id, name: a.name, image: a.images?.[1]?.url || a.images?.[0]?.url || "",
      followers: a.followers?.total || 0, genres: a.genres || [], url: a.external_urls?.spotify,
    })) });
  }
  // Note: since Nov 2024 new Spotify apps get preview_url: null, and Feb 2026
  // dev-mode apps also lose popularity/followers. Playback therefore uses the
  // official Spotify embed player (embed_url); preview_url is only a bonus.
  return res.status(200).json({ configured: true, tracks: (data.tracks?.items || []).map((t) => ({
    id: `spotify-${t.id}`, title: t.name,
    artist_name: (t.artists || []).map((a) => a.name).join(", "),
    genre: "Spotify", duration_seconds: Math.round((t.duration_ms || 0) / 1000),
    audio_url: t.preview_url || "", image: t.album?.images?.[1]?.url || t.album?.images?.[0]?.url || "",
    url: t.external_urls?.spotify, embed_url: `https://open.spotify.com/embed/track/${t.id}`,
    plays: (t.popularity || 0) * 1000, likes: t.popularity || 0, spotify: true,
  })) });
}
