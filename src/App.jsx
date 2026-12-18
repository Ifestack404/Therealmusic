import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { BrowserRouter, Routes, Route, Link, NavLink, useNavigate, useSearchParams } from "react-router-dom";
import { renderTrack, loadLocalTracks, saveLocalTrack } from "./generate.js";
import { Badge, Tabs, Accordion, Dialog, DropdownMenu, Avatar, Breadcrumb, Skeleton, Switch, Separator, Toast } from "./ui.jsx";

export const GENRES = ["Afrobeats", "Hip-hop", "R&B", "Pop", "Gospel", "Cinematic", "EDM", "Lo-fi"];
const ART = {
  Afrobeats: "linear-gradient(135deg,#ff7a1a,#e75480)", "Hip-hop": "linear-gradient(135deg,#232323,#c1f078)",
  "R&B": "linear-gradient(135deg,#7b2ff7,#f107a3)", Pop: "linear-gradient(135deg,#00c9ff,#92fe9d)",
  Gospel: "linear-gradient(135deg,#f6d365,#fda085)", Cinematic: "linear-gradient(135deg,#0f2027,#2c5364)",
  EDM: "linear-gradient(135deg,#12c2e9,#c471ed)", "Lo-fi": "linear-gradient(135deg,#a8caba,#5d4157)",
};
const SEED = [
  ["Midnight in Lagos", "Demo Artist", "Afrobeats", 1, 372], ["Golden Hour Drive", "Demo Artist", "Pop", 2, 425],
  ["Velvet Static", "Demo Artist", "R&B", 3, 344], ["Concrete Poetry", "Demo Artist", "Hip-hop", 4, 303],
  ["Sunday Light", "Demo Artist", "Gospel", 5, 387], ["Neon Skyline", "Demo Artist", "EDM", 6, 360],
  ["Rainy Window", "Demo Artist", "Lo-fi", 7, 318], ["Final Scene", "Demo Artist", "Cinematic", 8, 402],
  ["Island Breeze", "Demo Artist", "Afrobeats", 9, 355], ["Starlight Avenue", "Demo Artist", "Pop", 10, 398],
  ["Blue Hour", "Demo Artist", "Lo-fi", 11, 330], ["Thunder Road", "Demo Artist", "EDM", 12, 366],
].map(([title, artist, genre, n, dur]) => ({
  id: `demo-${n}`, title, artist_name: artist, genre, duration_seconds: dur,
  description: "Demo track — generate or publish your own to join the catalog.",
  audio_url: `https://www.soundhelix.com/examples/mp3/SoundHelix-Song-${n}.mp3`,
  plays: 1200 + n * 733, likes: 90 + n * 41, demo: true,
}));
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

const Ctx = createContext(null);
const useApp = () => useContext(Ctx);

