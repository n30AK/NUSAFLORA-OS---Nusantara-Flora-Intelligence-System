import { getSpecies, listPublished } from "./species-service";
import type {
  DrugInteractionVerdict,
  InteractionRule,
  RiskLevel,
  Species,
} from "@/lib/domain/types";

/** Risk ordering used for triage (highest wins). */
export const RISK_WEIGHT: Readonly<Record<RiskLevel, number>> = {
  MERAH: 3,
  KUNING: 2,
  HIJAU: 1,
  TIDAK_DIKETAHUI: 0,
};

export const RISK_COPY: Readonly<
  Record<RiskLevel, { headline: string; action: string; tone: string }>
> = {
  MERAH: {
    headline: "BERHENTI — risiko tinggi",
    action:
      "Jangan kombinasikan. Hubungi dokter/apoteker sebelum melanjutkan. Bila sudah diminum dan muncul perdarahan, pusing berat, atau sesak — segera ke IGD atau hubungi 119.",
    tone: "danger",
  },
  KUNING: {
    headline: "HATI-HATI — perlu pemantauan",
    action:
      "Konsultasikan dulu ke apoteker/dokter. Pantau gejala dan tekanan darah. Jangan menaikkan dosis tanpa arahan tenaga kesehatan.",
    tone: "warn",
  },
  HIJAU: {
    headline: "Relatif aman pada dosis lazim",
    action:
      "Tetap ikuti dosis anjuran dan jaga jarak konsumsi 1–2 jam dari obat dokter. Hentikan bila muncul keluhan.",
    tone: "ok",
  },
  TIDAK_DIKETAHUI: {
    headline: "Data belum memadai",
    action:
      "Belum ada data interaksi terverifikasi untuk kombinasi ini. Perlakukan sebagai berisiko dan tanyakan ke apoteker.",
    tone: "muted",
  },
};

const ADVISORY =
  "Informasi ini bersifat edukasi, bukan pengganti diagnosis atau resep dokter. " +
  "Selalu konsultasikan ke tenaga kesehatan (UU 17/2023).";

/** Normalise free-text drug names and drop noise words. */
const NOISE = new Set([
  "",
  "obat",
  "obat dokter",
  "pilih",
  "none",
  "tidak ada",
  "tidak",
  "lainnya",
]);

function tokens(input: string): string[] {
  return input
    .toLowerCase()
    .split(/[^a-z0-9]+/g)
    .map((t) => t.trim())
    .filter((t) => t.length > 2 && !NOISE.has(t));
}

/** Does a rule's keyword list match the user's drug entry? */
export function ruleMatches(rule: InteractionRule, drug: string): boolean {
  const haystack = ` ${drug.toLowerCase()} `;
  const userTokens = tokens(drug);
  return rule.with.some((keyword) => {
    const k = keyword.toLowerCase().trim();
    if (!k) return false;
    if (haystack.includes(` ${k} `) || haystack.includes(k)) return true;
    const keyTokens = k.split(/\s+/);
    return keyTokens.some((kt) => kt.length > 3 && userTokens.includes(kt));
  });
}

/**
 * Evaluate a single herb against a list of drugs; worst risk wins, but every
 * MERAH hit is preserved so the UI can explain all dangers.
 */
export function evaluateSpecies(species: Species, drugs: readonly string[]): DrugInteractionVerdict {
  const entries = drugs.map((d) => d.trim()).filter((d) => d && !NOISE.has(d.toLowerCase()));

  if (entries.length === 0) {
    return {
      level: "TIDAK_DIKETAHUI",
      headline: "Belum ada obat yang dipilih",
      detail: "Pilih nama obat dokter Anda untuk memeriksa potensi interaksi.",
      action: RISK_COPY.TIDAK_DIKETAHUI.action,
      citations: [],
      matchedSpecies: [species.id],
      advisory: ADVISORY,
    };
  }

  const hits: { rule: InteractionRule; drug: string }[] = [];
  for (const drug of entries) {
    for (const rule of species.interactions) {
      if (ruleMatches(rule, drug)) hits.push({ rule, drug });
    }
  }

  // Toxicity overrides everything — a poisonous plant is MERAH regardless.
  if (species.toxicity.isToxic && species.toxicity.level === "MERAH") {
    return {
      level: "MERAH",
      headline: `${species.commonName} beracun — tidak boleh dikonsumsi bersama obat apa pun`,
      detail: `${species.toxicity.symptoms.join(", ") || "gejala keracunan akut"}. ${
        species.toxicity.firstAid.join(" ")
      }`,
      action: RISK_COPY.MERAH.action,
      citations: [...new Set(species.interactions.flatMap((r) => r.citations))],
      matchedSpecies: [species.id],
      advisory: ADVISORY,
    };
  }

  if (hits.length === 0) {
    return {
      level: "TIDAK_DIKETAHUI",
      headline: "Tidak ditemukan data interaksi untuk kombinasi ini",
      detail: `Kami tidak memiliki catatan interaksi terverifikasi antara ${species.commonName} dan ${entries.join(", ")}. Ketiadaan data bukan jaminan aman.`,
      action: RISK_COPY.TIDAK_DIKETAHUI.action,
      citations: species.citations.map((c) => c.id),
      matchedSpecies: [species.id],
      advisory: ADVISORY,
    };
  }

  const worst = hits.reduce(
    (acc, h) => (RISK_WEIGHT[h.rule.level] > RISK_WEIGHT[acc.rule.level] ? h : acc),
    hits[0]!,
  );

  return {
    level: worst.rule.level,
    headline: RISK_COPY[worst.rule.level].headline,
    detail: hits.map((h) => `• ${h.drug}: ${h.rule.note}`).join(" "),
    action: RISK_COPY[worst.rule.level].action,
    citations: [...new Set(hits.flatMap((h) => h.rule.citations))],
    matchedSpecies: [species.id],
    advisory: ADVISORY,
  };
}

/**
 * Cross-check *all* published herbs against a drug list. Used by the
 * "Tombol Panik" when the user has not scanned a plant yet (e.g. they type
 * the jamu they drink). Deterministic and offline.
 */
export function triageAll(drugs: readonly string[], limit = 50): DrugInteractionVerdict[] {
  const results = listPublished()
    .map((s) => evaluateSpecies(s, drugs))
    .filter((v) => v.level === "MERAH" || v.level === "KUNING")
    .sort(
      (a, b) =>
        RISK_WEIGHT[b.level] - RISK_WEIGHT[a.level] ||
        a.headline.localeCompare(b.headline),
    );
  return results.slice(0, limit);
}

export function evaluateByName(speciesId: string, drugs: readonly string[]): DrugInteractionVerdict {
  const species = getSpecies(speciesId);
  if (!species) throw new Error("Spesies tidak ditemukan");
  return evaluateSpecies(species, drugs);
}
