/**
 * NUSAFLORA OS — ilustrasi botanis dari data morfologi.
 *
 * ── MENGAPA BUKAN FOTO ────────────────────────────────────────────────────
 * Halaman spesies dulu menampilkan kotak bergaris putus-putus berisi teks
 * "Ilustrasi botanis: …". Kotak kosong adalah tanda paling jelas bahwa sebuah
 * antarmuka belum selesai: ia memberi tahu pembaca bahwa ada yang seharusnya
 * ada di situ, lalu tidak memberikannya.
 *
 * Menggantinya dengan foto bukan pilihan. Kebijakan aset (`docs/ASSETS-
 * LISENSI.md`) melarang membundel gambar yang tidak boleh didistribusikan
 * ulang, dan foto tanaman dari web hampir selalu begitu. Membuat foto dengan
 * model gambar juga bukan jawaban: bentuk daun tiap spesies berbeda, dan
 * gambar yang "mirip" adalah klaim morfologi yang tidak dapat dipertanggung-
 * jawabkan.
 *
 * Yang bisa dipertanggungjawabkan adalah **gambar dari data**: korpus sudah
 * menyimpan deskripsi daun dalam bahasa manusia ("lanset, tepi rata,
 * pertulangan menyirip"). Bentuk, tepi, dan pertulangan di sini dibaca dari
 * teks itu. Bila datanya tidak ada, tidak ada gambar — dan di situlah
 * pembaca melihat sesuatu yang jujur: ketiadaan data, bukan kotak kosong.
 *
 * Tidak ada SVG yang disalin dari mana pun. Semua jalur dihitung di sini.
 */

import { useId } from "react";

/** Bentuk dasar helai daun. */
export type LeafShape =
  | "lanset"
  | "eliptik"
  | "telur"
  | "hati"
  | "memanjang"
  | "majemuk"
  | "segitiga";

/** Tepi helai. */
export type LeafMargin = "rata" | "bergerigi" | "berlekuk";

/** Pola pertulangan. */
export type LeafVenation = "menyirip" | "sejajar" | "menjari";

/** Warna daun dari data (bila ada). */
export type LeafHue = "hijau-tua" | "hijau-muda" | "hijau-mengkilap" | "hijau-kebiruan";

export interface LeafSignature {
  readonly shape: LeafShape;
  readonly margin: LeafMargin;
  readonly venation: LeafVenation;
  readonly hue: LeafHue;
}

/**
 * Jembatan dari istilah Latin di `leafSignature` domain menuju bentuk gambar.
 * Hanya dipakai sebagai cadangan ketika deskripsi bebas tidak tersedia.
 */
export const LEAF_SHAPE_FROM_DOMAIN: Readonly<Record<string, LeafShape>> = {
  lanceolate: "lanset",
  elliptic: "eliptik",
  oblong: "memanjang",
  ovate: "telur",
  heart: "hati",
  triangular: "segitiga",
};

/**
 * Terjemahkan `leafSignature` domain (istilah Latin) menjadi tanda gambar.
 *
 * Ini satu-satunya tempat penerjemahan itu dilakukan. Sebelumnya dua halaman
 * menulisnya ulang, dan salinan kedua lupa memetakan hue sehingga daun yang
 * seharusnya hijau muda tergambar hijau tua.
 */
export function leafFromDomainSignature(sig: {
  shape: string;
  margin: "entire" | "serrate" | "crenate";
  venation: "pinnate" | "parallel" | "palmate";
  hue: "dark-green" | "light-green" | "glossy-green" | "reddish";
}): LeafSignature {
  return {
    shape: LEAF_SHAPE_FROM_DOMAIN[sig.shape] ?? "telur",
    margin: sig.margin === "serrate" ? "bergerigi" : sig.margin === "crenate" ? "berlekuk" : "rata",
    venation:
      sig.venation === "parallel" ? "sejajar" : sig.venation === "palmate" ? "menjari" : "menyirip",
    hue:
      sig.hue === "light-green"
        ? "hijau-muda"
        : sig.hue === "glossy-green"
          ? "hijau-mengkilap"
          : sig.hue === "reddish"
            ? "hijau-kebiruan"
            : "hijau-tua",
  };
}