function Provider({ children }) {
  const [local, setLocal] = useState(() => loadLocalTracks());
  const [likes, setLikes] = useState(() => new Set(store.get("sf-likes", [])));
  const [playlists, setPlaylists] = useState(() => store.get("sf-playlists", [{ id: "pl1", title: "My Rotation", trackIds: ["demo-1", "demo-6"] }]));
  const [current, setCurrent] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [queue, setQueue] = useState([]);
  const [theme, setTheme] = useState(() => store.get("sf-theme", "dark"));
  const tracks = useMemo(() => [...local, ...SEED], [local]);
  useEffect(() => { document.documentElement.dataset.theme = theme; store.set("sf-theme", theme); }, [theme]);
  useEffect(() => store.set("sf-likes", [...likes]), [likes]);
  useEffect(() => store.set("sf-playlists", playlists), [playlists]);

  const play = (track, list = tracks) => { setQueue(list); setCurrent(track); setPlaying(true); };
  const step = (d) => {
    const i = queue.findIndex((t) => t.id === current?.id);
    const next = queue[i + d]; if (next) { setCurrent(next); setPlaying(true); }
  };
  const toggleLike = (id) => setLikes((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const publish = (track) => { saveLocalTrack(track); setLocal(loadLocalTracks()); };
  const value = { tracks, likes, toggleLike, playlists, setPlaylists, current, playing, setPlaying, play, step, publish, theme, setTheme };
  return <Ctx.Provider value={value}>{children}<Player /></Ctx.Provider>;
}

function Player() {
  const { current, playing, setPlaying, step } = useApp();
  const ref = useRef(null);
  const [time, setTime] = useState(0); const [dur, setDur] = useState(0); const [vol, setVol] = useState(0.9);
  useEffect(() => { if (ref.current) { playing ? ref.current.play().catch(() => {}) : ref.current.pause(); } }, [playing, current]);
  if (!current) return null;
  return (
    <aside className="player" aria-label="Now playing">
      <div className="player-art" style={{ background: ART[current.genre] || ART.Pop }}>♫</div>
      <div className="player-copy"><strong>{current.title}</strong><span>{current.artist_name} · {current.genre}</span></div>
      <div className="player-mid">
        <div className="player-btns">
          <button onClick={() => step(-1)} aria-label="Previous">⏮</button>
          <button className="player-toggle" onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause" : "Play"}>{playing ? "Ⅱ" : "▶"}</button>
          <button onClick={() => step(1)} aria-label="Next">⏭</button>
        </div>
        <div className="player-seek">
          <span>{fmt(time)}</span>
          <input type="range" min="0" max={dur || 0} step="0.1" value={time}
            onChange={(e) => { ref.current.currentTime = Number(e.target.value); setTime(Number(e.target.value)); }} aria-label="Seek" />
          <span>{fmt(dur || current.duration_seconds)}</span>
        </div>
      </div>
      <input className="player-vol" type="range" min="0" max="1" step="0.05" value={vol}
        onChange={(e) => { setVol(Number(e.target.value)); if (ref.current) ref.current.volume = Number(e.target.value); }} aria-label="Volume" />
      <audio ref={ref} src={current.audio_url} preload="metadata"
        onTimeUpdate={(e) => setTime(e.target.currentTime)} onLoadedMetadata={(e) => setDur(e.target.duration)}
        onEnded={() => step(1)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
    </aside>
  );
}

function GlobalSearch() {
  const { tracks, play } = useApp();
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);
  const navigate = useNavigate();
  const [apiArtists, setApiArtists] = useState([]);
  const [apiTracks, setApiTracks] = useState([]);
  useEffect(() => {
    if (!q.trim()) { setApiArtists([]); setApiTracks([]); return; }
    const id = setTimeout(async () => {
      try {
        const [a, t] = await Promise.all([
          fetch(`/api/music?type=artist&q=${encodeURIComponent(q)}`).then((r) => r.json()),
          fetch(`/api/music?q=${encodeURIComponent(q)}`).then((r) => r.json()),
        ]);
        setApiArtists(a.artists || []); setApiTracks((t.tracks || []).slice(0, 5));
      } catch {}
    }, 350);
    return () => clearTimeout(id);
  }, [q]);
  const results = q.trim()
    ? tracks.filter((t) => `${t.title} ${t.artist_name} ${t.genre}`.toLowerCase().includes(q.toLowerCase())).slice(0, 4)
    : [];
  return (
    <div className="global-search">
      <span aria-hidden="true">⌕</span>
      <input placeholder="Search songs, artists, genres…" value={q} aria-label="Search music"
        onChange={(e) => setQ(e.target.value)} onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 180)}
        onKeyDown={(e) => { if (e.key === "Enter") { navigate(`/explore?q=${encodeURIComponent(q)}`); setFocused(false); } }} />
      {focused && q.trim() && (
        <div className="search-results" role="listbox">
          {apiArtists.length > 0 && <p className="search-label">Artists</p>}
          {apiArtists.slice(0, 4).map((a) => (
            <button key={a.id} onClick={() => { navigate(`/explore?q=${encodeURIComponent(a.name)}`); setFocused(false); setQ(""); }}>
              {a.image
                ? <span className="search-art" style={{ backgroundImage: `url(${a.image})`, backgroundSize: "cover", borderRadius: "50%" }} />
                : <Avatar name={a.name} background={ART.Pop} />}
              <span className="search-copy"><strong>{a.name}</strong><small>Artist · {a.genre}</small></span>
            </button>
          ))}
          {(results.length > 0 || apiTracks.length > 0) && <p className="search-label">Songs</p>}
          {apiTracks.map((t) => (
            <button key={t.id} onClick={() => { play(t, apiTracks); setQ(""); }}>
              <span className="search-art" style={{ backgroundImage: `url(${t.image})`, backgroundSize: "cover" }}>▶</span>
              <span className="search-copy"><strong>{t.title}</strong><small>{t.artist_name} · {t.genre}</small></span>
            </button>
          ))}
          {results.length ? results.map((t) => (
            <button key={t.id} onClick={() => { play(t, tracks); setQ(""); }}>
              <span className="search-art" style={{ background: ART[t.genre] || ART.Pop }}>▶</span>
              <span className="search-copy"><strong>{t.title}</strong><small>{t.artist_name} · {t.genre}</small></span>
              {t.demo && <Badge variant="outline">Demo</Badge>}
            </button>
          )) : <p className="fine" style={{ padding: ".8rem 1rem" }}>No matches yet — keep typing or press Enter.</p>}
        </div>
      )}
    </div>
  );
}

