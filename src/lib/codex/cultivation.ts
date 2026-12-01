/**
 * NUSAFLORA OS — cultivation corpus.
 *
 * ── WHY THIS FILE IS STRICT ────────────────────────────────────────────────
 * A farmer who follows wrong spacing, wrong altitude, or wrong harvest age
 * loses a season. So every agronomic figure here is tied to a source we can
 * name. Where the literature disagrees (and it does — spacing for kunyit
 * ranges from 40×40 to 60×60 cm depending on the source), we record the range
 * and say so, rather than picking the most impressive single number.
 *
 * Where we could not verify a figure at all, the field is null and the UI
 * prints "belum terverifikasi". That is a deliberate design choice: a blank is
 * more useful to a farmer than a confident wrong number.
 */

import type { FloraTaxon } from "./flora";

export type Difficulty = "mudah" | "sedang" | "sulit";

export interface GrowTemperature {
  readonly min: number;
  readonly max: number;
  readonly unit: "°C";
}

export interface Agronomy {
  readonly floraId: string;
  /** Altitude band in metres above sea level. */
  readonly altitude: { readonly min: number; readonly max: number } | null;
  readonly rainfall: { readonly min: number; readonly max: number } | null;
  readonly temperature: GrowTemperature | null;
  readonly light: string;
  readonly soil: string;
  readonly ph: { readonly min: number; readonly max: number } | null;
  readonly propagation: readonly string[];
  readonly spacing: string | null;
  readonly seedRate: string | null;
  readonly plantingDepth: string | null;
  readonly fertilizer: string | null;
  readonly watering: string | null;
  /** Days from planting to first harvest. */
  readonly harvestDays: { readonly min: number; readonly max: number } | null;
  readonly harvestNote: string;
  readonly yieldNote: string | null;
  readonly postHarvest: string;
  readonly pests: readonly string[];
  readonly rotation: string | null;
  readonly difficulty: Difficulty;
  /** What commonly goes wrong, stated plainly. */
  readonly pitfalls: readonly string[];
  readonly citationIds: readonly string[];
}

