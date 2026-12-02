/**
 * NUSAFLORA OS — Geometri diagram papan cerita.
 *
 * SVG disimpan sebagai string murni, bukan JSX, dan SETIAP ELEMEN DITULIS
 * EKSPLISIT (tanpa loop atau interpolasi dinamis). Dua alasannya:
 *
 *  1. Berkas yang saya periksa secara visual adalah berkas yang sama yang
 *     dikirim ke browser. Kalau geometrinya dibangun oleh potongan kode,
 *     yang saya lihat dan yang dilihat pengguna bisa berbeda.
 *  2. Kalau gambarnya salah, kesalahannya kelihatan di sini — bukan
 *     tersembunyi di dalam perulangan.
 *
 * Semua nilai statis dan ditulis tangan; tidak ada masukan pengguna, sehingga
 * menyisipkannya sebagai HTML mentah tidak membuka celah.
 */

const KEPALA = `<svg viewBox="0 0 400 300" role="img" xmlns="http://www.w3.org/2000/svg">`;
const FONT = "system-ui,-apple-system,Segoe UI,sans-serif";

/* ── Bingkai: sudut, nomor bidikan, dan durasi ─────────────────────────── */
const BINGKAI_1 = `<g fill="none" stroke="#C9A86A" stroke-width="2">
<path d="M12 30 L12 12 L30 12"/><path d="M370 12 L388 12 L388 30"/>
<path d="M12 270 L12 288 L30 288"/><path d="M370 288 L388 288 L388 270"/></g>
<text x="26" y="46" fill="#C9A86A" font-size="13" font-weight="700" font-family="${FONT}" letter-spacing="2.5">BIDIKAN 1</text>
<rect x="292" y="26" width="84" height="26" rx="13" fill="#0B3D2E" opacity="0.92"/>
<text x="334" y="43" text-anchor="middle" fill="#F7F8F5" font-size="12" font-weight="700" font-family="${FONT}">00:45</text>`;

const BINGKAI_2 = `<g fill="none" stroke="#C9A86A" stroke-width="2">
<path d="M12 30 L12 12 L30 12"/><path d="M370 12 L388 12 L388 30"/>
<path d="M12 270 L12 288 L30 288"/><path d="M370 288 L388 288 L388 270"/></g>
<text x="26" y="46" fill="#C9A86A" font-size="13" font-weight="700" font-family="${FONT}" letter-spacing="2.5">BIDIKAN 2</text>
<rect x="292" y="26" width="84" height="26" rx="13" fill="#0B3D2E" opacity="0.92"/>
<text x="334" y="43" text-anchor="middle" fill="#F7F8F5" font-size="12" font-weight="700" font-family="${FONT}">00:40</text>`;

const BINGKAI_3 = `<g fill="none" stroke="#C9A86A" stroke-width="2">
<path d="M12 30 L12 12 L30 12"/><path d="M370 12 L388 12 L388 30"/>
<path d="M12 270 L12 288 L30 288"/><path d="M370 288 L388 288 L388 270"/></g>
<text x="26" y="46" fill="#C9A86A" font-size="13" font-weight="700" font-family="${FONT}" letter-spacing="2.5">BIDIKAN 3</text>
<rect x="292" y="26" width="84" height="26" rx="13" fill="#0B3D2E" opacity="0.92"/>
<text x="334" y="43" text-anchor="middle" fill="#F7F8F5" font-size="12" font-weight="700" font-family="${FONT}">01:00</text>`;

/* ═══════════════════════════════════════════════════════════════════════
   BIDIKAN 1 — Bedengan dan lima rimpang bibit
   Komposisi: tanah mengisi dua pertiga bawah, langit hanya pita tipis di
   atas. Sebelumnya langitnya terlalu luas sehingga gambarnya terasa kosong.
   ═══════════════════════════════════════════════════════════════════════ */