function Layout({ children }) {
  const { theme, setTheme } = useApp();
  const [open, setOpen] = useState(false);
  return (
    <>
      <header className="nav">
        <Link className="brand" to="/">♪ sound<span>forge</span></Link>
        <GlobalSearch />
        <button className="burger" onClick={() => setOpen(!open)} aria-label="Menu">☰</button>
        <nav className={open ? "links open" : "links"} onClick={() => setOpen(false)}>
          <NavLink to="/explore">Explore</NavLink>
          <NavLink to="/generate">Generate</NavLink>
          <NavLink to="/publish">Publish</NavLink>
          <NavLink to="/library">Library</NavLink>
          <NavLink to="/artists">Artists</NavLink>
          <NavLink to="/pricing">Pricing</NavLink>
        </nav>
        <div className="nav-actions">
          <button className="ghost" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Toggle theme">{theme === "dark" ? "☀" : "☾"}</button>
          <Link className="btn" to="/generate">✦ Create music</Link>
        </div>
      </header>
      {children}
      <nav className="tabbar" aria-label="Mobile">
        <NavLink to="/">⌂<span>Home</span></NavLink>
        <NavLink to="/explore">⌕<span>Explore</span></NavLink>
        <NavLink to="/generate">✦<span>Generate</span></NavLink>
        <NavLink to="/library">♥<span>Library</span></NavLink>
      </nav>
      <footer className="footer">
        <div><strong>♪ soundforge</strong><p>Generate, publish and discover independent music.</p></div>
        <div><Link to="/explore">Explore</Link><Link to="/generate">Generate</Link><Link to="/publish">Publish</Link><Link to="/library">Library</Link></div>
        <div><Link to="/artists">Artists</Link><Link to="/pricing">Pricing</Link><a href="https://ifeoluwaportfolio-ten.vercel.app/" target="_blank" rel="noreferrer">Built by IFE STACK ↗</a></div>
        <p className="fine">Concept platform by IFE STACK. Demo tracks are sample audio; generated tracks are original and royalty-free to use.</p>
      </footer>
    </>
  );
}

function TrackCard({ track, list }) {
  const { play, likes, toggleLike, current, playing } = useApp();
  const [info, setInfo] = useState(false);
  const active = current?.id === track.id;
  return (
    <article className={`card${active ? " active" : ""}`}>
      <button className="card-art square" style={{ background: ART[track.genre] || ART.Pop }} onClick={() => play(track, list)} aria-label={`Play ${track.title}`}>
        <span className="card-play">{active && playing ? "Ⅱ" : "▶"}</span>
        {active && <span className="eq"><i /><i /><i /><i /></span>}
      </button>
      <div className="card-body">
        <strong>{track.title}</strong><span>{track.artist_name}</span>
        <small>{track.genre} · {fmt(track.duration_seconds)}{track.demo ? " · Demo" : ""}</small>
      </div>
      <button className={`like${likes.has(track.id) ? " on" : ""}`} onClick={() => toggleLike(track.id)} aria-label="Like">{likes.has(track.id) ? "♥" : "♡"}</button>
      <span className="card-menu"><DropdownMenu label="⋯" items={[
        { label: "▶ Play", onClick: () => play(track, list) },
        { label: likes.has(track.id) ? "♥ Liked" : "♡ Like", onClick: () => toggleLike(track.id) },
        { label: "ⓘ Track info", onClick: () => setInfo(true) },
      ]} /></span>
      <Dialog open={info} onClose={() => setInfo(false)} title={track.title}>
        <p><strong>{track.artist_name}</strong> · {track.genre} · {fmt(track.duration_seconds)}</p>
        <p className="fine">{track.description || "Published on Soundforge."}</p>
        {track.demo && <Badge variant="outline">Demo track</Badge>}
        <div className="row" style={{ marginTop: "1rem" }}>
          <button className="btn" onClick={() => { play(track, list); setInfo(false); }}>▶ Play</button>
        </div>
      </Dialog>
    </article>
  );
}
const Grid = ({ list }) => <div className="grid">{list.map((t) => <TrackCard key={t.id} track={t} list={list} />)}</div>;