export const AGRONOMY: readonly Agronomy[] = [
  {
    floraId: "sp-sambiloto",
    altitude: { min: 0, max: 900 },
    rainfall: null,
    temperature: null,
    light: "Terbuka hingga naungan ringan; tumbuh baik di bawah tegakan jati, pinus, atau glirisidia",
    soil: "Tanah sedang–masam, pH agak masam; toleran pada lahan bekas sawah asalkan drainase dibuat",
    ph: null,
    propagation: ["Biji (rendam 24 jam, semai 7 hari)", "Stek batang"],
    spacing: "25 × 25 cm (Balittro) atau 30 × 40 cm / 40 × 50 cm bila tanah sangat subur",
    seedRate: null,
    plantingDepth: "Lubang tanam 15 × 15 × 15 cm",
    fertilizer:
      "Pupuk kandang 10–20 t/ha seminggu sebelum tanam; Urea, SP-36, KCl sesuai status hara",
    watering: "Kocoran atau genangan; drainase 30–50 cm bila lahan bekas sawah",
    harvestDays: { min: 60, max: 90 },
    harvestNote:
      "Panen sebelum berbunga, dengan memangkas batang utama ± 10 cm di atas permukaan tanah. Panen berikutnya ± 2 bulan kemudian.",
    yieldNote: "± 35 t biomassa segar/ha, setara 3–3,5 t simplisia kering/ha",
    postHarvest: "Jemur 40–50 °C hingga kadar air ± 10%, simpan dalam wadah tertutup",
    pests: ["Belalang", "Ulat daun", "Penyakit layu pada drainase buruk"],
    rotation: null,
    difficulty: "mudah",
    pitfalls: [
      "Lahan bekas sawah tanpa drainase memicu busuk akar — ini kegagalan paling umum.",
      "Memanen setelah berbunga menurunkan kadar andrographolide pada daun.",
    ],
    citationIds: ["balittro-sambiloto", "kementan-pedoman-budidaya-to", "fhi-2"],
  },
  {
    floraId: "sp-jahe-merah",
    altitude: { min: 0, max: 1700 },
    rainfall: { min: 2500, max: 4000 },
    temperature: { min: 25, max: 30, unit: "°C" },
    light: "Cahaya penuh dengan naungan sedang; hasil terbaik di kaki gunung",
    soil: "Remah dan ringan, kaya bahan organik, drainase baik",
    ph: null,
    propagation: ["Rimpang bibit bermata tunas"],
    spacing: "40 × 20 cm pada bedengan; 50–70 cm antar guludan untuk panen tua",
    seedRate: null,
    plantingDepth: "Alur 3–7,5 cm, rimpang rebah dengan tunas menghadap ke atas",
    fertilizer: "Pupuk kandang saat olah tanah; N-P-K bertahap pada 1, 3, dan 5 bulan",
    watering: "Awal tanam butuh air banyak; kurangi menjelang panen",
    harvestDays: { min: 210, max: 300 },
    harvestNote:
      "Tanam awal musim hujan (September–Oktober). Panen tua 9–10 bulan untuk simplisia; panen muda 7–8 bulan untuk jahe segar.",
    yieldNote: null,
    postHarvest: "Cuci, rajang tidak terlalu tipis (minyak atsiri menguap), jemur hingga kering",
    pests: ["Layu bakteri (Ralstonia)", "Kumbang tanah", "Nematoda rimpang"],
    rotation: "Jangan menanam jahe dua kali berturut-turut di lahan yang sama",
    difficulty: "sedang",
    pitfalls: [
      "Rajangan terlalu tipis menghilangkan minyak atsiri — kesalahan pascapanen paling mahal.",
      "Tanam akhir musim hujan membuat rimpang muda membusuk sebelum berkembang.",
    ],
    citationIds: ["kementan-pedoman-budidaya-to", "umsu-budidaya-rempah", "fhi-2"],
  },
  {
    floraId: "sp-kunyit",
    altitude: { min: 0, max: 2000 },
    rainfall: { min: 1000, max: 4000 },
    temperature: null,
    light: "Cahaya penuh atau sedikit naungan",
    soil: "Gembur, berdrainase baik; produksi optimal di dataran rendah ± 45 m dpl",
    ph: null,
    propagation: ["Rimpang bibit bertunas"],
    spacing:
      "Sumber berbeda: 40 × 40 cm, 50 × 40 cm, atau 50 × 60 cm. Rentang ini nyata dan bergantung pada kesuburan tanah.",
    seedRate: null,
    plantingDepth: "Lubang 10 cm, tunas menghadap ke atas",
    fertilizer: "Pupuk kandang sebagai dasar; SP-36 100 kg/ha di larikan",
    watering: "Siram saat tanam; kurangi saat rimpang membesar",
    harvestDays: { min: 210, max: 360 },
    harvestNote:
      "Panen konsumsi 7–12 bulan setelah tanam, saat daun menguning dan gugur. Untuk bibit, minimal 9 bulan.",
    yieldNote: "± 12 t/ha pada ketinggian ± 45 m dpl (angka rujukan, bukan jaminan)",
    postHarvest: "Rebus atau kukus, rajang, jemur; kadar air target ± 10%",
    pests: ["Layu bakteri", "Penggerek rimpang", "Bercak daun"],
    rotation:
      "Maksimal dua kali berturut-turut; lahan bekas serangan layu berat perlu jeda minimal 5 tahun",
    difficulty: "sedang",
    pitfalls: [
      "Menanam di lahan bekas tanaman famili Zingiberaceae yang pernah layu hampir pasti gagal.",
      "Jarak tanam terlalu rapat pada tanah subur memicu penyakit dan menurunkan ukuran rimpang.",
    ],
    citationIds: ["kementan-sop-kunyit-2022", "umsu-budidaya-rempah", "fhi-2"],
  },
  {
    floraId: "sp-temulawak",
    altitude: { min: 5, max: 1500 },
    rainfall: { min: 1500, max: 3000 },
    temperature: { min: 19, max: 30, unit: "°C" },
    light: "Naungan maksimal 25%; tidak cocok di bawah tegakan rapat",
    soil: "Gembur, kaya organik; produksi terbaik di dataran rendah–menengah 200–800 m dpl",
    ph: null,
    propagation: ["Rimpang bibit"],
    spacing: "50 × 50 cm monokultur; 75 × 60 cm atau 75 × 50 cm pada tumpang sari",
    seedRate: null,
    plantingDepth: "Lubang 30 × 30 cm, kedalaman 60 cm",
    fertilizer: "Pupuk kandang 20 t/ha; Urea 200 kg/ha, SP-36 100 kg/ha, KCl 100 kg/ha",
    watering: "Butuh air pada fase awal; bedengan tinggi 30 cm, jarak antar bedengan 30–40 cm",
    harvestDays: { min: 240, max: 300 },
    harvestNote: "Panen 8–10 bulan; rimpang tua memberi kadar xanthorrizol lebih tinggi",
    yieldNote: "Produksi rimpang hingga ± 25 t/ha pada pemupukan lengkap (uji Balittro)",
    postHarvest: "Rajang, jemur; hindari suhu terlalu tinggi agar kurkuminoid tidak rusak",
    pests: ["Layu bakteri", "Ulat rimpang", "Kutu daun"],
    rotation: "Rotasi dengan padi gogo atau kacang tanah pada pola tumpang sari",
    difficulty: "sedang",
    pitfalls: [
      "Menanam di atas 800 m dpl menurunkan produktivitas secara nyata.",
      "Naungan lebih dari 25% menekan pertumbuhan dan kadar bahan aktif.",
    ],
    citationIds: ["balittro-temulawak-sop", "kementan-pedoman-budidaya-to", "fhi-2"],
  },
  {
    floraId: "sp-sirih",
    altitude: { min: 0, max: 1000 },
    rainfall: null,
    temperature: null,
    light: "Naungan parsial; sirih muda butuh naungan, setelah dewasa toleran cahaya",
    soil: "Gembur, organik tinggi, lembap tetapi tidak tergenang",
    ph: null,
    propagation: ["Stek batang beruas 2–3", "Cangkok"],
    spacing: "2 × 2 m atau 2,5 × 2,5 m dengan tiang panjat/rambatan",
    seedRate: null,
    plantingDepth: "Lubang 80 × 40 × 60 cm",
    fertilizer: "Pupuk kandang 0,5 kg per lubang, 1 bulan sebelum tanam",
    watering: "Rutin; sirih tidak tahan kekeringan panjang",
    harvestDays: { min: 90, max: 180 },
    harvestNote: "Pangkas daun tua dari ujung rambatan; pertumbuhan kembali cepat",
    yieldNote: null,
    postHarvest: "Gunakan segar atau kering angin; hindari sinar matahari langsung",
    pests: ["Kutu putih", "Bercak daun", "Busuk pangkal batang"],
    rotation: null,
    difficulty: "mudah",
    pitfalls: [
      "Tanpa tiang rambatan, sirih merayap di tanah dan kualitas daun turun.",
      "Tanah tergenang memicu busuk pangkal batang.",
    ],
    citationIds: ["umsu-budidaya-rempah", "kementan-pedoman-budidaya-to"],
  },
  {
    floraId: "sp-kelor",
    altitude: { min: 0, max: 1000 },
    rainfall: null,
    temperature: null,
    light: "Cahaya penuh; sangat toleran kekeringan",
    soil: "Hampir semua jenis tanah; drainase baik",
    ph: { min: 5, max: 8 },
    propagation: ["Biji langsung", "Stek batang"],
    spacing: "2,5 × 2,5 m (pohon); 1 × 1 m untuk pangkasan daun intensif",
    seedRate: null,
    plantingDepth: "2–3 cm",
    fertilizer: "Kompos saat tanam; kelor responsif terhadap pangkasan rutin",
    watering: "Minimal; kelor tahan kering tetapi produksi daun naik dengan penyiraman teratur",
    harvestDays: { min: 60, max: 90 },
    harvestNote: "Pangkas daun muda 60–90 hari setelah tanam, lalu setiap 45–60 hari",
    yieldNote: null,
    postHarvest: "Kering angin di tempat teduh; daun mudah rontok bila terlalu kering",
    pests: ["Ulat", "Belalang", "Aphid pada musim kemarau"],
    rotation: null,
    difficulty: "mudah",
    pitfalls: [
      "Pangkasan terlalu berat pada tanaman muda mematikan tunas.",
      "Daun yang dijemur langsung di bawah matahari kehilangan warna dan vitamin.",
    ],
    citationIds: ["umsu-budidaya-rempah"],
  },
];

