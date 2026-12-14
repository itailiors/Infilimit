// Builds the Infilimit studio site into dist/. No dependencies: `node build.mjs`.
// Content lives in src/data.json; the look lives in src/site.css.
// Optional: SITE_URL=https://example.github.io/infilimit node build.mjs  (adds absolute og:image links)
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const out = join(root, "dist");
const data = JSON.parse(readFileSync(join(root, "src/data.json"), "utf8"));
const S = data.studio;
const SITE = (process.env.SITE_URL || "").replace(/\/$/, "");
const all = data.projects.filter(p => p.show);
const games = all.filter(p => p.kind === "game");
const apps = all.filter(p => p.kind === "app");

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const dirOf = p => (p.kind === "game" ? "games" : "apps");
const ext = u => /^https?:/.test(u);
const linkAttrs = u => (ext(u) ? ' target="_blank" rel="noopener"' : "");

// ---------- drawings ----------
const gearPath = (r, teeth, depth) => {
  let d = "";
  const n = teeth * 4;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, rr = i % 4 < 2 ? r : r - depth;
    d += (i ? "L" : "M") + (rr * Math.cos(a)).toFixed(1) + " " + (rr * Math.sin(a)).toFixed(1);
  }
  return d + "Z";
};
const G = gearPath(28, 12, 6);
// Studio mark: two meshed brass gears that read as an infinity sign.
const mark = (size, label = true) =>
  `<svg viewBox="-60 -34 120 68" width="${size}" height="${Math.round(size * 68 / 120)}"${label ? ' role="img" aria-label="Infilimit"' : ' aria-hidden="true"'}>` +
  `<g transform="translate(-27 0)"><path class="spin" d="${G}" fill="url(#brassG)"/><circle r="11" fill="#3a0f12" stroke="#f1d68c" stroke-width="2"/></g>` +
  `<g transform="translate(27 0) rotate(15)"><path class="spin r" d="${G}" fill="url(#brassG)"/><circle r="11" fill="#3a0f12" stroke="#f1d68c" stroke-width="2"/></g></svg>`;
const markFile = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 -34 120 68"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe7a6"/><stop offset="1" stop-color="#8e6420"/></linearGradient></defs><g transform="translate(-27 0)"><path d="${G}" fill="url(#b)"/><circle r="11" fill="#3a0f12" stroke="#f1d68c" stroke-width="2"/></g><g transform="translate(27 0) rotate(15)"><path d="${G}" fill="url(#b)"/><circle r="11" fill="#3a0f12" stroke="#f1d68c" stroke-width="2"/></g></svg>`;

// Gauge: needle shows how far along a project is (0 = drawing board, 1 = live).
const gauge = (v, title) => {
  const a = -120 + 240 * v;
  let t = "";
  for (let i = 0; i <= 8; i++) {
    const r = ((-120 + 30 * i) * Math.PI) / 180;
    t += `<path d="M${(50 + 38 * Math.sin(r)).toFixed(1)} ${(50 - 38 * Math.cos(r)).toFixed(1)}L${(50 + 31 * Math.sin(r)).toFixed(1)} ${(50 - 31 * Math.cos(r)).toFixed(1)}"/>`;
  }
  return `<svg class="gauge" viewBox="0 0 100 100" role="img" aria-label="${esc(title)}"><circle cx="50" cy="50" r="48" fill="url(#brassG)"/><circle cx="50" cy="50" r="42" fill="url(#faceG)"/>` +
    `<path d="M22.6 70 A35 35 0 0 1 15 50" fill="none" stroke="#b0302a" stroke-width="5"/><path d="M85 50 A35 35 0 0 1 77.4 70" fill="none" stroke="#4a8a5a" stroke-width="5"/>` +
    `<g stroke="#2a1a10" stroke-width="2">${t}</g><g transform="translate(50 50) rotate(${a.toFixed(0)})"><path d="M-3 0L0-36L3 0Z" fill="#5b1d1f"/></g><circle cx="50" cy="50" r="5" fill="#c9a24a" stroke="#2a1a10"/></svg>`;
};
const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="brassG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe7a6"/><stop offset="1" stop-color="#8e6420"/></linearGradient>
<radialGradient id="faceG" cx=".4" cy=".35"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#e2d3ae"/></radialGradient>
<linearGradient id="copperG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e59a62"/><stop offset="1" stop-color="#7a3a1a"/></linearGradient></defs></svg>`;

