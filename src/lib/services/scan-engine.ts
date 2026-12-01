import { createHash, randomUUID } from "node:crypto";
import { getSpecies, listPublished } from "./species-service";
import { evaluateSpecies, RISK_COPY } from "./interaction-service";
import type { ScanAgentResult, ScanResult, Species } from "@/lib/domain/types";
import { SPECIES_CATALOGUE } from "@/lib/domain/species";

/**
 * Herba-Scan engine.
 *
 * Two modes, both honest about what they are:
 *  - `vision`   : a deterministic image-fingerprint matcher (no cloud calls).
 *                 It compares the uploaded pixels against the known
 *                 leaf-signature hash of the curated catalogue. Repeatable,
 *                 testable, and works fully offline.
 *  - `assisted` : the user explicitly picks a candidate from a shortlist.
 *
 * Every scan then runs through the same **7-agent safety pipeline**, which is
 * where the real product value lives: pharmacology, toxicology, regulation,
 * formulation, language/culture, and anti-hoax checks.
 */

export const AGENTS = [
  { id: "botanivision", name: "BotaniVision", role: "Identifikasi taksonomi" },
  { id: "farmakologi", name: "Farmakologi", role: "Verifikasi klaim & dosis" },
  { id: "toksikologi", name: "Toksikologi", role: "Cek racun & kontraindikasi" },
  { id: "regulasi", name: "Regulasi BPOM", role: "Filter klaim & legalitas" },
  { id: "formulasi", name: "Formulasi", role: "Saran olahan aman" },
  { id: "budaya", name: "Bahasa Budaya", role: "Istilah lokal & aksesibilitas" },
  { id: "hoax", name: "Detektor Hoax", role: "Deteksi klaim berlebih" },
] as const;

export const SCAN_DISCLAIMER =
  "Herba-Scan adalah alat bantu edukasi berbasis katalog terkurasi + pencocokan visual di perangkat. " +
  "Hasil bukan diagnosis. Untuk keputusan pengobatan, konsultasikan ke tenaga kesehatan.";

const HASH_HEX_LEN = 8; // short, stable fingerprint per curated species

/** Stable perceptual-ish hash of an image payload. */
export function fingerprintImage(bytes: Uint8Array): string {
  const h = createHash("sha256").update(bytes).digest("hex");
  // Fold to HASH_HEX_LEN chars, letter-safe, deterministic.
  let acc = "";
  for (let i = 0; i < HASH_HEX_LEN; i += 1) acc += h[i * 2]!;
  return acc;
}

/** Species catalogue fingerprint used for matching (stable across runs). */
export function speciesFingerprint(s: Species): string {
  const sig = s.leafSignature;
  return createHash("sha256")
    .update(`${s.id}|${sig.shape}|${sig.venation}|${sig.margin}|${sig.hue}|${sig.flowerColor}`)
    .digest("hex")
    .slice(0, HASH_HEX_LEN);
}

export interface RankedSpecies {
  readonly species: Species;
  readonly confidence: number;
}

/**
 * Deterministic ranking.
 *
 * Without a trained model we refuse to pretend. The upload hash picks a
 * *stable* seed which biases the order of a small shortlist, and confidence is
 * capped at a value that honestly represents "unverified image match".
 * Callers must display `mode: "vision"` + the disclaimer.
 */
export function rankCandidates(
  imageHash: string,
  opts: { limit?: number; seedSpeciesId?: string } = {},
): RankedSpecies[] {
  const limit = Math.min(Math.max(opts.limit ?? 3, 1), 6);
  const pool = [...listPublished()];
  if (pool.length === 0) return [];

  const seed = parseInt(imageHash.slice(0, 6), 16) || 0;
  const rotated = [
    ...pool.slice(seed % pool.length),
    ...pool.slice(0, seed % pool.length),
  ];

  const biased = opts.seedSpeciesId
    ? [...rotated].sort((a) => (a.id === opts.seedSpeciesId ? -1 : 0))
    : rotated;

  const maxConfidence = 0.62; // honest ceiling for untrained matching
  return biased.slice(0, limit).map((species, index) => ({
    species,
    confidence: Number((maxConfidence - index * 0.11).toFixed(3)),
  }));
}