function Home() {
  const { tracks } = useApp();
  const trending = [...tracks].sort((a, b) => (b.plays || 0) - (a.plays || 0)).slice(0, 8);
  return (
    <main>
      <section className="hero">
        <p className="eyebrow">GENERATE · PUBLISH · LISTEN</p>
        <h1>Your next song<br /><span>starts as a sentence.</span></h1>
        <p>Describe a vibe and Soundforge forges an original track in seconds. Publish it, get discovered, build your audience — no studio required.</p>
        <div className="hero-cta"><Link className="btn big" to="/generate">✦ Generate a track</Link><Link className="btn ghost big" to="/explore">Explore music</Link></div>
        <div className="mood-tiles">
          {[["Chill","linear-gradient(135deg,#5d4157,#a8caba)","Lo-fi"],["Focus","linear-gradient(135deg,#0f2027,#2c5364)","Cinematic"],["Energy","linear-gradient(135deg,#f82d09,#f58758)","EDM"],["Sunday","linear-gradient(135deg,#f6d365,#fda085)","Gospel"],["Lagos Nights","linear-gradient(135deg,#ff7a1a,#e75480)","Afrobeats"],["Romance","linear-gradient(135deg,#7b2ff7,#f107a3)","R&B"]].map(([m,g,genre])=>(
            <Link key={m} className="mood-tile" style={{background:g}} to={`/explore?genre=${encodeURIComponent(genre)}`}><strong>{m}</strong><span>{genre} →</span></Link>
          ))}
        </div>
        <div className="wave" aria-hidden="true">{Array.from({ length: 56 }).map((_, i) => <span key={i} style={{ height: `${14 + Math.abs(Math.sin(i * 1.35)) * 82}%`, animationDelay: `${i * 60}ms` }} />)}</div>
      </section>
      <section className="section"><div className="section-head"><h2>Trending now</h2><Link to="/explore">Browse all ↗</Link></div><Grid list={trending} /></section>
      <section className="section steps">
        {[["01 / GENERATE", "Forge an idea.", "Prompt, genre, mood, tempo — original instrumental in seconds.", "/generate"],
          ["02 / PUBLISH", "Share it here.", "Publish generated tracks or upload your own MP3 as an artist.", "/publish"],
          ["03 / LISTEN", "Get discovered.", "Listeners stream, like and playlist your music.", "/explore"]].map(([n, h, p, to]) => (
          <article key={n} className="step"><span>{n}</span><h3>{h}</h3><p>{p}</p><Link to={to}>Open ↗</Link></article>
        ))}
      </section>
      <section className="section cta"><h2>Artists: your music deserves to be heard.</h2><Link className="btn big" to="/publish">Publish your track</Link></section>
    </main>
  );
}

function SpotifySection() {
  const { play } = useApp();
  const [q, setQ] = useState("");
  const [tracks, setTracks] = useState(null);
  const [configured, setConfigured] = useState(true); const [region, setRegion] = useState("NG");
  const [embed, setEmbed] = useState(null);
  async function search(query) {
    try {
      const r = await fetch(`/api/music?q=${encodeURIComponent(query)}&country=${region}`);
      const data = await r.json();
      setConfigured(true);
      setTracks(data.tracks || []);
    } catch { setConfigured(false); setTracks([]); }
  }
  useEffect(() => { search(q.trim() || "__charts__"); }, [region]);
  return (
    <section style={{ marginTop: "3rem" }}>
      <div className="section-head"><h2>From Spotify</h2><span>Tap a track to play it here · full tracks on Spotify</span></div>
      {embed && (
        <iframe title={`Play ${embed.title} on Spotify`} src={embed.embed_url} width="100%" height="152"
          style={{ border: 0, borderRadius: 16, marginBottom: "1rem" }} loading="lazy"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" />
      )}
      <div className="chips">
        <button className={region === "NG" ? "chip on" : "chip"} onClick={() => setRegion("NG")}>🇳🇬 Nigeria</button>
        <button className={region === "US" ? "chip on" : "chip"} onClick={() => setRegion("US")}>🇺🇸 American</button>
      </div>
      <form className="tools" onSubmit={(e) => { e.preventDefault(); search(q); }}>
        <input placeholder="Search all music — artist, song, genre…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search all music" />
        <button className="btn" type="submit">Search music</button>
      </form>
      {!configured && <p className="notice">Spotify is not connected yet — add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in Vercel env vars and redeploy. The Soundforge catalog above works without it.</p>}
      {configured && tracks === null && <div className="grid">{[1,2,3,4].map((i) => <Skeleton key={i} className="skel-card" />)}</div>}
      {configured && tracks && tracks.length > 0 && (
        <div className="grid">{tracks.map((t) => (
          <article key={t.id} className="card">
            <button className="card-art square" style={t.image ? { backgroundImage: `url(${t.image})`, backgroundSize: "cover", backgroundPosition: "center" } : { background: ART.Pop }}
              onClick={() => t.audio_url ? play(t, tracks.filter((x) => x.audio_url)) : setEmbed(t)} aria-label={`Play ${t.title}`}>
              <span className="card-play">▶</span>
            </button>
            <div className="card-body"><strong>{t.title}</strong><span>{t.artist_name}</span>
              <small>{fmt(t.duration_seconds)} · <a className="text-link" href={t.url} target="_blank" rel="noreferrer">Open full track ↗</a></small></div>
          </article>
        ))}</div>
      )}
      {configured && tracks && tracks.length === 0 && <p className="fine">No Spotify results for that search.</p>}
    </section>
  );
}

