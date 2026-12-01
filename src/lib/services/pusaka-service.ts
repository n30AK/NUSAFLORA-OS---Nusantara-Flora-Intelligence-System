import { createHash } from "node:crypto";

/**
 * NUSA-PUSAKA — TKDL Indonesia (Pillar: Anti-Biopiracy / ABS).
 *
 * Implements the paperwork of the Nagoya Protocol (ratified by UU 11/2013)
 * and the customary-rights safeguards required before any traditional
 * knowledge may be recorded or commercialised:
 *
 *   FPIC (Free, Prior & Informed Consent)
 *     → PIC   : prior informed consent document
 *     → MAT   : mutually agreed terms (benefit sharing %)
 *     → proof : SHA-256 hash of consent + GPS + community key, "anchored"
 *
 * The chain here is a hash chain (same primitive as traceability), so it is
 * independently verifiable — we never claim an on-chain transaction that does
 * not exist. The UI labels it "hash-chain evidence".
 */

export type FpicState = "missing" | "pending" | "granted" | "revoked";
export type RegistryState = "draft" | "submitted" | "verified" | "published" | "rejected";

export interface BenefitSharing {
  readonly communityPercent: number;
  readonly researchPercent: number;
  readonly statePercent: number;
}

export interface PusakaRecord {
  readonly id: string;
  readonly title: string;
  readonly community: string;
  readonly region: string;
  readonly gps: { readonly lat: number; readonly lng: number };
  readonly knowledgeKeeper: string;
  readonly fpic: FpicState;
  readonly fpicDocHash: string | null;
  readonly mat: BenefitSharing;
  readonly registry: RegistryState;
  readonly sensitivity: "public" | "restricted" | "sacred" | "customary";
  readonly citations: readonly string[];
  readonly evidenceHash: string | null;
  readonly submittedAt: string;
  readonly verifiedBy?: string;
  readonly proofChain: readonly {
    readonly label: string;
    readonly hash: string;
    readonly prevHash: string;
  }[];
}

export interface CreateRecordInput {
  readonly title: string;
  readonly community: string;
  readonly region: string;
  readonly lat: number;
  readonly lng: number;
  readonly knowledgeKeeper: string;
  readonly fpicDoc: string;
  readonly communityPercent: number;
  readonly researchPercent: number;
  readonly statePercent: number;
  readonly sensitivity: PusakaRecord["sensitivity"];
}

const ROUND = (n: number) => Math.round(n * 100) / 100;
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const isCoord = (lat: number, lng: number) =>
  Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

export type ValidationResult =
  | { ok: true; sharing: BenefitSharing }
  | { ok: false; errors: readonly string[] };

/** Business rules that *must* hold before a TKDL record can be submitted. */
export function validateRecordInput(input: CreateRecordInput): ValidationResult {
  const errors: string[] = [];
  if (input.title.trim().length < 4) errors.push("Judul minimal 4 karakter.");
  if (input.community.trim().length < 3) errors.push("Nama komunitas wajib diisi.");
  if (input.region.trim().length < 3) errors.push("Wilayah wajib diisi.");
  if (!isCoord(input.lat, input.lng)) errors.push("Koordinat GPS tidak valid.");
  if (input.knowledgeKeeper.trim().length < 3) errors.push("Pemegang pengetahuan wajib diisi.");
  if (input.fpicDoc.trim().length < 16)
    errors.push("Dokumen FPIC wajib (minimal 16 karakter hash/id dokumen).");

  const sharing: BenefitSharing = {
    communityPercent: ROUND(input.communityPercent),
    researchPercent: ROUND(input.researchPercent),
    statePercent: ROUND(input.statePercent),
  };
  const sum = ROUND(
    sharing.communityPercent + sharing.researchPercent + sharing.statePercent,
  );
  if (
    [sharing.communityPercent, sharing.researchPercent, sharing.statePercent].some(
      (v) => v < 0 || v > 100,
    )
  ) {
    errors.push("Persentase bagi hasil harus 0–100.");
  } else if (!near(sum, 100)) {
    errors.push(`Total bagi hasil harus 100% (saat ini ${sum}%).`);
  }
  if (sharing.communityPercent < 30) {
    errors.push("Bagi hasil komunitas minimal 30% (kebijakan ABS NUSA-PUSAKA).");
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, sharing };
}

