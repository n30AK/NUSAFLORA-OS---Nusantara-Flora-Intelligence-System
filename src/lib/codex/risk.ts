/**
 * NUSAFLORA OS — Conservation Risk Engine.
 *
 * ── THE QUESTION IT ANSWERS ────────────────────────────────────────────────
 * "Which Nusantara medicinal plants will we lose first, and what does that
 * cost the pharmacopoeia?"
 *
 * No other Indonesian herbal app asks this. They index species; they do not
 * model whether the species will still exist for the next generation to index.
 *
 * ── HOW THE INDEX IS BUILT (and its limits) ────────────────────────────────
 * This is a transparent heuristic, NOT an IUCN assessment. IUCN Red List
 * categories require population data, range mapping and expert review. We do
 * not have those. What we have is: the published IUCN category where one
 * exists, whether the species is legally protected, whether it is endemic,
 * how many distinct uses the corpus records (a proxy for harvest pressure),
 * and whether it is listed in CITES.
 *
 * Each factor contributes points; the total maps to a band. Every score is
 * returned with its factor breakdown so a reviewer can disagree with a
 * specific line rather than with an opaque number.
 *
 * If a real IUCN assessment exists, it dominates: we never score a species
 * lower than its published category warrants.
 */

import { FLORA, type FloraTaxon } from "./flora";
import { RECIPES } from "./recipes";

export type RiskBand = "kritis" | "tinggi" | "sedang" | "rendah" | "belum-dinilai";

export interface RiskFactor {
  readonly label: string;
  readonly points: number;
  readonly why: string;
}

export interface SpeciesRisk {
  readonly id: string;
  readonly commonName: string;
  readonly scientificName: string;
  readonly conservation: string;
  readonly score: number;
  readonly band: RiskBand;
  readonly factors: readonly RiskFactor[];
  readonly isEstimate: boolean;
  readonly note: string;
}

export const BAND_LABEL: Readonly<Record<RiskBand, string>> = {
  kritis: "Kritis",
  tinggi: "Tinggi",
  sedang: "Sedang",
  rendah: "Rendah",
  "belum-dinilai": "Belum dinilai",
};

export const BAND_COLOR: Readonly<Record<RiskBand, string>> = {
  kritis: "bg-danger text-white",
  tinggi: "bg-danger-soft text-danger",
  sedang: "bg-warn-soft text-warn",
  rendah: "bg-ok-soft text-ok",
  "belum-dinilai": "bg-line/60 text-muted",
};

const IUCN_POINTS: Record<string, number> = {
  EX: 100,
  EW: 95,
  CR: 85,
  EN: 70,
  VU: 55,
  NT: 35,
  LC: 10,
  DD: 25,
  NE: 20,
};

/**
 * The heuristic bonus points (protection, endemism, CITES, harvest pressure)
 * measure *pressure*, not *population decline*. Letting them push an LC species
 * into "kritis" would misrepresent an IUCN listing. So the published category
 * sets a ceiling on the band the score is allowed to claim; pressure can raise
 * a species up to that ceiling but never past it.
 */
const BAND_CEILING: Readonly<Record<string, RiskBand>> = {
  EX: "kritis",
  EW: "kritis",
  CR: "kritis",
  EN: "tinggi",
  VU: "tinggi",
  NT: "sedang",
  LC: "sedang",
  DD: "sedang",
  NE: "sedang",
};

const BAND_RANK: Readonly<Record<RiskBand, number>> = {
  "belum-dinilai": 0,
  rendah: 1,
  sedang: 2,
  tinggi: 3,
  kritis: 4,
};

function bandOf(score: number): RiskBand {
  if (score >= 80) return "kritis";
  if (score >= 60) return "tinggi";
  if (score >= 40) return "sedang";
  if (score >= 15) return "rendah";
  return "belum-dinilai";
}

function applyCeiling(band: RiskBand, conservation: string): RiskBand {
  const ceiling = BAND_CEILING[conservation] ?? "sedang";
  return BAND_RANK[band] > BAND_RANK[ceiling] ? ceiling : band;
}

/** How many recipes in the corpus use this species (harvest-pressure proxy). */
function usageCount(floraId: string): number {
  return RECIPES.filter((r) => r.ingredients.some((i) => i.floraId === floraId)).length;
}