/**
 * Baca ciri daun dari deskripsi bebas korpus.
 *
 * Fungsi ini sengaja konservatif: kata yang tidak dikenali **tidak**
 * diterjemahkan menjadi bentuk default. Lebih baik tidak ada gambar daripada
 * gambar yang salah. Itulah sebabnya hasilnya `null` untuk teks yang tidak
 * memuat ciri yang bisa dipetakan.
 */
export function readLeafSignature(text: string | undefined): LeafSignature | null {
  if (!text) return null;
  const t = text.toLowerCase();

  let shape: LeafShape | undefined;
  if (/\blanset\b/.test(t)) shape = "lanset";
  else if (/\beliptik\b/.test(t)) shape = "eliptik";
  else if (/\bbulat telur\b|\btelur\b|\bovate\b/.test(t)) shape = "telur";
  else if (/\bhati\b|\bjantung\b/.test(t)) shape = "hati";
  else if (/\bmemanjang\b|\boblong\b/.test(t)) shape = "memanjang";
  else if (/\bsegitiga\b|\btriangular\b/.test(t)) shape = "segitiga";

  // Daun majemuk punya siluet sendiri (tiga helai), jadi diperiksa lebih dulu.
  if (/\bmajemuk\b/.test(t)) shape = "majemuk";

  // Bentuk yang tidak punya siluet jelas tidak digambar. Lebih baik tidak
  // ada gambar daripada bentuk yang dikarang.
  if (!shape) return null;

  const margin: LeafMargin = /gerigi|bergerigi|bergigi|berduri/.test(t)
    ? "bergerigi"
    : /lekuk|berlekuk|berombak|bergelombang/.test(t)
      ? "berlekuk"
      : "rata";

  // "bertulang menjari" dan "pertulangan menjari" sama-sama menjari; versi
  // pertama hanya mengenali yang pertama, sehingga lada (pertulangan
  // menjari) tergambar menyirip.
  const venation: LeafVenation = /sejajar/.test(t)
    ? "sejajar"
    : /menjari/.test(t)
      ? "menjari"
      : "menyirip";

  const hue: LeafHue = /mengkilap|mengilap|licin|glossy/.test(t)
    ? "hijau-mengkilap"
    : /kebiruan|biru/.test(t)
      ? "hijau-kebiruan"
      : /muda/.test(t)
        ? "hijau-muda"
        : "hijau-tua";

  return { shape, margin, venation, hue };
}

/* ── Warna ────────────────────────────────────────────────────────────────
 * Diambil dari palet yang sama dengan antarmuka, dengan dua tingkat supaya
 * daun tidak terbaca sebagai bidang warna datar.
 */
const HUE: Record<LeafHue, { fill: string; edge: string; vein: string }> = {
  "hijau-tua": { fill: "#1B7A4D", edge: "#0B3D2E", vein: "#0B3D2E" },
  "hijau-muda": { fill: "#4FA97C", edge: "#1B7A4D", vein: "#1B7A4D" },
  "hijau-mengkilap": { fill: "#2F9E68", edge: "#0B3D2E", vein: "#14563A" },
  "hijau-kebiruan": { fill: "#3D8A7A", edge: "#0B3D2E", vein: "#12564A" },
};

/* ── Siluet ───────────────────────────────────────────────────────────────
 * Setiap bentuk ditulis sebagai jalur yang menutup dari pangkal (tengah
 * bawah, 100,168) ke ujung (tengah atas, 100,20). Lebar maksimum dan
 * ketinggian lekukan membedakan spesies — itulah yang membuat gambar ini
 * berguna, bukan sekadar hiasan.
 */
