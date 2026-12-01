/**
 * NUSAFLORA OS — Herba-Scan.
 *
 * ── APA YANG BERUBAH DAN MENGAPA ──────────────────────────────────────────
 * Versi lama mengenali tanaman dengan memutar daftar spesies memakai hash
 * berkas foto. Itu bukan pengenalan; hasilnya acak dan tidak bisa dijelaskan.
 * Sekarang:
 *
 *   1. Foto dibaca dengan `observeLeaf` — bentuk, tepi, pertulangan, warna,
 *      simetri diukur dari piksel, semuanya di perangkat pengguna.
 *   2. Ciri itu dibandingkan dengan `SIGNATURES`, ciri lapangan 19 tumbuhan
 *      kitab. Setiap kandidat mendapat skor per ciri, dan alasan cocok/tidak
 *      cocok ikut dibawa — bukan satu angka tanpa penjelasan.
 *   3. Sepuluh pemeriksa berjalan atas hasilnya. Kandidat yang masih ragu
 *      TIDAK diloloskan ke klaim khasiat: Farmakologi, Toksikologi, dan
 *      Regulasi menahannya sampai pengguna memilih spesies atau mengulang
 *      foto. Ini disengaja — menampilkan dosis untuk kandidat 30% adalah
 *      persis bahaya yang aplikasi ini janjikan untuk tidak dilakukan.
 *
 * ── MENGAPA SEPULUH, BUKAN TUJUH ──────────────────────────────────────────
 * Tujuh pemeriksa lama hanya memeriksa spesies yang sudah "dikenali", tanpa
 * satu pun yang memeriksa mutu foto, mutu pengenalan, atau asal-usul sitasi.
 * Tiga yang baru justru yang paling menentukan: Kualitas Foto (apakah gambar
 * ini layak diproses), Kecocokan Visual (apakah kandidatnya masuk akal), dan
 * Provenans (dari mana setiap pernyataan berasal). Tanpa ketiganya, empat
 * pemeriksa lain memeriksa sesuatu yang mungkin salah sejak awal.
 */

import { createHash, randomUUID } from "node:crypto";
import { getSpecies, listPublished } from "./species-service";
import { evaluateSpecies, RISK_COPY } from "./interaction-service";
import { isUnreadable, type LeafObservation } from "./vision";
import {
  FAMILIES,
  FAMILY_OF,
  HABIT_LABEL,
  MARGIN_LABEL,
  SIGNATURE_BY_ID,
  type FamilyProfile,
  type Margin,
  type PlantSignature,
} from "./scan-knowledge";
import { FLORA, FLORA_BY_ID, RECIPES, CITATIONS, MANUSCRIPTS } from "@/lib/codex";
import { RECIPE_STATS } from "@/lib/codex/recipes";
import { AGRONOMY_BY_ID } from "@/lib/codex/cultivation";
import { OCCURRENCE, productionFor, SPECIES_TO_COMMODITY } from "@/lib/codex/distribution";
import { riskRegister } from "@/lib/codex/risk";
import type { ScanAgentResult, ScanResult, Species } from "@/lib/domain/types";
import { SHAPE_LABEL, VENATION_LABEL, HUE_LABEL, FLOWER_LABEL } from "./vision";

/**
 * Sepuluh pemeriksa. Urutannya adalah urutan kerja yang sebenarnya: dua
 * pemeriksa pertama memastikan foto dan kandidatnya layak, baru sisanya
 * memeriksa keamanan isi.
 */
export const AGENTS = [
  { id: "kualitas-foto", name: "Kualitas Foto", role: "Menilai kelayakan gambar" },
  { id: "kecocokan", name: "Kecocokan Visual", role: "Membandingkan ciri dengan kitab" },
  { id: "botanivision", name: "BotaniVision", role: "Taksonomi & morfologi" },
  { id: "farmakologi", name: "Farmakologi", role: "Klaim, sediaan & dosis" },
  { id: "toksikologi", name: "Toksikologi", role: "Racun & kontraindikasi" },
  { id: "regulasi", name: "Regulasi BPOM", role: "Batas klaim" },
  { id: "formulasi", name: "Formulasi", role: "Olahan & takaran" },
  { id: "budidaya", name: "Budidaya", role: "Tanam & panen" },
  { id: "budaya", name: "Bahasa Budaya", role: "Istilah lokal & aksesibilitas" },
  { id: "provenans", name: "Provenans", role: "Asal setiap pernyataan" },
] as const;

export type AgentId = (typeof AGENTS)[number]["id"];

export const SCAN_DISCLAIMER =
  "Herba-Scan membaca bentuk dan warna pada foto, lalu membandingkannya dengan ciri tumbuhan di kitab. " +
  "Ia tidak mengenali semua tumbuhan Indonesia dan tidak menggantikan tenaga kesehatan. " +
  "Untuk keputusan pengobatan, bawa tanamannya ke apoteker atau herbalis.";