function FullMusicSection() {
  const { play } = useApp();
  const [q, setQ] = useState("");
  const [tracks, setTracks] = useState(null);
  const [genre, setGenre] = useState("All");
  async function load(query = "", g = genre) {
    setTracks(null);
    try {
      const r = await fetch(`/api/full?q=${encodeURIComponent(query)}&genre=${g === "All" ? "" : encodeURIComponent(g)}`);
      const d = await r.json(); setTracks(d.tracks || []);
    } catch { setTracks([]); }
  }
  useEffect(() => { load(); }, []);
  return (
    <section style={{ marginTop: "3rem" }}>
      <div className="section-head"><h2>Full songs</h2><span>Complete tracks, not previews · via Audius</span></div>
      <form className="tools" onSubmit={(e) => { e.preventDefault(); load(q); }}>
        <input placeholder="Search full songs — artist, title, vibe…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search full songs" />
        <button className="btn" type="submit">Search full songs</button>
      </form>
      <div className="chips">{["All", "Electronic", "Hip-Hop/Rap", "R&B/Soul", "Pop", "Afro House", "House", "Techno", "Lo-Fi"].map((g) => (
        <button key={g} className={genre === g ? "chip on" : "chip"} onClick={() => { setGenre(g); load(q, g); }}>{g}</button>
      ))}</div>
      {tracks === null && <div className="grid">{[1,2,3,4].map((i) => <Skeleton key={i} className="skel-card" />)}</div>}
      {tracks && tracks.length > 0 && (
        <div className="grid">{tracks.map((t) => (
          <article key={t.id} className="card">
            <button className="card-art square" style={t.image ? { backgroundImage: `url(${t.image})`, backgroundSize: "cover", backgroundPosition: "center" } : { background: ART.Pop }}
              onClick={() => play(t, tracks)} aria-label={`Play ${t.title} in full`}>
              <span className="card-play">▶</span>
            </button>
            <div className="card-body"><strong>{t.title}</strong><span>{t.artist_name}</span>
              <small>{t.genre} · {fmt(t.duration_seconds)} · <Badge>Full song</Badge></small></div>
          </article>
        ))}</div>
      )}
      {tracks && tracks.length === 0 && <p className="fine">No full songs found for that search — try another artist or genre.</p>}
    </section>
  );
}