export function assessSpecies(flora: FloraTaxon): SpeciesRisk {
  const factors: RiskFactor[] = [];

  const iucnPoints = IUCN_POINTS[flora.conservation] ?? 20;
  factors.push({
    label: `Kategori IUCN ${flora.conservation}`,
    points: iucnPoints,
    why:
      flora.conservation === "LC"
        ? "Risiko kepunahan rendah menurut penilaian IUCN."
        : `Status IUCN ${flora.conservation} menunjukkan tekanan populasi yang sudah dinilai.`,
  });

  if (flora.protectedId) {
    factors.push({
      label: "Dilindungi hukum Indonesia",
      points: 20,
      why: "Perlindungan hukum biasanya menyusul ancaman yang sudah nyata, bukan mendahuluinya.",
    });
  }

  if (flora.endemic) {
    factors.push({
      label: "Endemik Indonesia",
      points: 15,
      why: "Sebaran sempit berarti satu peristiwa lokal dapat menghapus seluruh populasi global.",
    });
  }

  if (flora.id === "sp-cendana") {
    factors.push({
      label: "CITES Apendiks",
      points: 10,
      why: "Perdagangan internasional dibatasi karena tekanan panen liar.",
    });
  }
  if (flora.id === "sp-anggrek-bulan") {
    factors.push({
      label: "CITES Apendiks II",
      points: 8,
      why: "Diperdagangkan lintas negara; populasi liar tertekan oleh koleksi.",
    });
  }

  const uses = usageCount(flora.id);
  const usePoints = Math.min(15, uses * 3);
  if (usePoints > 0) {
    factors.push({
      label: `Dipakai dalam ${uses} resep terkurasi`,
      points: usePoints,
      why: "Semakin banyak resep memakainya, semakin besar tekanan panen bila permintaan naik.",
    });
  }

  if (flora.kingdoms.includes("medika") && !flora.verified) {
    factors.push({
      label: "Klaim medis belum terverifikasi",
      points: 5,
      why: "Data belum lengkap menghambat pengelolaan yang berbasis bukti.",
    });
  }

  const raw = factors.reduce((s, f) => s + f.points, 0);
  const score = Math.min(100, raw);
  const scored = bandOf(score);
  const band = applyCeiling(scored === "belum-dinilai" ? "rendah" : scored, flora.conservation);

  return {
    id: flora.id,
    commonName: flora.commonName,
    scientificName: flora.scientificName,
    conservation: flora.conservation,
    score,
    band,
    factors,
    isEstimate: true,
    note:
      band !== scored
        ? `Skor mentah ${score}/100 akan menempatkan spesies ini di pita "${BAND_LABEL[scored]}", tetapi dibatasi ke "${BAND_LABEL[band]}" agar tidak melampaui kategori IUCN resminya (${flora.conservation}). Tekanan pemanfaatan tidak sama dengan penurunan populasi.`
        : flora.conservation === "LC"
          ? "Penilaian IUCN resmi tersedia; skor tambahan mencerminkan tekanan pemanfaatan, bukan status populasi."
          : "Skor ini heuristik, bukan penilaian IUCN. Kategori IUCN resmi tetap yang berlaku.",
  };
}

export function riskRegister(): readonly SpeciesRisk[] {
  return FLORA.map(assessSpecies).sort((a, b) => b.score - a.score || a.commonName.localeCompare(b.commonName));
}

export interface CorpusCoverage {
  /** Recipes whose every ingredient carries a flora id — fully traceable. */
  readonly fullyLinked: number;
  /** Recipes with at least one named ingredient we cannot map to a species. */
  readonly partlyLinked: number;
  /** Distinct species actually referenced by at least one recipe. */
  readonly linkedSpecies: number;
  /** Species in the flora register that no recipe uses yet. */
  readonly unlinkedSpecies: number;
  readonly totalRecipes: number;
}

/**
 * The honest denominator. A recipe may name "daun sirih" as free text without a
 * flora id; we cannot trace its harvest pressure, so we must not pretend the
 * corpus is fully measured.
 */
export function corpusCoverage(): CorpusCoverage {
  let fully = 0;
  let partly = 0;
  const linked = new Set<string>();
  for (const r of RECIPES) {
    const ids = r.ingredients.map((i) => i.floraId).filter((x): x is string => Boolean(x));
    for (const id of ids) linked.add(id);
    if (ids.length === r.ingredients.length && r.ingredients.length > 0) fully += 1;
    else partly += 1;
  }
  return {
    fullyLinked: fully,
    partlyLinked: partly,
    linkedSpecies: linked.size,
    unlinkedSpecies: FLORA.filter((f) => !linked.has(f.id)).length,
    totalRecipes: RECIPES.length,
  };
}

export interface RiskSummary {
  readonly total: number;
  readonly byBand: Readonly<Record<RiskBand, number>>;
  readonly protectedCount: number;
  readonly endemicCount: number;
  readonly toxicCount: number;
  readonly highest: readonly SpeciesRisk[];
  readonly coverage: CorpusCoverage;
  readonly caveat: string;
}

export function riskSummary(): RiskSummary {
  const rows = riskRegister();
  const byBand: Record<RiskBand, number> = {
    kritis: 0,
    tinggi: 0,
    sedang: 0,
    rendah: 0,
    "belum-dinilai": 0,
  };
  for (const r of rows) byBand[r.band] += 1;

  return {
    total: rows.length,
    byBand,
    protectedCount: FLORA.filter((f) => f.protectedId).length,
    endemicCount: FLORA.filter((f) => f.endemic).length,
    toxicCount: FLORA.filter((f) => f.toxic).length,
    highest: rows.filter((r) => r.band === "kritis" || r.band === "tinggi").slice(0, 6),
    coverage: corpusCoverage(),
    caveat:
      "Indeks ini alat prioritas, bukan penilaian IUCN. Kategori resmi tetap berlaku. " +
      "Skor dihitung dari kategori publikasi, status hukum, endemisitas, CITES, dan tekanan pemanfaatan dalam korpus.",
  };
}

/**
 * "What would we lose" — for each high-risk species, which recipes depend on
 * it entirely. This converts an abstract conservation number into a concrete
 * loss statement, which is what moves policy.
 */
export function lossAnalysis() {
  const risky = new Set(
    riskRegister()
      .filter((r) => r.band === "kritis" || r.band === "tinggi")
      .map((r) => r.id),
  );

  return RECIPES.map((r) => {
    const linked = r.ingredients
      .map((i) => i.floraId)
      .filter((id): id is string => Boolean(id));
    const atRisk = linked.filter((id) => risky.has(id));
    return {
      recipeId: r.id,
      title: r.title,
      manuscriptId: r.manuscriptId,
      totalIngredients: r.ingredients.length,
      linkedIngredients: linked.length,
      atRiskIngredients: atRisk,
      /** Meaningful only when the corpus records the flora id. */
      dependency:
        linked.length === 0
          ? "tidak-terukur"
          : atRisk.length === 0
            ? "aman"
            : atRisk.length === linked.length
              ? "penuh"
              : "sebagian",
    } as const;
  }).filter((x) => x.dependency === "penuh" || x.dependency === "sebagian");
}
