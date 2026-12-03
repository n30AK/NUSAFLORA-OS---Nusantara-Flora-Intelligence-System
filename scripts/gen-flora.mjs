/**
 * NUSAFLORA OS — gambar flora "fotografis" untuk kartu dan hero spesies.
 *
 * ═════════════════════════════════════════════════════════════════════════
 *  INI ILUSTRASI SINTETIS. BUKAN FOTO. SETIAP TEMPAT YANG MEMAKAINYA WAJIB
 *  MENGATAKAN BEGITU.
 * ═════════════════════════════════════════════════════════════════════════
 *
 * ── MENGAPA LABELNYA BUKAN PILIHAN, TETAPI KEWAJIBAN ─────────────────────
 * `src/lib/codex/media.ts` menulis aturan yang berlaku untuk seluruh aplikasi:
 * kreasi model boleh dipajang sebagai ILUSTRASI, wajib berlabel, dan DILARANG
 * dipakai pada halaman identifikasi, dosis, atau keselamatan. Alasannya bukan
 * formalitas: gambar yang tampak seperti foto TETAPI digambar dari deskripsi
 * morfologi bisa salah warna, salah bentuk, dan salah proporsi — dan pembaca
 * yang memakai aplikasi ini untuk mengenali tanaman obat tidak punya cara
 * mengetahui bahwa ia sedang melihat tebakan.
 *
 * Karena itu, di sini:
 *   1. setiap berkas diberi nama `ilustrasi-*`, bukan `foto-*`;
 *   2. setiap pemakaian di antarmuka membawa lencana "Ilustrasi sintetis";
 *   3. komponennya menolak tampil di halaman dosis/keselamatan.
 *
 * ── BAGAIMANA GAMBARNYA DIBUAT ───────────────────────────────────────────
 * Bentuk daun, tepi, dan pertulangan dibaca dari data morfologi korpus — bukan
 * dikarang. Spesies yang hanya punya data rimpang digambar sebagai rimpang,
 * bukan sebagai daun karangan.
 *
 * ── BAHASA VISUALNYA ─────────────────────────────────────────────────────
 * Bukan ikon datar. Yang dipakai di sini adalah lapisan bayangan, sorotan,
 * butir cahaya, dan kedalaman bidang (blur pada latar) — teknik yang membuat
 * mata membacanya sebagai foto makro, bukan sebagai vektor. Hasilnya tetap
 * bukan foto; lihat label di atas.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { readFileSync } from "node:fs";

const KELUAR = "public/img/flora";

/* ── Bentuk daun dari data, bukan dari imajinasi ────────────────────────── */
const BENTUK = {
  lanset: "M0 0 C-0.30 -0.16 -0.34 -0.52 0 -1 C0.34 -0.52 0.30 -0.16 0 0 Z",
  eliptik: "M0 0 C-0.46 -0.20 -0.50 -0.58 0 -1 C0.50 -0.58 0.46 -0.20 0 0 Z",
  telur: "M0 0 C-0.34 -0.10 -0.56 -0.52 0 -1 C0.56 -0.52 0.34 -0.10 0 0 Z",
  hati: "M0 0 C-0.52 -0.12 -0.62 -0.62 0 -1 C0.62 -0.62 0.52 -0.12 0 0 Z",
  segitiga: "M0 0 L-0.62 -0.86 L0 -1 L0.62 -0.86 Z",
  memanjang: "M0 0 C-0.16 -0.24 -0.18 -0.72 0 -1 C0.18 -0.72 0.16 -0.24 0 0 Z",
  majemuk: "M0 0 C-0.30 -0.16 -0.34 -0.52 0 -1 C0.34 -0.52 0.30 -0.16 0 0 Z",
};

/* Warna: hijau daun yang bervariasi, bukan satu hijau rata. */
function pilihHijau(nama) {
  const palet = {
    "hijau-tua": ["#1B3A22", "#2E5B2E", "#3F7A34"],
    "hijau-muda": ["#2C5223", "#4C8A34", "#79B04A"],
    mengkilap: ["#12331E", "#255D2B", "#4E9A46"],
    "hijau-kebiruan": ["#1C3A33", "#2F6252", "#528E72"],
  };
  return palet[nama] ?? palet["hijau-tua"];
}