const heroArt = () => {
  let t = "";
  for (let i = 0; i <= 8; i++) {
    const r = ((-120 + 30 * i) * Math.PI) / 180;
    t += `<path d="M${(230 + 112 * Math.sin(r)).toFixed(1)} ${(200 - 112 * Math.cos(r)).toFixed(1)}L${(230 + 96 * Math.sin(r)).toFixed(1)} ${(200 - 96 * Math.cos(r)).toFixed(1)}"/>`;
  }
  const big = gearPath(58, 14, 11), small = gearPath(34, 10, 8);
  return `<svg viewBox="0 0 520 400" role="img" aria-label="A brass boiler gauge with its needle in the green, reading Swarm It, live">
<ellipse cx="270" cy="384" rx="230" ry="14" fill="#1f0809"/>
<rect x="10" y="250" width="500" height="26" rx="13" fill="url(#copperG)"/>
<rect x="40" y="40" width="26" height="230" rx="13" fill="url(#copperG)"/>
<rect x="30" y="246" width="46" height="34" rx="4" fill="url(#brassG)"/>
<g transform="translate(400 96)"><path class="spin" d="${big}" fill="url(#brassG)"/><circle r="30" fill="#5b1d1f" stroke="#f1d68c" stroke-width="4"/><circle r="8" fill="url(#brassG)"/></g>
<g transform="translate(456 196)"><path class="spin r" d="${small}" fill="url(#brassG)"/><circle r="15" fill="#3a0f12" stroke="#f1d68c" stroke-width="3"/></g>
<circle cx="230" cy="200" r="150" fill="url(#brassG)"/><circle cx="230" cy="200" r="132" fill="#6b4a18"/><circle cx="230" cy="200" r="124" fill="url(#faceG)"/>
<g stroke="#2a1a10" stroke-width="3">${t}</g>
<path d="M150 260 A100 100 0 0 1 130 200" fill="none" stroke="#b0302a" stroke-width="10"/>
<path d="M310 260 A100 100 0 0 0 330 200" fill="none" stroke="#4a8a5a" stroke-width="10"/>
<text x="230" y="146" text-anchor="middle" font-family="Barlow,sans-serif" font-weight="600" font-size="14" fill="#5b1d1f">INFILIMIT WORKS · PRESSURE</text>
<text x="230" y="268" text-anchor="middle" font-family="'Bodoni Moda',Georgia,serif" font-weight="900" font-size="26" fill="#2a1a10">SWARM IT</text>
<text x="230" y="290" text-anchor="middle" font-family="Barlow,sans-serif" font-weight="600" font-size="15" fill="#5b1d1f">live on itch.io</text>
<g transform="translate(230 200) rotate(62)"><path d="M-6 0L0-108L6 0Z" fill="#5b1d1f"/></g>
<circle cx="230" cy="200" r="14" fill="url(#brassG)" stroke="#2a1a10" stroke-width="2"/>
<g fill="#e9e2d4" opacity=".5"><circle cx="70" cy="22" r="16"/><circle cx="92" cy="10" r="10"/><circle cx="50" cy="12" r="9"/></g>
</svg>`;
};

