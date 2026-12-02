/**
 * Menulis satu ilustrasi hero untuk tiap modul ke public/img/hero/.
 *
 * ── MENGAPA DIBUAT, BUKAN DIFOTO ──────────────────────────────────────────
 * Hero sebuah modul menyampaikan SUASANA (kitab, lahan, laboratorium), bukan
 * menentukan identitas tumbuhan. Untuk keperluan itu ilustrasi buatan sendiri
 * justru lebih jujur daripada foto stok: tidak ada orang yang dapat salah
 * mengira ilustrasi itu foto spesimen, dan tidak ada lisensi pihak ketiga
 * yang harus ditanggung.
 *
 * Foto spesies di halaman identifikasi adalah urusan yang berbeda dan
 * diperlakukan berbeda — lihat docs/ASSETS-LISENSI.md.
 *
 * ── BAHASA BENTUKNYA ──────────────────────────────────────────────────────
 * Siluet botani besar di kanan (tempat teks tidak pernah duduk), satu berkas
 * cahaya tosca, dan butir-butir halus seperti serbuk sari. Semua modul
 * memakai kisi dan palet yang sama, hanya susunan siluetnya yang berbeda —
 * supaya tiga puluh dua halaman terasa satu keluarga tanpa perlu tiga puluh
 * dua gambar yang masing-masing digambar ulang.
 */
import { mkdirSync, writeFileSync } from "node:fs";

const TOSCA = "#3FBBC0";

/* Satu helai daun: dua lengkung yang bertemu di ujung, dengan tulang daun. */
function daun(x, y, panjang, lebar, putar, warna, opasitas) {
  const L = panjang;
  const W = lebar;
  return `<g transform="translate(${x} ${y}) rotate(${putar})" opacity="${opasitas}">
    <path d="M0 0 C${-W} ${-L * 0.24} ${-W * 0.86} ${-L * 0.78} 0 ${-L} C${W * 0.86} ${-L * 0.78} ${W} ${-L * 0.24} 0 0 Z" fill="${warna}"/>
    <path d="M0 -4 L0 ${-L + 6}" stroke="#0B3D2E" stroke-width="1.6" opacity=".45"/>
    <path d="M0 ${-L * 0.28} L${-W * 0.42} ${-L * 0.46} M0 ${-L * 0.28} L${W * 0.42} ${-L * 0.46}
             M0 ${-L * 0.48} L${-W * 0.36} ${-L * 0.64} M0 ${-L * 0.48} L${W * 0.36} ${-L * 0.64}"
          stroke="#0B3D2E" stroke-width="1.2" opacity=".35" fill="none"/>
  </g>`;
}

/* Rangkaian daun pada satu tangkai — bentuk paling khas tumbuhan obat. */
function tangkai(x, y, panjang, skala, putar, warna, opasitas) {
  const helai = [];
  const n = 6;
  for (let i = 0; i < n; i += 1) {
    const t = i / (n - 1);
    const yy = -t * panjang;
    const lebar = (0.34 + 0.66 * Math.sin(Math.PI * (0.25 + t * 0.6))) * skala;
    const p = 62 - t * 30;
    helai.push(daun(-lebar * 26, yy, 120 * skala * (1 - t * 0.35), 34 * skala * (1 - t * 0.3), -p, warna, opasitas));
    helai.push(daun(lebar * 26, yy, 120 * skala * (1 - t * 0.35), 34 * skala * (1 - t * 0.3), p, warna, opasitas));
  }
  return `<g transform="translate(${x} ${y}) rotate(${putar})">
    <path d="M0 0 C6 ${-panjang * 0.4} -4 ${-panjang * 0.75} 2 ${-panjang}" stroke="${warna}" stroke-width="3" opacity="${opasitas * 0.8}" fill="none"/>
    ${helai.join("")}
  </g>`;
}