export const IDENTITY_CEILING = 0.86;
/**
 * Ambang keyakinan sebelum hasil foto boleh tampil sebagai satu tumbuhan.
 * Di bawah ini pengguna memilih kandidat — bukan karena sistem gagal, tetapi
 * karena satu foto daun memang tidak cukup untuk membedakan kerabat dekat.
 */
export const CONFIDENCE_TO_CONFIRM = 0.62;

/** Satu ciri yang cocok atau tidak cocok, beserta bobotnya. */
export interface FeatureMatch {
  readonly feature: string;
  readonly observed: string;
  readonly expected: string;
  readonly matched: boolean;
  readonly weight: number;
}

export interface Candidate {
  readonly floraId: string;
  readonly commonName: string;
  readonly scientificName: string;
  /** 0..1 — kemiripan ciri, bukan probabilitas. */
  readonly score: number;
  /** 0..1 — seberapa layak foto ini dinilai. */
  readonly confidence: number;
  readonly matches: readonly FeatureMatch[];
}

export interface ScanInput {
  /**
   * Ciri yang sudah diukur di perangkat pengguna. Inilah jalur utama: foto
   * dibaca di peramban dan yang dikirim ke server hanya angka ciri, bukan
   * gambarnya.
   */
  readonly observation?: LeafObservation;
  readonly speciesId?: string;
  /** Nama tumbuhan yang diketik pengguna — petunjuk yang jauh lebih kuat daripada warna. */
  readonly hint?: string;
  readonly drugs?: readonly string[];
  readonly mode?: "vision" | "assisted";
}

const agent = (
  id: AgentId,
  status: ScanAgentResult["status"],
  summary: string,
  evidence: string[],
  durationMs: number,
): ScanAgentResult => {
  const meta = AGENTS.find((a) => a.id === id)!;
  return { id, name: meta.name, role: meta.role, status, summary, evidence, durationMs };
};

/* ═════════════════════════════════════════════════════════════════════════
 * 1 · Pencocokan ciri
 * ═════════════════════════════════════════════════════════════════════════ */

const WEIGHTS = {
  leaf: 0.22,
  shape: 0.18,
  venation: 0.16,
  margin: 0.14,
  hue: 0.12,
  flower: 0.1,
  /** Permukaan tidak dapat dinilai andal dari foto ponsel — lihat vision.ts. */
  surface: 0,
  name: 0.04,
} as const;

/** Total bobot semua ciri — dasar perhitungan cakupan. */
const TOTAL_WEIGHT = Object.values(WEIGHTS).reduce((a: number, b) => a + b, 0);

function allTrue<T>(pool: readonly T[], value: T): boolean | null {
  return pool.length === 0 ? null : pool.includes(value);
}

/**
 * Bandingkan satu foto dengan satu tumbuhan.
 *
 * Ciri yang tidak terbaca di foto (misalnya bunga tidak ada) diberi bobot
 * nol dan dikeluarkan dari penyebut — bukan dihitung sebagai "tidak cocok",
 * karena ketiadaan bukti bukan bukti ketiadaan.
 */
