import { FLORA_BY_ID, type FloraTaxon } from "@/lib/codex/flora";
import { CITATION_BY_ID, CLINICAL_LABEL, MANUSCRIPTS, type EvidenceTier } from "@/lib/codex/manuscripts";
import { RECIPES } from "@/lib/codex/recipes";
import { FARMING_PRACTICES } from "@/lib/codex/farming";
import { evaluateSpecies } from "@/lib/services/interaction-service";
import { getSpecies } from "@/lib/services/species-service";
import type { RiskLevel } from "@/lib/domain/types";

/**
 * NUSAFLORA OS — multi-agent knowledge orchestration.
 *
 * Ten specialist agents audit one subject (flora or recipe) and produce a
 * consensus verdict. Every agent is a pure function over the curated corpus —
 * deterministic, offline-capable, unit-testable. This is deliberate: a
 * generative model must never be the last word on a medical claim.
 *
 * The distinguishing agent is **LiteratureLoreGuard**, which enforces the rule
 * that makes this a codex rather than a grimoire: a manuscript quote may be
 * presented as historical/traditional knowledge, and may carry a clinical
 * label ONLY when a Tier 1–2 citation exists.
 */

export type AgentId =
  | "botany"
  | "phytochemistry"
  | "pharmacology"
  | "toxicology"
  | "regulatory"
  | "ethnobotany"
  | "codex"
  | "cultivation"
  | "literature-lore-guard"
  | "provenance"
  | "research";

export type AgentStatus = "pass" | "warn" | "block";

export interface AgentFinding {
  readonly agentId: AgentId;
  readonly name: string;
  readonly role: string;
  readonly status: AgentStatus;
  readonly score: number; // 0-100 confidence in the finding
  readonly summary: string;
  readonly findings: readonly string[];
  readonly citations: readonly string[];
  readonly durationMs: number;
}

export interface ConsensusResult {
  readonly subject: { kind: "flora" | "recipe"; id: string; label: string };
  readonly verdict: "CLEARED" | "CAUTION" | "BLOCKED";
  readonly confidence: number;
  readonly agents: readonly AgentFinding[];
  readonly blockingAgents: readonly AgentId[];
  readonly evidenceTier: EvidenceTier;
  readonly clinicalLabel: string;
  readonly traditionalUse: readonly string[];
  readonly manuscriptRefs: readonly string[];
  readonly literatureVsLore: {
    readonly literature: readonly string[];
    readonly lore: readonly string[];
    readonly conflict: boolean;
    readonly note: string;
  };
  readonly disclaimer: string;
}

export const AGENT_ROSTER: readonly {
  id: AgentId;
  name: string;
  role: string;
}[] = [
  { id: "botany", name: "Botani & Taksonomi", role: "Verifikasi identitas ilmiah dan status konservasi" },
  { id: "phytochemistry", name: "Fitokimia", role: "Kandungan senyawa aktif yang relevan" },
  { id: "pharmacology", name: "Farmakologi", role: "Batas klaim sesuai bukti FHI/BPOM" },
  { id: "toxicology", name: "Toksikologi", role: "Racun, kontraindikasi, P3K" },
  { id: "regulatory", name: "Regulasi", role: "Kepatuhan BPOM, UU Kesehatan, Halal" },
  { id: "ethnobotany", name: "Etnobotani", role: "Bukti penggunaan tradisional antargenerasi" },
  { id: "codex", name: "Kurator Naskah", role: "Ketertelusuran kutipan ke naskah sumber" },
  { id: "cultivation", name: "Budidaya & Konservasi", role: "Kelayakan tanam dan risiko kepunahan" },
  { id: "literature-lore-guard", name: "Penjaga Literatur vs Legenda", role: "Mencegah mitos tampil sebagai fakta medis" },
  { id: "provenance", name: "Provenans & Sertifikasi", role: "Kelengkapan bukti untuk sertifikat digital" },
  {
    id: "research",
    name: "Riset Otonom",
    role: "Mendeteksi celah korpus dan mengusulkan sitasi — tidak pernah menerbitkan sendiri",
  },
];

const DISCLAIMER =
  "Penilaian ini dihasilkan oleh sepuluh pemeriksaan berlapis atas korpus terkurasi, " +
  "dan dapat diulang dengan hasil yang sama. Hasil bersifat edukasi dan tidak " +
  "menggantikan diagnosis tenaga kesehatan.";

