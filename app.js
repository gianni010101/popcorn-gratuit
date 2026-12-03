// Popcorn Gratuit : affiche le catalogue généré par scripts/update.mjs (data/catalogue.json).

const IMG = "https://image.tmdb.org/t/p/w342";
const COLORS = ["var(--sky)", "var(--cherry)", "var(--mint)", "var(--lilac)", "var(--peach)", "var(--corn)"];
const EMO = { film: "🎬", serie: "📺", doc: "🌍", anim: "🧸" };
const LABEL = { film: "Film", serie: "Série", doc: "Documentaire", anim: "Animation" };
const PAGE = 24;

// Présentation des plateformes connues (reconnues par un mot-clé dans leur nom TMDB).
const PLATFORM_INFO = [
  { k: "arte", e: "🎨", c: "var(--peach)", d: "Films d'auteur, documentaires et séries européennes.", url: "https://www.arte.tv/fr/" },
  { k: "france", e: "📺", c: "var(--sky)", d: "Séries, films, docs et jeunesse du service public.", url: "https://www.france.tv/" },
  { k: "tf1", e: "⭐", c: "var(--cherry)", d: "Séries, téléfilms et films du groupe TF1.", url: "https://www.tf1.fr/" },
  { k: "m6", e: "🎬", c: "var(--lilac)", d: "Films, séries et émissions du groupe M6.", url: "https://www.m6.fr/" },
  { k: "6play", e: "🎬", c: "var(--lilac)", d: "Films, séries et émissions du groupe M6.", url: "https://www.m6.fr/" },
  { k: "pluto", e: "🪐", c: "var(--corn)", d: "Des centaines de chaînes thématiques en continu.", url: "https://pluto.tv/" },
  { k: "plex", e: "🎞️", c: "var(--mint)", d: "Un grand catalogue de films gratuits.", url: "https://watch.plex.tv/" },
  { k: "rakuten", e: "🍿", c: "var(--peach)", d: "Une sélection de films gratuits.", url: "https://www.rakuten.tv/fr" },
  { k: "samsung", e: "📡", c: "var(--sky)", d: "Chaînes et films gratuits sur TV, mobile et web.", url: "https://www.samsungtvplus.com/" },
  { k: "youtube", e: "▶️", c: "var(--cherry)", d: "Films complets publiés par les ayants droit.", url: "https://www.youtube.com/" },
];

const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const safeUrl = (u) => (/^https:\/\//.test(u || "") ? u : "#");

let ALL = [];
let type = "tout";
let limit = PAGE;

function card(x, i) {
  const p = x.providers[0];
  const more = x.providers.length > 1 ? ` +${x.providers.length - 1}` : "";
  const kind = x.type === "film" ? x.genres[0] || LABEL.film : LABEL[x.type];
  const link = esc(safeUrl(x.link));
  const img = x.poster
    ? `<img src="${IMG}${esc(x.poster)}" alt="Affiche de ${esc(x.title)}" loading="lazy" onerror="this.remove()">`
    : "";
  return `<article class="clay card" data-type="${x.type}">
    <a class="clay poster press" style="--c:${COLORS[i % COLORS.length]}" href="${link}" target="_blank" rel="noopener" title="${esc(x.overview)}">
      <span class="blob" style="width:120px;height:120px;top:-30px;right:-30px"></span>
      <span class="emo">${EMO[x.type]}</span>${img}
      <span class="clay tag">${esc(p.name)}${more}</span>
      ${x.rating && x.votes >= 20 ? `<span class="clay rate">★ ${x.rating.toFixed(1)}</span>` : ""}
    </a>
    <h3>${esc(x.title)}</h3>
    <p class="meta">${esc(kind)}${x.year ? " · " + x.year : ""} · ${p.ads ? "avec pub" : "sans pub"}</p>
    <a class="clay watch press" href="${link}" target="_blank" rel="noopener">Où le regarder ?</a>
  </article>`;
}

function renderNew() {
  const week = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
  const fresh = ALL.filter((x) => x.firstSeen > ALL.firstRun && x.firstSeen >= week);
  const list = fresh.length >= 4 ? fresh : ALL;
  $("#new-title").innerHTML =
    fresh.length >= 4
      ? "Nouveau cette semaine<small>Arrivé ces 7 derniers jours sur les plateformes gratuites</small>"
      : "Populaires en ce moment<small>Les titres gratuits les plus regardés</small>";
  $("#new").innerHTML = list.slice(0, 8).map(card).join("");
}

function renderTop() {
  const top = ALL.filter((x) => x.votes >= 200)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 8);
  $("#top").innerHTML = top.map((x, i) => card(x, i + 2)).join("");
}