export const SVG_BEDENGAN = `${KEPALA}
<rect width="400" height="300" fill="#0B3D2E"/>
<rect y="86" width="400" height="214" fill="#3a2c22"/>
<path d="M0 150 Q200 112 400 150 L400 300 L0 300 Z" fill="#5b4636"/>
<path d="M0 186 Q200 152 400 186" stroke="#6b5342" stroke-width="10" fill="none" opacity="0.7"/>
<path d="M0 226 Q200 196 400 226" stroke="#6b5342" stroke-width="7" fill="none" opacity="0.45"/>

<g>
<ellipse cx="64" cy="200" rx="21" ry="10" fill="#c9a86a"/>
<circle cx="64" cy="190" r="5" fill="#8fbf6a"/>
<path d="M62 186 q4 -10 10 -13" stroke="#8fbf6a" stroke-width="2" fill="none"/>
</g>
<g>
<ellipse cx="138" cy="190" rx="21" ry="10" fill="#c9a86a"/>
<circle cx="138" cy="180" r="5" fill="#8fbf6a"/>
<path d="M136 176 q4 -10 10 -13" stroke="#8fbf6a" stroke-width="2" fill="none"/>
</g>
<g>
<ellipse cx="212" cy="182" rx="21" ry="10" fill="#c9a86a"/>
<circle cx="212" cy="172" r="5" fill="#8fbf6a"/>
<path d="M210 168 q4 -10 10 -13" stroke="#8fbf6a" stroke-width="2" fill="none"/>
</g>
<g>
<ellipse cx="286" cy="190" rx="21" ry="10" fill="#c9a86a"/>
<circle cx="286" cy="180" r="5" fill="#8fbf6a"/>
<path d="M284 176 q4 -10 10 -13" stroke="#8fbf6a" stroke-width="2" fill="none"/>
</g>
<g>
<ellipse cx="352" cy="204" rx="21" ry="10" fill="#c9a86a"/>
<circle cx="352" cy="194" r="5" fill="#8fbf6a"/>
<path d="M350 190 q4 -10 10 -13" stroke="#8fbf6a" stroke-width="2" fill="none"/>
</g>

<g transform="rotate(18 292 152)">
<rect x="288" y="78" width="8" height="88" rx="4" fill="#b98b52"/>
<rect x="286" y="70" width="12" height="12" rx="3" fill="#a4763f"/>
<path d="M289 166 q20 -8 34 6 l-5 15 l-29 -4 Z" fill="#9aa3a8"/>
<path d="M289 166 q20 -8 34 6" stroke="#c3ccd1" stroke-width="1.5" fill="none"/>
</g>
<g transform="rotate(18 292 152)">
<ellipse cx="292" cy="76" rx="12" ry="10" fill="#e0b48a"/>
<path d="M282 70 q10 -7 20 -1" stroke="#c99a70" stroke-width="1.8" fill="none"/>
<path d="M282 82 q10 5 20 -1" stroke="#c99a70" stroke-width="1.8" fill="none"/>
</g>

<text x="24" y="278" fill="#F7F8F5" font-size="10.5" font-family="${FONT}" opacity="0.7">5 rimpang bibit · jarak 20 cm · mata tunas ke atas</text>
${BINGKAI_1}
</svg>`;

/* ═══════════════════════════════════════════════════════════════════════
   BIDIKAN 2 — Rimpang diangkat; yang ditunjukkan adalah SERABUT yang utuh
   ═══════════════════════════════════════════════════════════════════════ */
export const SVG_PANEN = `${KEPALA}
<rect width="400" height="300" fill="#0B3D2E"/>
<rect y="112" width="400" height="188" fill="#3a2c22"/>
<path d="M0 176 Q200 150 400 176 L400 300 L0 300 Z" fill="#5b4636"/>
<path d="M0 214 Q200 194 400 214" stroke="#6b5342" stroke-width="9" fill="none" opacity="0.6"/>

<circle cx="200" cy="164" r="88" fill="none" stroke="#C9A86A" stroke-width="1.2" stroke-dasharray="4 8" opacity="0.4"/>

<path d="M164 176 q-12 34 -6 60" stroke="#e8dcc0" stroke-width="2.2" fill="none" opacity="0.85"/>
<path d="M180 180 q-8 38 -2 62" stroke="#e8dcc0" stroke-width="2.2" fill="none" opacity="0.85"/>
<path d="M200 182 q0 40 0 64" stroke="#e8dcc0" stroke-width="2.2" fill="none" opacity="0.85"/>
<path d="M220 180 q8 38 2 62" stroke="#e8dcc0" stroke-width="2.2" fill="none" opacity="0.85"/>
<path d="M236 176 q12 34 6 60" stroke="#e8dcc0" stroke-width="2.2" fill="none" opacity="0.85"/>

<ellipse cx="200" cy="150" rx="58" ry="30" fill="#d0a866"/>
<ellipse cx="170" cy="142" rx="21" ry="14" fill="#c9a86a"/>
<ellipse cx="228" cy="158" rx="21" ry="14" fill="#c9a86a"/>
<ellipse cx="200" cy="132" rx="18" ry="12" fill="#dab977"/>
<path d="M182 126 q16 -9 32 1" stroke="#b08a4e" stroke-width="2" fill="none" opacity="0.65"/>

<ellipse cx="124" cy="168" rx="27" ry="15" fill="#e0b48a"/>
<ellipse cx="276" cy="168" rx="27" ry="15" fill="#e0b48a"/>
<path d="M100 160 q-10 6 -6 14" stroke="#c99a70" stroke-width="2" fill="none"/>
<path d="M300 160 q10 6 6 14" stroke="#c99a70" stroke-width="2" fill="none"/>

<text x="24" y="278" fill="#F7F8F5" font-size="10.5" font-family="${FONT}" opacity="0.7">cabut perlahan · serabut utuh · tanah dibersihkan dengan tangan</text>
${BINGKAI_2}
</svg>`;

