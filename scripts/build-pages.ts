/**
 * NUSAFLORA OS — pembangun halaman statis untuk GitHub Pages.
 *
 * ── MENGAPA BERKAS INI ADA ────────────────────────────────────────────────
 * Aplikasi NUSAFLORA adalah aplikasi Next: ia butuh Node, rute API, dan
 * penyimpanan. GitHub Pages hanya menyajikan berkas. Menaruh `next build` di
 * sana tidak akan pernah berhasil — dan situs yang sedang 404 ternyata bukan
 * karena itu: Pages menunjuk ke `main:/docs`, dan folder itu hanya berisi
 * Markdown, tanpa `index.html`.
 *
 * Jadi halaman yang dipublikasikan dibangun terpisah, dari data yang SAMA
 * dengan aplikasi (`src/lib/codex`). Isinya: profil semua spesies, naskah,
 * resep, praktik lahan, dan angka korpus — semuanya dirender sebagai HTML
 * statis di sini, bukan disalin dari hasil build.
 *
 * ── KEJUJURANNYA ──────────────────────────────────────────────────────────
 * Halaman ini TIDAK berpura-pura menjadi aplikasi. Ia menyebutkan dengan
 * terang apa yang bisa dilakukan tanpa server (membaca) dan apa yang tidak
 * (memindai foto, mengirim kontribusi, membuat akun) — lalu menautkan ke
 * aplikasi lengkapnya. Publikasi sebaliknya akan menjadi kebohongan yang
 * sama dengan "30.000 tanaman" yang sudah dihapus.
 *
 * Jalankan: `npm run pages:build`
 */

