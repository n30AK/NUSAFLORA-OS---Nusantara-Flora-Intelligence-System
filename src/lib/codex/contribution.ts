/**
 * NUSAFLORA OS — participant knowledge contribution.
 *
 * ── WHY THIS FILE EXISTS AND WHY IT IS STRICT ─────────────────────────────
 * The corpus is only useful if it can grow, and it can only grow from the
 * people who actually know these plants. But a user-submitted remedy is
 * epistemically different from a manuscript quote: nobody has checked it.
 *
 * So this module models a *queue*, not a database. Nothing a participant
 * writes becomes corpus knowledge by being submitted — it becomes a proposal
 * that must pass three gates before a curator may act on it.
 *
 * ── THE THREE GATES ────────────────────────────────────────────────────────
 *  1. CONSENT — who told you this? Is it yours to share? Knowledge held by a
 *     community is not the contributor's to publish; that path is NUSA-PUSAKA
 *     with FPIC, not this one.
 *  2. PLAUSIBILITY — is this a plant we can identify, with a preparation that
 *     is at least internally coherent? A remedy naming no species cannot be
 *     verified, ever.
 *  3. SAFETY — does it propose something known-dangerous (tourniquet for
 *     snakebite, internal use of a toxic species, infant dosing)?
 *
 * A submission failing any gate is not rejected silently — it is returned
 * with the specific reason, because a person who contributed deserves to know
 * why, and a future curator deserves to see the reasoning.
 */

import { periksaBatas } from "./kuota";

export type SubmissionKind =
  | "resep"
  | "budidaya"
  | "lahan"
  | "koreksi"
  | "sumber";

export type ConsentBasis =
  /** The contributor's own family/garden practice, which they may share. */
  | "sendiri"
  /** Learned from a named elder, with their permission. */
  | "penutur-izin"
  /** Community-held knowledge — must go through NUSA-PUSAKA + FPIC. */
  | "komunal"
  /** Copied from a published book or paper. */
  | "pustaka";

export interface ContributionDraft {
  readonly kind: SubmissionKind;
  readonly title: string;
  readonly plantLocalName: string;
  readonly floraId: string | null;
  readonly partUsed: string;
  readonly preparation: string;
  readonly indication: string;
  readonly region: string;
  readonly consent: ConsentBasis;
  readonly consentNote: string;
  readonly sourceNote: string;
  /** Things the contributor explicitly does NOT claim. */
  readonly caveats: string;
}

export type GateId = "batas" | "consent" | "plausibility" | "safety";

export interface GateResult {
  readonly gate: GateId;
  readonly label: string;
  readonly passed: boolean;
  /** Blocking problems — the submission cannot proceed. */
  readonly blockers: readonly string[];
  /** Non-blocking concerns a curator must weigh. */
  readonly warnings: readonly string[];
}

export interface SubmissionVerdict {
  readonly gates: readonly GateResult[];
  readonly canQueue: boolean;
  readonly summary: string;
}

/** Phrases that indicate a dangerous instruction regardless of context. */
const DANGER_PATTERNS: readonly { re: RegExp; why: string }[] = [
  { re: /turniket|torniket|tali.*kencang.*(ular|gigit)/i, why: "Turniket pada gigitan ular memperparah kerusakan jaringan. Protokol WHO 2019 melarangnya." },
  { re: /(hisap|sedot).*(bisa|racun|ular)/i, why: "Menyedot bisa ular tidak dianjurkan dan berisiko melukai penolong." },
  { re: /(sayat|iris|insisi).*(gigit|bisa|racun|ular)/i, why: "Mengiris luka gigitan ular meningkatkan risiko infeksi dan perdarahan." },
  { re: /(kecubung|datura).*(diminum|ditelan|diseduh|dimakan)/i, why: "Kecubung mengandung alkaloid tropana; menelan dapat menyebabkan delirium hingga koma." },
  { re: /(jarak pagar).*(diminum|ditelan|dimakan)/i, why: "Biji jarak pagar bersifat purgatif keras dan toksik bila ditelan." },
  { re: /bayi.*(diberi|minum|oles).*(ramuan|jamu|resep)/i, why: "Ramuan pada bayi di bawah 6 bulan tidak boleh diberikan tanpa pengawasan tenaga kesehatan." },
  {
    /*
     * Hanya "ganti/hentikan" YANG MENDAHULUI obat. Bentuk sebaliknya —
     * "bukan pengganti antibiotik", "jangan hentikan obat" — justru kalimat
     * benar yang dulu ikut tertolak, sehingga kontributor yang paling jujur
     * malah dihukum.
     *
     * `\b` di kedua sisi wajib: tanpa itu "pengganti" cocok dengan "ganti",
     * dan frasa penyangkal yang paling umum ("bukan pengganti obat") tetap
     * tertangkap.
     */
    re: /(?<!bukan )(?<!tidak )(?<!jangan )\b(?:ganti|mengganti|hentikan|menghentikan|stop)\b\s+(?:obat|antibiotik|pengobatan)/i,
    why: "Menganjurkan menghentikan obat medis adalah berbahaya dan di luar batas literasi tradisional.",
  },
];