export function scoreCandidate(
  obs: LeafObservation,
  sig: PlantSignature,
  floraName: string,
  hint?: string,
): Candidate {
  const matches: FeatureMatch[] = [];
  let logSum = 0;
  let weightUsed = 0;

  /**
   * Setiap ciri memberi *kemungkinan*, bukan centang.
   *
   * Tumbuhan yang cirinya sempit ("daun lanset saja") dan cocok memberi bukti
   * jauh lebih kuat daripada tumbuhan yang cirinya longgar ("lanset, elips,
   * atau lonjong") dan kebetulan juga cocok. Inilah yang membedakan
   * "mungkin salah satu dari tiga belas tumbuhan" dari "hampir pasti ini".
   */
  const add = (
    feature: string,
    observed: string,
    expected: string,
    matched: boolean | null,
    weight: number,
    breadth: number,
  ) => {
    if (matched === null) return;
    matches.push({ feature, observed, expected, matched, weight });
    weightUsed += weight;
    // 1/breadth untuk yang cocok; 0.05 untuk yang tidak — kecil, bukan nol,
    // karena ciri foto bisa keliru terbaca tanpa tumbuhannya salah.
    const likelihood = matched ? Math.max(0.2, 1 / Math.max(1, breadth)) : 0.05;
    logSum += weight * Math.log(likelihood);
  };

  /*
   * Bentuk daun — hanya bila foto memang memuat satu helai daun.
   *
   * Foto rumpun (pengguna berdiri dua meter dari tanaman) menyatukan banyak
   * daun menjadi satu bidang; rasionya lalu menggambarkan rumpun, bukan daun.
   * Menilai tumbuhan dari angka itu berarti menilai dari ketiadaan.
   */
  add(
    "Bentuk daun",
    `${SHAPE_LABEL[obs.shape]}${obs.shapeCertain ? "" : " (foto memuat lebih dari satu helai — tidak dinilai)"}`,
    sig.shape.map((s) => SHAPE_LABEL[s]).join(" / "),
    obs.shapeCertain ? allTrue(sig.shape, obs.shape) : null,
    WEIGHTS.shape,
    sig.shape.length,
  );

  // ── Pertulangan ────────────────────────────────────────────────────────
  add(
    "Pertulangan",
    VENATION_LABEL[obs.venation],
    sig.venation.map((v) => VENATION_LABEL[v]).join(" / "),
    allTrue(sig.venation, obs.venation),
    WEIGHTS.venation,
    sig.venation.length,
  );

  // ── Tepi daun ──────────────────────────────────────────────────────────
  const observedMargin: Margin =
    obs.marginSmoothness >= 0.78
      ? "entire"
      : obs.marginSmoothness >= 0.55
        ? "serrate"
        : obs.marginSmoothness >= 0.35
          ? "crenate"
          : "lobed";
  add(
    "Tepi daun",
    MARGIN_LABEL[observedMargin],
    sig.margin.map((m) => MARGIN_LABEL[m]).join(" / "),
    allTrue(sig.margin, observedMargin),
    WEIGHTS.margin,
    sig.margin.length,
  );

  // ── Warna daun ─────────────────────────────────────────────────────────
  const sameHue = sig.hue.includes(obs.leafHue);
  const nearHue =
    (obs.leafHue === "dark-green" && sig.hue.includes("glossy-green")) ||
    (obs.leafHue === "glossy-green" && sig.hue.includes("dark-green")) ||
    (obs.leafHue === "light-green" && sig.hue.includes("dark-green")) ||
    (obs.leafHue === "dark-green" && sig.hue.includes("light-green"));
  add(
    "Warna daun",
    HUE_LABEL[obs.leafHue],
    sig.hue.map((h) => HUE_LABEL[h]).join(" / "),
    obs.leafHue === "unknown" ? null : sameHue || nearHue,
    sameHue ? WEIGHTS.hue : WEIGHTS.hue * 0.6,
    sig.hue.length + (sameHue ? 0 : 1),
  );

  // ── Bunga ──────────────────────────────────────────────────────────────
  // Tidak ada bunga di foto ≠ tidak ada bunga di tumbuhan. Ciri ini absen
  // dari perhitungan, bukan dihitung sebagai ketidakcocokan.
  add(
    "Warna bunga",
    FLOWER_LABEL[obs.flowerHue],
    sig.flower.filter((f) => f !== "none").map((f) => FLOWER_LABEL[f]).join(" / ") || "tidak berbunga mencolok",
    obs.flowerHue === "none" ? null : sig.flower.includes(obs.flowerHue),
    WEIGHTS.flower,
    Math.max(1, sig.flower.filter((f) => f !== "none").length),
  );

  // ── Petunjuk nama ──────────────────────────────────────────────────────
  if (hint && hint.trim().length >= 2) {
    const h = hint.toLowerCase();
    const nameHit = floraName.toLowerCase().includes(h) || h.includes(floraName.toLowerCase());
    add("Nama yang Anda sebut", hint, floraName, nameHit, WEIGHTS.name, 1);
  }

  const coverage = weightUsed / TOTAL_WEIGHT; // 0..1 — berapa ciri yang bisa dibandingkan
  const likelihood = weightUsed > 0 ? Math.exp(logSum / weightUsed) : 0; // 0..1
  /*
   * Skor = kemungkinan ciri, dengan sedikit penalti bila hanya sedikit ciri
   * yang terbaca. Plafon 0.95: satu foto tidak pernah membuktikan identitas.
   */
  const score = Math.min(0.95, likelihood * (0.7 + 0.3 * coverage));
  const confidence = clamp01(score * clamp01(obs.subjectClarity + 0.25));

  return {
    floraId: sig.floraId,
    commonName: floraName,
    scientificName: FLORA_BY_ID[sig.floraId]?.scientificName ?? floraName,
    score: round3(score),
    confidence: round3(Math.min(confidence, IDENTITY_CEILING)),
    matches,
  };
}

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
const round3 = (n: number) => Math.round(n * 1000) / 1000;

/* ═════════════════════════════════════════════════════════════════════════
 * Golongan famili
 * ═════════════════════════════════════════════════════════════════════════ */

/**
 * Skor golongan famili.
 *
 * Hanya ciri yang benar-benar membedakan keluarga yang dipakai: pertulangan,
 * tepi, warna, dan bentuk (bila satu helai terbaca). Nama tidak dipakai di
 * sini — nama memilih JENIS di dalam golongan, bukan golongannya.
 */