// ---------- page shell ----------
const page = ({ r, title, desc, body, current, ogImage, extraHead = "", script = "" }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${process.env.ARTIFACT ? '<meta name="claude:search" content="A steampunk studio website for a one-person game and app studio, with brass pressure gauges showing how far along each project is, oxblood leather panels and copper pipes. Each game and app has its own page and a press kit with a fact sheet, copyable descriptions and downloadable pictures.">' : ""}
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
${ogImage && SITE ? `<meta property="og:image" content="${esc(SITE + "/assets/img/" + ogImage)}">\n<meta name="twitter:card" content="summary_large_image">` : ""}
<link rel="icon" href="${r}assets/logo.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:opsz,wght@6..96,700;6..96,900&family=Spectral:ital,wght@0,400;0,600;1,400&family=Barlow:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${r}assets/site.css">
${extraHead}
</head>
<body>
${defs}
<header class="nav"><div class="wrap">
  <a class="logo" href="${r}index.html">${mark(48, false)}<span>Infilimit</span></a>
  <nav aria-label="Main">
    <a href="${r}index.html#games"${current === "games" ? ' aria-current="page"' : ""}>Games</a>
    <a href="${r}index.html#apps"${current === "apps" ? ' aria-current="page"' : ""}>Apps</a>
    <a href="${r}press/index.html"${current === "press" ? ' aria-current="page"' : ""}>Press</a>
    <a href="${r}index.html#studio">Studio</a>
  </nav>
</div></header>
<main>
${body}
</main>
<footer><div class="wrap">
  <span>Infilimit · games and apps, built solo</span>
  <span><a href="mailto:${esc(S.email)}">${esc(S.email)}</a></span>
</div></footer>
${script}
</body>
</html>
`;

const img = (r, file, alt, cls = "") => `<img src="${r}assets/img/${esc(file)}" alt="${esc(alt)}" loading="lazy"${cls ? ` class="${cls}"` : ""}>`;
const isSketch = f => /\.svg$/.test(f || "");

const card = (r, p) => {
  const url = `${r}${dirOf(p)}/${p.id}/index.html`;
  const alt = p.media[0]?.alt || p.name;
  return `<article class="plate"><span class="rivets"></span>
  <a class="cover" href="${url}" aria-label="${esc(p.name)}: details and press kit"></a>
  ${p.cover ? `<div class="pic${isSketch(p.cover) ? " light" : ""}">${img(r, p.cover, alt)}</div>` : ""}
  <div class="top">${gauge(p.pressure, p.status)}<div><h3>${esc(p.name)}</h3><div class="label">${esc(p.status)}</div></div></div>
  <p>${esc(p.short)}</p>
  <div class="row"><a class="btn" href="${esc(p.cta.url)}"${linkAttrs(p.cta.url)}>${esc(p.cta.label)}</a><a class="btn alt more" href="${url}">Press kit</a></div>
</article>`;
};

// ---------- home ----------
const home = () => {
  const r = "";
  const socials = S.socials.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener"><span>${esc(s.label)}</span><span>Visit</span></a>`).join("");
  return page({
    r, title: "Infilimit · games and apps, built solo", current: "home",
    desc: S.about, ogImage: "infilimit-games-banner.jpg",
    body: `
<div class="hero"><div class="wrap">
  <div>
    <h1>${esc(S.line)}</h1>
    <p class="lede">${esc(S.about)}</p>
    <div class="row"><a class="btn" href="${esc(games[0].cta.url)}" target="_blank" rel="noopener">Play Swarm It free</a><a class="btn alt" href="press/index.html">Press kits</a></div>
  </div>
  ${heroArt()}
</div></div>
<section id="games"><div class="wrap">
  <h2>Games on the boiler</h2>
  <p class="small" style="margin-top:-12px">Each gauge shows how far along a game is: red is the drawing board, green is ready to play.</p>
  <div class="grid">${games.map(p => card(r, p)).join("")}</div>
</div></section>
<div class="pipe" aria-hidden="true"></div>
<section id="apps" class="alt"><div class="wrap">
  <h2>Apps from the workshop</h2>
  <div class="grid">${apps.map(p => card(r, p)).join("")}</div>
</div></section>
<div class="pipe" aria-hidden="true"></div>
<section id="studio"><div class="wrap studio">
  <div>
    <h2>The studio</h2>
    <p>${esc(S.about)}</p>
    <p>Writing about a game or an app? Every project has a press kit with a fact sheet, descriptions you can copy, and pictures you can download.</p>
    <div class="row"><a class="btn" href="press/index.html">Open the press room</a><a class="btn alt" href="mailto:${esc(S.email)}">Write to us</a></div>
    <p class="small" style="margin-top:12px">${esc(S.email)}</p>
  </div>
  <div class="socials" aria-label="Where to follow">${socials}</div>
</div></section>`
  });
};