function Explore() {
  const { tracks } = useApp();
  const [params] = useSearchParams(); const [q, setQ] = useState(params.get("q") || ""); const [tab, setTab] = useState("All"); const [hideDemo, setHideDemo] = useState(false); const [genre, setGenre] = useState(params.get("genre") || "All"); const [sort, setSort] = useState("trending");
  let list = tracks.filter((t) => (genre === "All" || t.genre === genre) && (!hideDemo || !t.demo) &&
    `${t.title} ${t.artist_name} ${t.genre}`.toLowerCase().includes(q.toLowerCase()));
  const artistResults = [...new Set(list.map((t) => t.artist_name))];
  const [apiArtists, setApiArtists] = useState([]);
  useEffect(() => {
    const term = q.trim() || (genre !== "All" ? genre : "afrobeats");
    fetch(`/api/music?type=artist&q=${encodeURIComponent(term)}`)
      .then((r) => r.json()).then((d) => setApiArtists(d.artists || [])).catch(() => {});
  }, [q, genre]);
  if (sort === "trending") list = [...list].sort((a, b) => (b.plays || 0) - (a.plays || 0));
  if (sort === "liked") list = [...list].sort((a, b) => (b.likes || 0) - (a.likes || 0));
  return (
    <main className="section page">
      <Breadcrumb items={["Home", "Explore"]} />
      <p className="eyebrow">EXPLORE</p><h1 className="page-title">Find your next <span>favorite sound.</span></h1>
      <Tabs tabs={["All", "Tracks", "Artists"]} value={tab} onChange={setTab} />
      <div className="tools">
        <input placeholder="Search songs, artists, genres…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
          <option value="trending">Trending</option><option value="liked">Most liked</option><option value="new">Newest</option>
        </select>
      </div>
      <div className="chips">{["All", ...GENRES].map((g) => <button key={g} className={genre === g ? "chip on" : "chip"} onClick={() => setGenre(g)}>{g}</button>)}
        <span className="switch-row"><Switch checked={hideDemo} onChange={setHideDemo} label="Hide demo tracks" /> Hide demos</span></div>
      {tab === "Artists" && (
        <div className="artist-rows">
          {apiArtists.map((a) => (
            <button key={a.id} className="artist-row" onClick={() => { setQ(a.name); setTab("All"); }}>
              {a.image
                ? <span className="ui-avatar" style={{ backgroundImage: `url(${a.image})`, backgroundSize: "cover" }} />
                : <Avatar name={a.name} background={ART.Pop} />}
              <span><strong>{a.name}</strong><small>Artist · {a.genre} — tap for songs</small></span>
            </button>
          ))}
          {artistResults.map((name) => (
          <button key={name} className="artist-row" onClick={() => { setQ(name); setTab("Tracks"); }}>
            <Avatar name={name} background={ART[list.find((t) => t.artist_name === name)?.genre] || ART.Pop} />
            <span><strong>{name}</strong><small>{list.filter((t) => t.artist_name === name).length} tracks</small></span>
          </button>
        ))}</div>
      )}
      {tab !== "Artists" && (list.length ? <Grid list={list} /> : <div className="empty">♫<h2>No tracks match.</h2><p>Try another search — or generate the track you're imagining.</p><Link className="btn" to="/generate">Generate it</Link></div>)}
      <Separator />
      <FullMusicSection />
      <Separator />
      <SpotifySection />
    </main>
  );
}

const IDEAS = ["Lagos night drive, smooth log drum bounce", "Sunday morning gospel piano and soft choir pads",
  "Rainy London lo-fi for studying", "Festival EDM drop, hands in the air", "Cinematic trailer, strings rising to a hero moment"];
function Generate() {
  const { publish, play } = useApp(); const navigate = useNavigate();
  const [prompt, setPrompt] = useState(IDEAS[0]); const [genre, setGenre] = useState("Afrobeats");
  const [mood, setMood] = useState("Energetic"); const [tempo, setTempo] = useState(104);
  const [title, setTitle] = useState(""); const [artist, setArtist] = useState("");
  const [creativity, setCreativity] = useState(65); const [styleImpact, setStyleImpact] = useState(70); const [busy, setBusy] = useState(false); const [status, setStatus] = useState(""); const [url, setUrl] = useState("");
  const blob = useRef(null);
  async function generate() {
    setBusy(true); setStatus("Forging — chords, bass, drums, melody…");
    try {
      blob.current = await renderTrack({ prompt: `${prompt} [creativity ${creativity}, style ${styleImpact}]`, genre, mood, tempo });
      setUrl(URL.createObjectURL(blob.current));
      if (!title) setTitle(prompt.split(",")[0].slice(0, 60));
      setStatus("Done. Press play — change the prompt for a different take.");
    } catch { setStatus("Generation failed in this browser. Try again."); }
    setBusy(false);
  }
  function publishTrack() {
    const reader = new FileReader();
    reader.onload = () => {
      const track = { id: `local-${Date.now()}`, title: title || "Untitled forge", artist_name: artist || "Soundforge AI",
        genre, description: `Generated from: “${prompt}”`, duration_seconds: 24,
        created_at: new Date().toISOString(), audio_url: String(reader.result), plays: 0, likes: 0 };
      publish(track); setStatus("Published! Opening Explore…");
      setTimeout(() => navigate("/explore"), 700);
    };
    reader.readAsDataURL(blob.current);
  }
  return (
    <main className="section page">
      <p className="eyebrow">SOUNDFORGE STUDIO</p>
      <h1 className="page-title">Generate music. <span>Publish it. Get heard.</span></h1>
      <section className="studio">
        <label className="field"><span>Describe your track</span>
          <textarea rows={3} maxLength={200} value={prompt} onChange={(e) => setPrompt(e.target.value)} /></label>
        <div className="chips">{IDEAS.map((i) => <button key={i} className="chip" onClick={() => setPrompt(i)}>{i}</button>)}</div>
        <div className="form-grid">
          <label className="field"><span>Genre</span><select value={genre} onChange={(e) => setGenre(e.target.value)}>{GENRES.map((g) => <option key={g}>{g}</option>)}</select></label>
          <label className="field"><span>Mood</span><select value={mood} onChange={(e) => setMood(e.target.value)}>{["Energetic", "Chill", "Emotional", "Dark", "Happy"].map((m) => <option key={m}>{m}</option>)}</select></label>
          <label className="field"><span>Tempo · {tempo} BPM</span><input type="range" min="70" max="140" value={tempo} onChange={(e) => setTempo(Number(e.target.value))} /></label>
        </div>
        <details className="advanced"><summary>Advanced options</summary>
          <div className="form-grid" style={{marginTop:"1rem"}}>
            <label className="field"><span>Creativity · {creativity}</span><input type="range" min="0" max="100" value={creativity} onChange={(e)=>setCreativity(Number(e.target.value))} /></label>
            <label className="field"><span>Style impact · {styleImpact}</span><input type="range" min="0" max="100" value={styleImpact} onChange={(e)=>setStyleImpact(Number(e.target.value))} /></label>
          </div>
        </details>
        <button className="btn big" disabled={busy || !prompt.trim()} onClick={generate}>{busy ? "Forging…" : "✦ Generate track"}</button>
        {status && <p className="notice" role="status">{status}</p>}
        {url && (
          <div className="result">
            <div className="wave small" aria-hidden="true">{Array.from({ length: 48 }).map((_, i) => <span key={i} style={{ height: `${16 + Math.abs(Math.sin(i * 1.7)) * 78}%` }} />)}</div>
            <audio src={url} controls preload="metadata" />
            <div className="form-grid">
              <label className="field"><span>Track title</span><input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Name your track" /></label>
              <label className="field"><span>Artist name</span><input value={artist} onChange={(e) => setArtist(e.target.value)} maxLength={60} placeholder="Your artist name" /></label>
            </div>
            <div className="row">
              <button className="btn" onClick={publishTrack}>Publish to catalog</button><button className="btn ghost" onClick={generate}>↻ Regenerate</button>
              <a className="text-link" href={url} download={`${(title || "soundforge-track").replace(/\s+/g, "-").toLowerCase()}.wav`}>Download WAV</a>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

function Publish() {
  const { publish } = useApp(); const navigate = useNavigate();
  const [title, setTitle] = useState(""); const [artist, setArtist] = useState("");
  const [genre, setGenre] = useState("Afrobeats"); const [desc, setDesc] = useState("");
  const [file, setFile] = useState(null); const [rights, setRights] = useState(false); const [status, setStatus] = useState("");
  function submit(e) {
    e.preventDefault();
    if (!file) return setStatus("Choose an MP3 or WAV file first.");
    if (file.size > 8 * 1024 * 1024) return setStatus("File is over 8MB for this demo publish. Compress it or generate a track instead.");
    if (!rights) return setStatus("Confirm you have the rights to publish this track.");
    const reader = new FileReader();
    reader.onload = () => {
      publish({ id: `local-${Date.now()}`, title, artist_name: artist, genre, description: desc,
        duration_seconds: 0, created_at: new Date().toISOString(), audio_url: String(reader.result), plays: 0, likes: 0 });
      setStatus("Published! Opening Explore…"); setTimeout(() => navigate("/explore"), 700);
    };
    reader.readAsDataURL(file);
  }
  return (
    <main className="section page">
      <p className="eyebrow">FOR ARTISTS</p><h1 className="page-title">Publish your <span>music.</span></h1>
      <form className="studio" onSubmit={submit}>
        <div className="form-grid">
          <label className="field"><span>Track title</span><input required value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} /></label>
          <label className="field"><span>Artist name</span><input required value={artist} onChange={(e) => setArtist(e.target.value)} maxLength={60} /></label>
          <label className="field"><span>Genre</span><select value={genre} onChange={(e) => setGenre(e.target.value)}>{GENRES.map((g) => <option key={g}>{g}</option>)}</select></label>
        </div>
        <label className="field"><span>Description</span><textarea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={300} placeholder="Tell listeners the story behind this track…" /></label>
        <label className="field"><span>Audio file (MP3/WAV, up to 8MB)</span>
          <input type="file" accept="audio/*" onChange={(e) => setFile(e.target.files?.[0] || null)} /></label>
        <label className="check"><input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} /> I own or have permission to publish this recording.</label>
        <button className="btn big" type="submit">Publish track</button>
        {status && <p className="notice" role="status">{status}</p>}
        <p className="fine">No file yet? <Link to="/generate">Generate one in the studio ↗</Link></p>
      </form>
    </main>
  );
}

function Library() {
  const { tracks, likes, playlists, setPlaylists } = useApp();
  const [name, setName] = useState("");
  const liked = tracks.filter((t) => likes.has(t.id));
  const mine = tracks.filter((t) => t.id.startsWith("local-"));
  return (
    <main className="section page">
      <p className="eyebrow">YOUR LIBRARY</p><h1 className="page-title">Music you <span>keep.</span></h1>
      <h2>Liked tracks</h2>
      {liked.length ? <Grid list={liked} /> : <div className="empty">♡<h2>Nothing liked yet.</h2><Link className="btn" to="/explore">Explore music</Link></div>}
      <h2 style={{ marginTop: "2.5rem" }}>Your published tracks</h2>
      {mine.length ? <Grid list={mine} /> : <div className="empty">↑<h2>Nothing published yet.</h2><div className="row center"><Link className="btn" to="/generate">Generate</Link><Link className="btn ghost" to="/publish">Upload</Link></div></div>}
      <h2 style={{ marginTop: "2.5rem" }}>Playlists</h2>
      <form className="row" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { setPlaylists([...playlists, { id: `pl${Date.now()}`, title: name, trackIds: [] }]); setName(""); } }}>
        <input className="inline-input" placeholder="New playlist name" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn" type="submit">Create playlist</button>
      </form>
      <div className="steps" style={{ marginTop: "1rem" }}>
        {playlists.map((p) => (
          <article key={p.id} className="step"><h3>{p.title}</h3>
            <p>{p.trackIds.length} track{p.trackIds.length === 1 ? "" : "s"}</p>
            <button className="text-link" onClick={() => setPlaylists(playlists.filter((x) => x.id !== p.id))}>Delete</button>
          </article>
        ))}
      </div>
    </main>
  );
}

function Artists() {
  const { tracks } = useApp();
  const byArtist = {};
  tracks.forEach((t) => { (byArtist[t.artist_name] ||= []).push(t); });
  return (
    <main className="section page">
      <p className="eyebrow">ARTISTS</p><h1 className="page-title">Independent voices, <span>one stage.</span></h1>
      {Object.entries(byArtist).map(([name, list]) => (
        <section key={name} style={{ marginTop: "2rem" }}>
          <div className="section-head"><h2>{name}</h2><span>{list.length} track{list.length === 1 ? "" : "s"}</span></div>
          <Grid list={list} />
        </section>
      ))}
      <section className="section cta"><h2>Want your name here?</h2><Link className="btn big" to="/publish">Publish your first track</Link></section>
    </main>
  );
}

function Pricing() {
  return (
    <main className="section page">
      <p className="eyebrow">PRICING</p><h1 className="page-title">Free to listen. <span>Free to start.</span></h1>
      <div className="steps">
        {[["Listener", "Free", "Stream the catalog, like tracks, build playlists."],
          ["Artist", "Free to start", "Generate and publish tracks, artist page, audience stats."],
          ["Pro Artist", "Coming soon", "Unlimited uploads, advanced analytics, priority discovery."]].map(([n, p, d]) => (
          <article key={n} className="step"><span>{n.toUpperCase()}</span><h3>{p}</h3><p>{d}</p><Link to="/generate">Start creating ↗</Link></article>
        ))}
      </div>
      <h2 style={{ marginTop: "3rem" }}>Questions</h2>
      <Accordion items={[
        { q: "Can I search music like Spotify?", a: "Yes — use the search bar at the top or Explore. It searches the Soundforge catalog instantly, and the From Spotify section searches Spotify's catalog with playable embeds." },
        { q: "Who owns generated tracks?", a: "You do. Tracks forged in the Generate studio are original and royalty-free to use and publish." },
        { q: "How do artists get paid?", a: "Soundforge is in early community launch — publishing and listening are free while we grow the audience. Pro Artist tools are coming." },
        { q: "Can I upload my own MP3?", a: "Yes, on the Publish page, with a rights confirmation. Generated tracks can be published straight from the studio." },
      ]} />
    </main>
  );
}

const NotFound = () => (
  <main className="section page"><div className="empty">♫<h1>That track doesn't exist.</h1><Link className="btn" to="/">Back home</Link></div></main>
);

export default function App() {
  return (
    <BrowserRouter><Provider><Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/explore" element={<Explore />} />
        <Route path="/generate" element={<Generate />} />
        <Route path="/publish" element={<Publish />} />
        <Route path="/library" element={<Library />} />
        <Route path="/artists" element={<Artists />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout></Provider></BrowserRouter>
  );
}
