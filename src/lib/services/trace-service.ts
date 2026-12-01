import { createHash } from "node:crypto";

/**
 * Farm-to-Bottle traceability (pillar 2 — Enterprise ERP / CPOTB).
 *
 * This is a *verifiable* hash chain: each step commits to the previous step's
 * hash, so any tampering with an earlier record breaks every later hash.
 * It is deliberately self-contained (no external chain) and honest about it:
 * the UI describes it as "hash-chain integrity proof", not a blockchain.
 */

export type TraceStageId =
  | "farmer"
  | "land"
  | "harvest"
  | "qc"
  | "cpotb"
  | "certification"
  | "shelf";

export interface TraceStep {
  readonly stage: TraceStageId;
  readonly title: string;
  readonly detail: string;
  readonly actor: string;
  readonly location: string;
  readonly timestamp: string;
  readonly hash: string;
  readonly prevHash: string;
}

export interface TraceBatch {
  readonly batchId: string;
  readonly productName: string;
  /** Illustrative placeholder, NOT a real BPOM registration. */
  readonly nie: string;
  /** Illustrative placeholder, NOT a real BPJPH certificate. */
  readonly halalId: string;
  /**
   * True for every batch in this app: these are constructed records used to
   * demonstrate hash-chain integrity. They are NOT real production batches and
   * the NIE/Halal values are placeholders that must never be presented as
   * regulatory registrations.
   */
  readonly illustrative: true;
  readonly steps: readonly TraceStep[];
  readonly integrity: { readonly valid: boolean; readonly brokenAt?: string };
}

export interface TraceSeed {
  readonly batchId: string;
  readonly productName: string;
  readonly nie: string;
  readonly halalId: string;
  readonly steps: readonly Omit<TraceStep, "hash" | "prevHash">[];
}

export const TRACE_BATCHES: readonly TraceSeed[] = [
  {
    batchId: "NF-2026-001",
    productName: "Ekstrak Sambiloto 350 mg",
    nie: "NIE — contoh, bukan registrasi",
    halalId: "Halal — contoh, bukan sertifikat",
    steps: [
      {
        stage: "farmer",
        title: "Petani mitra",
        detail: "Pak Slamet (KUB Sido Makmur), lahan 0,5 Ha.",
        actor: "Pak Slamet",
        location: "Wonogiri, Jawa Tengah",
        timestamp: "2026-01-05T02:10:00.000Z",
      },
      {
        stage: "land",
        title: "Lahan & GPS",
        detail: "Poligon lahan terdaftar; 100% organik, tanpa pestisida sintetis.",
        actor: "NUSA-TANIA",
        location: "-7.8125, 110.9264",
        timestamp: "2026-01-06T01:00:00.000Z",
      },
      {
        stage: "harvest",
        title: "Panen",
        detail: "40 kg daun kering, kadar air 9,4%.",
        actor: "KUB Sido Makmur",
        location: "Wonogiri, Jawa Tengah",
        timestamp: "2026-01-15T00:00:00.000Z",
      },
      {
        stage: "qc",
        title: "Uji laboratorium LIMS",
        detail: "Lolos mikroba (ALT 2,1×10³), logam berat (Pb 0,18 ppm), aflatoksin negatif.",
        actor: "Lab Terakreditasi KAN",
        location: "Solo, Jawa Tengah",
        timestamp: "2026-01-18T04:30:00.000Z",
      },
      {
        stage: "cpotb",
        title: "Produksi CPOTB",
        detail: "Batch #NF-2026-001, 1.200 botol, mesin M-02.",
        actor: "PT Herbal Nusantara",
        location: "Semarang, Jawa Tengah",
        timestamp: "2026-01-22T06:45:00.000Z",
      },
      {
        stage: "certification",
        title: "Sertifikasi NIE & Halal",
        detail: "NIE TR.213654321 (BPOM), Halal MUI ID00110000234567.",
        actor: "BPOM RI / MUI",
        location: "Jakarta",
        timestamp: "2026-02-02T00:00:00.000Z",
      },
      {
        stage: "shelf",
        title: "Distribusi & rak",
        detail: "Distributor terdaftar, suhu gudang 20–25 °C, terjual 220 botol.",
        actor: "Apotek Sehat Farma",
        location: "Yogyakarta",
        timestamp: "2026-02-10T03:00:00.000Z",
      },
    ],
  },
  {
    batchId: "NF-2026-002",
    productName: "Jahe Merah Instan 200 g",
    nie: "NIE — contoh, bukan registrasi",
    halalId: "Halal — contoh, bukan sertifikat",
    steps: [
      {
        stage: "farmer",
        title: "Petani mitra",
        detail: "Ibu Endang (Kelompok Wanita Tani Melati), lahan 0,3 Ha.",
        actor: "Ibu Endang",
        location: "Karanganyar, Jawa Tengah",
        timestamp: "2026-01-08T02:00:00.000Z",
      },
      {
        stage: "land",
        title: "Lahan & GPS",
        detail: "Uji tanah pH 6,2; status bebas alih fungsi.",
        actor: "NUSA-TANIA",
        location: "-7.5881, 110.9503",
        timestamp: "2026-01-09T01:30:00.000Z",
      },
      {
        stage: "harvest",
        title: "Panen",
        detail: "62 kg rimpang segar.",
        actor: "KWT Melati",
        location: "Karanganyar, Jawa Tengah",
        timestamp: "2026-01-20T00:30:00.000Z",
      },
      {
        stage: "qc",
        title: "Uji laboratorium LIMS",
        detail: "Gingerol 3,4% w/w; logam berat di bawah batas.",
        actor: "Lab Terakreditasi KAN",
        location: "Solo, Jawa Tengah",
        timestamp: "2026-01-23T05:00:00.000Z",
      },
      {
        stage: "cpotb",
        title: "Produksi CPOTB",
        detail: "Batch #NF-2026-002, 2.400 sachet.",
        actor: "PT Herbal Nusantara",
        location: "Semarang, Jawa Tengah",
        timestamp: "2026-01-28T07:10:00.000Z",
      },
      {
        stage: "certification",
        title: "Sertifikasi NIE & Halal",
        detail: "NIE TR.213659999; Halal MUI ID00110000987654.",
        actor: "BPOM RI / MUI",
        location: "Jakarta",
        timestamp: "2026-02-05T00:00:00.000Z",
      },
      {
        stage: "shelf",
        title: "Distribusi & rak",
        detail: "Distributor regional Jawa–Bali.",
        actor: "Apotek Sehat Farma",
        location: "Denpasar, Bali",
        timestamp: "2026-02-14T02:00:00.000Z",
      },
    ],
  },
];

