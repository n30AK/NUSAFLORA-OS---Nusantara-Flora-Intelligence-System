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

import { copyFile, mkdir, readdir, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { FLORA } from "../src/lib/codex/flora.ts";
import {
  RECIPES,
  CATEGORY_LABEL,
  PROVENANCE_LABEL,
  ROUTE_LABEL,
} from "../src/lib/codex/recipes.ts";
import {
  CITATIONS,
  MANUSCRIPTS,
  CLINICAL_LABEL,
} from "../src/lib/codex/manuscripts.ts";
import { FARMING_PRACTICES } from "../src/lib/codex/farming.ts";
import { AGRONOMY } from "../src/lib/codex/cultivation.ts";
import { KINGDOMS } from "../src/lib/domain/kingdoms.ts";
import { usableUrl } from "../src/lib/url/source-url.ts";
import { FOTO_FLORA, fotoFlora } from "../src/lib/codex/foto-flora.ts";

const ROOT = process.cwd();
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
function harvestSpan(days: {
  readonly min: number;
  readonly max: number;
}): string {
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
/*
 * Palet mengikuti MediCio: tosca #3FBBC0 sebagai aksen kerja, latar #F7FCFC,
 * teks abu hangat, judul Raleway, navigasi Poppins, isi Roboto.
 *
 * Hijau tua TETAP menjadi warna merek dan panel gelap. Tosca hanya dipakai
 * sebagai teks di atas latar terang lewat --teal-deep (#1A7C80): tosca asli
 * hanya mencapai 2.23:1 di latar krem dan gagal WCAG AA.
 *
 * Font dimuat dari CDN karena halaman ini statis dan tidak punya bundler;
 * yang diunduh hanya berkas font, tanpa skrip pihak ketiga.
 */
:root{
  --deep:#0B3D2E; --leaf:#1B7A4D; --teal:#3FBBC0; --teal-deep:#1A7C80;
  --gold:#C9A86A; --cream:#F7FCFC;
  --ink:#3A3A3A; --muted:#5F6B6B; --line:#DCE7E7;
  --radius:14px; --radius-btn:6px;
  color-scheme: light;
}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
@import url("https://fonts.googleapis.com/css2?family=Roboto:wght@300;400;500;700&family=Raleway:wght@500;600;700;800&family=Poppins:wght@400;500;600&display=swap");
body{
  margin:0; background:var(--cream); color:var(--ink);
  font-family:"Roboto",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;
  line-height:1.6; font-size:16px;
}
h1,h2,h3,h4{font-family:"Raleway",ui-sans-serif,system-ui,sans-serif;letter-spacing:-.01em}
header.site nav a,.hero-mod .tag,.hero .tag{font-family:"Poppins",ui-sans-serif,system-ui,sans-serif}
a{color:var(--teal-deep)}
.wrap{max-width:64rem;margin:0 auto;padding:0 1rem}
.topbar{background:var(--teal);color:var(--deep);font-size:.72rem;font-weight:600}
.topbar .wrap{display:flex;align-items:center;justify-content:space-between;gap:1rem;height:2rem}
.topbar p{margin:0;display:flex;align-items:center;gap:.4rem;max-width:none}
.topbar .dot{width:6px;height:6px;border-radius:50%;background:var(--deep);display:inline-block}
.topbar a{color:var(--deep);text-decoration:underline;text-underline-offset:2px}
.topbar a:hover{text-decoration:none}
.topbar .hide-sm{display:none}
@media(min-width:40rem){.topbar .hide-sm{display:inline}}
@media(max-width:39.99rem){.topbar .wrap{justify-content:center}.topbar .wrap p:last-child{display:none}}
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
.hero .cta-row{display:flex;flex-wrap:wrap;gap:.6rem;margin:1.4rem 0 0}
.hero .btn.ghost{background:rgba(255,255,255,.1);color:#fff;border-color:rgba(255,255,255,.35)}
.hero .btn.ghost:hover{background:rgba(255,255,255,.18);color:#fff}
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
.btn{display:inline-block;background:var(--teal);color:var(--deep);font-family:"Poppins",sans-serif;font-weight:600;font-size:.82rem;padding:.55rem 1.1rem;border-radius:var(--radius-btn);text-decoration:none;transition:background .2s}
.btn:hover{background:#6FCFD3;color:var(--deep)}
.btn.ghost{background:#fff;color:var(--teal-deep);border:1px solid var(--line)}
.btn.ghost:hover{background:var(--cream)}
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
/* Pembungkus gulir: tabel 4 kolom tidak mungkin muat di ponsel ~360px.
   Tanpa ini seluruh halaman melebar dan teks terpotong. */
.gulir-x{overflow-x:auto;-webkit-overflow-scrolling:touch;max-width:100%;border-radius:var(--radius)}
.gulir-x table{min-width:34rem}
/* Header menempel; beri ruang untuk status bar/lubang kamera. */
header.site{padding-top:env(safe-area-inset-top)}
body{padding-bottom:env(safe-area-inset-bottom)}

/*
 * HEADER PONSEL: TOMBOL GARIS TIGA, BUKAN DELAPAN TAUTAN BERJEJAL.
 *
 * Sebelumnya header memakai nav{flex-wrap:wrap} di dalam .wrap{height:3.5rem}.
 * Di layar sempit kedelapan tautan MELIPAT menjadi beberapa baris, tetapi
 * tinggi kotaknya tetap 3,5rem - jadi baris kedua dan ketiga meluber ke bawah
 * dan menimpa logo serta isi halaman. Itu cacat tumpang tindih yang dilaporkan.
 *
 * Solusinya bukan mengecilkan huruf sampai tak terbaca: tautan pindah ke
 * panel yang dibuka tombol garis tiga. Tanpa JavaScript panelnya tetap dapat
 * dibuka (details/summary), jadi navigasi tidak bergantung pada skrip.
 */
.nav-toggle{display:none}
@media(max-width:52rem){
  header.site .wrap{height:3.25rem;gap:.5rem}
  header.site nav{display:none}
  /* Tautan tetap ada di DOM untuk pembaca layar dan tanpa-skrip. */
  .nav-toggle{display:block;margin-left:auto;flex:none}
  .nav-toggle summary{
    list-style:none;cursor:pointer;width:2.5rem;height:2.5rem;
    display:grid;place-items:center;border-radius:.75rem;
    border:1px solid rgba(255,255,255,.28);color:#fff;
  }
  .nav-toggle summary::-webkit-details-marker{display:none}
  .nav-toggle summary:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
  .nav-toggle[open] summary{background:rgba(255,255,255,.14);color:var(--gold)}
  /*
   * Panel menumpang di bawah header: details diposisikan relatif terhadap
   * dirinya sendiri, sehingga panel mengalir tepat di bawah baris header
   * tanpa perlu menghitung tinggi safe-area dengan JavaScript.
   */
  .nav-toggle{position:relative}
  .nav-toggle .panel{
    position:absolute;right:0;top:calc(100% + .5rem);width:min(18rem,calc(100vw - 1.5rem));
    background:var(--deep);border-top:1px solid rgba(255,255,255,.14);
    padding:.5rem .75rem calc(.85rem + env(safe-area-inset-bottom));
    display:grid;gap:.15rem;z-index:9;
    box-shadow:0 .8rem 1.6rem rgba(0,0,0,.22);
  }
  .nav-toggle .panel a{
    display:block;padding:.7rem .75rem;border-radius:.6rem;
    color:rgba(255,255,255,.88);text-decoration:none;
    font-size:.9rem;font-weight:700;
  }
  .nav-toggle .panel a[aria-current]{background:rgba(255,255,255,.15);color:var(--gold)}
  /*
   * Tertutupnya panel saat tautan diketuk TIDAK boleh mengandalkan :target
   * atau skrip saja. details menutup sendiri bila salah satu tautannya
   * membuka halaman baru - itu perilaku bawaan peramban.
   */
}
/* Di layar lebar tidak pernah tumpang tindih: tautan dalam satu baris. */
@media(min-width:52.01rem){
  header.site nav{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}
  header.site nav::-webkit-scrollbar{display:none}
}
th,td{text-align:left;padding:.5rem .7rem;border-bottom:1px solid var(--line)}
th{font-size:.65rem;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
tr:last-child td{border-bottom:0}
ol.steps{padding-left:1.2rem;font-size:.88rem}
ol.steps li{margin:.2rem 0}
.chips{display:flex;flex-wrap:wrap;gap:.35rem;margin:.6rem 0}
.chips a{text-decoration:none}
/* .hero-mod: kepala halaman modul. Sama seperti beranda tetapi tanpa foto —
   supaya delapan halaman tidak berebut satu gambar yang sama. */
/* Foto flora: bingkai tetap supaya tata letak tidak melompat saat foto datang
   (foto diunduh langsung dari Commons, jadi kedatangannya tidak dijamin). */
.foto{position:relative;margin:1.1rem 0 1.6rem;border-radius:var(--radius);overflow:hidden;background:#E8EFEF;aspect-ratio:16/9;max-height:26rem}
.foto img{width:100%;height:100%;object-fit:cover;display:block}
.foto .kredit{position:absolute;inset:auto 0 0 0;background:rgba(11,61,46,.82);color:rgba(255,255,255,.9);
  font-size:.66rem;font-weight:600;padding:.3rem .6rem;text-decoration:none;display:block}
.foto .kredit:hover{color:#fff;text-decoration:underline}
.foto.sintetis::after{content:"Ilustrasi sintetis";position:absolute;right:.45rem;bottom:.45rem;
  background:rgba(11,61,46,.88);color:var(--gold);font-size:.55rem;font-weight:800;letter-spacing:.06em;
  text-transform:uppercase;padding:.2rem .45rem;border-radius:999px}
.foto .sintetis{position:absolute;right:.45rem;bottom:.45rem;background:rgba(11,61,46,.88);color:var(--gold);
  font-size:.55rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase;padding:.2rem .45rem;border-radius:999px}
/* Kartu daftar: gambar kecil di atas, tanpa kredit (kredit ada di halaman spesies). */
.card .thumb{aspect-ratio:16/9;border-radius:10px;overflow:hidden;background:#E8EFEF;margin-bottom:.55rem}
.card .thumb img{width:100%;height:100%;object-fit:cover;display:block}
.card .thumb.sintetis{position:relative}
.card .thumb.sintetis::after{content:"Ilustrasi sintetis";position:absolute;right:.3rem;bottom:.3rem;
  background:rgba(11,61,46,.88);color:var(--gold);font-size:.5rem;font-weight:800;letter-spacing:.06em;
  text-transform:uppercase;padding:.15rem .35rem;border-radius:999px}
.hero-mod{position:relative;overflow:hidden;border-radius:22px;background:var(--deep);color:#fff;margin-bottom:1.5rem;
  background-image:radial-gradient(120% 140% at 100% 0%,rgba(201,168,106,.18) 0%,transparent 58%),radial-gradient(90% 120% at 0% 100%,rgba(27,122,77,.28) 0%,transparent 62%)}
.hero-mod .inner{padding:1.9rem 1.25rem 2rem}
@media(min-width:48rem){.hero-mod .inner{padding:2.5rem 2.3rem 2.6rem}}
.hero-mod .tag{display:inline-block;border:1px solid rgba(201,168,106,.45);border-radius:999px;padding:.22rem .7rem;font-size:.6rem;font-weight:800;letter-spacing:.24em;text-transform:uppercase;color:var(--gold)}
.hero-mod h1{color:#fff;font-size:clamp(1.55rem,4vw,2.25rem);max-width:24ch;margin:.85rem 0 .6rem}
.hero-mod .lede{color:rgba(255,255,255,.76);max-width:36rem;margin:0}
/* Pita angka di dalam hero: kaca, bukan kertas. */
.hero-mod .stats{display:grid;grid-template-columns:repeat(2,1fr);gap:.5rem;margin:1.4rem 0 0;max-width:44rem}
@media(min-width:40rem){.hero-mod .stats{grid-template-columns:repeat(4,1fr)}}
.hero-mod .stats div{border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.07);border-radius:12px;padding:.6rem .7rem}
.hero-mod .stats b{display:block;font-family:ui-monospace,monospace;font-size:1.3rem;font-variant-numeric:tabular-nums;color:var(--gold);line-height:1.1}
.hero-mod .stats span{display:block;margin-top:.3rem;font-size:.58rem;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:rgba(255,255,255,.72)}
.hero-mod .stats i{display:block;font-style:normal;font-size:.62rem;color:rgba(255,255,255,.45);margin-top:.15rem}
/* Baris tabel yang menautkan ke halaman lain harus terlihat bisa diklik. */
tr.linkable:hover td{background:#F3F7F4}
tr.linkable td a.cover{display:block;text-decoration:none;font-weight:700;color:var(--leaf)}
tr.linkable td a.cover:hover{text-decoration:underline;text-underline-offset:2px}
td .sub{display:block;font-size:.72rem;color:var(--muted);font-weight:400}
.leaf{display:block;margin:0 auto;max-width:100%;height:auto}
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
    ["interaksi/", "Cek interaksi"],
    ["kredit-foto/", "Kredit foto"],
  ] as const;

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)} · NUSAFLORA</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#0B3D2E">
<meta property="og:title" content="${esc(title)} · NUSAFLORA">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">
<link rel="manifest" href="${up}manifest.webmanifest">
<link rel="apple-touch-icon" href="${up}icons/icon-192.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="NUSAFLORA">
<style>${CSS}</style>
</head>
<body>
<div class="topbar">
  <div class="wrap">
    <p><span class="dot" aria-hidden="true"></span>Korpus lengkap — dapat dibaca luring, tanpa akun</p>
    <p><span class="hide-sm">Darurat: hubungi <strong>119</strong></span><a href="${up}${"kebijakan/"}">Batas &amp; kebijakan</a></p>
  </div>
</div>
<header class="site">
  <div class="wrap">
    ${LOGO}
    <span class="brand">NUSAFLORA<small>Kitab Obat Nusantara</small></span>
    <nav aria-label="Navigasi utama">
      ${nav.map(([href, label]) => `<a href="${up}${href}"${active === href ? ' aria-current="page"' : ""}>${esc(label)}</a>`).join("\n      ")}
    </nav>
    <details class="nav-toggle">
      <summary aria-label="Buka menu navigasi">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
      </summary>
      <div class="panel">
        ${nav.map(([href, label]) => `<a href="${up}${href}"${active === href ? ' aria-current="page"' : ""}>${esc(label)}</a>`).join("\n        ")}
      </div>
    </details>
  </div>
</header>
<main><div class="wrap">${body}</div></main>
<footer class="site"><div class="wrap">
  <p><strong>NUSAFLORA</strong> — kitab obat Nusantara yang dapat ditelusuri. Halaman ini salinan baca-saja dari korpus; pemindaian foto, kontribusi, dan akun berjalan di aplikasi lengkap.</p>
  <p class="mono" style="font-size:.75rem">${nf(FLORA.length)} spesies · ${nf(MANUSCRIPTS.length)} naskah · ${nf(RECIPES.length)} resep · ${nf(CITATIONS.length)} sitasi</p>
  <p>Isi bersifat edukasi, bukan pengganti tenaga kesehatan. Dalam keadaan darurat hubungi <strong>119</strong>.</p>
</div></footer>
<script src="${up}pwa.js" defer></script>
</body>
</html>`;
}

/* ── Gambar flora ────────────────────────────────────────────────────────── */

/**
 * Gambar flora untuk situs statis.
 *
 * ── MENGAPA FOTO DIAMBIL LANGSUNG DARI COMMONS ───────────────────────────
 * Foto tidak pernah disalin ke `docs/img/`. Alasan pertama sama dengan di
 * aplikasi: berkas pemotret lain tetap karya mereka, dan atribusinya harus
 * selalu menunjuk ke sumber asli. Alasan kedua khusus Pages: kalau foto disalin
 * ke repo, ukuran `docs/` membengkak dan setiap deploy memuat ulang berkas
 * yang tidak pernah berubah.
 *
 * Konsekuensinya jujur: bila peramban tidak dapat menjangkau Commons, gambar
 * tidak tampil. Untuk itu setiap foto diberi `onerror` yang menukarnya dengan
 * ilustrasi yang SUDAH dibundel — dan labelnya berubah jadi "Ilustrasi
 * sintetis", karena yang terlihat memang bukan foto.
 */
function gambarFlora(
  f: (typeof FLORA)[number],
  opts: { kartu?: boolean; tautanKredit?: boolean; up?: string } = {},
): string {
  const foto = fotoFlora(f.id);
  /*
   * `up` adalah awalan naik ke akar situs. Beranda berada di akar (""),
   * halaman spesies dua tingkat di bawahnya ("../../"). Dulu nilainya
   * dipaku di "../../", sehingga setiap foto di beranda menunjuk ke luar
   * direktori keluaran — 50 tautan rusak, ditemukan pemeriksa tautan.
   */
  const up = opts.up ?? "../../";
  const ilustrasi = `${up}img/flora/ilustrasi-${f.id}.svg`;

  /*
   * Tidak ada lagi `onerror` yang menukar foto dengan ilustrasi.
   *
   * Dulu foto dimuat dari `upload.wikimedia.org`, dan setiap kegagalan
   * jaringan berakhir pada vektor. Sekarang berkasnya ada di
   * `docs/img/foto/` — disalin bersama keluarannya — jadi kegagalan itu tidak
   * mungkin terjadi. Menyisakan jalur cadangan ke vektor hanya akan
   * menyembunyikan keberhasilan: kalau foto tidak ditemukan, itu bug yang
   * harus terlihat, bukan ditutupi gambar sintetis.
   */
  if (!foto) {
    const alt = esc(`Ilustrasi sintetis ${f.commonName}. Bukan foto spesimen.`);
    return opts.kartu
      ? `<div class="thumb sintetis"><img src="${ilustrasi}" alt="${alt}" loading="lazy"></div>`
      : `<figure class="foto"><img src="${ilustrasi}" alt="${alt}" loading="lazy"><span class="sintetis">Ilustrasi sintetis</span></figure>`;
  }

  const alt = esc(
    `${f.commonName} — foto oleh ${foto.kredit}, lisensi ${foto.lisensi}${foto.catatan ? `. Catatan: ${foto.catatan}` : ""}`,
  );
  const src = `${up}img/foto/foto-${f.id}.webp`;

  if (opts.kartu) {
    return `<div class="thumb"><img src="${src}" alt="${alt}" loading="lazy"></div>`;
  }
  return `<figure class="foto"><img src="${src}" alt="${alt}" loading="lazy"><a class="kredit" href="../../kredit-foto/">Foto: ${esc(foto.kredit)} · ${esc(foto.lisensi)} ↗</a></figure>`;
}

/* ── Kredit foto ─────────────────────────────────────────────────────────── */

/**
 * Halaman kredit di situs statis.
 *
 * ── MENGAPA INI WAJIB, BUKAN PELENGKAP ──────────────────────────────────
 * Kredit di pojok gambar kecil sekali, dan di kartu daftar malah tidak ada.
 * Untuk lisensi CC BY dan CC BY-SA, atribusi adalah SYARAT pemakaian — bukan
 * kesopanan. Halaman ini yang memenuhinya. Tanpa halaman ini, tautan "Foto:"
 * di setiap gambar akan menjadi tautan mati, dan atribusinya hilang.
 */
function kreditPage(): string {
  const urut = [
    "Public domain",
    "CC0",
    "CC BY 2.5",
    "CC BY 3.0",
    "CC BY 4.0",
    "CC BY-SA 2.5",
    "CC BY-SA 3.0",
    "CC BY-SA 4.0",
  ];
  const grup = urut
    .map((l) => ({ l, foto: FOTO_FLORA.filter((f) => f.lisensi === l) }))
    .filter((g) => g.foto.length > 0);

  const body = `
${modHero({
  tag: "Atribusi",
  title: `${nf(FOTO_FLORA.length)} foto, dan siapa yang membuatnya`,
  lede: "Setiap foto di situs ini milik seseorang. Halaman ini menyebut nama mereka, lisensi yang mereka pilih, dan tautan ke berkas aslinya.",
  stats: grup.slice(0, 4).map((g) => ({ v: g.foto.length, l: g.l, h: "foto" })),
})}

<div class="note">
  <p style="margin:0 0 .6rem"><strong>Foto ini tidak disalin ke situs ini.</strong> Berkasnya dimuat langsung dari Wikimedia Commons, sehingga pemotret tetap memegang kendali atas karyanya dan atribusi selalu menunjuk ke sumber asli.</p>
  <p style="margin:0"><strong>Batas pemakaian:</strong> foto adalah dokumentasi visual, bukan alat identifikasi. Sebagian menampilkan varietas atau kultivar yang berbeda dari yang dibahas korpus. Untuk mengenali tanaman dengan yakin, rujukannya ciri morfologi di halaman spesies, bukan foto.</p>
</div>

${grup
  .map(
    (
      g,
    ) => `<h2>${esc(g.l)} <span style="font-weight:400;color:var(--muted);font-size:.8em">· ${g.foto.length} foto</span></h2>
<ul style="list-style:none;padding:0;margin:0 0 1.4rem;border:1px solid var(--line);border-radius:var(--radius);overflow:hidden">
${g.foto
  .map((f) => {
    const flora = FLORA.find((x) => x.id === f.floraId);
    const nama = flora
      ? `<a href="../spesies/${f.floraId}/">${esc(flora.commonName)}</a> <em style="color:var(--muted)">${esc(flora.scientificName)}</em>`
      : esc(f.floraId);
    const lis = f.lisensiUrl
      ? `<a href="${esc(f.lisensiUrl)}" rel="noopener license">teks lisensi</a>`
      : "domain publik";
    return `<li style="padding:.6rem .8rem;border-bottom:1px solid var(--line)">
  <div style="font-weight:700">${nama}</div>
  <div style="font-size:.78rem;color:var(--muted)">Foto oleh <strong style="color:var(--ink)">${esc(f.kredit)}</strong> · ${lis} · <a href="${esc(f.halaman)}" rel="noopener">halaman berkas ↗</a></div>
  ${f.catatan ? `<div style="font-size:.75rem;color:var(--muted);font-style:italic;border-left:2px solid var(--gold);padding-left:.5rem;margin-top:.3rem">${esc(f.catatan)}</div>` : ""}
</li>`;
  })
  .join("\n")}
</ul>`,
  )
  .join("\n")}
/* ── Pemeriksa interaksi ─────────────────────────────────────────────────── */
.alat-periksa{margin:1.5rem 0;padding:1.1rem;border:1px solid var(--line);border-radius:14px;background:#fff}
.alat-periksa label{display:block;font-weight:800;font-size:.8rem;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);margin-bottom:.45rem}
.alat-periksa .baris{display:flex;gap:.5rem;flex-wrap:wrap}
.alat-periksa input{flex:1;min-width:200px;min-height:46px;padding:.6rem .8rem;border:1px solid var(--line);border-radius:10px;font:inherit;font-size:1rem}
.alat-periksa input:focus-visible{outline:3px solid var(--teal-deep);outline-offset:1px}
.alat-periksa button{min-height:46px;padding:.6rem 1.3rem;border:0;border-radius:10px;background:var(--deep);color:#fff;font:inherit;font-weight:800;cursor:pointer}
.alat-periksa button:hover{background:var(--leaf)}
.petunjuk{margin:.5rem 0 0;font-size:.8rem;color:var(--muted)}
.kosong{margin:1rem 0;padding:.9rem 1rem;border-left:3px solid var(--line);background:var(--cream);font-size:.9rem;color:var(--muted)}
.ringkas{margin:1.2rem 0;padding:1rem 1.2rem;border-radius:12px;border-left:6px solid}
.ringkas.r-merah{background:#FDECEA;border-color:#B42318}
.ringkas.r-kuning{background:#FFF7E0;border-color:#B54708}
.ringkas.r-hijau{background:#EAF7EF;border-color:#067647}
.ringkas .judul{margin:0;font-size:1.05rem;font-weight:900;color:var(--deep)}
.ringkas .sub{margin:.2rem 0 0;font-size:.85rem;color:var(--muted)}
.ringkas .tindakan{margin:.55rem 0 0;font-size:.9rem;font-weight:700;line-height:1.5}
.kartu.merah,.kartu.kuning,.kartu.hijau{margin:.7rem 0;padding:.9rem 1rem;border:1px solid var(--line);border-radius:12px;background:#fff}
.kartu.merah{border-left:5px solid #B42318}
.kartu.kuning{border-left:5px solid #B54708}
.kartu.hijau{border-left:5px solid #067647}
.kartu .kepala{display:flex;align-items:baseline;gap:.5rem;flex-wrap:wrap}
.kartu h3{margin:0;font-size:1rem;color:var(--deep)}
.kartu em{font-size:.8rem;color:var(--muted)}
.lencana{margin-left:auto;padding:.1rem .5rem;border-radius:999px;font-size:.7rem;font-weight:900;letter-spacing:.05em}
.lencana.merah{background:#B42318;color:#fff}
.lencana.kuning{background:#B54708;color:#fff}
.lencana.hijau{background:#067647;color:#fff}
.kartu .catatan{margin:.45rem 0 0;font-size:.88rem;line-height:1.55}
.kartu .tindakan{margin:.4rem 0 0;font-size:.88rem;font-weight:700}
.kartu .kata{margin:.4rem 0 0;font-size:.75rem;color:var(--muted)}
.kartu .tautan{display:inline-block;margin-top:.6rem;font-size:.85rem;font-weight:800;color:var(--teal-deep)}
.peringatan{margin:1.5rem 0 0;padding:1rem 1.2rem;border:1px solid #E7C86B;border-radius:12px;background:#FBF7EC;font-size:.88rem;line-height:1.6;color:#5b4708}
.peringatan p{margin:0 0 .5rem}
.peringatan p:last-child{margin-bottom:0}

`;
  return layout({
    title: `Kredit ${FOTO_FLORA.length} foto flora`,
    description:
      "Pemotret, lisensi, dan tautan berkas asli setiap foto flora NUSAFLORA di Wikimedia Commons.",
    body,
    active: "",
    up: "../",
  });
}

/* ── Kepala halaman modul ─────────────────────────────────────────────────── */

/**
 * Kepala halaman bergaya beranda, dipakai seluruh halaman modul.
 *
 * Versi sebelumnya membuka setiap halaman dengan `<p class="eyebrow">` lalu
 * `<h1>` di atas krem polos — benar, tetapi tidak terasa satu situs dengan
 * beranda yang punya panel gelap. Panel yang sama dipakai di sini tanpa foto:
 * delapan halaman tidak boleh berebut satu gambar hero.
 */
function modHero({
  tag,
  title,
  lede,
  stats,
}: {
  tag: string;
  title: string;
  lede: string;
  stats?: readonly {
    readonly v: string | number;
    readonly l: string;
    readonly h?: string;
  }[];
}): string {
  return `<div class="hero-mod"><div class="inner">
<span class="tag">${tag}</span>
<h1>${title}</h1>
<p class="lede">${lede}</p>
${
  stats && stats.length
    ? `<div class="stats">${stats
        .map(
          (x) =>
            `<div><b>${typeof x.v === "number" ? nf(x.v) : esc(String(x.v))}</b><span>${esc(x.l)}</span>${x.h ? `<i>${esc(x.h)}</i>` : ""}</div>`,
        )
        .join("")}</div>`
    : ""
}
</div></div>`;
}

/* ── Membaca ciri daun dari prosa morfologi ──────────────────────────────── */

/**
/*
 * `LEAF_SHAPE` dihapus bersama `leafSvg`. Peta siluet itu hanya dipakai oleh
 * satu fungsi, dan fungsi itu digantikan foto. Kalau kelak siluet daun
 * dibutuhkan lagi, sumbernya tetap ada di aplikasi: `LeafFigure` memakai
 * `src/lib/codex/media.ts`, bukan peta lokal di sini.
 */

/** Kata kunci prosa → bentuk. Urutan penting: `majemuk` sebelum bentuk lain. */
function leafShapeOf(prose: string | undefined): string | null {
  if (!prose) return null;
  const t = prose.toLowerCase();
  if (/majemuk/.test(t)) return "majemuk";
  if (/(bulat telur|telur|ovate)/.test(t)) return "telur";
  if (/(hati|jantung|heart)/.test(t)) return "hati";
  if (/(segitiga|segi tiga|triangular)/.test(t)) return "segitiga";
  if (/(lanset|lanceolate)/.test(t)) return "lanset";
  if (/(eliptik|ellip|bulat panjang)/.test(t)) return "eliptik";
  if (/(memanjang|oblong|lonjong)/.test(t)) return "memanjang";
  return null;
}

/*
 * `leafSvg` dihapus, bukan dinonaktifkan: kartu spesies kini memakai foto
 * (atau ilustrasi berlabel sebagai cadangan), dan kontainer SVG placeholder
 * tidak dipakai di halaman mana pun. Membiarkannya berarti meninggalkan
 * jalur kedua yang perlahan menyimpang dari yang pertama.
 */

/* ── Halaman ─────────────────────────────────────────────────────────────── */

function homePage(): string {
  const kingdoms = new Map<string, number>();
  for (const f of FLORA)
    for (const k of f.kingdoms) kingdoms.set(k, (kingdoms.get(k) ?? 0) + 1);

  const body = `
<div class="hero">
  <img src="img/hero-kitab.jpg" alt="Lontar terbuka di meja kayu, diapit kunyit, lengkuas, dan kayu manis" loading="eager">
  <div class="veil"></div>
  <div class="inner">
    <span class="tag">Kitab obat nusantara</span>
    <h1>Setiap entri menyebut sumbernya</h1>
    <p class="lede">Bukan katalog yang mengklaim puluhan ribu tanaman. Korpus ini kecil dan setiap barisnya dapat ditelusuri ke naskah, sitasi, atau praktik lahan yang disebutkan. Yang tidak diketahui, dikatakan tidak diketahui.</p>
    <p class="cta-row">
      <a class="btn" href="spesies/">Mulai dari spesies</a>
      <a class="btn ghost" href="resep/">Telusuri resep</a>
    </p>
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
  ${gambarFlora(f, { kartu: true, tautanKredit: true, up: "" })}
  <div class="row"><span class="genus">${initials(f.scientificName)}</span>
  <span><strong>${esc(f.commonName)}</strong><br><em style="color:var(--muted);font-size:.8rem">${esc(f.scientificName)}</em></span></div>
  <div style="margin-top:.5rem">${f.kingdoms
    .slice(0, 3)
    .map((k) => `<span class="badge">${esc(k)}</span>`)
    .join(" ")}</div>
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
  const withLeaf = FLORA.filter((f) => leafShapeOf(f.morphology.leaf)).length;
  const protectedCount = FLORA.filter((f) => f.protectedId).length;
  const thu = FLORA.filter((f) =>
    ["VU", "EN", "CR"].includes(f.conservation),
  ).length;

  const body = `
${modHero({
  tag: "Korpus",
  title: `${nf(FLORA.length)} spesies, setiap satu bertitik rujukan`,
  lede: "Setiap profil menyebut famili, kingdom fungsional, status perlindungan, dan naskah yang mengutipnya. Tidak ada spesies yang ditambahkan tanpa rujukan.",
  stats: [
    { v: FLORA.length, l: "Spesies", h: "terkurasi" },
    { v: withLeaf, l: "Berilustrasi daun", h: "dari prosa korpus" },
    { v: protectedCount, l: "Dilindungi", h: "dasar hukum" },
    { v: thu, l: "Terancam", h: "rentan ke kritis" },
  ],
})}
<ul class="grid">
${FLORA.map(
  (f) => `<li><a class="card" href="${f.id}/">
  ${gambarFlora(f, { kartu: true, tautanKredit: true, up: "../" })}
  <div class="row" style="margin-top:.5rem"><span class="genus">${initials(f.scientificName)}</span>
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
  const usedIn = RECIPES.filter((r) =>
    r.ingredients.some((i) => i.floraId === f.id),
  );
  const ag = AGRONOMY.find((a) => a.floraId === f.id);
  const cites = f.citationIds;

  const body = `
<p class="eyebrow"><a href="../../spesies/" style="text-decoration:none">Spesies</a></p>
<h1>${esc(f.commonName)}</h1>
<p class="lede"><em>${esc(f.scientificName)}</em> · ${esc(f.family)}</p>

${gambarFlora(f)}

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
          (r) =>
            `<li><a class="card" href="../../resep/${r.id}/"><strong>${esc(r.title)}</strong><br><span style="font-size:.78rem;color:var(--muted)">${esc(r.indication)}</span></a></li>`,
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
  const digitized = MANUSCRIPTS.filter((m) => m.digitized).length;
  const declared = MANUSCRIPTS.reduce((n, m) => n + (m.recipeCount ?? 0), 0);

  const body = `
${modHero({
  tag: "Sumber",
  title: `${nf(MANUSCRIPTS.length)} naskah yang menopang korpus ini`,
  lede: "Manuskrip bersejarah dan satu catatan praktik lisan. Jumlah resep yang dideklarasikan dicantumkan apa adanya — termasuk yang jauh lebih besar dari yang sudah dikurasi.",
  stats: [
    { v: MANUSCRIPTS.length, l: "Naskah", h: "satu per halaman" },
    { v: digitized, l: "Ter digitalisasi", h: "tautan bisa dibuka" },
    { v: nf(declared), l: "Resep dideklarasikan", h: "menurut naskah" },
    { v: RECIPES.length, l: "Sudah dikurasi", h: "oleh kami" },
  ],
})}
<ul class="grid">
${MANUSCRIPTS.map((m) => {
  const used = RECIPES.filter((r) => r.manuscriptId === m.id).length;
  return `<li><a class="card" href="${m.id}/"><strong>${esc(m.title)}</strong><br><span style="font-size:.78rem;color:var(--muted)">${esc(m.era)}${m.yearApprox ? ` · ± ${m.yearApprox}` : ""} · ${esc(m.originRegion)}</span><div class="chips" style="margin:.55rem 0 .2rem"><span class="badge">${used} resep dikutip</span>${m.digitized ? '<span class="badge warn">digital</span>' : ""}</div><p style="font-size:.82rem;color:var(--muted);margin:.35rem 0 0">${esc(m.summary.slice(0, 130))}${m.summary.length > 130 ? "…" : ""}</p><p style="font-size:.72rem;color:var(--leaf);margin:.5rem 0 0;font-weight:700">Buka halaman naskah →</p></a></li>`;
}).join("\n")}
</ul>
<div class="note">Naskah yang tidak menyebut jumlah resep tidak diberi angka. Kesenjangan antara yang dideklarasikan dan yang dikurasi adalah keadaan yang sebenarnya.</div>`;
  return layout({
    title: `${MANUSCRIPTS.length} naskah Nusantara`,
    description: `Daftar ${MANUSCRIPTS.length} naskah dan praktik lisan yang menjadi sumber korpus NUSAFLORA.`,
    body,
    active: "naskah/",
    up: "../",
  });
}

/**
 * Halaman satu naskah.
 *
 * Dulu naskah hanya punya satu tabel ringkasan; tidak ada halaman per naskah,
 * sehingga pembaca tidak bisa melihat resep apa yang berasal dari sebuah
 * kitab. Halaman ini menutup celah itu: identitas naskah, catatan akses, dan
 * seluruh resep yang dikutip darinya — masing-masing menaut ke resepnya.
 */
function manuscriptPage(m: (typeof MANUSCRIPTS)[number]): string {
  const used = RECIPES.filter((r) => r.manuscriptId === m.id);
  const href = usableUrl(m.sourceUrl);

  /*
   * Tanaman yang disebut resep naskah ini. Satu naskah bisa memuat ratusan
   * tanaman; pita menampilkan yang fotonya tersedia, supaya nama-nama itu
   * berhenti menjadi kata tanpa wajah.
   */
  const tanaman = [
    ...new Set(used.flatMap((r) => r.ingredients.map((x) => x.floraId))),
  ];

  const body = `
<p class="eyebrow"><a href="../" style="text-decoration:none">Naskah</a></p>
<div class="hero-mod"><div class="inner">
<span class="tag">${esc(m.kind.replace(/-/g, " "))} · ${esc(m.originRegion)}</span>
<h1>${esc(m.title)}</h1>
${m.alternateTitles.length ? `<p class="lede" style="font-style:italic">juga dikenal: ${esc(m.alternateTitles.join(" · "))}</p>` : ""}
${used.length ? `<p class="lede" style="margin-top:.6rem">${used.length} resep dalam korpus ini dikutip dari naskah ini.</p>` : `<p class="lede" style="margin-top:.6rem">Belum ada resep dalam korpus yang dikurasi dari naskah ini.</p>`}
<div class="stats">
  <div><b>${esc(m.era)}</b><span>Era</span></div>
  <div><b>${m.yearApprox ? `± ${m.yearApprox}` : "—"}</b><span>Tarikh</span></div>
  <div><b>${m.recipeCount === null ? "—" : nf(m.recipeCount)}</b><span>Resep dideklarasikan</span></div>
  <div><b>${used.length}</b><span>Dikutip di sini</span></div>
</div>
</div></div>

<h2>Tentang naskah</h2>
<p>${esc(m.summary)}</p>

<dl class="meta">
  <dt>Bahasa / aksara</dt><dd>${esc(m.language)} · ${esc(m.script)}</dd>
  <dt>Kustodian</dt><dd>${esc(m.custodian)}</dd>
  <dt>Catatan akses</dt><dd>${esc(m.accessNote)}</dd>
  ${m.plantCount !== null ? `<dt>Tumbuhan disebut</dt><dd>${nf(m.plantCount)}</dd>` : ""}
</dl>

<h2>Sumber digital</h2>
${
  href
    ? `<p><a href="${esc(href)}" rel="noopener">${esc(m.sourceLabel ?? "Halaman digitalisasi")} ↗</a><br><span style="font-size:.82rem;color:var(--muted)">Tautan ini menuju ${esc(m.title)} atau koleksi yang memuatnya, bukan ke beranda perpustakaan.</span></p>`
    : `<div class="note">Belum ada salinan digital yang dapat kami tunjukkan untuk naskah ini. Kami tidak menautkan ke beranda perpustakaan hanya supaya ada tautan.</div>`
}

<h2>Resep yang dikutip dari sini</h2>
${
  used.length
    ? `<ul class="grid">${used
        .map(
          (r) =>
            `<li><a class="card" href="../../resep/${r.id}/"><strong>${esc(r.title)}</strong><br><span style="font-size:.78rem;color:var(--muted)">${esc(r.indication)} · ${esc(ROUTE_LABEL[r.route])}</span><div class="chips" style="margin:.45rem 0 0"><span class="badge">${esc(CLINICAL_LABEL[r.clinicalStatus])}</span></div></a></li>`,
        )
        .join("")}</ul>`
    : `<p>Belum ada. Kesenjangan ini dicatat, bukan ditutup dengan resep karangan.</p>`
}
`;
  return layout({
    title: `${m.title} — naskah`,
    description: `${m.title}: ${m.era}, ${m.originRegion}. ${used.length} resep dalam korpus NUSAFLORA dikutip dari naskah ini.`,
    body: `${body}
${pitaFotoFlora(tanaman, "Tanaman dalam naskah ini")}`,
    active: "naskah/",
    depth: 2,
  });
}

function recipesIndex(): string {
  const byRoute = new Map<string, number>();
  for (const r of RECIPES)
    byRoute.set(r.route, (byRoute.get(r.route) ?? 0) + 1);

  /*
   * Judul tiap baris adalah tautan ke halaman resepnya. Versi sebelumnya
   * mencetak judul sebagai teks biasa — sehingga 108 halaman resep dibangun
   * tetapi tidak satu pun bisa dijangkau dari daftar ini. Halaman yang tidak
   * pernah ditautkan sama saja tidak ada.
   */
  const body = `
${modHero({
  tag: "Ramuan",
  title: `${nf(RECIPES.length)} resep, setiap satu bertitik sumber`,
  lede: "Setiap resep menyebut naskah asal, jalur pakai, dan status buktinya. Tidak ada yang dinaikkan menjadi terbukti hanya karena tertulis di naskah.",
  stats: [
    { v: RECIPES.length, l: "Resep", h: "terkurasi" },
    { v: MANUSCRIPTS.length, l: "Naskah sumber", h: "bukan blog" },
    { v: byRoute.size, l: "Jalur pakai", h: "dalam · luar · kumur" },
    {
      v: RECIPES.filter((r) => r.mantra).length,
      l: "Kutipan mantra",
      h: "dari naskah",
    },
  ],
})}
<div class="gulir-x">
<table>
<tr><th>Resep</th><th>Untuk</th><th>Jalur</th><th>Bukti</th></tr>
${RECIPES.slice(0, 300)
  .map(
    (r) =>
      `<tr class="linkable"><td><a class="cover" href="${r.id}/">${esc(r.title)}</a></td><td>${esc(r.indication)}</td><td>${esc(ROUTE_LABEL[r.route])}</td><td><span class="badge">${esc(CLINICAL_LABEL[r.clinicalStatus])}</span></td></tr>`,
  )
  .join("\n")}
</table>
</div>
<p style="font-size:.8rem;color:var(--muted);margin-top:.8rem">Menampilkan ${Math.min(300, RECIPES.length)} dari ${RECIPES.length} resep. Penyaring dan pencarian berjalan di aplikasi.</p>`;
  return layout({
    title: `${RECIPES.length} resep & ramuan`,
    description: `Daftar resep dalam korpus NUSAFLORA beserta naskah asal dan status buktinya.`,
    body,
    active: "resep/",
    up: "../",
  });
}

function lahanIndex(): string {
  const unesco = FARMING_PRACTICES.filter((p) => p.unesco).length;
  const regions = new Set(FARMING_PRACTICES.map((p) => p.region)).size;

  const body = `
${modHero({
  tag: "Lahan & petani",
  title: `${nf(FARMING_PRACTICES.length)} praktik lahan yang menjaga bahan tetap tumbuh`,
  lede: "Subak, tumpang sari, sasi, dan pranata mangsa. Masing-masing menyebut mekanismenya, bukan hanya namanya — dan menyebut batasnya juga.",
  stats: [
    { v: FARMING_PRACTICES.length, l: "Praktik", h: "tercatat" },
    { v: unesco, l: "Diakui UNESCO", h: "warisan dunia" },
    { v: regions, l: "Wilayah", h: "berbeda pranata" },
    { v: Object.keys(AGRONOMY).length, l: "Panduan tanam", h: "per spesies" },
  ],
})}
<ul class="grid">
${FARMING_PRACTICES.map(
  (p) =>
    `<li><a class="card" href="${p.id}/"><strong>${esc(p.name)}</strong>${p.localName ? ` <span style="font-size:.78rem;color:var(--muted);font-style:italic">${esc(p.localName)}</span>` : ""}<br><span class="badge">${esc(p.category)}</span>${p.unesco ? ' <span class="badge warn">UNESCO</span>' : ""}<p style="font-size:.82rem;color:var(--muted);margin:.5rem 0 0">${esc(p.summary)}</p><p style="font-size:.72rem;color:var(--leaf);margin:.5rem 0 0;font-weight:700">Baca mekanismenya →</p></a></li>`,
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

/**
 * Halaman satu praktik lahan.
 *
 * Halaman indeks sebelumnya hanya menampilkan ringkasan dalam kartu mati.
 * Praktik seperti subak punya mekanisme, langkah, batas, dan dasar bukti yang
 * semuanya sudah ada di data — dan itulah bagian yang berguna bagi petani
 * yang membacanya.
 */
function practicePage(p: (typeof FARMING_PRACTICES)[number]): string {
  const citations = p.citationIds
    .map((id) => CITATIONS.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const species = p.plantedWith
    .map((id) => FLORA.find((f) => f.id === id))
    .filter((f): f is NonNullable<typeof f> => Boolean(f));

  const body = `
<p class="eyebrow"><a href="../" style="text-decoration:none">Lahan</a></p>
<div class="hero-mod"><div class="inner">
<span class="tag">${esc(p.category)} · ${esc(p.region)}</span>
<h1>${esc(p.name)}</h1>
${p.localName ? `<p class="lede" style="font-style:italic">disebut juga ${esc(p.localName)}</p>` : ""}
<p class="lede" style="margin-top:.6rem">${esc(p.summary)}</p>
<div class="stats">
  <div><b>${esc(p.period.length > 18 ? p.period.split(/[—(]/)[0]!.trim() : p.period)}</b><span>Masa berlaku</span></div>
  <div><b>${p.steps.length}</b><span>Langkah</span></div>
  <div><b>${species.length}</b><span>Tanaman pendamping</span></div>
  <div><b>${p.unesco ? "UNESCO" : "—"}</b><span>Pengakuan</span></div>
</div>
</div></div>

<h2>Cara kerjanya</h2>
<p style="font-size:.82rem;color:var(--muted)">Masa berlaku: ${esc(p.period)}</p>
<p>${esc(p.mechanism)}</p>
<p>${esc(p.description)}</p>

<h2>Langkah</h2>
<ol class="steps">${p.steps.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>

${
  p.metrics.length
    ? `<h2>Angka yang dicatat</h2>
<div class="stat">${p.metrics
        .map(
          (x) =>
            `<div><b>${esc(String(x.value))}${x.unit ? ` <span style="font-size:.7rem;font-weight:600">${esc(x.unit)}</span>` : ""}</b><span>${esc(x.label)}</span></div>`,
        )
        .join("")}</div>`
    : ""
}

${
  species.length
    ? `<h2>Tanaman yang dipadukan</h2><div class="chips">${species
        .map(
          (f) =>
            `<a class="badge" href="../../spesies/${f.id}/">${esc(f.commonName)}</a>`,
        )
        .join("")}</div>`
    : ""
}

<h2>Manfaat iklim</h2>
<p>${esc(p.climateBenefit)}</p>

<h2>Batasnya</h2>
<div class="note">${p.limits.map((x) => esc(x)).join(" ")}</div>

<h2>Relevansi hari ini</h2>
<p>${esc(p.modernRelevance)}</p>

<h2>Dasar bukti</h2>
<p>${esc(p.evidence)}</p>
${
  citations.length
    ? `<ul>${citations
        .map(
          (c) =>
            `<li>${c.url ? `<a href="${esc(c.url)}" rel="noopener">${esc(c.title)} ↗</a>` : esc(c.title)}${c.publisher ? ` — <span style="color:var(--muted)">${esc(c.publisher)}</span>` : ""}</li>`,
        )
        .join("")}</ul>`
    : `<p style="color:var(--muted)">Belum ada sitasi yang tercantum untuk praktik ini.</p>`
}
${
  p.unescoDetail ? `<h2>Pengakuan UNESCO</h2><p>${esc(p.unescoDetail)}</p>` : ""
}
`;
  return layout({
    title: `${p.name} — praktik lahan`,
    description: `${p.name} (${p.region}): mekanisme, langkah, batas, dan dasar buktinya dalam korpus NUSAFLORA.`,
    body,
    active: "lahan/",
    depth: 2,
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

<h2>Tentang situs ini</h2>
<p>Halaman yang sedang Anda baca adalah salinan baca-saja dari korpus yang sama dengan aplikasinya. Setiap angka di sini dihitung dari data yang sama, bukan diketik ulang — itulah sebabnya daftar resep di sini dan di aplikasi tidak bisa berbeda.</p>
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

/**
 * Pita foto seluruh tanaman yang disebut sebuah halaman.
 *
 * Sama seperti `PitaFotoFlora` di aplikasi: halaman resep "Sayur Kelor" yang
 * tidak menampilkan kelor memaksa pembaca menebak dari nama. Setiap kartu
 * menautkan ke halaman spesiesnya, tempat atribusi lengkap berada.
 */
function pitaFotoFlora(
  ids: readonly (string | null | undefined)[],
  judul: string,
): string {
  const unik = [...new Set(ids.filter((x): x is string => Boolean(x)))].filter(
    (id) => FLORA.some((f) => f.id === id),
  );
  if (unik.length === 0) return "";

  return `<h2>${esc(judul)}</h2>
<ul class="grid">
${unik
  .map((id) => {
    const f = FLORA.find((x) => x.id === id);
    if (!f) return "";
    const foto = fotoFlora(id);
    const isi = foto
      ? `<img src="../../img/foto/foto-${id}.webp" alt="${esc(`${f.commonName} — foto oleh ${foto.kredit}, lisensi ${foto.lisensi}`)}" loading="lazy">`
      : `<img src="../../img/flora/ilustrasi-${id}.svg" alt="${esc(`Ilustrasi sintetis ${f.commonName}`)}" loading="lazy">`;
    return `<li><a class="card" href="../../spesies/${id}/">
  <div class="thumb">${isi}</div>
  <strong>${esc(f.commonName)}</strong><br><em style="color:var(--muted);font-size:.8rem">${esc(f.scientificName)}</em>
</a></li>`;
  })
  .join("\n")}
</ul>`;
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
  ${m ? `<dt>Naskah asal</dt><dd><a href="../../naskah/${m.id}/">${esc(m.title)}</a>${m.era ? ` · ${esc(m.era)}` : ""}</dd>` : ""}
  ${r.regionalContext ? `<dt>Konteks</dt><dd>${esc(r.regionalContext)}</dd>` : ""}
</dl>

<div class="note">
  <strong>Bukan resep obat.</strong> Catatan ini disalin dari naskah untuk keperluan literasi.
  Status buktinya <em>${esc(CLINICAL_LABEL[r.clinicalStatus])}</em>.
  Bagian ini tidak memuat dosis untuk penyakit tertentu maupun peringatan interaksi;
  keduanya ada di aplikasi lengkap, tempat setiap kalimat terhubung ke sumbernya.
</div>
`;
  const denganPita = `${body}
${pitaFotoFlora(
  r.ingredients.map((i) => i.floraId),
  "Tanaman dalam resep ini",
)}`;

  return layout({
    title: `${r.title} — resep Nusantara`,
    description: `${r.title} dari naskah ${m?.title ?? "Nusantara"}: bahan, cara membuat, dan status buktinya.`,
    body: denganPita,
    active: "resep/",
    depth: 2,
  });
}

/* ── Halaman interaksi ───────────────────────────────────────────────────── */

/**
 * Pemeriksa interaksi jamu & obat untuk situs publik.
 *
 * Aplikasi lengkap menghitung ini di server, dan karena itu halaman ini tidak
 * pernah ada di `docs/`. Padahal inilah fitur yang paling sering ditanyakan
 * relasi tenaga kesehatan — dan seluruh logikanya hanyalah pencocokan kata
 * terhadap aturan yang sudah dibekukan.
 *
 * Semua perhitungan terjadi di perangkat. Nama obat yang diminum seseorang
 * tidak dikirim ke mana pun, dan pemeriksaan tetap berjalan setelah halaman
 * dibuka sekali (luring).
 */
function interaksiPage(): string {
  const body = `
<p class="eyebrow"><a href="../" style="text-decoration:none">Beranda</a></p>
<h1>Periksa interaksi jamu &amp; obat</h1>
<p class="lede">Tulis obat yang sedang Anda minum, lalu lihat tanaman mana yang perlu diwaspadai. Pemeriksaan berjalan sepenuhnya di perangkat Anda — tidak ada yang dikirim ke server.</p>

<div class="alat-periksa">
  <label for="obat">Nama obat dokter</label>
  <div class="baris">
    <input id="obat" type="text" autocomplete="off" placeholder="misalnya: warfarin, amlodipin, aspirin" aria-describedby="petunjuk-obat">
    <button id="periksa" type="button">Periksa</button>
  </div>
  <p id="petunjuk-obat" class="petunjuk">Pakai nama generik bila tahu — "warfarin", bukan merek dagang. Beberapa obat boleh ditulis sekaligus, pisahkan dengan koma.</p>
</div>

<div id="hasil" aria-live="polite"></div>

<aside class="peringatan">
  <p><strong>Ini bukan alat diagnosis.</strong> Pemeriksaan memakai aturan yang tercatat di korpus NUSAFLORA, bukan basis data interaksi komersial. Aturan yang tidak tercatat berarti <em>belum diperiksa</em> — bukan berarti aman. Selalu konfirmasi ke apoteker atau dokter, terutama bila Anda minum obat pengencer darah, obat jantung, atau obat diabetes.</p>
  <p>Dalam keadaan darurat hubungi <strong>119</strong>.</p>
</aside>

<script src="../pwa/interaksi.js" defer></script>`;

  return layout({
    title: "Periksa interaksi jamu & obat",
    description:
      "Periksa potensi interaksi tanaman herbal dengan obat dokter. Peringatan MERAH/KUNING/HIJAU berbasis aturan korpus, dijalankan di perangkat Anda tanpa mengirim data.",
    body,
    active: "interaksi/",
    depth: 1,
    up: "../",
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
  for (const dir of [
    "spesies",
    "naskah",
    "resep",
    "lahan",
    "kebijakan",
    "tentang",
  ]) {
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

  /*
   * Ilustrasi cadangan WAJIB disalin.
   *
   * Setiap foto di situs ini memakai `onerror` yang menukarnya dengan
   * `img/flora/ilustrasi-<id>.svg` bila Commons tidak terjangkau. Sebelum ini,
   * berkas itu tidak pernah ada di `docs/` — jadi cadangannya sendiri 404, dan
   * pengunjung melihat kotak kosong. Cadangan yang tidak ada bukan cadangan.
   */
  await mkdir(join(OUT, "img", "foto"), { recursive: true });
  const FOTO_DIR = join(SRC_IMG, "foto");
  for (const nama of await readdir(FOTO_DIR)) {
    await copyFile(join(FOTO_DIR, nama), join(OUT, "img", "foto", nama));
  }

  await mkdir(join(OUT, "img", "flora"), { recursive: true });
  for (const f of FLORA) {
    await copyFile(
      join(SRC_IMG, "flora", `ilustrasi-${f.id}.svg`),
      join(OUT, "img", "flora", `ilustrasi-${f.id}.svg`),
    );
  }

  await write("", homePage());
  await write("spesies", speciesIndex());
  for (const f of FLORA) await write(join("spesies", f.id), speciesPage(f));
  await write("naskah", manuscriptsIndex());
  for (const m of MANUSCRIPTS)
    await write(join("naskah", m.id), manuscriptPage(m));
  await write("resep", recipesIndex());
  for (const r of RECIPES) await write(join("resep", r.id), recipePage(r));
  await write("lahan", lahanIndex());
  for (const p of FARMING_PRACTICES)
    await write(join("lahan", p.id), practicePage(p));
  await write("kebijakan", aboutPage());
  await write("kredit-foto", kreditPage());
  await write("interaksi", interaksiPage());

  /*
   * ── PWA untuk situs publik ────────────────────────────────────────────
   *
   * Sampai sekarang `docs/` hanya salinan baca-saja: tanpa manifest, tanpa
   * service worker. Akibatnya Chrome tidak pernah menawarkan "Instal
   * aplikasi", dan orang yang membuka tautan dari ponsel hanya mendapat tab
   * peramban biasa.
   *
   * Padahal seluruh isi situs ini statis. Justru inilah bagian yang paling
   * mudah dibuat luring: tidak ada akun, tidak ada API, tidak ada yang perlu
   * ditulis. Membiarkannya butuh jaringan adalah pilihan, bukan keterbatasan.
   */
  await writeFile(
    join(OUT, "manifest.webmanifest"),
    JSON.stringify(
      {
        name: "NUSAFLORA OS — Kitab Obat Nusantara",
        short_name: "NUSAFLORA",
        description:
          "Kitab obat Nusantara yang dapat ditelusuri: monograf, naskah, dan resep dengan sumbernya. Foto asli, atribusi lengkap.",
        lang: "id",
        dir: "ltr",
        id: BASE + "/",
        start_url: BASE + "/",
        scope: BASE + "/",
        display: "standalone",
        orientation: "any",
        background_color: "#0B3D2E",
        theme_color: "#0B3D2E",
        categories: ["health", "education", "books"],
        icons: [
          {
            src: BASE + "/icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: BASE + "/icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: BASE + "/icons/maskable-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "maskable",
          },
          {
            src: BASE + "/icons/maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
        shortcuts: [
          {
            name: "Kitab spesies",
            short_name: "Spesies",
            url: BASE + "/spesies/",
          },
          { name: "Resep", short_name: "Resep", url: BASE + "/resep/" },
          { name: "Naskah", short_name: "Naskah", url: BASE + "/naskah/" },
        ],
      },
      null,
      2,
    ),
    "utf8",
  );

  await mkdir(join(OUT, "pwa"), { recursive: true });
  await copyFile(join(ROOT, "public", "pwa", "pwa.js"), join(OUT, "pwa.js"));
  await copyFile(
    join(ROOT, "public", "pwa", "interaksi.js"),
    join(OUT, "pwa", "interaksi.js"),
  );

  await mkdir(join(OUT, "data"), { recursive: true });
  await copyFile(
    join(ROOT, "public", "data", "interaksi.json"),
    join(OUT, "data", "interaksi.json"),
  );

  await mkdir(join(OUT, "icons"), { recursive: true });
  for (const ikon of [
    "icon-192.png",
    "icon-512.png",
    "maskable-192.png",
    "maskable-512.png",
  ]) {
    await copyFile(
      join(ROOT, "public", "icons", ikon),
      join(OUT, "icons", ikon),
    );
  }

  /*
   * Service worker: simpan kerangka + seluruh halaman, lalu sajikan dari
   * cache lebih dulu.
   *
   * `cache.addAll` gagal SELURUHNYA bila satu berkas gagal — dan situs ini
   * punya 159 halaman plus 25 foto. Satu galat jaringan akan membuat cache
   * kosong tanpa penjelasan. Karena itu berkas diambil satu per satu dengan
   * `allSettled`, dan kegagalan sebagian tidak membatalkan sisanya.
   *
   * Strategi: network-first untuk navigasi (supaya pembaruan korpus cepat
   * terlihat), cache-first untuk aset statis. Versi cache memuat cap waktu
   * bangun sehingga deploy baru membuang cache lama.
   */
  const daftarHalaman = [
    "",
    "spesies/",
    ...FLORA.map((f) => `spesies/${f.id}/`),
    "naskah/",
    ...MANUSCRIPTS.map((m) => `naskah/${m.id}/`),
    "resep/",
    ...RECIPES.map((r) => `resep/${r.id}/`),
    "lahan/",
    ...FARMING_PRACTICES.map((p) => `lahan/${p.id}/`),
    "kebijakan/",
    "kredit-foto/",
  ].map((h) => `${BASE}/${h}`);

  const daftarAset = [
    `${BASE}/manifest.webmanifest`,
    `${BASE}/favicon.svg`,
    `${BASE}/icons/icon-192.png`,
    `${BASE}/icons/icon-512.png`,
    `${BASE}/img/hero-kitab.jpg`,
    ...FLORA.map((f) => `${BASE}/img/foto/foto-${f.id}.webp`),
  ];

  await writeFile(
    join(OUT, "sw.js"),
    `/* Dibangun oleh scripts/build-pages.ts — jangan disunting tangan. */
const VERSI = "nusaflora-${new Date().toISOString().slice(0, 13)}";
const HALAMAN = ${JSON.stringify(daftarHalaman, null, 0)};
const ASET = ${JSON.stringify(daftarAset, null, 0)};

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSI).then(async (cache) => {
      /*
       * Satu per satu, bukan addAll: satu foto yang gagal tidak boleh
       * membatalkan 184 berkas lain.
       */
      await Promise.allSettled(
        [...HALAMAN, ...ASET].map((url) =>
          fetch(url, { cache: "reload" }).then((res) => {
            if (res.ok) return cache.put(url, res);
          }),
        ),
      );
      await self.skipWaiting();
    }),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((kunci) =>
        Promise.all(kunci.filter((k) => k !== VERSI).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* Navigasi: jaringan dulu, cache sebagai jaring pengaman. */
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const salinan = res.clone();
          caches.open(VERSI).then((c) => c.put(req, salinan));
          return res;
        })
        .catch(() =>
          caches
            .match(req)
            .then((hit) => hit || caches.match("${BASE}/")),
        ),
    );
    return;
  }

  /* Aset: cache dulu, lalu jaringan. */
  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res.ok) {
          const salinan = res.clone();
          caches.open(VERSI).then((c) => c.put(req, salinan));
        }
        return res;
      });
    }),
  );
});
`,
    "utf8",
  );

  /*
   * ── Digital Asset Links ───────────────────────────────────────────────
   *
   * Berkas ini yang membuat APK membuka situs TANPA bilah alamat peramban.
   * Tanpanya, Trusted Web Activity tetap berjalan tetapi tampil seperti
   * Chrome yang disematkan — dan itu merusak kesan "aplikasi".
   *
   * Isinya pasangan paket + sidik sertifikat penandatangan. Sidik itu baru
   * diketahui setelah APK ditandatangani, jadi saat ini dibiarkan kosong
   * dan DIDOKUMENTASIKAN di PASANG-ANDROID.md: mengosongkannya diam-diam
   * akan membuat setiap orang bingung mengapa APK-nya tidak seperti aplikasi.
   */
  await mkdir(join(OUT, ".well-known"), { recursive: true });
  await writeFile(
    join(OUT, ".well-known", "assetlinks.json"),
    JSON.stringify(
      [
        {
          relation: ["delegate_permission/common.handle_all_urls"],
          target: {
            namespace: "android_app",
            package_name: "id.nusaflora.os",
            sha256_cert_fingerprints: [],
          },
        },
      ],
      null,
      2,
    ),
    "utf8",
  );

  await writeFile(join(OUT, ".nojekyll"), "", "utf8");
  await writeFile(
    join(OUT, "favicon.svg"),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="14" fill="#0B3D2E"/><path d="M32 41 L49 34 L32 56 L15 34 Z" fill="none" stroke="#C9A86A" stroke-width="2.4" stroke-linejoin="round"/><path d="M30 47 C17 41 8 26 13 5 C21 17 27 31 30 47 Z" fill="#F6F8F4"/><path d="M34 47 C47 41 56 26 51 5 C43 17 37 31 34 47 Z" fill="#F6F8F4"/></svg>`,
    "utf8",
  );

  const pages =
    6 +
    FLORA.length +
    MANUSCRIPTS.length +
    RECIPES.length +
    FARMING_PRACTICES.length;
  console.info(
    `Halaman statis dibangun: ${pages} (beranda, ${FLORA.length} spesies, ${MANUSCRIPTS.length} naskah, ${RECIPES.length} resep, ${FARMING_PRACTICES.length} praktik lahan, kebijakan, interaksi)`,
  );
  console.info(`Keluaran: ${OUT}`);
  console.info(`Pratinjau lokal: npx serve docs`);
  console.info(`Alamat publik: https://n30ak.github.io${BASE}/`);
}

await main();