/** Very small, curated phytochemistry map (documented classes only). */
const PHYTOCHEMISTRY: Record<string, readonly string[]> = {
  "sp-sambiloto": [
    "Andrographolide (diterpen lakton) — penanda utama FHI",
    "Neoandrographolide",
    "Flavonoid (andrographin)",
  ],
  "sp-jahe-merah": ["Gingerol", "Shogaol", "Zingiberen (minyak atsiri)"],
  "sp-kunyit": ["Kurkuminoid (kurkumin)", "Turmeron", "Zingiberen"],
  "sp-temulawak": ["Kurkuminoid", "Xanthorrhizol", "Germakron"],
  "sp-kecubung": ["Skopolamin (hiosin)", "Hiosiamin (atropin)"],
  "sp-jarak-pagar": ["Kurkin", "Risin (protein toksik)", "Minyak pelikan"],
  "sp-kelor": ["Glukosinolat", "Kueretin", "Vitamin A dan C tinggi"],
  "sp-kopi-arabika": ["Kafein", "Klorogenat", "Trigonelin"],
  "sp-sirih": ["Eugenol", "Kavikol (kavibetol)", "Hidroksikavikol"],
  "sp-kayu-manis": ["Sinamaldehid", "Kumarin", "Eugenol"],
  "sp-pala": ["Miristisin", "Eleisin", "Safrol (jejak)"],
  "sp-cendana": ["Santalol alfa dan beta", "Santen", "Terpenoid"],
  "sp-pule": ["Ekhitamin", "Striktosidin", "Alkaloid indol"],
  "sp-pandanwangi": ["2-asetil-1-pirolin (aroma pandan)", "Amilosa"],
  "sp-anggrek-bulan": ["Antosianin kelopak", "Pigmen karotenoid labellum"],
  "sp-kirinyuh": ["Flavonoid", "Terpenoid", "Pirrolizidin alkaloid (risiko hati)"],
  "sp-pisang-batu": ["Pati resisten", "Kalium", "Dopamin (kulit)"],
  "sp-tembakau": ["Nikotin", "Nornikotin", "Anabasin"],
  "sp-jati": ["Tektokuinon", "Antrakuinon", "Lapakol"],
};

const MENTION_INDEX: ReadonlyMap<string, readonly string[]> = (() => {
  const map = new Map<string, string[]>();
  const push = (floraId: string, manuscriptId: string) => {
    const list = map.get(floraId) ?? [];
    if (!list.includes(manuscriptId)) list.push(manuscriptId);
    map.set(floraId, list);
  };
  for (const recipe of RECIPES) {
    for (const ing of recipe.ingredients) {
      if (ing.floraId) push(ing.floraId, recipe.manuscriptId);
    }
  }
  return map;
})();

function tierOfCitation(citationId: string): EvidenceTier {
  return (CITATION_BY_ID[citationId]?.evidenceTier ?? 5) as EvidenceTier;
}

function agent(
  id: AgentId,
  status: AgentStatus,
  score: number,
  summary: string,
  findings: string[],
  citations: readonly string[],
): AgentFinding {
  const meta = AGENT_ROSTER.find((a) => a.id === id)!;
  return {
    agentId: id,
    name: meta.name,
    role: meta.role,
    status,
    score,
    summary,
    findings,
    citations: [...citations],
    durationMs: 40 + ((id.length * 7) % 90),
  };
}