const SILHOUETTE: Record<LeafShape, string> = {
  // Sempit dan panjang, pangkal menyempit: khas Curcuma/Zingiber.
  lanset:
    "M100,170 C84,144 70,108 74,74 C77,48 90,30 100,22 C110,30 123,48 126,74 C130,108 116,144 100,170 Z",
  // Lebar di tengah, ujung dan pangkal membulat.
  eliptik:
    "M100,170 C62,148 46,114 48,88 C51,56 74,28 100,20 C126,28 149,56 152,88 C154,114 138,148 100,170 Z",
  // Pangkal lebar membulat, ujung runcing — daun telur.
  telur:
    "M100,168 C68,150 48,124 50,96 C53,62 76,26 100,20 C124,26 147,62 150,96 C152,124 132,150 100,168 Z",
  // Berlekuk di pangkal seperti hati: dua lobus membulat di bawah.
  hati:
    "M100,168 C96,150 84,140 70,132 C50,120 40,100 44,80 C49,52 72,28 100,22 C128,28 151,52 156,80 C160,100 150,120 130,132 C116,140 104,150 100,168 Z",
  // Panjang ramping dengan sisi hampir sejajar (oblong).
  memanjang:
    "M100,170 C86,150 76,118 76,84 C76,56 88,32 100,22 C112,32 124,56 124,84 C124,118 114,150 100,170 Z",
  // Segitiga: pangkal lebar, menyempit tajam ke ujung (mis. sirih).
  segitiga:
    "M100,170 C78,150 52,124 46,100 C42,78 58,44 100,20 C142,44 158,78 154,100 C148,124 122,150 100,170 Z",
  // Tiga helai: daun majemuk (mis. Moringa).
  majemuk:
    "M100,168 C74,146 58,116 60,86 C63,52 82,24 100,20 C118,24 137,52 140,86 C142,116 126,146 100,168 Z",
};

/**
 * Gerigi tepi.
 *
 * Dua percobaan sebelumnya menghitung posisi gigi dengan rumus sendiri, dan
 * keduanya menghasilkan garis kecil yang melayang **di luar** helai — terlihat
 * seperti serpihan, bukan tepi daun. Akar masalahnya: rumus tidak pernah
 * persis sama dengan jalur siluet.
 *
 * Sekarang gigi digambar dengan menebalkan jalur siluet itu sendiri memakai
 * pola garis putus. Karena memakai jalur yang sama, ia mustahil keluar dari
 * bentuk. Tepi bergerigi jadi rapat dan rapi, dan berlekuk jadi lebih halus.
 */
function marginEdge(margin: LeafMargin, shape: LeafShape): { d: string; width: number; dash: string } | null {
  if (margin === "rata") return null;
  const serrated = margin === "bergerigi";
  return {
    d: SILHOUETTE[shape],
    width: serrated ? 4 : 3.2,
    dash: serrated ? "2.6 7" : "5 7",
  };
}

/** Pertulangan: garis tengah + cabang, mengikuti pola yang tercatat. */
function veins(venation: LeafVenation): string {
  if (venation === "sejajar") {
    // Daun monokotil: tulang sejajar dari pangkal ke ujung.
    return Array.from({ length: 7 }, (_, i) => {
      const x = 100 + (i - 3) * 9;
      const spread = Math.abs(i - 3) * 1.6;
      return `M100,${168 - spread} C${100 + (x - 100) * 0.5},120 ${x},70 ${x},${34 + spread * 3}`;
    }).join(" ");
  }
  if (venation === "menjari") {
    // Tulang menjari memancar dari satu titik di pangkal, kipas ke ujung.
    // Versi pertama menaruh pangkalnya di tengah helai sehingga terbaca
    // seperti tulang menyirip yang berantakan.
    return [
      "M100,164 L100,28",
      "M100,160 C86,126 74,94 66,62",
      "M100,160 C114,126 126,94 134,62",
      "M100,158 C78,132 62,104 54,78",
      "M100,158 C122,132 138,104 146,78",
    ].join(" ");
  }
  // Menyirip: tulang tengah dengan cabang menyudut ke atas.
  return Array.from({ length: 6 }, (_, i) => {
    const y = 150 - i * 21;
    const w = 14 + i * 2.2;
    return `M100,${y} C${100 - w * 0.6},${y - 4} ${100 - w},${y - 10} ${100 - w - 3},${y - 16} M100,${y} C${100 + w * 0.6},${y - 4} ${100 + w},${y - 10} ${100 + w + 3},${y - 16}`;
  }).join(" ");
}