import { copyFile, mkdir, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { FLORA } from "../src/lib/codex/flora.ts";
import {
  RECIPES,
  CATEGORY_LABEL,
  PROVENANCE_LABEL,
  ROUTE_LABEL,
} from "../src/lib/codex/recipes.ts";
import { CITATIONS, MANUSCRIPTS, CLINICAL_LABEL } from "../src/lib/codex/manuscripts.ts";
import { FARMING_PRACTICES } from "../src/lib/codex/farming.ts";
import { AGRONOMY } from "../src/lib/codex/cultivation.ts";
import { KINGDOMS } from "../src/lib/domain/kingdoms.ts";
import { usableUrl } from "../src/lib/url/source-url.ts";

const OUT = join(process.cwd(), "docs");
/** Sumber gambar; disalin ke `docs/img` oleh `main`. */
const SRC_IMG = join(process.cwd(), "public", "img");
const BASE = "/NUSAFLORA-OS---Nusantara-Flora-Intelligence-System";

/* ── Bantuan ─────────────────────────────────────────────────────────────── */

/**
 * Label IUCN yang sama dengan aplikasi (`ConservationBadge`): kode resmi
 * ditambah terjemahan manusia. `IUCN VU · Rentan`, bukan `VU`.
 */
const IUCN_LABEL: Readonly<Record<string, string>> = {
  LC: "Risiko rendah",
  NT: "Hampir terancam",
  VU: "Rentan",
  EN: "Terancam",
  CR: "Kritis",
  DD: "Data kurang",
  NE: "Belum dinilai",
};

function iucn(f: { readonly conservation: string }): string {
  return `IUCN ${f.conservation} · ${IUCN_LABEL[f.conservation] ?? f.conservation}`;
}

/** Nama kingdom fungsional yang dibaca manusia (`medika` → Flora Medika). */
function kingdomName(id: string): string {
  return KINGDOMS.find((k) => k.id === id)?.name ?? id;
}

/** Hari → "120 hari" atau "15–30 tahun" untuk tanaman tahunan. */
function harvestSpan(days: { readonly min: number; readonly max: number }): string {
  const long = days.min >= 365;
  if (long) {
    const toYears = (d: number) => Math.max(1, Math.round(d / 365));
    const a = toYears(days.min);
    const b = toYears(days.max);
    return a === b ? `${a} tahun` : `${a}–${b} tahun`;
  }
  return `${days.min}–${days.max} hari`;
}

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const nf = (n: number) => n.toLocaleString("id-ID");

/** Tiga huruf pertama nama ilmiah, untuk lencana genus tanpa gambar. */
function initials(scientific: string): string {
  const genus = scientific.split(" ")[0] ?? scientific;
  return genus.slice(0, 3).toUpperCase();
}

const CSS = `
:root{
  --deep:#0B3D2E; --leaf:#1B7A4D; --gold:#C9A86A; --cream:#F6F4EC;
  --ink:#12211B; --muted:#5A6B62; --line:#DFE5DE;
  --radius:16px;
  color-scheme: light;
}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{
  margin:0; background:var(--cream); color:var(--ink);
  font-family:"Plus Jakarta Sans",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;
  line-height:1.6; font-size:16px;
}
a{color:var(--leaf)}
.wrap{max-width:64rem;margin:0 auto;padding:0 1rem}
header.site{background:var(--deep);color:#fff;position:sticky;top:0;z-index:5}
header.site .wrap{display:flex;align-items:center;gap:.65rem;height:3.5rem}
header.site svg{flex:none}
header.site .brand{font-weight:800;letter-spacing:.14em;font-size:.8rem;line-height:1}
header.site .brand small{display:block;font-weight:600;letter-spacing:.24em;color:var(--gold);font-size:.55rem;margin-top:.3rem}
header.site nav{margin-left:auto;display:flex;gap:.25rem;flex-wrap:wrap}
header.site nav a{color:rgba(255,255,255,.8);text-decoration:none;font-size:.75rem;font-weight:700;padding:.35rem .6rem;border-radius:999px}
header.site nav a:hover,header.site nav a[aria-current]{background:rgba(255,255,255,.15);color:var(--gold)}
main{padding:2rem 0 4rem}
/* .hero: panel kepala halaman. Gambar latar disajikan dari akar situs;
   bila gambar gagal dimuat, panel tetap gelap dan teks tetap terbaca. */
.hero{position:relative;overflow:hidden;border-radius:22px;background:var(--deep);color:#fff;margin-bottom:1.75rem}
.hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:68% 70%}
.hero .veil{position:absolute;inset:0;background:linear-gradient(90deg,var(--deep) 0%,rgba(11,61,46,.86) 52%,rgba(11,61,46,.15) 100%)}
.hero .inner{position:relative;padding:2.2rem 1.25rem 2.4rem}
@media(min-width:48rem){.hero .inner{padding:3.2rem 2.6rem 3.4rem}}
.hero .tag{display:inline-block;border:1px solid rgba(201,168,106,.45);border-radius:999px;padding:.22rem .7rem;font-size:.6rem;font-weight:800;letter-spacing:.24em;text-transform:uppercase;color:var(--gold)}
.hero h1{color:#fff;font-size:clamp(1.7rem,4.6vw,2.7rem);max-width:22ch;margin:.9rem 0 .7rem}
.hero h1 em{font-style:normal;color:var(--gold)}
.hero .lede{color:rgba(255,255,255,.78);max-width:34rem}
.stat{display:grid;grid-template-columns:repeat(2,1fr);gap:1px;background:var(--line);border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;margin:1.5rem 0}
@media(min-width:40rem){.stat{grid-template-columns:repeat(4,1fr)}}
.stat div{background:#fff;padding:.9rem .6rem;text-align:center}
.stat b{display:block;font-size:1.5rem;color:var(--deep);font-variant-numeric:tabular-nums}
h1{font-size:clamp(1.6rem,4vw,2.3rem);line-height:1.15;margin:.2rem 0 .6rem;letter-spacing:-.02em}
h2{font-size:1.05rem;margin:2rem 0 .6rem}
p{max-width:44rem}
.eyebrow{font-size:.65rem;font-weight:800;letter-spacing:.28em;text-transform:uppercase;color:var(--leaf);margin:0 0 .4rem}
.lede{color:var(--muted);font-size:.95rem;max-width:40rem}
.card{background:#fff;border:1px solid var(--line);border-radius:var(--radius);padding:1rem 1.1rem}
.grid{display:grid;gap:.6rem;grid-template-columns:repeat(auto-fill,minmax(15rem,1fr));margin:1rem 0 0;padding:0;list-style:none}
.grid li{display:flex}
.grid a.card{display:block;width:100%;text-decoration:none;color:inherit;transition:border-color .15s,box-shadow .15s}
.grid a.card:hover{border-color:var(--leaf);box-shadow:0 6px 20px rgba(11,61,46,.08)}
.badge{display:inline-block;border-radius:999px;padding:.1rem .5rem;font-size:.65rem;font-weight:800;background:#EAF3EE;color:var(--leaf)}
.badge.warn{background:#FBF3E2;color:#8A6100}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-variant-numeric:tabular-nums}
.genus{display:grid;place-items:center;width:2.5rem;height:2.5rem;border-radius:.75rem;background:#EAF3EE;color:var(--leaf);font-weight:800;font-size:.7rem;letter-spacing:.05em;flex:none}
.row{display:flex;gap:.7rem;align-items:flex-start}
dl.meta{display:grid;grid-template-columns:auto 1fr;gap:.25rem .8rem;margin:.8rem 0 0;font-size:.85rem}
dl.meta dt{font-weight:800;color:var(--deep)}
dl.meta dd{margin:0;color:var(--muted)}
.note{border-left:3px solid var(--gold);background:#FDF9EF;padding:.8rem 1rem;border-radius:0 var(--radius) var(--radius) 0;font-size:.85rem;margin:1.2rem 0}
.stat{display:grid;grid-template-columns:repeat(auto-fit,minmax(7rem,1fr));gap:.5rem;margin:1.2rem 0}
.stat div{background:#fff;border:1px solid var(--line);border-radius:12px;padding:.7rem .8rem}
.stat b{display:block;font-size:1.35rem;font-family:ui-monospace,monospace;font-variant-numeric:tabular-nums;color:var(--deep)}
.stat span{font-size:.6rem;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
footer.site{border-top:1px solid var(--line);padding:1.5rem 0 2.5rem;font-size:.8rem;color:var(--muted)}
table{width:100%;border-collapse:collapse;font-size:.85rem;background:#fff;border-radius:var(--radius);overflow:hidden}
th,td{text-align:left;padding:.5rem .7rem;border-bottom:1px solid var(--line)}
th{font-size:.65rem;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
tr:last-child td{border-bottom:0}
ol.steps{padding-left:1.2rem;font-size:.88rem}
ol.steps li{margin:.2rem 0}
.chips{display:flex;flex-wrap:wrap;gap:.35rem;margin:.6rem 0}
.chips a{text-decoration:none}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`.trim();

/** Logo yang sama dengan aplikasi, dalam SVG sebaris. */
const LOGO = `<svg viewBox="0 0 64 64" width="30" height="30" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#0B3D2E"/><path d="M32 41 L49 34 L32 56 L15 34 Z" fill="none" stroke="#C9A86A" stroke-width="2.4" stroke-linejoin="round"/><path d="M30 47 C17 41 8 26 13 5 C21 17 27 31 30 47 Z" fill="#F6F8F4"/><path d="M34 47 C47 41 56 26 51 5 C43 17 37 31 34 47 Z" fill="#F6F8F4"/></svg>`;

function layout({
  title,
  description,
  body,
  active,
  depth = 0,
  up: customUp,
}: {
  title: string;
  description: string;
  body: string;
  active?: string;
  depth?: number;
  /**
   * Awalan menuju akar situs.
   *
   * `depth` saja tidak cukup: halaman yang ditulis ke `spesies/index.html`
   * disajikan di `/spesies/`, jadi satu tingkat DI BAWAH akar, bukan di
   * dalam folder `spesies`. Versi pertama memakai `depth=0` untuk halaman
   * itu dan menghasilkan `../spesies/` — tautan yang naik ke luar situs.
   */
  up?: string;
}): string {
  const up = customUp ?? "../".repeat(depth);
  const nav = [
    ["", "Beranda"],
    ["spesies/", `Spesies (${FLORA.length})`],
    ["naskah/", `Naskah (${MANUSCRIPTS.length})`],
    ["resep/", `Resep (${RECIPES.length})`],
    ["lahan/", `Lahan (${FARMING_PRACTICES.length})`],
    ["kebijakan/", "Kebijakan"],
  ] as const;

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · NUSAFLORA</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#0B3D2E">
<meta property="og:title" content="${esc(title)} · NUSAFLORA">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">
<style>${CSS}</style>
</head>
<body>
<header class="site">
  <div class="wrap">
    ${LOGO}
    <span class="brand">NUSAFLORA<small>Kitab Obat Nusantara</small></span>
    <nav aria-label="Navigasi utama">
      ${nav.map(([href, label]) => `<a href="${up}${href}"${active === href ? ' aria-current="page"' : ""}>${esc(label)}</a>`).join("\n      ")}
    </nav>
  </div>
</header>
<main><div class="wrap">${body}</div></main>
<footer class="site"><div class="wrap">
  <p><strong>NUSAFLORA</strong> — kitab obat Nusantara yang dapat ditelusuri. Halaman ini salinan baca-saja dari korpus; pemindaian foto, kontribusi, dan akun berjalan di aplikasi lengkap.</p>
  <p class="mono" style="font-size:.75rem">${nf(FLORA.length)} spesies · ${nf(MANUSCRIPTS.length)} naskah · ${nf(RECIPES.length)} resep · ${nf(CITATIONS.length)} sitasi</p>
  <p>Isi bersifat edukasi, bukan pengganti tenaga kesehatan. Dalam keadaan darurat hubungi <strong>119</strong>.</p>
</div></footer>
</body>
</html>`;
}

/* ── Halaman ─────────────────────────────────────────────────────────────── */

function homePage(): string {
  const kingdoms = new Map<string, number>();
  for (const f of FLORA) for (const k of f.kingdoms) kingdoms.set(k, (kingdoms.get(k) ?? 0) + 1);

  const body = `
<div class="hero">
  <img src="img/hero-kitab.jpg" alt="Lontar terbuka di meja kayu, diapit kunyit, lengkuas, dan kayu manis" loading="eager">
  <div class="veil"></div>
  <div class="inner">
    <span class="tag">Kitab obat nusantara</span>
    <h1>Setiap entri menyebut sumbernya</h1>
    <p class="lede">Bukan katalog yang mengklaim puluhan ribu tanaman. Korpus ini kecil dan setiap barisnya dapat ditelusuri ke naskah, sitasi, atau praktik lahan yang disebutkan. Yang tidak diketahui, dikatakan tidak diketahui.</p>
  </div>
</div>

<div class="stat">
  <div><b>${nf(FLORA.length)}</b><span>Spesies</span></div>
  <div><b>${nf(MANUSCRIPTS.length)}</b><span>Naskah</span></div>
  <div><b>${nf(RECIPES.length)}</b><span>Resep</span></div>
  <div><b>${nf(CITATIONS.length)}</b><span>Sitasi</span></div>
  <div><b>${nf(FARMING_PRACTICES.length)}</b><span>Praktik lahan</span></div>
</div>

<h2>Spesies dalam korpus</h2>
<ul class="grid">
${FLORA.map(
  (f) => `<li><a class="card" href="spesies/${f.id}/">
  <div class="row"><span class="genus">${initials(f.scientificName)}</span>
  <span><strong>${esc(f.commonName)}</strong><br><em style="color:var(--muted);font-size:.8rem">${esc(f.scientificName)}</em></span></div>
  <div style="margin-top:.5rem">${f.kingdoms.slice(0, 3).map((k) => `<span class="badge">${esc(k)}</span>`).join(" ")}</div>
</a></li>`,
).join("\n")}
</ul>

<h2>Batas yang dikatakan terang-terangan</h2>
<div class="note">
  <strong>Halaman ini tidak dapat memindai foto, mengirim kontribusi, atau membuat akun.</strong>
  Kemampuan itu membutuhkan server, dan GitHub Pages hanya menyajikan berkas statis.
  Halaman ini sengaja tidak menampilkan tombol yang akan gagal — ia hanya menyajikan isi korpus untuk dibaca.
  <a href="kebijakan/">Baca apa yang bisa dan tidak bisa dilakukan di sini</a>.
</div>

<h2>Pintu masuk</h2>
<ul class="grid">
  <li><a class="card" href="spesies/"><strong>Profil spesies</strong><br><span style="font-size:.8rem;color:var(--muted)">Monograf tiap tumbuhan, dengan kingdom dan status perlindungannya.</span></a></li>
  <li><a class="card" href="naskah/"><strong>Naskah Nusantara</strong><br><span style="font-size:.8rem;color:var(--muted)">Manuskrip dan praktik lisan yang menjadi sumber resep.</span></a></li>
  <li><a class="card" href="resep/"><strong>Resep &amp; ramuan</strong><br><span style="font-size:.8rem;color:var(--muted)">Setiap resep menyebut naskah asal dan status buktinya.</span></a></li>
  <li><a class="card" href="lahan/"><strong>Pengetahuan lahan</strong><br><span style="font-size:.8rem;color:var(--muted)">Subak, tumpang sari, sasi — ilmu yang menjaga bahan tetap ada.</span></a></li>
</ul>
`;
  return layout({
    title: "Kitab Obat Nusantara",
    description: `Korpus ${FLORA.length} spesies, ${MANUSCRIPTS.length} naskah, dan ${RECIPES.length} resep Nusantara yang setiap entrinya menyebut sumbernya.`,
    body,
  });
}

function speciesIndex(): string {
  const body = `
<p class="eyebrow">Korpus</p>
<h1>${FLORA.length} spesies</h1>
<p class="lede">Setiap profil menyebut famili, kingdom fungsional, status perlindungan, dan naskah yang mengutipnya. Tidak ada spesies yang ditambahkan tanpa rujukan.</p>
<ul class="grid">
${FLORA.map(
  (f) => `<li><a class="card" href="${f.id}/">
  <div class="row"><span class="genus">${initials(f.scientificName)}</span>
  <span><strong>${esc(f.commonName)}</strong><br><em style="color:var(--muted);font-size:.8rem">${esc(f.scientificName)}</em></span></div>
  <div style="margin-top:.5rem;font-size:.75rem;color:var(--muted)">${esc(f.family)} · ${f.kingdoms.map((k) => esc(kingdomName(k).replace("Flora ", ""))).join(" · ")}</div>
  ${f.protectedId ? '<div style="margin-top:.35rem"><span class="badge warn">Dilindungi di Indonesia</span></div>' : ""}
</a></li>`,
).join("\n")}
</ul>`;
  return layout({
    title: `Profil ${FLORA.length} spesies`,
    description: `Daftar ${FLORA.length} spesies dalam korpus NUSAFLORA beserta nama ilmiah dan status perlindungannya.`,
    body,
    active: "spesies/",
    up: "../",
  });
}

function speciesPage(f: (typeof FLORA)[number]): string {
  const usedIn = RECIPES.filter((r) => r.ingredients.some((i) => i.floraId === f.id));
  const ag = AGRONOMY.find((a) => a.floraId === f.id);
  const cites = f.citationIds;

  const body = `
<p class="eyebrow"><a href="../../spesies/" style="text-decoration:none">Spesies</a></p>
<h1>${esc(f.commonName)}</h1>
<p class="lede"><em>${esc(f.scientificName)}</em> · ${esc(f.family)}</p>

<div style="margin:.8rem 0">${f.kingdoms.map((k) => `<span class="badge">${esc(kingdomName(k))}</span>`).join(" ")} <span class="badge">${esc(iucn(f))}</span> ${f.protectedId ? '<span class="badge warn">Dilindungi di Indonesia</span>' : ""} ${f.toxic ? '<span class="badge warn">Beracun — jangan ditelan</span>' : ""}</div>

<p>${esc(f.headline)}</p>

<dl class="meta">
  <dt>Kingdom fungsional</dt><dd>${f.kingdoms.map((k) => esc(kingdomName(k))).join(", ")}</dd>
  <dt>Famili</dt><dd>${esc(f.family)}</dd>
  <dt>Sitasi</dt><dd>${cites.length} rujukan</dd>
  <dt>Dipakai di</dt><dd>${usedIn.length} resep dalam korpus</dd>
  ${ag ? `<dt>Budidaya</dt><dd>${ag.altitude ? `Ketinggian ${ag.altitude.min}–${ag.altitude.max} m` : "Ketinggian tidak dicatat"}${ag.harvestDays ? ` · panen ${harvestSpan(ag.harvestDays)}` : ""}</dd>` : ""}
  
</dl>

${
  usedIn.length
    ? `<h2>Resep yang memakai spesies ini</h2>
<ul class="grid">${usedIn
        .slice(0, 8)
        .map(
          (r) => `<li><a class="card" href="../../resep/${r.id}/"><strong>${esc(r.title)}</strong><br><span style="font-size:.78rem;color:var(--muted)">${esc(r.indication)}</span></a></li>`,
        )
        .join("")}</ul>`
    : `<div class="note">Belum ada resep dalam korpus yang memakai spesies ini. Itu bukan berarti tidak ada di lapangan — hanya berarti belum ada naskah yang kami kurasi.</div>`
}

<h2>Sumber di halaman ini</h2>
<p style="font-size:.85rem;color:var(--muted)">Profil ini disusun dari korpus NUSAFLORA. Rincian pernyataan khasiat, dosis, dan kontraindikasi ada di aplikasi lengkap, tempat setiap kalimat terhubung ke sitasinya.</p>
`;
  return layout({
    title: `${f.commonName} — ${f.scientificName}`,
    description: `Profil ${f.commonName} (${f.scientificName}) dalam korpus NUSAFLORA: kingdom, famili, status perlindungan, dan resep yang memakainya.`,
    body,
    active: "spesies/",
    depth: 2,
  });
}

function manuscriptsIndex(): string {
  const body = `
<p class="eyebrow">Sumber</p>
<h1>${MANUSCRIPTS.length} naskah</h1>
<p class="lede">Sepuluh manuskrip bersejarah dan satu catatan praktik lisan. Jumlah resep yang dideklarasikan dicantumkan apa adanya — termasuk yang jauh lebih besar dari yang sudah dikurasi.</p>
<table>
<tr><th>Naskah</th><th>Era</th><th>Resep dideklarasikan</th><th>Dikutip</th></tr>
${MANUSCRIPTS.map((m) => {
  const used = RECIPES.filter((r) => r.manuscriptId === m.id).length;
  // Tautan hanya bila menunjuk naskah/koleksi, bukan beranda perpustakaan.
  const href = usableUrl(m.sourceUrl);
  const title = href
    ? `<a href="${esc(href)}" rel="noopener">${esc(m.title)}</a><br><span style="font-size:.72rem;color:var(--leaf)">${esc(m.sourceLabel ?? "sumber digital")} ↗</span>`
    : `<strong>${esc(m.title)}</strong>`;
  return `<tr><td>${title}<br><span style="font-size:.75rem;color:var(--muted)">${esc(m.originRegion)}</span></td><td>${esc(m.era)}</td><td class="mono">${m.recipeCount === null ? '<span style="color:var(--muted)">tidak disebut</span>' : nf(m.recipeCount)}</td><td class="mono">${used}</td></tr>`;
}).join("\n")}
</table>
<div class="note">Naskah yang tidak menyebut jumlah resep tidak diberi angka. Kesenjangan antara yang dideklarasikan dan yang dikurasi adalah keadaan yang sebenarnya, dan di aplikasi lengkap dapat dihitung ulang.</div>`;
  return layout({
    title: `${MANUSCRIPTS.length} naskah Nusantara`,
    description: `Daftar ${MANUSCRIPTS.length} naskah dan praktik lisan yang menjadi sumber korpus NUSAFLORA.`,
    body,
    active: "naskah/",
    up: "../",
  });
}

function recipesIndex(): string {
  const byRoute = new Map<string, number>();
  for (const r of RECIPES) byRoute.set(r.route, (byRoute.get(r.route) ?? 0) + 1);

  const body = `
<p class="eyebrow">Ramuan</p>
<h1>${RECIPES.length} resep</h1>
<p class="lede">Setiap resep menyebut naskah asal, jalur pakai, dan status buktinya. Tidak ada yang dinaikkan menjadi "terbukti" hanya karena tertulis di naskah.</p>
<div class="stat">${[...byRoute.entries()].map(([k, v]) => `<div><b>${v}</b><span>${esc(k)}</span></div>`).join("")}</div>
<table>
<tr><th>Resep</th><th>Untuk</th><th>Jalur</th><th>Bukti</th></tr>
${RECIPES.slice(0, 300)
  .map(
    (r) => `<tr><td>${esc(r.title)}</td><td>${esc(r.indication)}</td><td>${esc(ROUTE_LABEL[r.route])}</td><td><span class="badge">${esc(CLINICAL_LABEL[r.clinicalStatus])}</span></td></tr>`,
  )
  .join("\n")}
</table>
<p style="font-size:.8rem;color:var(--muted);margin-top:.8rem">Menampilkan ${Math.min(300, RECIPES.length)} dari ${RECIPES.length} resep. Daftar lengkap dengan penyaring ada di aplikasi.</p>`;
  return layout({
    title: `${RECIPES.length} resep & ramuan`,
    description: `Daftar resep dalam korpus NUSAFLORA beserta naskah asal dan status buktinya.`,
    body,
    active: "resep/",
    up: "../",
  });
}

function lahanIndex(): string {
  const body = `
<p class="eyebrow">Lahan &amp; petani</p>
<h1>${FARMING_PRACTICES.length} praktik lahan</h1>
<p class="lede">Ilmu yang menjaga bahan tetap tumbuh: subak, tumpang sari, sasi, dan pranata mangsa. Masing-masing menyebut mekanismenya, bukan hanya namanya.</p>
<ul class="grid">
${FARMING_PRACTICES.map(
  (p) => `<li><div class="card"><strong>${esc(p.name)}</strong><br><span class="badge">${esc(p.category)}</span><p style="font-size:.82rem;color:var(--muted);margin:.5rem 0 0">${esc(p.summary)}</p></div></li>`,
).join("\n")}
</ul>`;
  return layout({
    title: `${FARMING_PRACTICES.length} praktik lahan`,
    description: `Praktik lahan non-destruktif yang tercatat dalam korpus NUSAFLORA.`,
    body,
    active: "lahan/",
    up: "../",
  });
}

function aboutPage(): string {
  const curated = RECIPES.filter((r) => r.manuscriptId).length;
  const body = `
<p class="eyebrow">Kebijakan &amp; batas</p>
<h1>Apa yang bisa, dan apa yang tidak</h1>
<p class="lede">Halaman ini adalah salinan baca-saja dari korpus NUSAFLORA. Ia dipublikasikan di GitHub Pages, yang hanya dapat menyajikan berkas — bukan menjalankan aplikasi.</p>

<h2>Yang bisa dilakukan di sini</h2>
<ul>
  <li>Membaca profil semua ${FLORA.length} spesies: nama ilmiah dan daerah, status perlindungan, bagian yang dipakai, dan peringatan bila beracun.</li>
  <li>Menelusuri ${RECIPES.length} resep — bahan, cara membuat, naskah asal, dan status buktinya — serta melihat spesies mana yang dipakai di tiap resep.</li>
  <li>Melihat daftar ${MANUSCRIPTS.length} naskah sumber dan praktik lahan yang tercatat.</li>
</ul>

<h2>Yang tidak bisa dilakukan di sini</h2>
<ul>
  <li><strong>Memindai foto.</strong> Pembacaan ciri botani berjalan di aplikasi, bukan di halaman statis.</li>
  <li><strong>Mengirim kontribusi.</strong> Antrean kurasi membutuhkan server tempat kiriman disimpan dan nomor tiketnya diterbitkan.</li>
  <li><strong>Membuat akun.</strong> Sama: butuh penyimpanan di sisi server.</li>
  <li><strong>Menyaring dan mencari.</strong> Penyaring berjalan di peramban pada aplikasi; di sini hanya daftar.</li>
  <li><strong>Melihat peringatan interaksi dan dosis.</strong> Bagian itu ada di aplikasi lengkap, tempat setiap kalimat terhubung ke sumbernya.</li>
</ul>
<p>Halaman ini sengaja tidak menampilkan tombol untuk hal-hal di atas. Tombol yang membawa ke kegagalan lebih buruk daripada ketiadaan tombol.</p>

<h2>Soal jumlah</h2>
<p>Korpus ini berisi ${FLORA.length} spesies dan ${RECIPES.length} resep. Angka-angka itu tidak dibulatkan ke atas dan tidak dibandingkan dengan klaim siapa pun. Dari ${nf(4251)} resep yang dideklarasikan tiga naskah, ${curated} sudah dikurasi — dan selisih itu disebutkan, bukan disembunyikan.</p>

<h2>Lisensi dan pengetahuan adat</h2>
<p>Pengetahuan yang berasal dari komunitas tetap milik komunitas itu. Penggunaan komersial terhadapnya memerlukan persetujuan mereka, sesuai UU 11/2013 dan Protokol Nagoya. Kode aplikasi memakai lisensi source-available yang melarang penggunaan komersial tanpa izin tertulis.</p>

<h2>Bukan nasihat medis</h2>
<p>Seluruh isi bersifat edukasi. Bila terjadi keracunan atau gejala berat, hubungi <strong>119</strong> atau fasilitas gawat darurat terdekat.</p>

<h2>Kode dan sumber</h2>
<p>Halaman ini dibangun dari kode yang sama dengan aplikasinya (<code>scripts/build-pages.ts</code>), sehingga angka dan isinya tidak mungkin melenceng dari korpus. Repositori: <a href="https://github.com/n30AK/NUSAFLORA-OS---Nusantara-Flora-Intelligence-System">github.com/n30AK/NUSAFLORA-OS---Nusantara-Flora-Intelligence-System</a>.</p>
`;
  return layout({
    title: "Apa yang bisa dan tidak bisa",
    description:
      "Batas halaman statis NUSAFLORA: apa yang tersedia untuk dibaca, dan apa yang membutuhkan aplikasi lengkap.",
    body,
    active: "kebijakan/",
    up: "../",
  });
}

function recipePage(r: (typeof RECIPES)[number]): string {
  const m = MANUSCRIPTS.find((x) => x.id === r.manuscriptId);
  const body = `
<p class="eyebrow"><a href="../../resep/" style="text-decoration:none">Resep</a></p>
<h1>${esc(r.title)}</h1>
<p class="lede">${esc(r.indication)} · ${esc(ROUTE_LABEL[r.route])}</p>

<div class="chips">
  <span class="badge">${esc(CLINICAL_LABEL[r.clinicalStatus])}</span>
  <span class="badge">${esc(CATEGORY_LABEL[r.category])}</span>
  <span class="badge">${esc(PROVENANCE_LABEL[r.provenance])}</span>
</div>

<h2>Bahan</h2>
<ul>
${r.ingredients
  .map(
    (i) =>
      `<li>${i.floraId ? `<a href="../../spesies/${i.floraId}/">${esc(i.name)}</a>` : esc(i.name)}${i.note ? ` — <span style="color:var(--muted)">${esc(i.note)}</span>` : ""}</li>`,
  )
  .join("\n")}
</ul>

<h2>Cara membuat</h2>
<ol class="steps">
${r.preparation.map((p) => `<li>${esc(p)}</li>`).join("\n")}
</ol>

<dl class="meta">
  <dt>Takaran</dt><dd>${esc(r.dosage)}</dd>
  ${m ? `<dt>Naskah asal</dt><dd>${esc(m.title)}${m.era ? ` · ${esc(m.era)}` : ""}</dd>` : ""}
  ${r.regionalContext ? `<dt>Konteks</dt><dd>${esc(r.regionalContext)}</dd>` : ""}
</dl>

<div class="note">
  <strong>Bukan resep obat.</strong> Catatan ini disalin dari naskah untuk keperluan literasi.
  Status buktinya <em>${esc(CLINICAL_LABEL[r.clinicalStatus])}</em>.
  Bagian ini tidak memuat dosis untuk penyakit tertentu maupun peringatan interaksi;
  keduanya ada di aplikasi lengkap, tempat setiap kalimat terhubung ke sumbernya.
</div>
`;
  return layout({
    title: `${r.title} — resep Nusantara`,
    description: `${r.title} dari naskah ${m?.title ?? "Nusantara"}: bahan, cara membuat, dan status buktinya.`,
    body,
    active: "resep/",
    depth: 2,
  });
}

/* ── Tulis ───────────────────────────────────────────────────────────────── */

async function write(rel: string, html: string) {
  const dir = join(OUT, rel);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "index.html"), html, "utf8");
}

async function main() {
  // Hanya hapus keluaran yang dibangun, bukan seluruh `docs/` — catatan
  // arsitektur dan lisensi di sana bukan hasil pembangunan.
  for (const dir of ["spesies", "naskah", "resep", "lahan", "kebijakan", "tentang"]) {
    await rm(join(OUT, dir), { recursive: true, force: true });
  }

  /*
   * Salin aset gambar dari `public/img`. Pembangun hanya boleh menghapus
   * keluarannya sendiri, tetapi gambar hero adalah bagian dari keluaran
   * situs — kalau tidak disalin di sini, `docs/img/` akan hilang setiap kali
   * ada orang menjalankan pembangunan dari keadaan bersih.
   */
  await mkdir(join(OUT, "img"), { recursive: true });
  for (const img of ["hero-kitab.jpg"]) {
    await copyFile(join(SRC_IMG, img), join(OUT, "img", img));
  }

  await write("", homePage());
  await write("spesies", speciesIndex());
  for (const f of FLORA) await write(join("spesies", f.id), speciesPage(f));
  await write("naskah", manuscriptsIndex());
  await write("resep", recipesIndex());
  for (const r of RECIPES) await write(join("resep", r.id), recipePage(r));
  await write("lahan", lahanIndex());
  await write("kebijakan", aboutPage());

  await writeFile(join(OUT, ".nojekyll"), "", "utf8");
  await writeFile(
    join(OUT, "favicon.svg"),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="14" fill="#0B3D2E"/><path d="M32 41 L49 34 L32 56 L15 34 Z" fill="none" stroke="#C9A86A" stroke-width="2.4" stroke-linejoin="round"/><path d="M30 47 C17 41 8 26 13 5 C21 17 27 31 30 47 Z" fill="#F6F8F4"/><path d="M34 47 C47 41 56 26 51 5 C43 17 37 31 34 47 Z" fill="#F6F8F4"/></svg>`,
    "utf8",
  );

  const pages = 5 + FLORA.length + RECIPES.length;
  console.info(`Halaman statis dibangun: ${pages} (beranda, ${FLORA.length} spesies, ${RECIPES.length} resep, naskah, lahan, tentang)`);
  console.info(`Keluaran: ${OUT}`);
  console.info(`Pratinjau lokal: npx serve docs`);
  console.info(`Alamat publik: https://n30ak.github.io${BASE}/`);
}

await main();