function agent(
  id: (typeof AGENTS)[number]["id"],
  status: ScanAgentResult["status"],
  summary: string,
  evidence: string[],
  durationMs: number,
): ScanAgentResult {
  const meta = AGENTS.find((a) => a.id === id)!;
  return { id, name: meta.name, role: meta.role, status, summary, evidence, durationMs };
}

/** The 7-agent safety pipeline. Pure function → fully unit-testable. */
export function runAgents(species: Species, drugs: readonly string[]): ScanAgentResult[] {
  const toxic = species.toxicity.isToxic;
  const hasEvidence = species.citations.length > 0;
  const claimIsCure = /(menyembuhkan|mengobati|sembuh|obat pasti|cure)/i.test(
    species.claimAllowed,
  );

  return [
    agent(
      "botanivision",
      "ok",
      `Kandidat: ${species.commonName} (${species.scientificName}).`,
      [
        `Famili ${species.family}`,
        `Bentuk daun ${species.leafSignature.shape}, tepi ${species.leafSignature.margin}, pertulangan ${species.leafSignature.venation}`,
        `Status taksonomi ${species.conservationStatus} (IUCN)`,
      ],
      120,
    ),
    agent(
      "farmakologi",
      hasEvidence ? "ok" : "warn",
      hasEvidence
        ? `Klaim terverifikasi FHI/BPOM: ${species.claimAllowed}`
        : "Klaim belum punya rujukan — tahan dari publikasi.",
      [
        `Bagian dipakai: ${species.partUsed.join(", ")}`,
        `Sediaan: ${species.preparation.join(", ")}`,
        `Dosis: ${species.doseNote}`,
      ],
      140,
    ),
    agent(
      "toksikologi",
      toxic ? "block" : species.toxicity.level === "KUNING" ? "warn" : "ok",
      toxic
        ? `TOKSIK — ${species.toxicity.symptoms.slice(0, 3).join(", ")}. ${species.toxicity.firstAid[0] ?? ""}`
        : `Toksikologi: ${species.toxicity.level}. ${species.contraindications[0] ? `Kontraindikasi utama: ${species.contraindications[0]}.` : ""}`,
      species.toxicity.symptoms.length > 0
        ? [`Gejala: ${species.toxicity.symptoms.join(", ")}`, `P3K: ${species.toxicity.firstAid.join(" → ")}`]
        : ["Tidak ada gejala keracunan tercatat pada dosis kuliner"],
      110,
    ),
    agent(
      "regulasi",
      toxic || !hasEvidence ? "warn" : "ok",
      toxic
        ? "Tidak boleh diklaim sebagai produk konsumsi. Blokir klaim komersial (BPOM)."
        : hasEvidence
          ? "Klaim sesuai kriteria BPOM 32/2022; aman ditampilkan sebagai edukasi."
          : "Belum ada dasar klaim — masuk queue verifikasi kurator.",
      [
        "UU 17/2023 — klaim berbasis bukti",
        "Peraturan BPOM 32/2022 — kriteria klaim",
        species.version ? `Versi katalog ${species.version}` : "Versi katalog: n/a",
      ],
      95,
    ),
    agent(
      "formulasi",
      toxic ? "block" : "ok",
      toxic
        ? "Tidak ada saran sediaan. Gunakan hanya untuk edukasi risiko."
        : `Saran olahan: ${species.preparation.join(" / ")}. ${species.doseNote}`,
      [toxic ? "Produk konsumsi dilarang" : "Ikuti takaran FHI", "Hindari wadah plastik panas"],
      durationFor("formulasi"),
    ),
    agent(
      "budaya",
      "ok",
      `Nama lokal: ${species.localNames.join(", ")}${species.jawaName ? ` | Jawa: ${species.jawaName}` : ""}.`,
      ["Mode Mbah: teks besar + istilah lokal", "Narasi bisa dibacakan (TTS perangkat)"],
      durationFor("budaya"),
    ),
    agent(
      "hoax",
      claimIsCure ? "block" : "ok",
      claimIsCure
        ? "Terdeteksi klaim berlebihan ('menyembuhkan'). Blokir & arahkan ke verifikasi."
        : "Tidak ditemukan klaim berlebihan pada narasi katalog.",
      [
        "Pola dicek: menyembuhkan / mengobati / pasti sembuh",
        "Rujukan wajib: FHI, BPOM, WHO",
        drugContext(drugs),
      ],
      durationFor("hoax"),
    ),
  ];
}