function rimpang(x, y, s, warna) {
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${warna}" stroke-width="5" stroke-linecap="round" opacity=".34">
    <path d="M-90 14 C-58 -18 -22 18 12 -10 C40 -30 66 -12 84 6"/>
    <path d="M-46 4 C-38 22 -26 28 -14 22"/>
    <path d="M36 -6 C42 14 54 20 66 14"/>
    <path d="M-70 10 C-66 26 -56 32 -46 28"/>
  </g>`;
}
function buku(x, y, s, warna) {
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${warna}" stroke-width="4" stroke-linejoin="round" opacity=".38">
    <path d="M-96 0 C-62 -16 -24 -16 0 -3 C24 -16 62 -16 96 0 L96 58 C62 42 24 42 0 55 C-24 42 -62 42 -96 58 Z"/>
    <path d="M0 -3 L0 55"/>
    <path d="M-82 16 C-56 8 -22 10 -8 18 M-82 32 C-56 24 -22 26 -8 34"/>
    <path d="M82 16 C56 8 22 10 8 18 M82 32 C56 24 22 26 8 34"/>
  </g>`;
}
function kisi(x, y, s, warna) {
  const garis = [];
  for (let i = -140; i <= 140; i += 22) garis.push(`M${i} -140 L${i + 280} 140`);
  for (let i = -140; i <= 140; i += 22) garis.push(`M${i} 140 L${i + 280} -140`);
  return `<g transform="translate(${x} ${y}) scale(${s})" stroke="${warna}" stroke-width="1.1" opacity=".13">${garis
    .map((d) => `<path d="${d}"/>`)
    .join("")}</g>`;
}
/* Serbuk halus: memberi tekstur tanpa mengganggu teks. */
function serbuk(warna) {
  const titik = [];
  for (let i = 0; i < 46; i += 1) {
    const x = 620 + ((i * 137) % 560);
    const y = 40 + ((i * 89) % 330);
    const r = 1.1 + ((i * 7) % 10) / 9;
    titik.push(`<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="${warna}" opacity="${(0.10 + ((i % 5) * 0.05)).toFixed(2)}"/>`);
  }
  return titik.join("");
}
/* Lengkung cahaya: satu sapuan tipis agar latar tidak terasa datar. */
function cahaya() {
  return `<path d="M620 400 C760 250 980 120 1200 40" stroke="${TOSCA}" stroke-width="1.2" opacity=".18" fill="none"/>
          <path d="M700 400 C840 270 1040 160 1200 100" stroke="${TOSCA}" stroke-width="1" opacity=".1" fill="none"/>`;
}

const MODUL = {
  kitab: (c) => `${tangkai(1060, 400, 330, 1.5, -14, c, 0.2)}${tangkai(880, 400, 250, 1.05, 20, c, 0.12)}${buku(300, 200, 1.15, c)}`,
  naskah: (c) => `${buku(290, 210, 1.05, c)}${tangkai(1080, 400, 300, 1.35, -8, c, 0.18)}${kisi(900, 120, 1.2, c)}`,
  resep: (c) => `${rimpang(980, 210, 1.1, c)}${tangkai(830, 400, 220, 0.95, 26, c, 0.14)}${serbuk(c)}`,
  lahan: (c) => `${kisi(950, 200, 1.35, c)}${rimpang(300, 260, 0.9, c)}${tangkai(1120, 400, 260, 1.15, -10, c, 0.16)}`,
  konservasi: (c) => `${kisi(920, 190, 1.45, c)}${tangkai(1080, 400, 300, 1.3, -16, c, 0.18)}${serbuk(c)}`,
  interaksi: (c) => `${tangkai(1090, 400, 280, 1.25, -12, c, 0.17)}${kisi(880, 180, 1.15, c)}${rimpang(330, 250, 0.8, c)}`,
  riset: (c) => `${buku(300, 200, 1, c)}${kisi(980, 200, 1.3, c)}${serbuk(c)}`,
  data: (c) => `${kisi(880, 200, 1.5, c)}${kisi(1120, 320, 0.85, c)}${serbuk(c)}`,
  default: (c) => `${tangkai(1090, 400, 270, 1.2, -10, c, 0.16)}${kisi(900, 200, 1.2, c)}${serbuk(c)}`,
};

mkdirSync("public/img/hero", { recursive: true });
let n = 0;

for (const [nama, gambar] of Object.entries(MODUL)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 400" width="1200" height="400">
  <defs>
    <linearGradient id="latar" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0A382A"/>
      <stop offset="48%" stop-color="#0B3D2E"/>
      <stop offset="100%" stop-color="#14573F"/>
    </linearGradient>
    <radialGradient id="cahaya" cx="80%" cy="8%" r="70%">
      <stop offset="0%" stop-color="${TOSCA}" stop-opacity=".34"/>
      <stop offset="55%" stop-color="${TOSCA}" stop-opacity=".05"/>
      <stop offset="100%" stop-color="${TOSCA}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="pudar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#0B3D2E" stop-opacity=".92"/>
      <stop offset="46%" stop-color="#0B3D2E" stop-opacity=".30"/>
      <stop offset="100%" stop-color="#0B3D2E" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="400" fill="url(#latar)"/>
  <rect width="1200" height="400" fill="url(#cahaya)"/>
  ${gambar(TOSCA)}
  ${cahaya()}
  <rect width="700" height="400" fill="url(#pudar)"/>
</svg>`;
  writeFileSync(`public/img/hero/${nama}.svg`, svg);
  n += 1;
}
console.info(`${n} hero modul ditulis ke public/img/hero/`);