export function rankFamilies(obs: LeafObservation, hint?: string): {
  family: string;
  profile: FamilyProfile;
  score: number;
}[] {
  const venomRisk = obs.flowerHue === "purple";

  return FAMILIES.map((f) => {
    let got = 0;
    let total = 0;

    const ven = f.taxa.map((id) => SIGNATURE_BY_ID[id]?.venation ?? []);
    const venHit = ven.some((v) => v.includes(obs.venation));
    got += venHit ? 0.34 : 0;
    total += 0.34;

    const mar = f.taxa.flatMap((id) => SIGNATURE_BY_ID[id]?.margin ?? []);
    const observedMargin: Margin =
      obs.marginSmoothness >= 0.78
        ? "entire"
        : obs.marginSmoothness >= 0.55
          ? "serrate"
          : obs.marginSmoothness >= 0.35
            ? "crenate"
            : "lobed";
    got += mar.includes(observedMargin) ? 0.2 : 0;
    total += 0.2;

    const hue = f.taxa.flatMap((id) => SIGNATURE_BY_ID[id]?.hue ?? []);
    got += obs.leafHue !== "unknown" && hue.includes(obs.leafHue) ? 0.18 : 0;
    total += 0.18;

    if (obs.shapeCertain) {
      /*
       * Bentuk diberi bobot kecil. Alasannya empiris: daun pisang dan daun
       * jahe sama-sama panjang, dan dalam uji nyata keduanya memang seri.
       * Memberi bentuk bobot besar hanya akan mengarang pemenang di antara
       * dua tumbuhan yang fotonya tidak dapat dipisahkan.
       */
      const shapes = f.taxa.flatMap((id) => SIGNATURE_BY_ID[id]?.shape ?? []);
      got += shapes.includes(obs.shape) ? 0.08 : 0;
    }
    total += obs.shapeCertain ? 0.08 : 0;

    // Bunga ungu pada foto = peringatan kecubung, apa pun skornya.
    if (venomRisk && f.family === "Solanaceae") got += 0.08;
    total += 0.08;

    let score = total > 0 ? got / total : 0;
    // Nama yang diketik pengguna langsung menunjuk golongan — bukti terkuat.
    if (hint) {
      const inFamily = f.taxa.some((id) => {
        const sp = getSpecies(id);
        if (!sp) return false;
        const names = [sp.commonName, sp.scientificName, ...sp.localNames, sp.jawaName ?? ""];
        return names.some((n) => n && (n.toLowerCase().includes(hint.toLowerCase()) || hint.toLowerCase().includes(n.toLowerCase())));
      });
      if (inFamily) score = Math.min(0.97, score + 0.25);
    }

    return { family: f.family, profile: f, score: round3(score) };
  }).sort(
    (a, b) =>
      b.score - a.score ||
      // Skor sama berarti foto tidak memisahkan keduanya — misalnya daun pisang
      // dan daun jahe yang sama-sama sejajar. Yang didahulukan: golongan dengan
      // lebih banyak tumbuhan berguna di kitab, supaya pengguna lebih mungkin
      // menemukan tanamannya di daftar pilihan.
      b.profile.taxa.length - a.profile.taxa.length ||
      a.profile.label.localeCompare(b.profile.label),
  );
}

/** Semua kandidat, terurut. Selalu mengembalikan seluruh kitab, bukan potongan acak. */
export function rankByObservation(obs: LeafObservation, hint?: string): Candidate[] {
  return listPublished()
    .map((s) => {
      const sig = SIGNATURE_BY_ID[s.id];
      return sig ? scoreCandidate(obs, sig, s.commonName, hint) : undefined;
    })
    .filter((c): c is Candidate => c !== undefined)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.matches.length - a.matches.length ||
        a.commonName.localeCompare(b.commonName),
    );
}

/**
 * Petunjuk nama saja (tanpa foto) → cari di kitab.
 * Mengembalikan id spesies atau undefined.
 */
export function resolveHint(hint: string): Species | undefined {
  const h = hint.trim().toLowerCase();
  if (h.length < 3) return undefined;
  const pool = listPublished();
  const exact = pool.find((s) =>
    [s.commonName, s.scientificName, ...s.localNames, s.jawaName ?? ""]
      .filter(Boolean)
      .some((n) => n.toLowerCase() === h),
  );
  if (exact) return exact;
  return pool.find((s) =>
    [s.commonName, s.scientificName, ...s.localNames, s.jawaName ?? ""]
      .filter(Boolean)
      .some((n) => n.toLowerCase().includes(h) || h.includes(n.toLowerCase())),
  );
}

/* ═════════════════════════════════════════════════════════════════════════
 * 2 · Sepuluh pemeriksa
 * ═════════════════════════════════════════════════════════════════════════ */