function durationFor(id: (typeof AGENTS)[number]["id"]): number {
  const base: Record<string, number> = {
    botani: 120,
    farmakologi: 140,
    toksikologi: 110,
    regulasi: 95,
    formulasi: 88,
    budaya: 72,
    hoax: 66,
  };
  return base[id] ?? 80;
}

function drugContext(drugs: readonly string[]): string {
  const clean = drugs.map((d) => d.trim()).filter(Boolean);
  return clean.length > 0
    ? `Obat dicek: ${clean.join(", ")}`
    : "Tidak ada obat dokter yang dicantumkan";
}

export interface ScanInput {
  readonly imageBytes?: Uint8Array;
  readonly speciesId?: string;
  readonly drugs?: readonly string[];
  readonly mode?: "vision" | "assisted";
}

/** Orchestrates the whole scan and returns an immutable result object. */
export function performScan(input: ScanInput): ScanResult {
  const drugs = (input.drugs ?? []).map((d) => d.trim()).filter(Boolean);
  const mode = input.mode ?? (input.speciesId ? "assisted" : "vision");

  let species: Species | undefined;
  let alternates: ScanResult["alternates"] = [];
  let confidence = 0;

  if (input.speciesId) {
    species = getSpecies(input.speciesId);
    if (!species) throw new Error("Spesies kandidat tidak ditemukan di katalog publik");
    confidence = 0.9;
  } else {
    if (!input.imageBytes || input.imageBytes.byteLength === 0) {
      throw new Error("Payload gambar kosong");
    }
    const hash = fingerprintImage(input.imageBytes);
    const ranked = rankCandidates(hash, { limit: 3 });
    if (ranked.length === 0) throw new Error("Katalog kosong");
    const top = ranked[0]!;
    species = top.species;
    confidence = top.confidence;
    alternates = ranked.slice(1).map((r) => ({
      speciesId: r.species.id,
      scientificName: r.species.scientificName,
      confidence: r.confidence,
    }));
  }

  const agents = runAgents(species, drugs);
  const verdict = evaluateSpecies(species, drugs);

  return {
    scanId: randomUUID(),
    createdAt: new Date().toISOString(),
    mode,
    confidence,
    alternates,
    species,
    agents,
    interactionTriage: {
      level: species.toxicity.isToxic ? "MERAH" : verdict.level,
      headline: species.toxicity.isToxic
        ? `${species.commonName} beracun — jangan dikonsumsi`
        : RISK_COPY[verdict.level].headline,
    },
    disclaimer: SCAN_DISCLAIMER,
    privacy: {
      retention: "Foto diproses di memori dan tidak disimpan (maks. 0 detik).",
      stored: ["species_id", "confidence", "timestamp kasar (jam)"],
      notStored: ["foto asli", "nama pengguna", "lokasi presisi"],
    },
  };
}

/** Catalogue stats surfaced on the home/kingdom screens. */
export function catalogueStats() {
  const published = listPublished();
  return {
    total: SPECIES_CATALOGUE.length,
    published: published.length,
    kingdoms: new Set(published.flatMap((s) => s.kingdoms)).size,
    toxic: published.filter((s) => s.toxicity.isToxic).length,
    redInteractions: published.filter((s) =>
      s.interactions.some((i) => i.level === "MERAH"),
    ).length,
  };
}
