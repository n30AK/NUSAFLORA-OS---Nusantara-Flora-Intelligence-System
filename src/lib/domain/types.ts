/**
 * NUSAFLORA OS — domain types (single source of truth for the knowledge layer).
 *
 * Regulatory anchors:
 *  - UU 17/2023 Kesehatan: klaim manfaat harus berbasis bukti (FHI/BPOM).
 *  - UU 33/2014 Halal + Sertifikasi Produk Halal (PP 39/2021).
 *  - UU 27/2022 PDP: data pribadi diklasifikasikan, diminimalkan, dan dapat dihapus.
 *  - UU 11/2013 Nagoya Protocol: akses & pembagian manfaat (ABS) keragaman hayati.
 *  - CPOTB BPOM: rantai produksi obat herbal terstandar.
 */

/** The seven Nusantara flora kingdoms carried by the SuperApp. */
export type KingdomId =
  | "medika"
  | "venenum"
  | "pangan"
  | "tani"
  | "horti"
  | "silva"
  | "gulma";

/** Curation lifecycle of a knowledge record. Never publish unverified claims. */
export type VerificationStatus = "draft" | "in_review" | "verified" | "published";

/** Risk tier for a drug–herb interaction or contraindication. */
export type RiskLevel = "MERAH" | "KUNING" | "HIJAU" | "TIDAK_DIKETAHUI";

/** ABS/access tier under the Nagoya Protocol and Indonesian TKDL rules. */
export type AbsSensitivity = "public" | "restricted" | "sacred" | "customary";

export type ConservationStatus =
  | "LC"
  | "NT"
  | "VU"
  | "EN"
  | "CR"
  | "EW"
  | "EX"
  | "DD"
  | "NE";

export interface Citation {
  /** Stable citation key, e.g. "fhi-2-45" or "bpom-nie-2019". */
  readonly id: string;
  /** Human-readable source, e.g. "FHI Edisi II (Kemenkes, 2017) hal. 45". */
  readonly source: string;
  readonly year?: number;
  readonly url?: string;
}

export interface InteractionRule {
  /** Lowercase drug class or molecule keyword matched against user input. */
  readonly with: readonly string[];
  readonly level: RiskLevel;
  /** Mechanism / severity explanation shown to users (Bahasa Indonesia). */
  readonly note: string;
  readonly citations: readonly string[];
}

export interface Species {
  readonly id: string;
  readonly commonName: string;
  readonly localNames: readonly string[];
  readonly jawaName?: string;
  readonly scientificName: string;
  readonly family: string;
  readonly genus: string;
  readonly kingdoms: readonly KingdomId[];
  readonly lifeForm: string;
  readonly verificationStatus: VerificationStatus;
  readonly conservationStatus: ConservationStatus;
  /** FHI/BPOM-permitted claim phrasing. Must never be a cure claim. */
  readonly claimAllowed: string;
  readonly partUsed: readonly string[];
  readonly preparation: readonly string[];
  readonly doseNote: string;
  readonly contraindications: readonly string[];
  readonly interactions: readonly InteractionRule[];
  readonly toxicity: {
    readonly isToxic: boolean;
    readonly level: RiskLevel;
    readonly symptoms: readonly string[];
    readonly firstAid: readonly string[];
  };
  /** Curation provenance — every record must be traceable. */
  readonly citations: readonly Citation[];
  readonly version: string;
  /** Visual fingerprint used by the (deterministic) demo vision agent. */
  readonly leafSignature: {
    readonly shape: "lanceolate" | "ovate" | "elliptic" | "oblong" | "heart";
    readonly venation: "pinnate" | "parallel" | "palmate";
    readonly margin: "entire" | "serrate" | "crenate";
    readonly hue: "dark-green" | "light-green" | "glossy-green" | "reddish";
    readonly flowerColor: "purple" | "yellow" | "white" | "red" | "none";
  };
  readonly absSensitivity: AbsSensitivity;
  readonly imageAlt: string;
}

export interface DrugInteractionVerdict {
  readonly level: RiskLevel;
  readonly headline: string;
  readonly detail: string;
  readonly action: string;
  readonly citations: readonly string[];
  readonly matchedSpecies: readonly string[];
  readonly advisory: string;
}

export interface ScanAgentResult {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly status: "ok" | "warn" | "block";
  readonly summary: string;
  readonly evidence: readonly string[];
  readonly durationMs: number;
}

export interface ScanResult {
  readonly scanId: string;
  readonly createdAt: string;
  readonly mode: "vision" | "assisted";
  readonly confidence: number;
  readonly alternates: readonly {
    readonly speciesId: string;
    readonly scientificName: string;
    readonly commonName?: string;
    readonly confidence: number;
    readonly score?: number;
  }[];
  /** Apa yang menjadi dasar angka `confidence` — bukan sekadar angka telanjang. */
  readonly confidenceBasis: string;
  readonly species: Species;
  readonly agents: readonly ScanAgentResult[];
  readonly interactionTriage: {
    readonly level: RiskLevel;
    readonly headline: string;
  };
  readonly disclaimer: string;
  /** Data-minimisation receipt shown to the user (UU PDP art. 5, 20). */
  readonly privacy: {
    readonly retention: string;
    readonly stored: readonly string[];
    readonly notStored: readonly string[];
  };
}
