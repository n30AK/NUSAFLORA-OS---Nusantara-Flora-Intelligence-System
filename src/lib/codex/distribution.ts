/**
 * NUSAFLORA OS — geographic distribution & national statistics.
 *
 * ── READ THIS BEFORE USING ANY NUMBER BELOW ────────────────────────────────
 * There are two different kinds of claim in this file and they must never be
 * mixed up:
 *
 *   1. OCCURRENCE (where a species is recorded to grow) — from floristic
 *      literature and the codex corpus. Qualitative, no area figure claimed.
 *
 *   2. PRODUCTION STATISTIC (how much of a commodity a province harvested in
 *      a given year) — from BPS. Quantitative, always carries a year and a
 *      unit, and always names the commodity, which is often NOT the same as
 *      our species (BPS counts "jahe" as a commodity, not "jahe merah").
 *
 * We did not invent a single number here. Where BPS publishes a table we did
 * not extract and verify row by row, we say so instead of quoting it.
 *
 * ── WHY WE DO NOT PUBLISH "JUMLAH TANAMAN PER DAERAH" ──────────────────────
 * The user asked for "how many medicinal plants exist in each region". No
 * public dataset measures that for wild or mixed-garden medicinal plants.
 * BPS measures harvested area and production for ~15 commercial biofarmaka
 * commodities only. Publishing a "population of medicinal plants per
 * regency" figure would therefore be fabrication. What we publish instead is
 * what actually exists: commodity production by province, plus occurrence.
 */

export type StatConfidence =
  "bps-verified" | "bps-table-unverified" | "occurrence-only";

export interface ProvinceProduction {
  readonly province: string;
  readonly commodity: string;
  /** Hectares or m² as published; kept as a string so the unit travels with it. */
  readonly harvestedArea: string;
  readonly year: number;
  readonly note?: string;
}

/**
 * Values transcribed from the BPS 2022 biofarmaka table (luas panen by
 * province). Presented in hectares for readability; the source publishes m².
 * Only rows we transcribed are listed — absence from this list is not zero.
 */
export const PRODUCTION_BY_PROVINCE: readonly ProvinceProduction[] = [
  {
    province: "Jawa Timur",
    commodity: "Kunyit",
    harvestedArea: "4.074 ha",
    year: 2022,
    note: "Luas panen terbesar untuk kunyit di antara provinsi yang kami ekstrak",
  },
  {
    province: "Jawa Timur",
    commodity: "Jahe",
    harvestedArea: "1.895 ha",
    year: 2022,
  },
  {
    province: "Jawa Tengah",
    commodity: "Temulawak",
    harvestedArea: "268 ha",
    year: 2022,
    note: "Temulawak terkonsentrasi kuat di Jawa Tengah",
  },
  {
    province: "Jawa Tengah",
    commodity: "Kencur",
    harvestedArea: "1.141 ha",
    year: 2022,
  },
  {
    province: "Jawa Barat",
    commodity: "Jahe",
    harvestedArea: "2.081 ha",
    year: 2022,
  },
  {
    province: "Jawa Barat",
    commodity: "Kapulaga",
    harvestedArea: "3.733 ha",
    year: 2022,
    note: "Kapulaga bukan spesies dalam korpus flora kami; disertakan sebagai konteks komoditas",
  },
  {
    province: "Jawa Timur",
    commodity: "Sambiloto",
    harvestedArea: "88 ha",
    year: 2022,
    note: "Sambiloto ditanam dalam skala jauh lebih kecil daripada rimpang-rimpangan",
  },
  {
    province: "DI Yogyakarta",
    commodity: "Temulawak",
    harvestedArea: "71 ha",
    year: 2022,
  },
];

export interface ProvinceOccurrence {
  readonly province: string;
  readonly island: string;
  readonly floraIds: readonly string[];
  readonly note: string;
}

/**
 * Occurrence, not abundance. Derived from the `distribution` field of each
 * flora record in the corpus. We do not attach an area or plant count to
 * these, because no source we hold supports one.
 */