/* ── Satu helai daun: isi bergradien + tulang + tepi ─────────────────────── */
function daun(id, x, y, panjang, lebar, putar, warna, { bergerigi = false, urat = "menyirip" } = {}) {
  const [gelap, , terang] = warna;
  const jalur = BENTUK[lebar] ?? BENTUK.lanset;
  const skala = `translate(${x} ${y}) rotate(${putar}) scale(${panjang} ${panjang})`;

  /*
   * Semua koordinat di dalam grup ini berada dalam satuan 0..1, karena grup
   * diskalakan sebesar `panjang`. Artinya lebar garis juga harus ditulis
   * sebagai pecahan — dulu ditulis `${panjang * 0.012}` (mis. 5,6), lalu
   * dikalikan 470 oleh `scale()`, dan hasilnya gumpalan hijau raksasa alih-alih
   * daun. Sekarang 0.010 berarti 1/100 tinggi daun, berapa pun ukurannya.
   */
  const TEBAL_URAT = 0.009;
  const TEBAL_TULANG = 0.013;
  const TEBAL_TEPI = 0.007;

  // Tulang daun.
  let uratSvg = `<path d="M0 0 L0 -0.95" stroke="${terang}" stroke-opacity=".55" stroke-width="${TEBAL_TULANG}" fill="none"/>`;
  if (urat === "menyirip") {
    for (let i = 1; i <= 6; i += 1) {
      const t = i / 7;
      const yy = -t;
      const w = 0.30 * Math.sin(Math.PI * (0.15 + t * 0.8));
      uratSvg += `<path d="M0 ${yy} L${-w} ${yy - 0.09} M0 ${yy} L${w} ${yy - 0.09}" stroke="${terang}" stroke-opacity=".38" stroke-width="${TEBAL_URAT}" fill="none"/>`;
    }
  } else if (urat === "sejajar") {
    for (const f of [-0.5, -0.25, 0.25, 0.5]) {
      uratSvg += `<path d="M${f * 0.22} 0 L${f * 0.10} -0.9" stroke="${terang}" stroke-opacity=".34" stroke-width="${TEBAL_URAT}" fill="none"/>`;
    }
  } else {
    for (let i = 0; i < 5; i += 1) {
      const a = (-100 + i * 40) * (Math.PI / 180);
      uratSvg += `<path d="M0 0 L${Math.cos(a) * 0.42} ${Math.sin(a) * 0.42}" stroke="${terang}" stroke-opacity=".36" stroke-width="${TEBAL_URAT}" fill="none"/>`;
    }
  }

  // Tepi bergerigi: gigi kecil di sepanjang tepi, bukan garis lurus.
  let tepiSvg = "";
  if (bergerigi) {
    tepiSvg = `<path d="${jalur}" fill="none" stroke="${terang}" stroke-opacity=".5" stroke-width="${TEBAL_TEPI}" stroke-dasharray="0.022 0.014"/>`;
  }

  /*
   * Urat dan sorotan DIPOTONG dengan clipPath sebatas bentuk daun. Tanpa ini,
   * urat menyirip menembus keluar tepi dan daun terlihat seperti digambar
   * tangan oleh anak kecil — garis-garis yang mengambang di luar bentuk.
   */
  const potong = `potong-${id}-${Math.round(x)}-${Math.round(y)}-${putar}`;
  return `<g transform="${skala}">
    <defs><clipPath id="${potong}"><path d="${jalur}"/></clipPath></defs>
    <path d="${jalur}" fill="url(#daun-${id})"/>
    <g clip-path="url(#${potong})">
      ${tepiSvg}
      ${uratSvg}
      <ellipse cx="-0.10" cy="-0.62" rx="0.085" ry="0.26" fill="#ffffff" opacity=".13" transform="rotate(-16 -0.1 -0.62)"/>
    </g>
    <path d="${jalur}" fill="none" stroke="${gelap}" stroke-opacity=".45" stroke-width="0.005"/>
  </g>`;
}

/* ── Rimpang: untuk spesies yang datanya rimpang, bukan daun ─────────────── */
function rimpang(id, warna) {
  const [gelap, tengah, terang] = warna;
  return `<g>
    <path d="M170 300 C250 250 330 330 430 280 C510 240 590 300 690 260 C760 232 830 268 870 250"
      fill="none" stroke="${tengah}" stroke-width="62" stroke-linecap="round" opacity=".95"/>
    <path d="M170 300 C250 250 330 330 430 280 C510 240 590 300 690 260 C760 232 830 268 870 250"
      fill="none" stroke="${terang}" stroke-width="20" stroke-linecap="round" opacity=".35"/>
    <path d="M250 286 C300 258 350 320 402 292" fill="none" stroke="${gelap}" stroke-width="7" opacity=".5"/>
    <path d="M560 292 C610 262 660 316 712 282" fill="none" stroke="${gelap}" stroke-width="7" opacity=".5"/>
    ${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${210 + i * 118}" cy="${300 - (i % 3) * 16}" r="${9 + (i % 4) * 3}" fill="${gelap}" opacity=".35"/>`).join("")}
  </g>`;
}

/* ── Data: dibaca dari korpus, bukan dari daftar terpisah ────────────────── */
const korpus = readFileSync("src/lib/codex/flora.ts", "utf8");
const blok = [...korpus.matchAll(/id: "(sp-[a-z-]+)"([\s\S]*?)\n  \},/g)];

function ambil(t, kunci) {
  const m = t.match(new RegExp(`${kunci}: "([^"]*)"`));
  return m ? m[1] : null;
}