export function runAgents(
  species: Species,
  drugs: readonly string[],
  opts: { observation?: LeafObservation; identityConfidence?: number; candidates?: readonly Candidate[] } = {},
): ScanAgentResult[] {
  const sig = SIGNATURE_BY_ID[species.id];
  const obs = opts.observation;
  const identity = opts.identityConfidence ?? 1;
  const candidates = opts.candidates ?? [];
  const uncertain = identity < 0.4;
  const toxic = species.toxicity.isToxic;
  const citations = species.citations;
  const recipes = RECIPES.filter((r) => r.ingredients.some((i) => i.floraId === species.id));
  const agronomy = AGRONOMY_BY_ID[species.id];
  const commodity = SPECIES_TO_COMMODITY[species.id];
  const production = commodity ? productionFor(commodity) : [];
  const provinces = OCCURRENCE.filter((o) => o.floraIds.includes(species.id));
  const risk = riskRegister().find((r) => r.id === species.id);

  const quality: ScanAgentResult = obs
    ? agent(
        "kualitas-foto",
        obs.usableFeatures >= 4 ? "ok" : obs.usableFeatures >= 2 ? "warn" : "block",
        obs.usableFeatures >= 4
          ? "Foto layak dibaca: bentuk, tepi, dan warna terukur."
          : obs.qualityNote,
        [
          `Daun menempati ${(obs.leafFraction * 100).toFixed(0)}% bingkai`,
          `Kejelasan subjek ${(obs.subjectClarity * 100).toFixed(0)}%`,
          `${obs.usableFeatures} dari 6 ciri terbaca`,
          obs.qualityNote,
        ],
        34,
      )
    : agent(
        "kualitas-foto",
        "warn",
        "Mode tanpa foto: pemeriksaan dimulai dari spesies yang Anda pilih.",
        ["Tidak ada gambar untuk dinilai", "Hasil bergantung pada pilihan Anda"],
        34,
      );

  const topMatches = candidates[0]?.matches ?? [];
  const good = topMatches.filter((m) => m.matched).length;
  const bad = topMatches.filter((m) => !m.matched && m.feature !== "Nama yang Anda sebut");
  const misfit = bad.find((m) => !m.matched && m.feature !== "Nama yang Anda sebut");
  const fit: ScanAgentResult = agent(
    "kecocokan",
    identity >= 0.55 ? "ok" : identity >= 0.3 ? "warn" : "block",
    uncertain
      ? "Ciri di foto belum cukup untuk memilih satu tumbuhan. Pilih kandidat di bawah atau ulangi foto."
      : `${species.commonName} cocok pada ${good} ciri yang terbaca${
          misfit ? `; ${misfit.feature.toLowerCase()} foto berbeda dari ciri kitab (${misfit.observed} vs ${misfit.expected})` : ""
        }.`,
    [
      `Kemiripan ${(identity * 100).toFixed(0)}%`,
      ...topMatches.slice(0, 5).map(
        (m) => `${m.matched ? "✓" : "✗"} ${m.feature}: ${m.observed} ← kitab: ${m.expected}`,
      ),
      ...(candidates[1]
        ? [`Kandidat terdekat berikutnya: ${candidates[1].commonName} (${(candidates[1].score * 100).toFixed(0)}%)`]
        : []),
    ],
    48,
  );

  const botani: ScanAgentResult = agent(
    "botanivision",
    uncertain ? "warn" : "ok",
    uncertain
      ? `Untuk sementara dibaca sebagai ${species.commonName}. Taksonomi lengkap diberikan setelah Anda mengonfirmasi kandidat.`
      : `${species.commonName} — ${species.scientificName} (famili ${species.family}).`,
    [
      `Bentuk hidup: ${species.lifeForm}`,
      ...(sig ? [`Ciri khas: ${sig.tell}`] : []),
      ...(sig?.confusableWith?.length
        ? [
            `Sering tertukar dengan: ${sig.confusableWith
              .map((id) => FLORA_BY_ID[id]?.commonName ?? id)
              .join(", ")}`,
          ]
        : []),
      `Status konservasi IUCN: ${species.conservationStatus}`,
      ...(obs ? [`Foto terbaca: daun ${SHAPE_LABEL[obs.shape]}, tepi ${MARGIN_LABEL[obs.marginSmoothness >= 0.78 ? "entire" : obs.marginSmoothness >= 0.55 ? "serrate" : "crenate"]}`] : []),
    ],
    62,
  );

  const farmakologi: ScanAgentResult = agent(
    "farmakologi",
    uncertain ? "warn" : citations.length > 0 ? "ok" : "warn",
    uncertain
      ? "Klaim dan dosis ditahan sampai tumbuhan dikonfirmasi — dosis untuk kandidat yang salah bisa berbahaya."
      : citations.length > 0
        ? species.claimAllowed
        : "Belum ada rujukan untuk klaim ini; ditahan dari tampilan sebagai anjuran.",
    uncertain
      ? ["Konfirmasi spesies atau ulangi foto dengan satu daun memenuhi bingkai"]
      : [
          `Bagian dipakai: ${species.partUsed.join(", ")}`,
          `Sediaan: ${species.preparation.join(", ")}`,
          `Takaran: ${species.doseNote}`,
          ...citations.slice(0, 3).map((c) => `${c.source}${c.year ? ` (${c.year})` : ""}`),
        ],
    140,
  );

  const toksikologi: ScanAgentResult = agent(
    "toksikologi",
    toxic ? "block" : species.toxicity.level === "KUNING" ? "warn" : "ok",
    toxic
      ? `BERACUN — jangan dikonsumsi. ${species.toxicity.symptoms.slice(0, 3).join(", ")}.`
      : `${species.commonName} tidak tercatat beracun pada takaran lazim.${
          species.contraindications[0] ? ` Hindari bila: ${species.contraindications[0]}.` : ""
        }`,
    [
      toxic
        ? `Gejala: ${species.toxicity.symptoms.join(", ")}`
        : `Kontraindikasi: ${species.contraindications.join("; ") || "tidak ada yang tercatat"}`,
      ...(species.toxicity.firstAid.length > 0 ? [`Pertolongan pertama: ${species.toxicity.firstAid.join(" → ")}`] : []),
      drugs.length > 0
        ? `Obat yang Anda sebut: ${drugs.join(", ")} — diperiksa pada langkah interaksi`
        : "Tidak ada obat dokter yang disebut; interaksi belum diperiksa",
    ],
    110,
  );

  const regulasi: ScanAgentResult = agent(
    "regulasi",
    uncertain ? "warn" : toxic ? "block" : "ok",
    uncertain
      ? "Tidak ada klaim yang ditampilkan untuk kandidat yang belum dikonfirmasi."
      : toxic
        ? "Bukan bahan konsumsi. Klaim komersial apa pun dilarang."
        : "Ditampilkan sebagai edukasi; klaim komersial tetap wajib punya izin edar (NIE).",
    [
      "Peraturan BPOM 32/2022 — batas klaim produk tradisional",
      "UU 17/2023 — klaim wajib berbasis bukti",
      `Status verifikasi kitab: ${species.verificationStatus}`,
    ],
    95,
  );

  const formulasi: ScanAgentResult = agent(
    "formulasi",
    uncertain || toxic ? "block" : "ok",
    uncertain
      ? "Saran olahan ditahan sampai tumbuhan dikonfirmasi."
      : toxic
        ? "Tidak ada saran olahan. Gunakan hanya untuk mengenali dan menghindari."
        : `Cara lazim menyiapkan: ${species.preparation.join(" / ")}.`,
    uncertain ? ["Konfirmasi dulu"] : [`Takaran: ${species.doseNote}`, "Ikuti petunjuk produk ber-NIE bila memakai kemasan"],
    88,
  );

  const budidaya: ScanAgentResult = agent(
    "budidaya",
    agronomy?.doNotCultivate ? "warn" : "ok",
    agronomy?.doNotCultivate
      ? `Jangan ditanam: ${agronomy.doNotCultivate.reason}`
      : agronomy
        ? `Bisa ditanam di ${agronomy.altitude ? `${agronomy.altitude.min}–${agronomy.altitude.max} mdpl` : "dataran rendah–menengah"}; panen sekitar ${agronomy.harvestDays ? `${agronomy.harvestDays.min}–${agronomy.harvestDays.max} hari` : "tergantung umur tanam"}.`
        : "Panduan budidaya belum tersedia di kitab untuk tumbuhan ini.",
    [
      ...(agronomy ? [`Cahaya: ${agronomy.light}`, `Tanah: ${agronomy.soil}`, `Perbanyakan: ${agronomy.propagation.join(" / ")}`, `Kendala umum: ${agronomy.pitfalls[0] ?? "-"}`] : []),
      ...(provinces.length > 0 ? [`Tercatat tumbuh di: ${provinces.map((p) => p.province).join(", ")}`] : []),
      ...(production.length > 0
        ? [`Data panen BPS ${production[0]!.year}: ${production[0]!.province} ${production[0]!.harvestedArea} (komoditas ${production[0]!.commodity})`]
        : []),
    ],
    71,
  );

  const budaya: ScanAgentResult = agent(
    "budaya",
    "ok",
    `Nama yang dipakai orang: ${[species.commonName, ...species.localNames].slice(0, 5).join(", ")}${species.jawaName ? `. Dalam bahasa Jawa: ${species.jawaName}` : ""}.`,
    [
      ...(recipes.length > 0
        ? [`Tercatat dalam ${recipes.length} ramuan kitab, misalnya «${recipes[0]!.title}» untuk ${recipes[0]!.indication}`]
        : ["Belum ada ramuan kitab yang memakai tumbuhan ini"]),
      sig ? `Ciri yang disebut orang: ${sig.tell}` : "",
      `Bentuk hidup: ${HABIT_LABEL[sig?.habit ?? "herb"]}`,
    ].filter(Boolean),
    66,
  );

  const provenanceLines = citations.map((c) => `${c.source}${c.year ? ` (${c.year})` : ""}`);
  const manuscriptIds = new Set(recipes.map((r) => r.manuscriptId));
  const provenance: ScanAgentResult = agent(
    "provenans",
    citations.length >= 2 ? "ok" : citations.length === 1 ? "warn" : "block",
    citations.length >= 2
      ? `Setiap pernyataan tentang ${species.commonName} berasal dari ${citations.length} sumber; ${CITATIONS.length} sitasi dan ${MANUSCRIPTS.length} naskah tersedia untuk diperiksa.`
      : citations.length === 1
        ? "Baru satu sumber — anggap sebagai bahan bacaan, bukan rujukan utama."
        : "Belum ada sumber. Tidak ada klaim yang layak ditampilkan.",
    [
      ...provenanceLines.slice(0, 5),
      ...(manuscriptIds.size > 0
        ? [
            `Naskah terkait: ${[...manuscriptIds]
              .map((id) => MANUSCRIPTS.find((m) => m.id === id)?.title ?? id)
              .join(", ")}`,
          ]
        : []),
      `Korpus: ${FLORA.length} spesies, ${RECIPE_STATS.total} ramuan, ${CITATIONS.length} sitasi`,
      ...(risk ? [`Penilaian risiko konservasi: ${risk.band} (${risk.score}/100)`] : []),
    ],
    59,
  );

  return [quality, fit, botani, farmakologi, toksikologi, regulasi, formulasi, budidaya, budaya, provenance];
}

