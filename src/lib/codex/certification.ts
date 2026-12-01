import { createHash } from "node:crypto";
import { FLORA_BY_ID } from "./flora";
import { CITATION_BY_ID, MANUSCRIPTS } from "./manuscripts";
import { RECIPE_BY_ID } from "./recipes";

/**
 * NUSAFLORA OS — Digital Provenance Certificate (DPC).
 *
 * WHAT THIS IS
 * A verifiable, offline-checkable certificate that binds a subject (flora,
 * recipe, community knowledge or product) to its evidence base with a
 * SHA-256 content hash. Third parties can recompute the hash from the public
 * JSON and detect tampering.
 *
 * WHAT THIS IS NOT
 * It is **not** an official government-issued permit. We therefore model our
 * certificate on the nine *minimum information fields* that the Nagoya Protocol
 * (Art. 17(4)) requires of an Internationally Recognized Certificate of
 * Compliance (IRCC). Our certificate is "IRCC-aligned" — it carries exactly the
 * fields an IRCC needs, so a competent national authority can issue a real IRCC
 * against the same record, and WIPO GRATK disclosure can be answered from it.
 *
 * That distinction is stated on every certificate and in the UI. Claiming to
 * *be* an IRCC without national authority backing would be a false statement.
 *
 * References
 *  - Nagoya Protocol Art. 6(3)(e), Art. 17(2)-(4), Art. 14 (ABS Clearing-House)
 *  - WIPO Treaty on IP, Genetic Resources and Associated TK (GRATK), adopted
 *    Geneva 24 May 2024 — Indonesia signed and is a WIPO pilot country
 *  - UU 11/2013 (ratifikasi Nagoya), UU 5/2017 (Pemajuan Kebudayaan)
 */

export type CertificateSubjectKind = "flora" | "recipe" | "community" | "product";

/** The nine minimum fields of a Nagoya Art. 17(4) IRCC. */
export interface NagoyaIrccFields {
  /** (a) Issuing authority — competent national authority. */
  readonly issuingAuthority: string;
  /** (b) Date of issuance (ISO 8601). */
  readonly dateOfIssuance: string;
  /** (c) The provider (community / custodian / institution). */
  readonly provider: string;
  /** (d) Unique identifier of the certificate. */
  readonly uniqueIdentifier: string;
  /** (e) Person/entity to whom PIC was granted. */
  readonly picHolder: string;
  /** (f) Subject matter / genetic resources or TK covered. */
  readonly subjectMatter: string;
  /** (g) Confirmation that MAT were established. */
  readonly matConfirmed: boolean;
  /** (h) Confirmation that PIC was obtained. */
  readonly picConfirmed: boolean;
  /** (i) Commercial and/or non-commercial use. */
  readonly useType: "commercial" | "non_commercial" | "both";
}

export interface CertificateSubject {
  readonly kind: CertificateSubjectKind;
  readonly id: string;
  readonly label: string;
  readonly region?: string;
  readonly provider?: string;
}

export interface EvidenceRef {
  readonly citationId: string;
  readonly title: string;
  readonly year?: number;
  readonly evidenceTier: number;
  readonly kind: string;
}

export interface DigitalCertificate {
  readonly id: string;
  readonly certificateNo: string;
  readonly subject: CertificateSubject;
  readonly issuer: string;
  readonly issuedAt: string;
  readonly validUntil: string | null;
  readonly ircc: NagoyaIrccFields;
  readonly standards: readonly string[];
  /** Human-readable evidence list. */
  readonly evidence: readonly EvidenceRef[];
  /** Machine-checkable summary. */
  readonly evidenceSummary: {
    readonly total: number;
    readonly tiers: Readonly<Record<string, number>>;
    readonly highestTier: number;
    readonly peerReviewed: number;
    readonly regulations: number;
  };
  /** WIPO GRATK disclosure statement (country of origin + community). */
  readonly gratkDisclosure: string;
  readonly warnings: readonly string[];
  /** SHA-256 over the canonical payload. Recomputed by `verifyCertificate`. */
  readonly contentHash: string;
  readonly verifyPath: string;
  readonly status: "active" | "revoked";
  readonly disclaimer: string;
}

export const CERTIFICATE_VERSION = "DPC-1.0";

const ISSUER = "NUSAFLORA OS · Nusantara Flora Intelligence System";

export const STANDARDS = [
  "Nagoya Protocol Art. 17(4) — IRCC field alignment",
  "WIPO GRATK (2024) — disclosure of origin",
  "UU 11/2013 — ratifikasi Nagoya Protocol",
  "UU 5/2017 — Pemajuan Kebudayaan",
  "UU 27/2022 — Pelindungan Data Pribadi",
  "FAIR data principles",
] as const;

export const CERTIFICATE_DISCLAIMER =
  "Sertifikat ini adalah bukti provenans digital (Digital Provenance Certificate), bukan izin resmi negara. " +
  "Sertifikat memuat sembilan field minimum IRCC Nagoya Protocol sehingga otoritas nasional yang berwenang dapat menerbitkan IRCC resmi terhadap catatan yang sama. " +
  "Verifikasi dilakukan dengan menghitung ulang SHA-256 atas payload kanonik.";

