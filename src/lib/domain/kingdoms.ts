import type { Citation, KingdomId } from "./types";

export interface Kingdom {
  readonly id: KingdomId;
  readonly order: number;
  readonly name: string;
  readonly tagline: string;
  readonly emoji: string;
  readonly accent: string;
  readonly modules: readonly string[];
  readonly examples: readonly string[];
}

export const KINGDOMS: readonly Kingdom[] = [
  {
    id: "medika",
    order: 1,
    name: "Flora Medika",
    tagline: "Tanaman obat: dosis, BPOM, interaksi, kontraindikasi.",
    emoji: "🌿",
    accent: "text-leaf",
    modules: ["Herba-Scan", "Kalkulator dosis", "Cek interaksi obat", "Jurnal FHI"],
    examples: ["Sambiloto", "Jahe merah", "Kunyit", "Temulawak"],
  },
  {
    id: "venenum",
    order: 2,
    name: "Flora Venenum",
    tagline: "Tanaman beracun: alarm dosis, P3K, rujukan racun.",
    emoji: "☠️",
    accent: "text-danger",
    modules: ["Alarm racun", "Panduan P3K", "Rujukan SIKER", "Peta risiko"],
    examples: ["Kecubung", "Jarak pagar", "Oleander"],
  },
  {
    id: "pangan",
    order: 3,
    name: "Flora Pangan",
    tagline: "Buah, sayur, bumbu: gizi, olahan, keamanan pangan.",
    emoji: "🥭",
    accent: "text-warn",
    modules: ["Nutrisi", "Resep olahan", "Indeks Glikemik", "Masa simpan"],
    examples: ["Mangga arumanis", "Kelor", "Kedondong"],
  },
  {
    id: "tani",
    order: 4,
    name: "Flora Tani",
    tagline: "Padi, kopi, rempah: dokter hama, cuaca, kalender tanam.",
    emoji: "🌾",
    accent: "text-amber-700",
    modules: ["Dokter hama", "Kalender tanam", "Cuaca BMKG", "Harga Tania"],
    examples: ["Padi pandanwangi", "Kopi arabika", "Kapulaga"],
  },
  {
    id: "horti",
    order: 5,
    name: "Flora Horti",
    tagline: "Tanaman hias: perawatan, hama, nilai ekonomi.",
    emoji: "🪴",
    accent: "text-leaf-soft",
    modules: ["Perawatan", "Diagnosis busuk akar", "Katalog aglaonema"],
    examples: ["Aglaonema", "Anggrek bulan", "Monstera"],
  },
  {
    id: "silva",
    order: 6,
    name: "Flora Silva",
    tagline: "Kehutanan: jati, cendana, karbon, izin IPHHK.",
    emoji: "🌲",
    accent: "text-deep",
    modules: ["Inventaris pohon", "Kalkulator karbon", "Legalitas kayu"],
    examples: ["Jati", "Cendana", "Ulin"],
  },
  {
    id: "gulma",
    order: 7,
    name: "Flora Gulma",
    tagline: "Gulma & invasif: determinasi, pengendalian, pemanfaatan.",
    emoji: "🌱",
    accent: "text-olive-700",
    modules: ["Deteksi invasif", "Pengendalian hayati", "Kompos"],
    examples: ["Kirinyuh", "Sembung rambat", "Rumput gajah"],
  },
] as const;

export const CITATIONS: Readonly<Record<string, Citation>> = {
  "fhi-1": {
    id: "fhi-1",
    source:
      "Farmakope Herbal Indonesia Edisi II (Kementerian Kesehatan RI, 2017)",
    year: 2017,
  },
  "bpom-klaim": {
    id: "bpom-klaim",
    source:
      "Peraturan BPOM No. 32/2022 tentang Kriteria & Tata Laksana Klaim Produk Obat Tradisional",
    year: 2022,
  },
  "bpom-cpotb": {
    id: "bpom-cpotb",
    source: "Peraturan BPOM No. 10/2023 tentang CPOTB (Cara Pembuatan Obat Tradisional yang Baik)",
    year: 2023,
  },
  "who-herbal": {
    id: "who-herbal",
    source: "WHO Traditional Medicine Strategy 2025–2034",
    year: 2025,
  },
  "uu-pdp": {
    id: "uu-pdp",
    source: "UU No. 27/2022 tentang Pelindungan Data Pribadi",
    year: 2022,
  },
  "uu-nagoya": {
    id: "uu-nagoya",
    source: "UU No. 11/2013 tentang Pengesahan Nagoya Protocol (ABS)",
    year: 2013,
  },
  "uu-halal": {
    id: "uu-halal",
    source: "UU No. 33/2014 tentang Jaminan Produk Halal",
    year: 2014,
  },
  "uu-kesehatan": {
    id: "uu-kesehatan",
    source: "UU No. 17/2023 tentang Kesehatan",
    year: 2023,
  },
  "uu-kebudayaan": {
    id: "uu-kebudayaan",
    source: "UU No. 5/2017 tentang Pemajuan Kebudayaan",
    year: 2017,
  },
  "siker": {
    id: "siker",
    source: "SIKER — Sistem Informasi Khusus Kefarmasian & NAPZA, Kemenkes RI",
  },
  "ntp-2013": {
    id: "ntp-2013",
    source:
      "National Toxicology Program — Toxicology Data for Selected Herbal Medicines (2013)",
    year: 2013,
  },
  "ema-hmpc": {
    id: "ema-hmpc",
    source:
      "EMA Committee on Herbal Medicinal Products — Assessment Report on Andrographis paniculata (2014)",
    year: 2014,
  },
  "pubmed-warfarin": {
    id: "pubmed-warfarin",
    source:
      "Clinical evidence review: herbal anticoagulant interactions (Andrographis, Curcuma, Zingiber) — J. Herb. Med. meta-review",
    year: 2021,
  },
} as const;

export const KINGDOM_BY_ID: Readonly<Record<KingdomId, Kingdom>> = Object.fromEntries(
  KINGDOMS.map((k) => [k.id, k]),
) as Record<KingdomId, Kingdom>;