const sha = (input: string) => createHash("sha256").update(input).digest("hex");

function anchor(record: {
  id: string;
  title: string;
  community: string;
  gps: { lat: number; lng: number };
  fpicDoc: string;
  submittedAt: string;
  sharing: BenefitSharing;
}): { evidenceHash: string; proofChain: PusakaRecord["proofChain"] } {
  const base = `${record.id}|${record.title}|${record.community}|${record.gps.lat},${record.gps.lng}`;
  const links = [
    { label: "FPIC consent hash", input: `${base}|fpic:${record.fpicDoc}` },
    { label: "MAT benefit-sharing hash", input: `${base}|mat:${JSON.stringify(record.sharing)}` },
    { label: "Registry anchor", input: `${base}|submitted:${record.submittedAt}` },
  ];
  let prevHash = "GENESIS";
  const proofChain = links.map((l) => {
    const hash = sha(`${l.input}|prev:${prevHash}`);
    const link = { label: l.label, hash, prevHash };
    prevHash = hash;
    return link;
  });
  return { evidenceHash: prevHash, proofChain };
}

export function createRecord(input: CreateRecordInput, now = new Date()): PusakaRecord {
  const validation = validateRecordInput(input);
  if (!validation.ok) {
    throw new Error(`Validasi FPIC/ABS gagal: ${validation.errors.join(" ")}`);
  }
  const id = `PUSAKA-${now.getUTCFullYear()}-${sha(input.title + input.community).slice(0, 6).toUpperCase()}`;
  const fpicDocHash = sha(input.fpicDoc);
  const { evidenceHash, proofChain } = anchor({
    id,
    title: input.title,
    community: input.community,
    gps: { lat: input.lat, lng: input.lng },
    fpicDoc: input.fpicDoc,
    submittedAt: now.toISOString(),
    sharing: validation.sharing,
  });

  return {
    id,
    title: input.title.trim(),
    community: input.community.trim(),
    region: input.region.trim(),
    gps: { lat: input.lat, lng: input.lng },
    knowledgeKeeper: input.knowledgeKeeper.trim(),
    fpic: "pending",
    fpicDocHash,
    mat: validation.sharing,
    registry: "submitted",
    sensitivity: input.sensitivity,
    citations: ["uu-nagoya", "uu-pdp", "uu-kebudayaan"],
    evidenceHash,
    submittedAt: now.toISOString(),
    proofChain,
  };
}

/** BRIN-side verification transition (never auto-granted). */
export function verifyRecord(
  record: PusakaRecord,
  verifier: string,
  decision: "verified" | "rejected",
): PusakaRecord {
  if (record.registry !== "submitted") {
    throw new Error(`Transisi tidak sah dari status ${record.registry}.`);
  }
  if (verifier.trim().length < 3) throw new Error("Nama verifikator wajib.");
  return {
    ...record,
    registry: decision,
    fpic: decision === "verified" ? "granted" : record.fpic,
    verifiedBy: verifier.trim(),
  };
}