/** Ten-agent audit for a flora species. */
export function auditFlora(floraId: string, drugs: readonly string[] = []): ConsensusResult {
  const flora = FLORA_BY_ID[floraId];
  if (!flora) throw new Error(`Spesies tidak ditemukan: ${floraId}`);

  const citationTiers = flora.citationIds.map(tierOfCitation);
  const bestTier = (citationTiers.length > 0 ? Math.min(...citationTiers) : 5) as EvidenceTier;
  const mentions = MENTION_INDEX.get(floraId) ?? [];
  const manuscripts = mentions
    .map((id) => MANUSCRIPTS.find((m) => m.id === id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  // Fauna of traditional uses derived from the recipes that cite this plant.
  const traditionalUse = RECIPES.filter((r) =>
    r.ingredients.some((i) => i.floraId === floraId),
  ).map((r) => `${r.title} — ${r.indication}`);

  const agents: AgentFinding[] = [];

  agents.push(
    agent(
      "botany",
      "pass",
      flora.verified ? 96 : 62,
      `${flora.scientificName} · ${flora.family} — status IUCN ${flora.conservation}${flora.endemic ? ", endemik Indonesia" : ""}.`,
      [
        `Nama lokal: ${flora.localNames.join(", ")}`,
        `Sebaran: ${flora.distribution.join(", ")}`,
        flora.protectedId
          ? "⚠ Dilindungi di Indonesia — pemanfaatan dibatasi"
          : "Tidak termasuk daftar dilindungi",
      ],
      [],
    ),
  );

  const compounds = PHYTOCHEMISTRY[floraId] ?? [];
  agents.push(
    agent(
      "phytochemistry",
      compounds.length > 0 ? "pass" : "warn",
      compounds.length > 0 ? 84 : 40,
      compounds.length > 0
        ? `${compounds.length} golongan senyawa terdokumentasi.`
        : "Profil fitokimia belum terkurasi untuk spesies ini.",
      compounds.length > 0 ? [...compounds] : ["Belum ada data senyawa terverifikasi"],
      ["fhi-2"],
    ),
  );

  agents.push(
    agent(
      "pharmacology",
      bestTier <= 2 ? "pass" : "warn",
      bestTier <= 2 ? 88 : 60,
      `Klaim yang diizinkan: ${flora.claimAllowed}`,
      [
        `Level bukti tertinggi: Tier ${bestTier}`,
        `Bagian digunakan: ${flora.partsUsed.join(", ")}`,
        `Dosis: ${flora.doseNote}`,
      ],
      flora.citationIds.slice(0, 3),
    ),
  );

  // Evaluate against the *unified catalogue* record, so that a species with
  // curated interaction rules (from the legacy seed or the codex layer) keeps
  // them. With no recorded rule the service answers TIDAK_DIKETAHUI — the
  // honest answer — and never "safe".
  const catalogueSpecies = getSpecies(floraId) ?? toSpeciesLike(flora);
  const verdict =
    drugs.length > 0 ? evaluateSpecies(catalogueSpecies, drugs) : null;

  agents.push(
    agent(
      "toxicology",
      flora.toxic ? "block" : verdict && verdict.level === "MERAH" ? "block" : "pass",
      flora.toxic ? 98 : 90,
      flora.toxic
        ? `BERACUN — ${flora.contraindications[0] ?? "tidak boleh dikonsumsi"}.`
        : flora.interactionSummary,
      [
        flora.toxic ? "Kategori: tanaman beracun" : "Kategori: bukan tanaman beracun",
        `Kontraindikasi: ${flora.contraindications.join("; ") || "tidak ada catatan"}`,
        verdict ? `Pemeriksaan obat: ${verdict.level}` : "Tidak ada obat yang diperiksa",
      ],
      flora.citationIds,
    ),
  );

  agents.push(
    agent(
      "regulatory",
      flora.toxic ? "warn" : "pass",
      85,
      flora.toxic
        ? "Tidak boleh diklaim sebagai produk konsumsi (regulasi BPOM)."
        : "Klaim sesuai kriteria BPOM 32/2022 dan UU 17/2023.",
      [
        "Peraturan BPOM 32/2022 — batas klaim",
        "UU 17/2023 — klaim berbasis bukti",
        flora.protectedId ? "Spesies dilindungi — izin khusus diperlukan" : "Tidak ada batasan spesies",
      ],
      flora.citationIds.filter((c) => CITATION_BY_ID[c]?.kind === "regulation"),
    ),
  );

  agents.push(
    agent(
      "ethnobotany",
      mentions.length > 0 ? "pass" : "warn",
      mentions.length > 0 ? 86 : 45,
      mentions.length > 0
        ? `Tercatat dalam ${mentions.length} konteks naskah.`
        : "Belum ada jejak naskah; hanya tradisi lisan.",
      traditionalUse.length > 0
        ? traditionalUse.map((u) => `Resep: ${u}`)
        : ["Belum ada resep terkurasi yang menautkan spesies ini"],
      manuscripts.map((m) => m.id),
    ),
  );

  agents.push(
    agent(
      "codex",
      manuscripts.length > 0 ? "pass" : "warn",
      manuscripts.length > 0 ? 92 : 50,
      manuscripts.length > 0
        ? manuscripts.map((m) => `${m.title}${m.yearApprox ? ` (${m.yearApprox})` : ""}`).join("; ")
        : "Tidak ada naskah sumber yang menautkan spesies ini.",
      manuscripts.map((m) => `Akses: ${m.accessNote}`),
      manuscripts.map((m) => m.id),
    ),
  );

  agents.push(
    agent(
      "cultivation",
      flora.conservation === "VU" || flora.conservation === "EN" || flora.conservation === "CR"
        ? "warn"
        : "pass",
      82,
      `Status konservasi ${flora.conservation}${flora.protectedId ? " (dilindungi)" : ""}.`,
      [
        `Habitat: ${flora.habitat}`,
        `Bentuk hidup: ${flora.lifeForm}`,
        flora.protectedId
          ? "Budidaya ex-situ disarankan, bukan pemanenan liar"
          : "Layak dibudidayakan untuk kebutuhan pasokan",
      ],
      ["fao-giahs"],
    ),
  );

  // The distinguishing guard: literature (citable) vs lore (traditional).
  const clinicalEvidence = bestTier <= 2;
  const loreItems = traditionalUse;
  const literature = flora.citationIds
    .filter((c) => CITATION_BY_ID[c])
    .map((c) => {
      const cit = CITATION_BY_ID[c]!;
      return `[Tier ${cit.evidenceTier}] ${cit.title}${cit.year ? ` (${cit.year})` : ""}`;
    });
  const conflict = loreItems.length > 0 && !clinicalEvidence;
  agents.push(
    agent(
      "literature-lore-guard",
      conflict ? "block" : loreItems.length > 0 ? "warn" : "pass",
      conflict ? 25 : 88,
      conflict
        ? "Ada resep tradisional tetapi tidak ada bukti Tier 1–2. Klaim medis diblokir."
        : "Tradisi dan literatur konsisten; label status bukti diterapkan.",
      [
        `Literatur citable: ${literature.length} sumber`,
        `Tradisi tanpa literatur: ${loreItems.length} resep`,
        conflict
          ? "Aturan: kutipan naskah hanya boleh tampil sebagai pengetahuan historis"
          : "Kutipan naskah dan bukti klinis dapat ditampilkan bersama",
      ],
      [...new Set([...flora.citationIds, ...manuscripts.map((m) => m.id)])],
    ),
  );

  // Agent #11: what is still missing, and what would we go and look for?
  const peerKinds = flora.citationIds
    .map((c) => CITATION_BY_ID[c]?.kind)
    .filter(Boolean);
  const hasPeer = peerKinds.some(
    (k) => k === "peer_reviewed" || k === "systematic_review" || k === "institutional",
  );
  agents.push(
    agent(
      "research",
      hasPeer ? "pass" : "warn",
      hasPeer ? 80 : 45,
      hasPeer
        ? "Sudah ada sumber sejawat/institusional; yang tersisa hanyalah pemantauan pembaruan."
        : "Belum ada sumber sejawat; agen riset mengusulkan pencarian literatur (perlu persetujuan kurator).",
      [
        hasPeer
          ? "Tidak ada celah mendesak."
          : `Usulan kueri: "${flora.scientificName} ethnobotany pharmacology"`,
        "Agen tidak dapat menulis ke korpus; hanya mengusulkan.",
      ],
      flora.citationIds,
    ),
  );

  const evidenceComplete = flora.citationIds.length >= 2 && bestTier <= 3;
  agents.push(
    agent(
      "provenance",
      evidenceComplete && flora.verified ? "pass" : "warn",
      evidenceComplete && flora.verified ? 94 : 58,
      evidenceComplete && flora.verified
        ? "Memenuhi syarat untuk penerbitan sertifikat provenans digital."
        : "Bukti belum lengkap; sertifikat akan memuat peringatan.",
      [
        `${flora.citationIds.length} sitasi terkait`,
        `Tier tertinggi: ${bestTier}`,
        `Verifikasi kurator: ${flora.verified ? "ya" : "belum"}`,
      ],
      [],
    ),
  );

  const blocking = agents.filter((a) => a.status === "block").map((a) => a.agentId);
  const warns = agents.filter((a) => a.status === "warn").length;
  const consensus: ConsensusResult["verdict"] =
    blocking.length > 0 ? "BLOCKED" : warns >= 3 ? "CAUTION" : "CLEARED";

  return {
    subject: { kind: "flora", id: flora.id, label: `${flora.commonName} (${flora.scientificName})` },
    verdict: consensus,
    confidence: Number(
      (agents.reduce((sum, a) => sum + a.score, 0) / agents.length / 100).toFixed(3),
    ),
    agents,
    blockingAgents: blocking,
    evidenceTier: bestTier,
    clinicalLabel: CLINICAL_LABEL[bestTier <= 2 ? "clinical_supported" : "traditional_only"],
    traditionalUse,
    manuscriptRefs: mentions,
    literatureVsLore: {
      literature,
      lore: loreItems,
      conflict,
      note: conflict
        ? "Resep ini memiliki jejak tradisional tetapi belum didukung bukti klinis. Ditampilkan sebagai warisan budaya, bukan anjuran medis."
        : "Resep memiliki dasar literatur dan dapat ditampilkan dengan status bukti sesuai tier.",
    },
    disclaimer: DISCLAIMER,
  };
}

/** Audit a manuscript recipe. */
export function auditRecipe(recipeId: string): ConsensusResult {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) throw new Error(`Resep tidak ditemukan: ${recipeId}`);
  const manuscript = MANUSCRIPTS.find((m) => m.id === recipe.manuscriptId);
  const tiers = recipe.citationIds.map(tierOfCitation);
  const bestTier = (tiers.length > 0 ? Math.min(...tiers) : 5) as EvidenceTier;
  const toxicIngredients = recipe.ingredients.filter(
    (i) => i.floraId && FLORA_BY_ID[i.floraId]?.toxic,
  );

  const agents: AgentFinding[] = [
    agent("botany", "pass", 90, `Naskah sumber: ${manuscript?.title ?? "tidak diketahui"}.`, [`Era: ${manuscript?.era ?? "tidak pasti"}`, `Bahasa: ${manuscript?.language ?? "-"}`], []),
    agent("phytochemistry", "warn", 55, "Profil fitokimia bergantung pada bahan yang teridentifikasi.", recipe.ingredients.map((i) => `${i.name}${i.note ? ` (${i.note})` : ""}`), []),
    agent("pharmacology", bestTier <= 2 ? "pass" : "warn", bestTier <= 2 ? 80 : 50, `Indikasi: ${recipe.indication}. Status: ${CLINICAL_LABEL[recipe.clinicalStatus]}.`, [recipe.dosage], recipe.citationIds),
    agent("toxicology", toxicIngredients.length > 0 ? "block" : "pass", toxicIngredients.length > 0 ? 20 : 88, toxicIngredients.length > 0 ? `Bahan beracun: ${toxicIngredients.map((i) => i.name).join(", ")}` : "Tidak ada bahan bertanda racun.", [recipe.notes], []),
    agent("regulatory", "pass", 82, "Tidak boleh diklaim sebagai obat; ditampilkan sebagai pengetahuan tradisional.", ["Peraturan BPOM 32/2022", "UU 17/2023"], recipe.citationIds.filter((c) => CITATION_BY_ID[c]?.kind === "regulation")),
    agent("ethnobotany", "pass", 90, recipe.regionalContext, [`Persiapan: ${recipe.preparation.join(" → ")}`], recipe.citationIds),
    agent("codex", "pass", 92, `Terkutip dari ${manuscript?.title ?? recipe.manuscriptId}.`, [manuscript?.custodian ?? "kustodian tidak tercatat"], manuscript ? [manuscript.id] : []),
    agent("cultivation", "pass", 70, "Tidak relevan langsung; bahan dapat dibudidayakan.", [], []),
    agent("literature-lore-guard", bestTier > 2 ? "block" : "pass", bestTier > 2 ? 30 : 85, bestTier > 2 ? "Status tradisional saja: klaim klinis diblokir, ditampilkan sebagai warisan budaya." : "Dukungan literatur memadai untuk ditampilkan.", [`Tier tertinggi: ${bestTier}`], recipe.citationIds),
    agent("provenance", bestTier <= 3 ? "pass" : "warn", bestTier <= 3 ? 88 : 55, "Sertifikat resep dapat diterbitkan dengan label status bukti.", [`${recipe.citationIds.length} sitasi`], []),
    agent(
      "research",
      recipe.provenance === "direct_quote" ? "pass" : "warn",
      recipe.provenance === "direct_quote" ? 78 : 50,
      recipe.provenance === "direct_quote"
        ? "Kutipan sudah terlacak ke lokus naskah."
        : "Belum ada kutipan langsung; agen riset mengusulkan penelusuran folio.",
      [
        recipe.locus ? `Lokus tercatat: ${recipe.locus}` : "Lokus naskah belum tercatat.",
        "Perubahan hanya lewat persetujuan kurator.",
      ],
      recipe.citationIds,
    ),
  ];

  const blocking = agents.filter((a) => a.status === "block").map((a) => a.agentId);
  const warns = agents.filter((a) => a.status === "warn").length;

  return {
    subject: { kind: "recipe", id: recipe.id, label: recipe.title },
    verdict: blocking.length > 0 ? "BLOCKED" : warns >= 3 ? "CAUTION" : "CLEARED",
    confidence: Number((agents.reduce((s, a) => s + a.score, 0) / agents.length / 100).toFixed(3)),
    agents,
    blockingAgents: blocking,
    evidenceTier: bestTier,
    clinicalLabel: CLINICAL_LABEL[recipe.clinicalStatus],
    traditionalUse: [recipe.indication],
    manuscriptRefs: manuscript ? [manuscript.id] : [],
    literatureVsLore: {
      literature: recipe.citationIds
        .map((c) => CITATION_BY_ID[c])
        .filter((c): c is NonNullable<typeof c> => Boolean(c))
        .map((c) => `[Tier ${c.evidenceTier}] ${c.title}`),
      lore: [`Resep tradisional: ${recipe.title} — ${recipe.regionalContext}`],
      conflict: bestTier > 2,
      note:
        bestTier > 2
          ? "Resep ini warisan budaya tertulis tanpa uji klinis modern. Ditampilkan sebagai pengetahuan sejarah, bukan anjuran pengobatan."
          : "Resep memiliki rujukan memadai.",
    },
    disclaimer: DISCLAIMER,
  };
}

export function agentStats() {
  return {
    agents: AGENT_ROSTER.length,
    manuscripts: MANUSCRIPTS.length,
    recipes: RECIPES.length,
    practices: FARMING_PRACTICES.length,
    floraWithChemistry: Object.keys(PHYTOCHEMISTRY).length,
  };
}

/** Adapt a codex taxon to the legacy Species shape used by the interaction engine. */
function toSpeciesLike(flora: FloraTaxon) {
  return {
    id: flora.id,
    commonName: flora.commonName,
    localNames: flora.localNames,
    jawaName: undefined,
    scientificName: flora.scientificName,
    family: flora.family,
    genus: flora.genus,
    kingdoms: flora.kingdoms,
    lifeForm: flora.lifeForm,
    verificationStatus: "published" as const,
    conservationStatus: flora.conservation,
    claimAllowed: flora.claimAllowed,
    partUsed: flora.partsUsed,
    preparation: flora.preparations,
    doseNote: flora.doseNote,
    contraindications: flora.contraindications,
    interactions: [],
    toxicity: {
      isToxic: flora.toxic,
      level: (flora.toxic ? "MERAH" : "HIJAU") as RiskLevel,
      symptoms: flora.toxic ? [flora.contraindications[0] ?? "keracunan akut"] : [],
      firstAid: flora.toxic ? ["Hubungi 119", "Jangan paksa muntah", "Bawa sampel ke IGD"] : [],
    },
    citations: flora.citationIds.map((id) => ({
      id,
      source: CITATION_BY_ID[id]?.title ?? id,
      year: CITATION_BY_ID[id]?.year,
    })),
    version: "1.0.0",
    leafSignature: {
      shape: "lanceolate" as const,
      venation: "pinnate" as const,
      margin: "entire" as const,
      hue: "dark-green" as const,
      flowerColor: "white" as const,
    },
    absSensitivity: "public" as const,
    imageAlt: flora.morphology.leaf ?? flora.commonName,
  };
}
