import { SPECIES_CATALOGUE, SPECIES_DRAFTS } from "@/lib/domain/species";
import type { KingdomId, Species } from "@/lib/domain/types";

const ALL: readonly Species[] = [...SPECIES_CATALOGUE, ...SPECIES_DRAFTS];

/**
 * Public catalogue access.
 *
 * Data-governance rule: only `published` records are ever exposed publicly.
 * Draft / in_review records stay server-side until a curator signs off —
 * this mirrors the TKDL (NUSA-PUSAKA) workflow and prevents unverified
 * medical claims leaking to end users (UU 17/2023 art. 190-193).
 */
export function listPublished(): readonly Species[] {
  return ALL.filter((s) => s.verificationStatus === "published");
}

export function getSpecies(id: string): Species | undefined {
  return listPublished().find((s) => s.id === id);
}

/** Draft accessor is intentionally server-only (no API route exposes it). */
export function listForCuration(): readonly Species[] {
  return ALL;
}

export function normalise(input: string): string {
  return input
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export interface SearchOptions {
  readonly kingdom?: KingdomId;
  readonly limit?: number;
}

export function searchSpecies(query: string, opts: SearchOptions = {}): readonly Species[] {
  const q = normalise(query);
  /*
   * Kueri kosong berarti "tampilkan katalog", bukan "cari sesuatu". Dulu
   * batasnya 20 untuk semua kueri, dan ketika kitab melewati 20 spesies,
   * pencarian kosong diam-diam menyembunyikan sisanya. Sekarang kueri kosong
   * memakai batas penuh; kueri berisi tetap 20 karena itu daftar hasil.
   */
  const limit = Math.min(Math.max(opts.limit ?? (q ? 20 : 50), 1), 50);
  let pool = listPublished();
  if (opts.kingdom) pool = pool.filter((s) => s.kingdoms.includes(opts.kingdom!));
  if (!q) return pool.slice(0, limit);

  const scored = pool
    .map((s) => ({ s, score: scoreSpecies(s, q) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.s.commonName.localeCompare(b.s.commonName));

  return scored.slice(0, limit).map((x) => x.s);
}

/** Ranked, deterministic relevance: exact name > prefix > family > claim text. */
export function scoreSpecies(s: Species, q: string): number {
  const names = [s.commonName, s.scientificName, ...s.localNames, s.jawaName ?? ""]
    .map(normalise)
    .filter(Boolean);

  if (names.some((n) => n === q)) return 100;
  if (names.some((n) => n.startsWith(q))) return 80;
  if (names.some((n) => n.includes(q))) return 60;

  const latin = normalise(s.scientificName);
  if (latin.includes(q)) return 55;
  if (normalise(s.family).includes(q)) return 40;
  if (normalise(s.genus).includes(q)) return 38;
  if (normalise(s.claimAllowed).includes(q)) return 20;
  if (s.kingdoms.some((k) => k.includes(q))) return 15;
  return 0;
}

export function countByKingdom(): Readonly<Record<KingdomId, number>> {
  const counts: Record<KingdomId, number> = {
    medika: 0,
    venenum: 0,
    pangan: 0,
    tani: 0,
    horti: 0,
    silva: 0,
    gulma: 0,
  };
  for (const s of listPublished()) {
    for (const k of s.kingdoms) counts[k] += 1;
  }
  return counts as Readonly<Record<KingdomId, number>>;
}