const spesies = blok.map(([, id, isi]) => {
  const leaf = ambil(isi, "leaf");
  const rhizome = ambil(isi, "rhizome");
  const lifeForm = ambil(isi, "lifeForm") ?? "";
  const nama = ambil(isi, "commonName") ?? id;
  let bentuk = "lanset";
  let tepi = "rata";
  let urat = "menyirip";
  if (leaf) {
    if (/majemuk/i.test(leaf)) bentuk = "majemuk";
    else if (/hati/i.test(leaf)) bentuk = "hati";
    else if (/eliptik/i.test(leaf)) bentuk = "eliptik";
    else if (/bulat telur|telur/i.test(leaf)) bentuk = "telur";
    else if (/segitiga/i.test(leaf)) bentuk = "segitiga";
    else if (/lanset|memanjang/i.test(leaf)) bentuk = "lanset";
    if (/bergerigi|bergigi/i.test(leaf)) tepi = "bergerigi";
    if (/sejajar/i.test(leaf)) urat = "sejajar";
    else if (/menjari/i.test(leaf)) urat = "menjari";
  }
  const rimpangSaja = !leaf && Boolean(rhizome);
  return { id, nama, leaf, bentuk, tepi, urat, rimpangSaja, lifeForm };
});

mkdirSync(KELUAR, { recursive: true });

for (const s of spesies) {
  const warna = pilihHijau(/mengkilap/i.test(s.leaf ?? "") ? "mengkilap" : "hijau-tua");
  const [gelap, tengah] = warna;

  // Latar: hijau gelap yang gosong di tepi + butir cahaya = kedalaman bidang.
  const latar = `
    <defs>
      <radialGradient id="latar-${s.id}" cx="46%" cy="34%" r="76%">
        <stop offset="0%" stop-color="#3E5B33"/>
        <stop offset="46%" stop-color="#22351D"/>
        <stop offset="100%" stop-color="#0C150A"/>
      </radialGradient>
      <linearGradient id="daun-${s.id}" x1="0" y1="1" x2="0.72" y2="0">
        <stop offset="0%" stop-color="${gelap}"/>
        <stop offset="52%" stop-color="${tengah}"/>
        <stop offset="100%" stop-color="${warna[2]}"/>
      </linearGradient>
      <filter id="lembut-${s.id}"><feGaussianBlur stdDeviation="16"/></filter>
    </defs>
    <rect width="900" height="600" fill="url(#latar-${s.id})"/>
    <!-- Daun latar, diblur: meniru kedalaman bidang foto makro. -->
    <g filter="url(#lembut-${s.id})" opacity=".55">
      ${daun(s.id, 700, 560, 420, 0.5, -34, warna, { urat: s.urat })}
      ${daun(s.id, 120, 590, 380, 0.45, 28, warna, { urat: s.urat })}
    </g>`;

  const butir = Array.from({ length: 54 }, (_, i) => {
    const x = 40 + ((i * 173) % 830);
    const y = 30 + ((i * 97) % 540);
    const r = 0.7 + ((i * 13) % 17) / 11;
    return `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="#EAF6D0" opacity="${(0.06 + ((i % 6) * 0.035)).toFixed(2)}"/>`;
  }).join("");

  const isi = s.rimpangSaja
    ? `${rimpang(s.id, ["#5A3A16", "#A9702A", "#D9A24A"])}`
    : `
      <!-- Daun utama: besar, jelas, memenuhi bingkai. -->
      ${daun(s.id, 430, 560, 470, s.bentuk, -16, warna, { urat: s.urat, bergerigi: s.tepi === "bergerigi" })}
      ${daun(s.id, 560, 520, 330, s.bentuk, 26, warna, { urat: s.urat, bergerigi: s.tepi === "bergerigi" })}
      ${daun(s.id, 300, 500, 250, s.bentuk, -46, warna, { urat: s.urat, bergerigi: s.tepi === "bergerigi" })}
    `;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600" width="900" height="600">
  ${latar}
  ${isi}
  ${butir}
  <!-- Vignette: sudut menggelap, seperti lensa. -->
  <rect width="900" height="600" fill="url(#vignette-${s.id})"/>
  <defs>
    <radialGradient id="vignette-${s.id}" cx="50%" cy="48%" r="72%">
      <stop offset="60%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#000000" stop-opacity=".45"/>
    </radialGradient>
  </defs>
</svg>`;

  writeFileSync(`${KELUAR}/ilustrasi-${s.id}.svg`, svg);
}

console.info(`${spesies.length} ilustrasi flora ditulis ke ${KELUAR}/`);
console.info(`  berdaun: ${spesies.filter((s) => !s.rimpangSaja).length} · rimpang: ${spesies.filter((s) => s.rimpangSaja).length}`);