export const OCCURRENCE: readonly ProvinceOccurrence[] = [
  {
    province: "Jawa",
    island: "Jawa",
    floraIds: [
      "sp-sambiloto",
      "sp-jahe-merah",
      "sp-kunyit",
      "sp-temulawak",
      "sp-sirih",
      "sp-kelor",
      "sp-kayu-manis",
      "sp-pala",
      "sp-pandanwangi",
      "sp-pule",
      "sp-jati",
      "sp-lidah-buaya",
      "sp-kapulaga",
      "sp-mengkudu",
      "sp-mahkota-dewa",
      "sp-kayu-putih",
    ],
    note: "Pulau dengan data biofarmaka terlengkap dan sentra jamu terbesar",
  },
  {
    province: "Sumatera",
    island: "Sumatera",
    floraIds: [
      "sp-sambiloto",
      "sp-kunyit",
      "sp-kelor",
      "sp-pala",
      "sp-kayu-manis",
      "sp-tembakau",
      "sp-lidah-buaya",
      "sp-kapulaga",
      "sp-mengkudu",
      "sp-lada",
    ],
    note: "Sentra pala dan kayu manis; banyak diusahakan dalam kebun campur, bukan monokultur",
  },
  {
    province: "Kalimantan",
    island: "Kalimantan",
    floraIds: [
      "sp-sambiloto",
      "sp-kunyit",
      "sp-kelor",
      "sp-pule",
      "sp-jati",
      "sp-kapulaga",
      "sp-mengkudu",
      "sp-kayu-putih",
      "sp-lada",
    ],
    note: "Praktik kebun talun dan hutan keramat masih hidup di banyak desa",
  },
  {
    province: "Sulawesi",
    island: "Sulawesi",
    floraIds: [
      "sp-sambiloto",
      "sp-jahe-merah",
      "sp-kunyit",
      "sp-kelor",
      "sp-cendana",
      "sp-jati",
      "sp-lidah-buaya",
      "sp-mengkudu",
      "sp-lada",
    ],
    note: "Sulawesi Selatan–Tenggara adalah rentang alami cendana",
  },
  {
    province: "Nusa Tenggara",
    island: "Nusa Tenggara",
    floraIds: [
      "sp-sambiloto",
      "sp-kunyit",
      "sp-kelor",
      "sp-cendana",
      "sp-mengkudu",
    ],
    note: "Iklim lebih kering; cendana dan kelor menonjol, tanaman rimpang butuh irigasi",
  },
  {
    province: "Maluku",
    island: "Maluku",
    floraIds: ["sp-pala", "sp-sirih", "sp-kayu-putih"],
    note: "Kepulauan rempah. Pala tercatat dalam korpus; cengkeh adalah komoditas sejarah Maluku yang belum kami kurasi monografnya — disebut di sini sebagai celah, bukan sebagai data",
  },
  {
    province: "Papua",
    island: "Papua",
    floraIds: ["sp-sambiloto", "sp-kelor", "sp-mahkota-dewa"],
    note: "Cakupan korpus kami paling tipis di sini — ini keterbatasan kami, bukan ketiadaan tumbuhan",
  },
];

/**
 * What we can and cannot say, printed on the page. If a reader takes one
 * sentence away from the distribution module, it should be this one.
 */
export const DISTRIBUTION_CAVEAT =
  "Tidak ada dataset publik yang menghitung jumlah tanaman obat liar atau tanaman pekarangan per kabupaten. " +
  "BPS mengukur luas panen dan produksi untuk sekitar 15 komoditas biofarmaka komersial saja. " +
  "Karena itu kami tidak menerbitkan angka populasi tanaman per daerah — kami menerbitkan produksi komoditas " +
  "yang terverifikasi dan sebaran keberadaan yang bersumber, dan menyebutkan mana yang tidak kami ketahui.";

export interface DistributionStats {
  readonly provincesWithProduction: number;
  readonly commoditiesCovered: number;
  readonly occurrenceRegions: number;
  readonly latestYear: number;
}