/* ═══════════════════════════════════════════════════════════════════════
   BIDIKAN 3 — Meracik: ukur → rebus → tuang
   Tiga tahap dibaca kiri ke kanan, karena satu bidikan 60 detik harus
   memperlihatkan urutan, bukan tiga benda berdiri sendiri.
   ═══════════════════════════════════════════════════════════════════════ */
export const SVG_RACIK = `${KEPALA}
<rect width="400" height="300" fill="#0B3D2E"/>
<rect y="150" width="400" height="150" fill="#241c15"/>
<rect x="20" y="238" width="360" height="8" rx="3" fill="#6b5342"/>
<rect x="20" y="246" width="360" height="54" fill="#160f0a"/>

<text x="66" y="140" text-anchor="middle" fill="#C9A86A" font-size="9.5" font-weight="700" font-family="${FONT}" letter-spacing="1.5">UKUR</text>
<rect x="46" y="150" width="40" height="76" rx="5" fill="none" stroke="#d8e6df" stroke-width="2"/>
<rect x="48" y="188" width="36" height="36" fill="#9fc4b4" opacity="0.6"/>
<path d="M46 150 h40" stroke="#d8e6df" stroke-width="2"/>
<line x1="46" y1="164" x2="64" y2="164" stroke="#d8e6df" stroke-width="1.4"/>
<line x1="46" y1="176" x2="64" y2="176" stroke="#d8e6df" stroke-width="1.4"/>
<line x1="46" y1="188" x2="58" y2="188" stroke="#d8e6df" stroke-width="1.4"/>
<ellipse cx="66" cy="236" rx="14" ry="6" fill="#d9b471"/>
<ellipse cx="66" cy="229" rx="11" ry="5" fill="#e6c78a"/>

<text x="200" y="140" text-anchor="middle" fill="#C9A86A" font-size="9.5" font-weight="700" font-family="${FONT}" letter-spacing="1.5">REBUS</text>
<path d="M152 236 q0 -64 48 -64 q48 0 48 64 Z" fill="#8a939a"/>
<path d="M152 236 q0 -64 48 -64 q48 0 48 64" stroke="#b6bfc5" stroke-width="2" fill="none"/>
<path d="M148 236 h104" stroke="#aab3ba" stroke-width="4" stroke-linecap="round"/>
<rect x="176" y="160" width="48" height="7" rx="3.5" fill="#aab3ba"/>
<path d="M186 146 q8 -14 0 -26" stroke="#d8e6df" stroke-width="2.2" fill="none" opacity="0.45"/>
<path d="M202 142 q8 -16 0 -30" stroke="#d8e6df" stroke-width="2.2" fill="none" opacity="0.35"/>
<path d="M218 146 q8 -14 0 -26" stroke="#d8e6df" stroke-width="2.2" fill="none" opacity="0.25"/>
<text x="200" y="112" text-anchor="middle" fill="#C9A86A" font-size="10" font-weight="700" font-family="${FONT}" letter-spacing="0.5">2 gelas · 10 menit</text>

<text x="336" y="140" text-anchor="middle" fill="#C9A86A" font-size="9.5" font-weight="700" font-family="${FONT}" letter-spacing="1.5">TUANG</text>
<path d="M310 158 h52 l-6 34 h-40 Z" fill="none" stroke="#d8e6df" stroke-width="2"/>
<path d="M313 176 h46 l-4 14 h-38 Z" fill="#b5763f" opacity="0.9"/>
<path d="M362 166 q14 6 0 18" stroke="#d8e6df" stroke-width="2" fill="none"/>
<path d="M330 150 q10 -14 0 -28" stroke="#d8e6df" stroke-width="2" fill="none" opacity="0.35"/>
<path d="M344 150 q10 -14 0 -28" stroke="#d8e6df" stroke-width="2" fill="none" opacity="0.25"/>

<path d="M104 214 h32" stroke="#C9A86A" stroke-width="1.5" stroke-dasharray="3 5" opacity="0.6"/>
<path d="M132 209 l7 5 l-7 5 Z" fill="#C9A86A" opacity="0.6"/>
<path d="M268 214 h32" stroke="#C9A86A" stroke-width="1.5" stroke-dasharray="3 5" opacity="0.6"/>
<path d="M296 209 l7 5 l-7 5 Z" fill="#C9A86A" opacity="0.6"/>

<text x="24" y="286" fill="#F7F8F5" font-size="10.5" font-family="${FONT}" opacity="0.7">irisan ± 1 ibu jari · takaran disebut · bukan pengganti obat dokter</text>
${BINGKAI_3}
</svg>`;

export const SVG_BIDIKAN: Readonly<Record<string, string>> = {
  "siapkan-lahan": SVG_BEDENGAN,
  "panen-rimpang": SVG_PANEN,
  "racik-jamu": SVG_RACIK,
};