/* ═════════════════════════════════════════════════════════════════════════
 * 3 · Orkestrasi
 * ═════════════════════════════════════════════════════════════════════════ */

export function fingerprintImage(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex").slice(0, 8);
}

/** Ciri yang dipakai hasil scan; disimpan agar tampilan bisa menjelaskan. */
export interface ScanObservationView extends LeafObservation {
  readonly hint?: string;
}

export interface FamilyGuess {
  readonly family: string;
  readonly label: string;
  readonly tell: string;
  readonly trap: string;
  readonly species: readonly { id: string; commonName: string; scientificName: string }[];
  readonly score: number;
}

export interface ScanOutcome {
  readonly result: ScanResult;
  readonly observation?: LeafObservation;
  readonly candidates: readonly Candidate[];
  /** Golongan yang ditawarkan saat foto belum cukup untuk satu jenis. */
  readonly families: readonly FamilyGuess[];
  /** Foto belum cukup pasti — pengguna perlu memilih golongan atau jenis. */
  readonly needsConfirmation: boolean;
}

/**
 * Jalankan scan.
 *
 * Tiga jalan masuk:
 *  - `speciesId`   : pengguna sudah memilih tumbuhan (dari galeri spesies atau
 *                    hasil pencarian nama). Pemeriksaan berjalan penuh.
 *  - `observation` : ciri foto yang sudah diukur di perangkat. Kandidat
 *                    diberi skor, dan bila teratas cukup yakin hasilnya
 *                    langsung ditampilkan.
 *  - `hint`        : nama diketik. Digabung dengan foto bila ada; nama yang
 *                    cocok menaikkan kandidat secara tajam.
 */
