// Met à jour le catalogue des films et séries gratuits et légaux en France.
//
// Source : API TMDB (disponibilités fournies par JustWatch).
// Usage :  TMDB_TOKEN=<jeton de lecture TMDB> node scripts/update.mjs
//
// Écrit :
//   data/catalogue.json  -> lu par le site
//   data/history.json    -> date de première apparition de chaque titre (pour « Nouveau »)

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATA = process.env.DATA_DIR || join(ROOT, "data");
const TOKEN = process.env.TMDB_TOKEN;
const API = "https://api.themoviedb.org/3";
const REGION = "FR";
const LANG = "fr-FR";
const PAGES = { movie: 10, tv: 5 }; // 20 résultats par page
const today = new Date().toISOString().slice(0, 10);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(path, params = {}) {
  const url = new URL(API + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  for (let attempt = 1; attempt <= 4; attempt++) {
    const r = await fetch(url, {
      headers: { Authorization: `Bearer ${TOKEN}`, accept: "application/json" },
    });
    if (r.status === 429 || r.status >= 500) {
      await sleep(1000 * attempt);
      continue;
    }
    if (!r.ok) throw new Error(`TMDB a répondu ${r.status} pour ${url.pathname}`);
    return r.json();
  }
  throw new Error(`TMDB ne répond pas pour ${url.pathname}`);
}

async function pool(items, size, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) {
        const k = next++;
        out[k] = await fn(items[k]);
      }
    }),
  );
  return out;
}

function typeOf(kind, genreIds) {
  if (genreIds.includes(99)) return "doc";
  if (genreIds.includes(16)) return "anim";
  return kind === "movie" ? "film" : "serie";
}

async function fetchKind(kind) {
  const { genres } = await api(`/genre/${kind}/list`, { language: LANG });
  const genreName = Object.fromEntries(genres.map((g) => [g.id, g.name]));

  const found = [];
  for (let page = 1; page <= PAGES[kind]; page++) {
    const r = await api(`/discover/${kind}`, {
      language: LANG,
      watch_region: REGION,
      with_watch_monetization_types: "free|ads",
      sort_by: "popularity.desc",
      include_adult: "false",
      page,
    });
    found.push(...r.results);
    if (page >= r.total_pages) break;
  }

  const seen = new Set();
  const unique = found.filter((x) => x.poster_path && !seen.has(x.id) && seen.add(x.id));

  const items = await pool(unique, 8, async (x) => {
    const r = await api(`/${kind}/${x.id}/watch/providers`);
    const fr = r.results?.[REGION];
    if (!fr) return null;
    const providers = new Map();
    for (const p of fr.free || []) providers.set(p.provider_id, { name: p.provider_name, logo: p.logo_path, ads: false });
    for (const p of fr.ads || [])
      if (!providers.has(p.provider_id)) providers.set(p.provider_id, { name: p.provider_name, logo: p.logo_path, ads: true });
    if (!providers.size) return null;

    const date = x.release_date || x.first_air_date || "";
    const ids = x.genre_ids || [];
    return {
      id: (kind === "movie" ? "m" : "t") + x.id,
      type: typeOf(kind, ids),
      title: x.title || x.name,
      year: date ? Number(date.slice(0, 4)) : null,
      poster: x.poster_path,
      overview: (x.overview || "").slice(0, 260),
      rating: Math.round((x.vote_average || 0) * 10) / 10,
      votes: x.vote_count || 0,
      popularity: x.popularity || 0,
      genres: ids.map((g) => genreName[g]).filter(Boolean),
      providers: [...providers.values()],
      link: fr.link,
    };
  });
  return items.filter(Boolean);
}

async function main() {
  if (!TOKEN) throw new Error("variable TMDB_TOKEN manquante (jeton de lecture de l'API TMDB).");
  await mkdir(DATA, { recursive: true });

  let history = { firstRun: today, items: {} };
  try {
    history = JSON.parse(await readFile(join(DATA, "history.json"), "utf8"));
  } catch {
    console.log("Premier lancement : création de l'historique.");
  }

  const items = [...(await fetchKind("movie")), ...(await fetchKind("tv"))];
  items.sort((a, b) => b.popularity - a.popularity);

  if (items.length < 20) throw new Error(`seulement ${items.length} titres trouvés : on garde l'ancien catalogue.`);

  for (const it of items) {
    const h = (history.items[it.id] ??= { first: today });
    h.last = today;
    it.firstSeen = h.first;
  }
  const cutoff = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
  for (const [id, h] of Object.entries(history.items)) if (h.last < cutoff) delete history.items[id];

  const catalogue = { updated: new Date().toISOString(), firstRun: history.firstRun, region: REGION, items };
  await writeFile(join(DATA, "catalogue.json"), JSON.stringify(catalogue));
  await writeFile(join(DATA, "history.json"), JSON.stringify(history));
  console.log(`OK : ${items.length} titres gratuits et légaux.`);
}

main().catch((e) => {
  console.error("ERREUR :", e.message);
  process.exit(1);
});
