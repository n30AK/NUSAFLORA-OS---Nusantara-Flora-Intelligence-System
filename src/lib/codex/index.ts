import { FLORA, FLORA_BY_ID, type FloraTaxon } from "./flora";
import {
  CITATIONS,
  CITATION_BY_ID,
  CLINICAL_LABEL,
  EVIDENCE_TIER_LABEL,
  MANUSCRIPTS,
  type Citation,
  type Manuscript,
} from "./manuscripts";
import { RECIPES, type Recipe } from "./recipes";
import {
  CATEGORY_SLUG,
  FARMING_PRACTICES,
  SLUG_TO_CATEGORY,
  practicesInCategory,
  type FarmingPractice,
} from "./farming";
import { CERTIFICATE_DISCLAIMER, STANDARDS } from "./certification";
import {
  assessSpecies,
  lossAnalysis,
  riskRegister,
  riskSummary,
  BAND_LABEL,
  BAND_COLOR,
  type RiskBand,
  type SpeciesRisk,
} from "./risk";
import { sbStats, type CodexStats } from "./supabase";
import type { KingdomId } from "@/lib/domain/types";

export {
  FLORA,
  FLORA_BY_ID,
  CITATIONS,
  CITATION_BY_ID,
  MANUSCRIPTS,
  RECIPES,
  FARMING_PRACTICES,
  CATEGORY_SLUG,
  SLUG_TO_CATEGORY,
  practicesInCategory,
  EVIDENCE_TIER_LABEL,
  CLINICAL_LABEL,
  CERTIFICATE_DISCLAIMER,
  STANDARDS,
  assessSpecies,
  lossAnalysis,
  riskRegister,
  riskSummary,
  BAND_LABEL,
  BAND_COLOR,
};
export type {
  FloraTaxon,
  Citation,
  Manuscript,
  Recipe,
  FarmingPractice,
  RiskBand,
  SpeciesRisk,
};

/**
 * Data access for the codex. Pages call these; they never touch Supabase
 * directly, so the fallback policy lives in exactly one place.
 */

export interface CodexSummary extends CodexStats {
  readonly source: "live" | "mirror";
}

function mirrorStats(): CodexStats {
  const tiers: Record<string, number> = {};
  for (const c of CITATIONS)
    tiers[String(c.evidenceTier)] = (tiers[String(c.evidenceTier)] ?? 0) + 1;
  const kingdoms = new Set<string>();
  for (const f of FLORA) for (const k of f.kingdoms) kingdoms.add(k);
  return {
    flora: FLORA.length,
    flora_verified: FLORA.filter((f) => f.verified).length,
    flora_toxic: FLORA.filter((f) => f.toxic).length,
    flora_protected: FLORA.filter((f) => f.protectedId).length,
    flora_endemic: FLORA.filter((f) => f.endemic).length,
    manuscripts: MANUSCRIPTS.length,
    manuscripts_digitized: MANUSCRIPTS.filter((m) => m.digitized).length,
    citations: CITATIONS.length,
    recipes: RECIPES.length,
    recipes_verified: RECIPES.filter(
      (r) => r.clinicalStatus !== "traditional_only",
    ).length,
    practices: FARMING_PRACTICES.length,
    pusaka_public: 1,
    pusaka_protected: 2,
    kingdoms: kingdoms.size,
    evidence_tiers: tiers,
  };
}

export async function getCodexSummary(): Promise<CodexSummary> {
  const live = await sbStats();
  if (live.ok && live.data) return { ...live.data, source: "live" };
  return { ...mirrorStats(), source: "mirror" };
}

/**
 * Korpus yang BERLAKU di proses ini.
 *
 * ── MENGAPA SALINAN, BUKAN HASIL BACA LANGSUNG ────────────────────────────
 * Dua puluh sembilan tempat di aplikasi memakai `getAllFlora()`/`getFlora()`
 * secara sinkron: halaman server, penghitung di tata letak, peta situs, dan
 * mesin pemindaian. Membuat semuanya `await` berarti mengubah bentuk halaman
 * hanya untuk satu lapisan suntingan yang jarang berubah.
 *
 * Jadi lapisan suntingan memuat sekali (`muatKorpus()`), dan semua pembaca
 * sinkron mengambil salinan itu. Selama belum dimuat, isinya korpus kode —
 * jadi tidak ada jendela waktu di mana daftar flora kosong.
 *
 * Penting: salinan ini berlaku per-proses. Di Cloudflare Workers setiap
 * isolate punya salinannya sendiri, dan itu dapat diterima karena yang
 * tertinggal hanyalah suntingan terakhir — bukan isi korpus.
 */