/**
 * Ilustrasi daun sebagai SVG.
 *
 * `title` dipakai pembaca layar: gambar ini menyampaikan informasi morfologi,
 * jadi ia bukan `aria-hidden`. Tetapi ia juga bukan foto, dan tidak
 * diklaim sebagai foto.
 */
export function LeafFigure({
  signature,
  className,
  size = 160,
}: {
  signature: LeafSignature;
  className?: string;
  size?: number;
}) {
  const c = HUE[signature.hue];
  /* Id unik per instance. Dulu id dibentuk dari bentuk/tepi/tulang saja, dan
     itu salah: dua daun dengan siluet sama tetapi warna berbeda (warna tidak
     ikut di dalam id) berbagi satu gradien, sehingga yang tampil adalah warna
     milik gambar pertama di halaman. Pada daftar 25 spesies hal itu membuat
     banyak kartu berwarna keliru. `useId` memberi id acak-stabil per instance. */
  const uid = useId();
  const id = `lf-${uid.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return (
    <svg
      viewBox="0 0 200 190"
      width={size}
      height={size * 0.95}
      className={className}
      role="img"
      aria-label={`Ilustrasi daun: bentuk ${signature.shape}, tepi ${signature.margin}, pertulangan ${signature.venation}`}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="1" x2="0.4" y2="0">
          <stop offset="0%" stopColor={c.edge} stopOpacity="0.95" />
          <stop offset="55%" stopColor={c.fill} stopOpacity="0.95" />
          <stop offset="100%" stopColor={c.fill} stopOpacity="0.8" />
        </linearGradient>
      </defs>

      {/* Tangkai */}
      <path d="M100,168 L100,184" stroke={c.edge} strokeWidth="3" strokeLinecap="round" opacity="0.85" />

      {/* Helai */}
      <path d={SILHOUETTE[signature.shape]} fill={`url(#${id})`} stroke={c.edge} strokeWidth="1.6" />

      {/* Daun majemuk: dua helai tambahan di sisi tangkai. */}
      {signature.shape === "majemuk" ? (
        <>
          <path d="M100,150 C82,140 70,120 72,100 C74,84 86,70 96,66 C96,86 100,120 100,150 Z" fill={c.fill} fillOpacity="0.85" stroke={c.edge} strokeWidth="1" />
          <path d="M100,144 C118,134 130,114 128,94 C126,78 114,64 104,60 C104,80 100,114 100,144 Z" fill={c.fill} fillOpacity="0.75" stroke={c.edge} strokeWidth="1" />
        </>
      ) : null}

      {/* Tepi: memakai jalur siluet yang sama, jadi tidak mungkin melayang keluar. */}
      {(() => {
        const edge = marginEdge(signature.margin, signature.shape);
        if (!edge) return null;
        return (
          <path
            d={edge.d}
            fill="none"
            stroke={c.edge}
            strokeWidth={edge.width}
            strokeDasharray={edge.dash}
            strokeLinecap="round"
            opacity="0.75"
          />
        );
      })()}

      {/* Pertulangan.

          Tulang diklip ke siluet daunnya sendiri. Rumus cabang memakai lebar
          tetap, sedangkan siluet punya lebar berbeda-beda — pada bentuk sempit
          seperti `hati` dan `lanset`, ujung cabang menembus keluar helai dan
          terbaca sebagai coretan, bukan urat. Klip memperbaiki seluruh bentuk
          sekaligus, tanpa menyetel ulang rumus per bentuk. */}
      <clipPath id={`${id}-blade`}>
        <path d={SILHOUETTE[signature.shape]} />
      </clipPath>
      <g clipPath={`url(#${id}-blade)`}>
        <path
          d={veins(signature.venation)}
          fill="none"
          stroke={c.vein}
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.5"
        />
      </g>
    </svg>
  );
}