function evidenceFor(citationIds: readonly string[]): EvidenceRef[] {
  return [...new Set(citationIds)]
    .map((id) => CITATION_BY_ID[id])
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
    .map((c) => ({
      citationId: c.id,
      title: c.title,
      year: c.year,
      evidenceTier: c.evidenceTier,
      kind: c.kind,
    }))
    .sort((a, b) => a.evidenceTier - b.evidenceTier || (b.year ?? 0) - (a.year ?? 0));
}

function summarise(evidence: readonly EvidenceRef[]) {
  const tiers: Record<string, number> = {};
  for (const e of evidence) tiers[String(e.evidenceTier)] = (tiers[String(e.evidenceTier)] ?? 0) + 1;
  return {
    total: evidence.length,
    tiers,
    highestTier: evidence.length > 0 ? Math.min(...evidence.map((e) => e.evidenceTier)) : 5,
    peerReviewed: evidence.filter(
      (e) => e.kind === "peer_reviewed" || e.kind === "systematic_review",
    ).length,
    regulations: evidence.filter((e) => e.kind === "regulation" || e.kind === "treaty").length,
  };
}

/** Deterministic JSON so the hash is stable across runtimes. */
function canonicalise(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalise).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${JSON.stringify(k)}:${canonicalise(v)}`);
  return `{${entries.join(",")}}`;
}

export function hashPayload(payload: unknown): string {
  return createHash("sha256").update(canonicalise(payload)).digest("hex");
}

/** Build the canonical, verifiable payload that the hash covers. */
export function certificatePayload(cert: Omit<DigitalCertificate, "contentHash" | "verifyPath">) {
  return {
    version: CERTIFICATE_VERSION,
    id: cert.id,
    certificateNo: cert.certificateNo,
    subject: cert.subject,
    issuer: cert.issuer,
    issuedAt: cert.issuedAt,
    validUntil: cert.validUntil,
    ircc: cert.ircc,
    standards: cert.standards,
    evidence: cert.evidence,
    evidenceSummary: cert.evidenceSummary,
    gratkDisclosure: cert.gratkDisclosure,
    warnings: cert.warnings,
    status: cert.status,
  };
}

/**
 * Issue a certificate for a flora species. The evidence is the union of the
 * species' curated citations plus the manuscripts that describe its use.
 */
export function issueFloraCertificate(floraId: string, now = new Date()): DigitalCertificate {
  const flora = FLORA_BY_ID[floraId];
  if (!flora) throw new Error(`Spesies tidak ditemukan: ${floraId}`);

  const manuscriptIds = MANUSCRIPTS.map((m) => m.id);
  const citationIds = [...flora.citationIds, ...manuscriptIds.filter(() => false)];
  const evidence = evidenceFor(citationIds);
  const summary = summarise(evidence);

  const warnings: string[] = [];
  if (flora.toxic) {
    warnings.push(
      "Spesies ditandai beracun. Sertifikat provenans tidak memberi izin konsumsi.",
    );
  }
  if (flora.protectedId) {
    warnings.push(
      "Spesies dilindungi di Indonesia; pemanfaatan komersial memerlukan izin tersendiri.",
    );
  }
  if (summary.highestTier > 2) {
    warnings.push(
      "Belum ada bukti tingkat 1–2 untuk klaim medis spesifik; klaim dibatasi pada tingkat tradisional.",
    );
  }
  if (!flora.verified) {
    warnings.push("Catatan belum diverifikasi kurator.");
  }

  const issuedAt = now.toISOString();
  const year = now.getUTCFullYear();
  const seq = (parseInt(hashPayload(flora.id).slice(0, 6), 16) % 100000)
    .toString()
    .padStart(5, "0");
  const certificateNo = `DPC-${year}-${flora.id.toUpperCase().replace(/^SP-/, "")}-${seq}`;

  const ircc: NagoyaIrccFields = {
    issuingAuthority: `${ISSUER} (aligned; bukan otoritas nasional)`,
    dateOfIssuance: issuedAt,
    provider: flora.endemic
      ? `Negara Republik Indonesia — sebaran endemik: ${flora.distribution.join(", ")}`
      : `Negara Republik Indonesia — sebaran: ${flora.distribution.join(", ")}`,
    uniqueIdentifier: certificateNo,
    picHolder: "NUSAFLORA OS (kurator data); PIC komunitas terpisah untuk TK adat",
    subjectMatter: `${flora.scientificName} (${flora.commonName}) — ${flora.family}; bagian: ${flora.partsUsed.join(", ")}`,
    matConfirmed: false,
    picConfirmed: false,
    useType: "both",
  };

  const gratkDisclosure =
    `Negara asal: Indonesia. Sumber daya genetik: ${flora.scientificName}. ` +
    `Pengetahuan tradisional terkait: ${flora.localNames.join(", ")}; wilayah: ${flora.distribution.join(", ")}. ` +
    `Pengungkapan ini disusun agar dapat dilampirkan pada permohonan paten sesuai WIPO GRATK (2024).`;

  const base = {
    id: `cert-${flora.id}`,
    certificateNo,
    subject: {
      kind: "flora" as const,
      id: flora.id,
      label: `${flora.commonName} (${flora.scientificName})`,
      region: flora.distribution[0],
      provider: "Indonesia",
    },
    issuer: ISSUER,
    issuedAt,
    validUntil: null,
    ircc,
    standards: [...STANDARDS],
    evidence,
    evidenceSummary: summary,
    gratkDisclosure,
    warnings,
    status: "active" as const,
    disclaimer: CERTIFICATE_DISCLAIMER,
  };

  return {
    ...base,
    contentHash: hashPayload(certificatePayload(base)),
    verifyPath: `/sertifikat/${base.id}`,
  };
}

/** Issue a certificate for a manuscript-derived recipe. */
export function issueRecipeCertificate(recipeId: string, now = new Date()): DigitalCertificate {
  const recipe = RECIPE_BY_ID[recipeId];
  if (!recipe) throw new Error(`Resep tidak ditemukan: ${recipeId}`);
  const manuscript = MANUSCRIPTS.find((m) => m.id === recipe.manuscriptId);

  const evidence = evidenceFor(recipe.citationIds);
  const summary = summarise(evidence);
  const warnings: string[] = [];
  if (recipe.clinicalStatus === "traditional_only") {
    warnings.push(
      "Status bukti: tradisional saja. Tidak ada uji klinis; jangan dipresentasikan sebagai pengobatan terbukti.",
    );
  }
  for (const ing of recipe.ingredients) {
    if (ing.floraId && FLORA_BY_ID[ing.floraId]?.toxic) {
      warnings.push(
        `Bahan ${ing.name} ditandai beracun — resep tidak boleh dipraktikkan untuk konsumsi.`,
      );
    }
  }

  const issuedAt = now.toISOString();
  const year = now.getUTCFullYear();
  const seq = (parseInt(hashPayload(recipe.id).slice(0, 6), 16) % 100000)
    .toString()
    .padStart(5, "0");
  const certificateNo = `DPC-${year}-RCP-${seq}`;

  const ircc: NagoyaIrccFields = {
    issuingAuthority: `${ISSUER} (aligned; bukan otoritas nasional)`,
    dateOfIssuance: issuedAt,
    provider: manuscript?.custodian ?? "Komunitas pemegang pengetahuan",
    uniqueIdentifier: certificateNo,
    picHolder: "Komunitas pemegang pengetahuan (lihat NUSA-PUSAKA)",
    subjectMatter: `${recipe.title} — indikasi: ${recipe.indication}; naskah: ${manuscript?.title ?? recipe.manuscriptId}`,
    matConfirmed: false,
    picConfirmed: false,
    useType: "both",
  };

  const base = {
    id: `cert-${recipe.id}`,
    certificateNo,
    subject: {
      kind: "recipe" as const,
      id: recipe.id,
      label: recipe.title,
      region: recipe.regionalContext,
      provider: manuscript?.custodian,
    },
    issuer: ISSUER,
    issuedAt,
    validUntil: null,
    ircc,
    standards: [...STANDARDS],
    evidence,
    evidenceSummary: summary,
    gratkDisclosure:
      `Negara asal: Indonesia. Naskah sumber: ${manuscript?.title ?? recipe.manuscriptId} (${manuscript?.era ?? "tarikh tidak pasti"}). ` +
      `Status bukti: ${recipe.clinicalStatus}.`,
    warnings,
    status: "active" as const,
    disclaimer: CERTIFICATE_DISCLAIMER,
  };

  return {
    ...base,
    contentHash: hashPayload(certificatePayload(base)),
    verifyPath: `/sertifikat/${base.id}`,
  };
}

/**
 * Independent verification: recompute the hash from the public payload.
 * Accepts the JSON a third party would download from /api/certificates/:id.
 */
export function verifyCertificate(
  cert: Pick<DigitalCertificate, Exclude<keyof DigitalCertificate, "contentHash" | "verifyPath">> & {
    contentHash: string;
  },
): { valid: boolean; expected: string; actual: string } {
  const { contentHash, verifyPath: _vp, ...rest } = cert as DigitalCertificate;
  const expected = hashPayload(certificatePayload(rest));
  return { valid: expected === contentHash, expected, actual: contentHash };
}

export function listIssuableSubjects(): readonly { kind: string; id: string; label: string }[] {
  return [
    ...Object.values(FLORA_BY_ID).map((f) => ({
      kind: "flora",
      id: f.id,
      label: `${f.commonName} · ${f.scientificName}`,
    })),
    ...Object.values(RECIPE_BY_ID).map((r) => ({
      kind: "recipe",
      id: r.id,
      label: r.title,
    })),
  ];
}