const SEED_RECORDS: readonly PusakaRecord[] = [
  makeSeed({
    id: "PUSAKA-2025-0001",
    title: "Ramuan Pahit Sambiloto untuk Demam",
    community: "Masyarakat Adat Kasepuhan Ciptagelar",
    region: "Sukabumi, Jawa Barat",
    lat: -6.8197,
    lng: 106.4753,
    knowledgeKeeper: "Abah Ugi (perwakilan penutur aktif)",
    fpicDoc: "FPIC-2025-CIPTA-001",
    sharing: { communityPercent: 50, researchPercent: 30, statePercent: 20 },
    sensitivity: "customary",
    registry: "published",
  }),
  makeSeed({
    id: "PUSAKA-2025-0002",
    title: "Resep Temulawak untuk Nafsu Makan Anak",
    community: "Paguyuban Jamu Gendong Ngudi Waras",
    region: "Surakarta, Jawa Tengah",
    lat: -7.5666,
    lng: 110.8255,
    knowledgeKeeper: "Ibu Suprapti",
    fpicDoc: "FPIC-2025-NGUDI-007",
    sharing: { communityPercent: 40, researchPercent: 35, statePercent: 25 },
    sensitivity: "public",
    registry: "verified",
  }),
  makeSeed({
    id: "PUSAKA-2025-0003",
    title: "Ritual Kecubung Wulung",
    community: "Suku Dayak Meratus",
    region: "Hulu Sungai Tengah, Kalimantan Selatan",
    lat: -2.742,
    lng: 115.4,
    knowledgeKeeper: "Datuak Balian (nama disamarkan)",
    fpicDoc: "FPIC-2025-MERATUS-003",
    sharing: { communityPercent: 60, researchPercent: 25, statePercent: 15 },
    sensitivity: "sacred",
    registry: "submitted",
    fpic: "pending",
  }),
];

interface SeedInput {
  readonly id: string;
  readonly title: string;
  readonly community: string;
  readonly region: string;
  readonly lat: number;
  readonly lng: number;
  readonly knowledgeKeeper: string;
  readonly fpicDoc: string;
  readonly sharing: BenefitSharing;
  readonly sensitivity: PusakaRecord["sensitivity"];
  readonly registry: RegistryState;
  readonly fpic?: FpicState;
}

function makeSeed(s: SeedInput): PusakaRecord {
  const submittedAt = "2025-11-02T03:00:00.000Z";
  const { evidenceHash, proofChain } = anchor({
    id: s.id,
    title: s.title,
    community: s.community,
    gps: { lat: s.lat, lng: s.lng },
    fpicDoc: s.fpicDoc,
    submittedAt,
    sharing: s.sharing,
  });
  const signedOff = s.registry === "verified" || s.registry === "published";
  return {
    id: s.id,
    title: s.title,
    community: s.community,
    region: s.region,
    gps: { lat: s.lat, lng: s.lng },
    knowledgeKeeper: s.knowledgeKeeper,
    fpic: s.fpic ?? (s.registry === "submitted" ? "pending" : "granted"),
    fpicDocHash: sha(s.fpicDoc),
    mat: s.sharing,
    registry: s.registry,
    sensitivity: s.sensitivity,
    citations: ["uu-nagoya", "uu-pdp", "uu-kebudayaan"],
    evidenceHash,
    submittedAt,
    verifiedBy: signedOff ? "BRIN (curator)" : undefined,
    proofChain,
  };
}

const RUNTIME_RECORDS: PusakaRecord[] = [...SEED_RECORDS];

export function listRecords(): readonly PusakaRecord[] {
  return [...RUNTIME_RECORDS].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
}

export function getRecord(id: string): PusakaRecord | undefined {
  return RUNTIME_RECORDS.find((r) => r.id === id);
}

/** Demo/API helper — records created within the running process are kept. */
export function addRecord(record: PusakaRecord): PusakaRecord {
  RUNTIME_RECORDS.unshift(record);
  return record;
}

export function resetRecordsForTests(): void {
  RUNTIME_RECORDS.splice(0, RUNTIME_RECORDS.length, ...SEED_RECORDS);
}

export function verifyProofChain(record: PusakaRecord): boolean {
  let prevHash = "GENESIS";
  for (const link of record.proofChain) {
    if (link.prevHash !== prevHash) return false;
    prevHash = link.hash;
  }
  return record.evidenceHash === prevHash;
}

export const ABS_POLICY = {
  minimumCommunityShare: 30,
  requiredDocuments: ["FPIC", "MAT"],
  legalBasis: ["UU 11/2013 (Nagoya)", "UU 27/2022 (PDP)", "UU 5/2017 (Kebudayaan)"],
  note: "Pengetahuan sakral tidak boleh dipublikasikan tanpa persetujuan eksplisit pemegang pengetahuan.",
} as const;