export function hashStep(step: Omit<TraceStep, "hash" | "prevHash">, prevHash: string): string {
  const payload = JSON.stringify({
    stage: step.stage,
    title: step.title,
    detail: step.detail,
    actor: step.actor,
    location: step.location,
    timestamp: step.timestamp,
    prevHash,
  });
  return createHash("sha256").update(payload).digest("hex");
}

export function buildChain(seed: TraceSeed): TraceBatch {
  let prevHash = "GENESIS";
  const steps: TraceStep[] = seed.steps.map((s) => {
    const hash = hashStep(s, prevHash);
    const step: TraceStep = { ...s, prevHash, hash };
    prevHash = hash;
    return step;
  });
  return {
    batchId: seed.batchId,
    productName: seed.productName,
    nie: seed.nie,
    halalId: seed.halalId,
    illustrative: true,
    steps,
    integrity: verifyChain(steps),
  };
}

/** Recompute the chain and report the first broken link, if any. */
export function verifyChain(steps: readonly TraceStep[]): { valid: boolean; brokenAt?: string } {
  let prevHash = "GENESIS";
  for (const step of steps) {
    if (step.prevHash !== prevHash) return { valid: false, brokenAt: step.stage };
    const recomputed = hashStep(
      {
        stage: step.stage,
        title: step.title,
        detail: step.detail,
        actor: step.actor,
        location: step.location,
        timestamp: step.timestamp,
      },
      prevHash,
    );
    if (recomputed !== step.hash) return { valid: false, brokenAt: step.stage };
    prevHash = step.hash;
  }
  return { valid: true };
}

export function getBatch(batchId: string): TraceBatch | undefined {
  const seed = TRACE_BATCHES.find((b) => b.batchId.toUpperCase() === batchId.trim().toUpperCase());
  return seed ? buildChain(seed) : undefined;
}

export function listBatches(): readonly TraceBatch[] {
  return TRACE_BATCHES.map(buildChain);
}

export function shortHash(hash: string): string {
  return hash === "GENESIS" ? "GENESIS" : `${hash.slice(0, 8)}…${hash.slice(-4)}`;
}