/**
 * Pemetaan pulau → provinsi.
 *
 * ── MENGAPA INI PERLU ─────────────────────────────────────────────────────
 * Tabel di berkas ini memakai DUA satuan wilayah yang berbeda dan tidak
 * pernah saling berbicara:
 *
 *   · `OCCURRENCE`            → pulau   ("Jawa", "Sumatera")
 *   · `PRODUCTION_BY_PROVINCE` → provinsi ("Jawa Timur", "DI Yogyakarta")
 *
 * Akibatnya pertanyaan sederhana — "kalau kunyit dipanen di Jawa Timur,
 * apakah korpus menyatakan kunyit tumbuh di Jawa?" — tidak dapat dijawab
 * sistem, padahal jawabannya ada di dua tempat di berkas yang sama.
 *
 * Pemetaan di bawah adalah FAKTA GEOGRAFIS, bukan klaim biologis. Ia tidak
 * menambah satu pun pernyataan tentang tumbuhan; ia hanya menyatakan provinsi
 * mana yang berada di pulau mana, supaya dua tabel itu dapat dibandingkan.
 *
 * Daftar provinsi sengaja memuat SEMUA provinsi di pulau tersebut, bukan
 * hanya yang muncul di data — supaya penambahan data baru tidak langsung
 * dianggap tidak sah hanya karena pemetaannya tidak lengkap.
 */
export const PROVINSI_PER_PULAU: Readonly<Record<string, readonly string[]>> = {
  Jawa: [
    "Banten",
    "DKI Jakarta",
    "Jawa Barat",
    "Jawa Tengah",
    "DI Yogyakarta",
    "Jawa Timur",
  ],
  Sumatera: [
    "Aceh",
    "Sumatera Utara",
    "Sumatera Barat",
    "Riau",
    "Kepulauan Riau",
    "Jambi",
    "Bengkulu",
    "Sumatera Selatan",
    "Kepulauan Bangka Belitung",
    "Lampung",
  ],
  Kalimantan: [
    "Kalimantan Barat",
    "Kalimantan Tengah",
    "Kalimantan Selatan",
    "Kalimantan Timur",
    "Kalimantan Utara",
  ],
  Sulawesi: [
    "Sulawesi Utara",
    "Gorontalo",
    "Sulawesi Tengah",
    "Sulawesi Barat",
    "Sulawesi Selatan",
    "Sulawesi Tenggara",
  ],
  "Nusa Tenggara": ["Bali", "Nusa Tenggara Barat", "Nusa Tenggara Timur"],
  Maluku: ["Maluku", "Maluku Utara"],
  Papua: [
    "Papua",
    "Papua Barat",
    "Papua Barat Daya",
    "Papua Tengah",
    "Papua Pegunungan",
    "Papua Selatan",
  ],
};

/** Provinsi induk dari sebuah nama wilayah, atau null bila tidak dikenali. */
export function pulauDari(wilayah: string): string | null {
  const bersih = wilayah.trim();
  for (const [pulau, daftar] of Object.entries(PROVINSI_PER_PULAU)) {
    if (pulau === bersih) return pulau;
    if (daftar.includes(bersih)) return pulau;
  }
  return null;
}

export const DISTRIBUTION_STATS: DistributionStats = {
  provincesWithProduction: new Set(
    PRODUCTION_BY_PROVINCE.map((p) => p.province),
  ).size,
  commoditiesCovered: new Set(PRODUCTION_BY_PROVINCE.map((p) => p.commodity))
    .size,
  occurrenceRegions: OCCURRENCE.length,
  latestYear: Math.max(...PRODUCTION_BY_PROVINCE.map((p) => p.year)),
};

/** Which BPS commodity, if any, a corpus species maps onto. */
export const SPECIES_TO_COMMODITY: Readonly<Record<string, string>> = {
  "sp-jahe-merah": "Jahe",
  "sp-kunyit": "Kunyit",
  "sp-temulawak": "Temulawak",
  "sp-sambiloto": "Sambiloto",
  "sp-kayu-manis": "Kayu manis",
  "sp-pala": "Pala",
  "sp-kelor": "Kelor",
  "sp-kapulaga": "Kapulaga",
  "sp-lidah-buaya": "Lidah buaya",
  "sp-mengkudu": "Mengkudu",
  "sp-lada": "Lada",
};

export function productionFor(
  commodity: string,
): readonly ProvinceProduction[] {
  return PRODUCTION_BY_PROVINCE.filter(
    (p) => p.commodity.toLowerCase() === commodity.toLowerCase(),
  );
}