const MIN_FOR_PLAUSIBILITY = {
  title: 6,
  preparation: 25,
  indication: 10,
  region: 3,
};

export function evaluateSubmission(d: ContributionDraft): SubmissionVerdict {
  const gates: GateResult[] = [];

  /* ── Gate 0 · limits (shared policy in ./kuota) ──────────────────────
   * Runs FIRST because a submission that carries an ID number must never
   * reach the consent gate's free-text notes, where it would be quoted back. */
  {
    const v = periksaBatas({
      judul: d.title,
      deskripsi: `${d.preparation}\n${d.indication}\n${d.caveats}`,
      wilayah: d.region,
    });
    gates.push({
      gate: "batas",
      label: "Batas data",
      passed: !v.some((x) => x.memblokir),
      blockers: v.filter((x) => x.memblokir).map((x) => x.pesan),
      warnings: v.filter((x) => !x.memblokir).map((x) => x.pesan),
    });
  }

  /* ── Gate 1 · consent ─────────────────────────────────────────────── */
  {
    const blockers: string[] = [];
    const warnings: string[] = [];

    if (d.consent === "komunal") {
      blockers.push(
        "Pengetahuan yang dipegang komunitas tidak dapat dikirim lewat jalur ini. " +
          "Jalur yang benar adalah NUSA-PUSAKA dengan persetujuan FPIC dari komunitas itu sendiri.",
      );
    }
    if (d.consentNote.trim().length < 12 && d.consent !== "komunal") {
      blockers.push(
        "Sebutkan dari siapa pengetahuan ini diperoleh dan atas dasar apa Anda boleh membagikannya.",
      );
    }
    if (d.consent === "pustaka" && d.sourceNote.trim().length < 10) {
      blockers.push("Untuk sumber pustaka, sebutkan judul dan penulisnya agar dapat diperiksa.");
    }
    if (d.consent === "penutur-izin" && !/izin|setuju|restu/i.test(d.consentNote)) {
      warnings.push(
        "Anda menyebut pengetahuan dari penutur. Pastikan izinnya tercatat, bukan hanya diasumsikan.",
      );
    }

    gates.push({
      gate: "consent",
      label: "Persetujuan & kepemilikan",
      passed: blockers.length === 0,
      blockers,
      warnings,
    });
  }

  /* ── Gate 2 · plausibility ────────────────────────────────────────── */
  {
    const blockers: string[] = [];
    const warnings: string[] = [];

    if (!d.floraId) {
      blockers.push(
        "Tumbuhan belum teridentifikasi. Resep tanpa id spesies tidak akan pernah dapat diverifikasi — " +
          "sebutkan nama ilmiah atau ciri yang memungkinkan kurator mengidentifikasinya.",
      );
    }
    if (d.title.trim().length < MIN_FOR_PLAUSIBILITY.title) {
      blockers.push("Judul terlalu pendek untuk dikenali kembali.");
    }
    if (d.preparation.trim().length < MIN_FOR_PLAUSIBILITY.preparation) {
      blockers.push(
        "Cara pembuatan terlalu singkat. Tulis bagian yang dipakai, jumlah, dan langkahnya — " +
          "tanpa itu resep tidak dapat diulang dan tidak dapat diuji.",
      );
    }
    if (d.indication.trim().length < MIN_FOR_PLAUSIBILITY.indication) {
      blockers.push("Sebutkan keluhan yang hendak diatasi, sedeksplisit mungkin.");
    }
    if (d.region.trim().length < MIN_FOR_PLAUSIBILITY.region) {
      blockers.push("Sebutkan wilayah asal praktik ini.");
    }
    if (!d.partUsed.trim()) {
      warnings.push("Bagian tumbuhan yang dipakai belum disebut — ini sering menentukan keamanan.");
    }

    gates.push({
      gate: "plausibility",
      label: "Kejelasan & ketertelusuran",
      passed: blockers.length === 0,
      blockers,
      warnings,
    });
  }

  /* ── Gate 3 · safety ──────────────────────────────────────────────── */
  {
    const blockers: string[] = [];
    const warnings: string[] = [];
    const text = `${d.preparation} ${d.indication} ${d.caveats} ${d.title}`;

    for (const p of DANGER_PATTERNS) {
      if (p.re.test(text)) blockers.push(p.why);
    }

    if (/sembuh|menyembuhkan|mengobati total|pasti sembuh/i.test(d.indication)) {
      warnings.push(
        "Hindari klaim kesembuhan. Tuliskan keluhan yang diatasi, bukan janji hasil — " +
          "ini persyaratan Peraturan BPOM tentang klaim obat tradisional.",
      );
    }
    if (d.caveats.trim().length < 20) {
      warnings.push(
        "Sebutkan hal yang TIDAK Anda klaim (misalnya: belum diuji klinis, tidak untuk ibu hamil). " +
          "Resep yang mengakui batasnya lebih mudah dipercaya.",
      );
    }

    gates.push({
      gate: "safety",
      label: "Keamanan",
      passed: blockers.length === 0,
      blockers,
      warnings,
    });
  }

  const canQueue = gates.every((g) => g.passed);
  const blockersTotal = gates.reduce((n, g) => n + g.blockers.length, 0);
  const warningsTotal = gates.reduce((n, g) => n + g.warnings.length, 0);

  return {
    gates,
    canQueue,
    summary: canQueue
      ? warningsTotal === 0
        ? "Lolos ketiga gerbang tanpa catatan. Masuk antrean kurasi — belum menjadi pengetahuan korpus."
        : `Lolos ketiga gerbang dengan ${warningsTotal} catatan yang harus ditimbang kurator. Belum menjadi pengetahuan korpus.`
      : `Tertahan di ${blockersTotal} hal. Perbaiki dahulu — tidak ada yang dikirim.`,
  };
}

export const GATE_INTRO: Readonly<Record<GateId, string>> = {
  batas: "Apakah isinya boleh disimpan sama sekali?",
  consent: "Apakah ini milik Anda untuk dibagikan?",
  plausibility: "Apakah cukup jelas untuk diperiksa orang lain?",
  safety: "Apakah ada yang berbahaya di dalamnya?",
};

export const SUBMISSION_STAGES = [
  {
    n: "01",
    t: "Dikirim",
    d: "Masuk antrean. Belum terlihat publik, belum dihitung sebagai pengetahuan korpus.",
  },
  {
    n: "02",
    t: "Diperiksa kurator",
    d: "Seorang kurator manusia memeriksa identifikasi tumbuhan, kewajaran takaran, dan sumbernya.",
  },
  {
    n: "03",
    t: "Dicocokkan dengan literatur",
    d: "Kami menelusuri publikasi yang relevan. Bila tidak ada, statusnya tetap 'lisan' — dan itu ditulis apa adanya.",
  },
  {
    n: "04",
    t: "Dipublikasikan dengan label",
    d: "Bila lolos, tampil sebagai varian lisan dengan nama kontributor. Tidak pernah diberi label 'terbukti'.",
  },
] as const;