// ---------- product page ----------
const product = p => {
  const r = "../../";
  const media = p.media.map(m => `<figure>${img(r, m.file, m.alt)}<figcaption>${esc(m.alt)}<br><a href="${r}assets/img/${esc(m.file)}" download>Download</a></figcaption></figure>`).join("");
  const links = p.links.map(l => `<li><a href="${esc(l.url)}"${linkAttrs(l.url)}>${esc(l.label)}</a></li>`).join("");
  const facts = [
    ["Name", p.name], ["Developer", "Infilimit"], ["Status", p.status], ["Platforms", p.platforms],
    ["Price", p.price], ["Genre", p.genre], ["Released", p.released], ["Press contact", S.email]
  ].map(([k, v]) => `<li><b>${esc(k)}</b><span>${k === "Press contact" ? `<a href="mailto:${esc(v)}">${esc(v)}</a>` : esc(v)}</span></li>`).join("");
  const zip = existsSync(join(out, "press", `${p.id}.zip`)) ? `<a class="btn" href="${r}press/${p.id}.zip" download>Download the whole kit (zip)</a>` : "";
  const cover = p.media[0];
  return page({
    r, title: `${p.name} · Infilimit`, current: p.kind === "game" ? "games" : "apps",
    desc: p.short, ogImage: isSketch(p.cover) ? "" : p.cover,
    body: `
<div class="phero"><div class="wrap">
  <div>
    <a class="crumb" href="${r}index.html#${dirOf(p)}">Back to all ${dirOf(p)}</a>
    <h1>${esc(p.name)}</h1>
    <p class="lede" style="margin:12px 0 4px">${esc(p.tagline)}</p>
    <div class="statusline">${gauge(p.pressure, p.status)}<span class="label">${esc(p.status)}</span></div>
    <p>${esc(p.short)}</p>
    <div class="row"><a class="btn" href="${esc(p.cta.url)}"${linkAttrs(p.cta.url)}>${esc(p.cta.label)}</a><a class="btn alt" href="#press-kit">Press kit</a></div>
    ${p.cta.url.startsWith("mailto:") ? `<p class="small" style="margin-top:10px">${esc(S.email)}</p>` : ""}
  </div>
  ${cover ? `<div class="frame${isSketch(cover.file) ? " light" : ""}">${img(r, cover.file, cover.alt)}</div>` : ""}
</div></div>
${p.steps.length ? `<section><div class="wrap"><h2>How it works</h2><ol class="steps">${p.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol></div></section>` : ""}
${p.features.length ? `<section class="alt"><div class="wrap"><h2>What's in it</h2><ul class="feats">${p.features.map(f => `<li>${esc(f)}</li>`).join("")}</ul>${p.note ? `<p class="note">${esc(p.note)}</p>` : ""}</div></section>` : ""}
<div class="pipe" aria-hidden="true"></div>
<section id="press-kit"><div class="wrap"><div class="kit">
  <h2>${esc(p.name)} press kit</h2>
  <div class="cols">
    <div>
      <h3 style="margin-top:0">Fact sheet</h3>
      <ul class="facts">${facts}</ul>
      ${links ? `<h3>Links</h3><ul>${links}</ul>` : ""}
      <div class="row" style="margin-top:18px">${zip}</div>
    </div>
    <div>
      <h3 style="margin-top:0">Short description</h3>
      <div class="copybox" id="short-${p.id}">${esc(p.short)}</div>
      <button class="btn alt" type="button" data-copy="short-${p.id}">Copy short description</button>
      <h3>Long description</h3>
      <div class="copybox" id="long-${p.id}">${p.long.map(x => `<p>${esc(x)}</p>`).join("")}</div>
      <button class="btn alt" type="button" data-copy="long-${p.id}">Copy long description</button>
      ${p.features.length ? `<h3>Key features</h3><ul>${p.features.map(f => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}
      ${p.note ? `<p><i>${esc(p.note)}</i></p>` : ""}
    </div>
  </div>
  ${media ? `<h3>Pictures</h3><div class="gallery">${media}</div>` : ""}
  <h3>Studio</h3>
  <p>${esc(S.about)} <a href="${r}press/index.html">Studio fact sheet and logos</a>.</p>
</div></div></section>`,
    script: copyScript
  });
};

const copyScript = `<script>
{
for (const b of document.querySelectorAll("[data-copy]")) {
  b.addEventListener("click", async () => {
    const el = document.getElementById(b.dataset.copy);
    const old = b.textContent;
    try { await navigator.clipboard.writeText(el.innerText.trim()); b.textContent = "Copied"; }
    catch (e) { const s = getSelection(), rg = document.createRange(); rg.selectNodeContents(el); s.removeAllRanges(); s.addRange(rg); b.textContent = "Selected, press Ctrl+C"; }
    setTimeout(() => { b.textContent = old; }, 2000);
  });
}
}
</script>`;

// ---------- press hub ----------
const press = () => {
  const r = "../";
  const list = all.map(p => `<a href="${r}${dirOf(p)}/${p.id}/index.html#press-kit"><span>${esc(p.name)}</span><span>${esc(p.status)}</span></a>`).join("");
  return page({
    r, title: "Press room · Infilimit", current: "press", desc: "Press kits, fact sheets and logos for Infilimit's games and apps.",
    body: `
<div class="phero"><div class="wrap">
  <div>
    <h1>Press room</h1>
    <p class="lede">Fact sheets, descriptions you can copy and pictures you can download, for every Infilimit game and app. Everything here is free to use in coverage.</p>
    <div class="row"><a class="btn" href="mailto:${esc(S.email)}">Write to the studio</a></div>
    <p class="small" style="margin-top:10px">${esc(S.email)}</p>
  </div>
  <div class="frame">${img(r, "infilimit-games-banner.jpg", "Infilimit Games banner: Dave launched from a circus cannon")}</div>
</div></div>
<section><div class="wrap"><div class="kit">
  <h2>Studio fact sheet</h2>
  <div class="cols">
    <ul class="facts">
      <li><b>Studio</b><span>Infilimit</span></li>
      <li><b>Team</b><span>One developer</span></li>
      <li><b>Makes</b><span>Party games, comedy games, music and study apps</span></li>
      <li><b>Games</b><span>${games.map(g => esc(g.name)).join(", ")}</span></li>
      <li><b>Apps</b><span>${apps.map(g => esc(g.name)).join(", ")}</span></li>
      <li><b>Press contact</b><span><a href="mailto:${esc(S.email)}">${esc(S.email)}</a></span></li>
    </ul>
    <div>
      <h3 style="margin-top:0">About</h3>
      <div class="copybox" id="about">${esc(S.about)}</div>
      <button class="btn alt" type="button" data-copy="about">Copy</button>
    </div>
  </div>
  <h3>Press kits</h3>
  <div class="kitlist">${list}</div>
  <h3>Logos and art</h3>
  <div class="gallery">
    <figure><img src="${r}assets/logo.svg" alt="Infilimit mark: two brass gears that form an infinity sign" style="padding:24px"><figcaption>Studio mark (SVG)<br><a href="${r}assets/logo.svg" download>Download</a></figcaption></figure>
    <figure>${img(r, "infilimit-apps-icon.jpg", "Infilimit Applications icon")}<figcaption>Infilimit Applications icon<br><a href="${r}assets/img/infilimit-apps-icon.jpg" download>Download</a></figcaption></figure>
    <figure>${img(r, "dave.jpg", "Dave, the Infilimit Games mascot")}<figcaption>Dave, the games mascot<br><a href="${r}assets/img/dave.jpg" download>Download</a></figcaption></figure>
    <figure>${img(r, "infilimit-apps-banner.jpg", "Infilimit Applications banner")}<figcaption>Infilimit Applications banner<br><a href="${r}assets/img/infilimit-apps-banner.jpg" download>Download</a></figcaption></figure>
  </div>
</div></div></section>`,
    script: copyScript
  });
};

// 404 is served at any depth, so it uses the site's base path (BASE_PATH, e.g. /infilimit/).
const BASE = (process.env.BASE_PATH || "/").replace(/\/?$/, "/");
const notFound = () => page({
  r: BASE, title: "Lost in the pipes · Infilimit", current: "", desc: "This page isn't here.",
  body: `<div class="hero"><div class="wrap"><div><h1>Lost in the pipes</h1><p class="lede">This page isn't here. The steam went somewhere else.</p><a class="btn" href="${BASE}index.html">Back to the boiler room</a></div>${heroArt()}</div></div>`
});

// ---------- write ----------
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "assets"), { recursive: true });
mkdirSync(join(out, "press"), { recursive: true });
cpSync(join(root, "src/img"), join(out, "assets/img"), { recursive: true });
cpSync(join(root, "src/site.css"), join(out, "assets/site.css"));
writeFileSync(join(out, "assets/logo.svg"), markFile);
writeFileSync(join(out, ".nojekyll"), "");