let berlaku: readonly FloraTaxon[] = FLORA;
let petaBerlaku: Readonly<Record<string, FloraTaxon>> = FLORA_BY_ID;

export function korpusBerlaku(): readonly FloraTaxon[] {
  return berlaku;
}

/** Pasang korpus hasil `bacaKorpus()`. Hanya dipanggil lapisan suntingan. */
export function pasangKorpus(flora: readonly FloraTaxon[]): void {
  berlaku = flora;
  petaBerlaku = Object.fromEntries(flora.map((f) => [f.id, f]));
}

export function getAllFlora(): readonly FloraTaxon[] {
  return berlaku;
}

export function getFlora(id: string): FloraTaxon | undefined {
  return petaBerlaku[id];
}

export function getManuscript(id: string): Manuscript | undefined {
  return MANUSCRIPTS.find((m) => m.id === id);
}

export function getRecipesForManuscript(
  manuscriptId: string,
): readonly Recipe[] {
  return RECIPES.filter((r) => r.manuscriptId === manuscriptId);
}

export function getRecipesForFlora(floraId: string): readonly Recipe[] {
  return RECIPES.filter((r) =>
    r.ingredients.some((i) => i.floraId === floraId),
  );
}

export function getCitations(ids: readonly string[]): readonly Citation[] {
  return ids
    .map((id) => CITATION_BY_ID[id])
    .filter((c): c is Citation => Boolean(c));
}

export function getFarmingPractices(): readonly FarmingPractice[] {
  return FARMING_PRACTICES;
}

/** Full-text-ish search across the corpus (title, local name, scientific name). */
export function searchCodex(query: string): {
  flora: readonly FloraTaxon[];
  manuscripts: readonly Manuscript[];
  recipes: readonly Recipe[];
  practices: readonly FarmingPractice[];
} {
  const q = query.trim().toLowerCase();
  if (q.length < 2) {
    return { flora: [], manuscripts: [], recipes: [], practices: [] };
  }
  const hit = (...fields: (string | undefined)[]) =>
    fields.some((f) => f?.toLowerCase().includes(q));

  return {
    flora: FLORA.filter((f) =>
      hit(
        f.commonName,
        f.scientificName,
        f.family,
        f.genus,
        f.headline,
        ...f.localNames,
      ),
    ),
    manuscripts: MANUSCRIPTS.filter((m) =>
      hit(m.title, m.summary, m.originRegion, ...(m.alternateTitles ?? [])),
    ),
    recipes: RECIPES.filter((r) =>
      hit(
        r.title,
        r.indication,
        r.regionalContext,
        ...r.ingredients.map((i) => i.name),
      ),
    ),
    practices: FARMING_PRACTICES.filter((p) =>
      hit(p.name, p.category, p.description, p.region),
    ),
  };
}

export function floraByKingdom(kingdom: KingdomId): readonly FloraTaxon[] {
  return FLORA.filter((f) => f.kingdoms.includes(kingdom));
}

/** Evidence tier of the strongest citation attached to a species. */
export function strongestTier(flora: FloraTaxon): number {
  const tiers = flora.citationIds
    .map((id) => CITATION_BY_ID[id]?.evidenceTier)
    .filter((t): t is NonNullable<typeof t> => typeof t === "number");
  return tiers.length > 0 ? Math.min(...tiers) : 5;
}

export const CODEX_TOTALS = {
  flora: FLORA.length,
  manuscripts: MANUSCRIPTS.length,
  citations: CITATIONS.length,
  recipes: RECIPES.length,
  practices: FARMING_PRACTICES.length,
} as const;