export const AGRONOMY_BY_ID: Readonly<Record<string, Agronomy>> = Object.fromEntries(
  AGRONOMY.map((a) => [a.floraId, a]),
);

export function agronomyFor(floraId: string): Agronomy | undefined {
  return AGRONOMY_BY_ID[floraId];
}

/** Species that have no cultivation record yet — reported honestly, not hidden. */
export function uncultivatedFlora(flora: readonly FloraTaxon[]): readonly FloraTaxon[] {
  return flora.filter((f) => !AGRONOMY_BY_ID[f.id]);
}

export interface CultivationStats {
  readonly documented: number;
  readonly total: number;
  readonly byDifficulty: Readonly<Record<Difficulty, number>>;
  readonly harvestRangeDays: { readonly min: number; readonly max: number } | null;
}

export const CULTIVATION_STATS: CultivationStats = (() => {
  const byDifficulty: Record<Difficulty, number> = { mudah: 0, sedang: 0, sulit: 0 };
  let min = Number.POSITIVE_INFINITY;
  let max = 0;
  for (const a of AGRONOMY) {
    byDifficulty[a.difficulty] += 1;
    if (a.harvestDays) {
      min = Math.min(min, a.harvestDays.min);
      max = Math.max(max, a.harvestDays.max);
    }
  }
  return {
    documented: AGRONOMY.length,
    total: 19,
    byDifficulty,
    harvestRangeDays: Number.isFinite(min) ? { min, max } : null,
  };
})();