// Zip each press kit (pictures + fact sheet as text) when the zip tool is around (it is on GitHub Actions).
for (const p of all) {
  const tmp = join(out, "press", `_${p.id}`);
  mkdirSync(tmp, { recursive: true });
  const txt = [`${p.name} — press fact sheet`, "", `Developer: Infilimit`, `Status: ${p.status}`, `Platforms: ${p.platforms}`, `Price: ${p.price}`,
    `Genre: ${p.genre}`, `Released: ${p.released}`, `Press contact: ${S.email}`, "", "Short description", p.short, "", "Long description", ...p.long, "",
    "Key features", ...p.features.map(f => `- ${f}`), "", "Links", ...p.links.map(l => `${l.label}: ${l.url}`), p.note ? `\n${p.note}` : ""].join("\n");
  writeFileSync(join(tmp, "fact-sheet.txt"), txt);
  for (const m of p.media) cpSync(join(root, "src/img", m.file), join(tmp, m.file));
  cpSync(join(out, "assets/logo.svg"), join(tmp, "infilimit-logo.svg"));
  try { execFileSync("zip", ["-qr", join("..", `${p.id}.zip`), "."], { cwd: tmp }); } catch { /* no zip tool: page omits the button */ }
  rmSync(tmp, { recursive: true, force: true });
}

writeFileSync(join(out, "index.html"), home());
writeFileSync(join(out, "press/index.html"), press());
writeFileSync(join(out, "404.html"), notFound());
for (const p of all) {
  const dir = join(out, dirOf(p), p.id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), product(p));
}
console.log(`Built ${all.length} project pages, press room and home into dist/`);