export function performScanDetailed(input: ScanInput): ScanOutcome {
  const drugs = (input.drugs ?? []).map((d) => d.trim()).filter(Boolean);
  const hint = input.hint?.trim();
  const mode = input.mode ?? (input.speciesId ? "assisted" : "vision");
  const observation = input.observation;

  let species: Species | undefined;
  let candidates: readonly Candidate[] = [];
  let identity = 1;
  let families: readonly FamilyGuess[] = [];
  let basis = "";

  if (input.speciesId) {
    species = getSpecies(input.speciesId);
    if (!species) throw new Error("Spesies kandidat tidak ditemukan di katalog publik");
    basis = "Anda memilih tumbuhan ini; pemeriksaan berjalan penuh.";
  } else if (observation) {
    const read = readPlant(observation, hint);
    species = read.species;
    candidates = read.candidates;
    identity = read.confidence;
    families = read.families;
    basis = read.basis;
  } else if (hint) {
    const found = resolveHint(hint);
    if (!found) {
      throw new Error(
        `«${hint}» belum ada di kitab. Coba nama lain, atau pilih dari daftar spesies di halaman Spesies.`,
      );
    }
    species = found;
    identity = 0.9;
    basis = `Nama «${hint}» cocok dengan satu tumbuhan di kitab — kemungkinan besar ini yang Anda maksud.`;
  } else {
    throw new Error("Kirim foto, nama tumbuhan, atau pilih spesies.");
  }

  /*
   * Kapan hasil foto boleh tampil tanpa bertanya?
   *
   * Hanya bila foto memuat SATU helai daun yang jelas (bentuknya layak
   * dipercaya) DAN skornya melewati ambang. Di luar itu pengguna memilih dari
   * golongan yang ditawarkan. Ini bukan keraguan yang perlu disembunyikan:
   * daun pisang dan daun jahe memang tidak dapat dipisahkan dari satu foto,
   * dan berpura-pura bisa adalah cara tercepat kehilangan kepercayaan.
   */
  const shapedPhoto = Boolean(observation?.shapeCertain);
  const uncertain =
    mode !== "assisted" && (identity < CONFIDENCE_TO_CONFIRM || !shapedPhoto);

  const agents = runAgents(species, drugs, {
    observation,
    identityConfidence: identity,
    candidates,
  });
  const verdict = evaluateSpecies(species, drugs);

  const alternates = candidates.slice(1, 4).map((c) => ({
    speciesId: c.floraId,
    scientificName: c.scientificName,
    commonName: c.commonName,
    confidence: c.confidence,
    score: c.score,
  }));

  const result: ScanResult = {
    scanId: randomUUID(),
    createdAt: new Date().toISOString(),
    mode,
    confidence: round3(identity),
    confidenceBasis: basis,
    alternates,
    species,
    agents,
    interactionTriage: {
      level: species.toxicity.isToxic ? "MERAH" : verdict.level,
      headline: species.toxicity.isToxic
        ? `${species.commonName} beracun — jangan dikonsumsi`
        : uncertain
          ? "Tumbuhan belum dipastikan — jangan dikonsumsi dulu"
          : RISK_COPY[verdict.level].headline,
    },
    disclaimer: SCAN_DISCLAIMER,
    privacy: {
      retention: "Foto dibaca lalu dilepas; tidak disimpan (0 detik).",
      stored: ["nama spesies kandidat", "tingkat kemiripan", "jam pemeriksaan"],
      notStored: ["foto asli", "nama pengguna", "lokasi presisi"],
    },
  };

  return { result, observation, candidates, families, needsConfirmation: uncertain };
}