function renderAll() {
  const q = $("#q").value.trim().toLowerCase();
  const list = ALL.filter(
    (x) =>
      (type === "tout" || x.type === type) &&
      (!q || [x.title, ...x.genres, ...x.providers.map((p) => p.name)].join(" ").toLowerCase().includes(q)),
  );
  $("#all").innerHTML = list.slice(0, limit).map(card).join("");
  $("#empty").style.display = list.length ? "none" : "block";
  $("#more").style.display = list.length > limit ? "" : "none";
  $("#count").textContent = `${list.length} titre${list.length > 1 ? "s" : ""}`;
}

function renderPlatforms() {
  const map = new Map();
  for (const x of ALL)
    for (const p of x.providers) {
      const m = map.get(p.name) || { name: p.name, n: 0, free: 0 };
      m.n++;
      if (!p.ads) m.free++;
      map.set(p.name, m);
    }
  const plats = [...map.values()].filter((p) => p.n >= 3).sort((a, b) => b.n - a.n);
  $("#nbplat").textContent = plats.length;
  $("#plats").innerHTML = plats
    .map((p) => {
      const info = PLATFORM_INFO.find((i) => p.name.toLowerCase().includes(i.k)) || {
        e: "🎟️", c: "var(--mint)", d: "Plateforme gratuite et légale.", url: null,
      };
      const pub = p.free === p.n ? "Sans pub" : p.free === 0 ? "Avec pub" : "Pub selon les titres";
      const tag = info.url ? "a" : "div";
      return `<${tag} class="clay plat${info.url ? " press" : ""}" ${info.url ? `href="${info.url}" target="_blank" rel="noopener"` : ""}>
        <span class="clay ico" style="--c:${info.c}">${info.e}</span>
        <span><h3>${esc(p.name)}</h3><p>${info.d}</p>
          <span class="badges"><span class="badge">${p.n} titres</span><span class="badge">${pub}</span></span></span>
      </${tag}>`;
    })
    .join("");
}

function countUp(el, total) {
  let k = 0;
  const step = Math.max(1, Math.round(total / 30));
  const t = setInterval(() => {
    k = Math.min(total, k + step);
    el.textContent = k;
    if (k >= total) clearInterval(t);
  }, 30);
}

async function init() {
  $("#chips").addEventListener("click", (e) => {
    const b = e.target.closest(".chip");
    if (!b) return;
    document.querySelectorAll(".chip").forEach((x) => x.classList.toggle("on", x === b));
    type = b.dataset.t;
    limit = PAGE;
    renderAll();
  });
  $("#q").addEventListener("input", () => {
    limit = PAGE;
    renderAll();
    if ($("#q").value) $("#catalogue").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $("#more").addEventListener("click", () => {
    limit += PAGE;
    renderAll();
  });

  try {
    const r = await fetch("data/catalogue.json", { cache: "no-cache" });
    if (!r.ok) throw new Error(r.status);
    const data = await r.json();
    ALL = data.items;
    ALL.firstRun = data.firstRun;
    $("#updated").textContent =
      "Mis à jour le " + new Date(data.updated).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
    countUp($("#nb"), ALL.length);
    renderNew();
    renderTop();
    renderAll();
    renderPlatforms();
  } catch {
    document.body.classList.add("nodata");
    $("#updated").textContent = "Catalogue en préparation";
  }
}

init();