/**
 * Baca satu foto menjadi jawaban bertingkat.
 *
 * Urutan kerja: ukur, sempitkan ke golongan famili, pilih jenis di dalam
 * golongan hanya bila cirinya benar-benar membedakan, lalu katakan seberapa
 * jauh kesimpulan itu boleh dipercaya.
 */
export function readPlant(
  obs: LeafObservation,
  hint?: string,
): {
  species: Species;
  candidates: Candidate[];
  families: FamilyGuess[];
  confidence: number;
  basis: string;
} {
  if (isUnreadable(obs)) {
    throw new Error(
      "Foto ini belum bisa dibaca sebagai daun. Dekatkan kamera ke satu helai daun, isi sekitar sepertiga layar, dan hindari latar yang ramai.",
    );
  }

  const rankedFamilies = rankFamilies(obs, hint);
  const topFamily = rankedFamilies[0]!;
  const families: FamilyGuess[] = rankedFamilies.slice(0, 4).map((f) => ({
    family: f.family,
    label: f.profile.label,
    tell: f.profile.tell,
    trap: f.profile.trap,
    species: f.profile.taxa
      .map((id) => getSpecies(id))
      .filter((x): x is Species => Boolean(x))
      .map((x) => ({ id: x.id, commonName: x.commonName, scientificName: x.scientificName })),
    score: f.score,
  }));

  const inFamily = rankByObservation(obs, hint).filter(
    (c) => FAMILY_OF[c.floraId] === topFamily.family,
  );
  const hinted = hint ? resolveHint(hint) : undefined;
  const hintedInside = hinted && FAMILY_OF[hinted.id] === topFamily.family ? hinted : undefined;
  const chosen = hintedInside ?? getSpecies(inFamily[0]?.floraId ?? "");
  if (!chosen) throw new Error("Kitab tidak punya gambaran untuk golongan tumbuhan ini.");

  const ordered = [...inFamily].sort(
    (a, b) =>
      (b.floraId === chosen.id ? 1 : 0) - (a.floraId === chosen.id ? 1 : 0) || b.score - a.score,
  );

  const margin = topFamily.score - (rankedFamilies[1]?.score ?? 0);
  let confidence = 0.18 + margin * 0.7 + (obs.shapeCertain ? 0.16 : 0);
  confidence = clamp01(Math.min(IDENTITY_CEILING, confidence));
  if (hintedInside) confidence = Math.max(confidence, 0.66);

  const basis = hintedInside
    ? `Nama yang Anda sebut cocok dengan golongan yang terbaca dari foto: ${topFamily.profile.label}.`
    : obs.shapeCertain
      ? `Foto terbaca sebagai ${topFamily.profile.label}. Jenisnya dipilih dari golongan ini — ${topFamily.profile.trap}`
      : `Foto terbaca sebagai ${topFamily.profile.label}, tetapi memuat lebih dari satu helai sehingga bentuknya tidak dinilai. Kecocokan golongan ${(topFamily.score * 100).toFixed(0)}%.`;

  return { species: chosen, candidates: ordered, families, confidence, basis };
}

/** Versi ringkas untuk pemanggil yang hanya butuh hasil. */
export function performScan(input: ScanInput): ScanResult {
  return performScanDetailed(input).result;
}

/** Statistik kitab yang dipakai layar beranda/pemerintah. */
export function catalogueStats() {
  const published = listPublished();
  return {
    total: published.length,
    published: published.length,
    kingdoms: new Set(published.flatMap((s) => s.kingdoms)).size,
    toxic: published.filter((s) => s.toxicity.isToxic).length,
    redInteractions: published.filter((s) => s.interactions.some((i) => i.level === "MERAH")).length,
    withSignature: published.filter((s) => SIGNATURE_BY_ID[s.id]).length,
  };
}
