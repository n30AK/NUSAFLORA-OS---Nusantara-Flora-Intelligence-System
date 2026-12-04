/**
 * NUSAFLORA OS — AI pengenal tanaman (Pl@ntNet) di sisi server.
 *
 * ── MENGAPA ADA BERKAS INI ───────────────────────────────────────────────
 * Pemindai lama hanya mengukur piksel: bentuk, tepi, pertulangan, rona. Itu
 * menghasilkan GOLONGAN famili, bukan jenis. Pengguna lalu memilih sendiri
 * spesiesnya. Untuk "foto → nama jenis", diperlukan model terlatih.
 *
 * Pl@ntNet dipilih, bukan model buatan sendiri, karena:
 *   · 87.000+ spesies, jauh melampaui 25 spesies korpus;
 *   · gratis 500 identifikasi/hari (cukup untuk presentasi & pengujian);
 *   · foto TIDAK disimpan — hanya di memori selama identifikasi;
 *   · lisensi mengizinkan pemakaian komersial dalam kuota gratis.
 *
 * ── MENGAPA DI SERVER, BUKAN DI PERAMBAN ─────────────────────────────────
 * Kunci API tidak boleh sampai ke perangkat: siapa pun dapat membukanya dari
 * jaringan atau berkas JavaScript, lalu memakai kuota Anda. Karena itu
 * peramban hanya mengirim gambar ke `/api/scan/ai` milik kita sendiri, dan
 * HANYA server yang berbicara dengan Pl@ntNet.
 *
 * ── HUBUNGANNYA DENGAN KORPUS ────────────────────────────────────────────
 * Pl@ntNet mengenal 87.000 spesies; korpus kita 25. Jawaban yang tidak ada di
 * korpus TETAP dikembalikan apa adanya (nama ilmiah + skor), tanpa dikarang
 * khasiatnya. Yang ada di korpus dipetakan ke id spesies, sehingga layar
 * dapat menampilkan dosis, racun, interaksi, dan sitasi yang sudah ada.
 */

import { SPECIES_CATALOGUE } from "@/lib/domain/species";

/** Satu kandidat dari Pl@ntNet. */
export interface AiCandidate {
  /** Nama ilmiah menurut Pl@ntNet (mengikuti POWO). */
  readonly scientificName: string;
  /** Nama umum yang dikenali Pl@ntNet, bila ada. */
  readonly commonName: string | null;
  /** Famili botanis, bila Pl@ntNet menyertakannya. */
  readonly family: string | null;
  /** 0..1 — keyakinan Pl@ntNet. */
  readonly score: number;
  /** Id spesies NUSAFLORA bila tanaman ini ada di korpus. */
  readonly speciesId: string | null;
}

/** Hasil lengkap satu permintaan identifikasi. */
export interface AiIdentification {
  readonly candidates: readonly AiCandidate[];
  /** Jumlah identifikasi yang tersisa pada hari itu, bila Pl@ntNet menyebutnya. */
  readonly remaining: number | null;
  /** Model/proyek yang dipakai Pl@ntNet (mis. "all", "k-world-flora"). */
  readonly model: string | null;
}

/** Kegagalan yang dapat ditampilkan apa adanya kepada pengguna. */
export class AiError extends Error {
  constructor(
    readonly code:
      | "TANPA_KUNCI"
      | "KUOTA_HABIS"
      | "GAMBAR_DITOLAK"
      | "LAYANAN_DIAM"
      | "JAWABAN_ANEH",
    message: string,
  ) {
    super(message);
    this.name = "AiError";
  }
}

/**
 * Alamat Pl@ntNet. Dapat ditimpa lewat `PLANTNET_ENDPOINT` — dipakai uji
 * integrasi untuk menunjuk server tiruan, sehingga jalur sukses dapat
 * dibuktikan tanpa menghabiskan kuota asli dan tanpa kunci sungguhan.
 * Nilai ini dibaca di server saja.
 */
const ENDPOINT =
  process.env.PLANTNET_ENDPOINT || "https://my-api.plantnet.org/v2/identify/all";

/**
 * Samakan nama ilmiah untuk pencocokan.
 *
 * Pl@ntNet mengembalikan nama berotoritas ("Andrographis paniculata (Burm.f.)
 * Nees") dan kadang dengan subspesies. Korpus menyimpan nama dua kata.
 * Yang dibandingkan: dua kata pertama, huruf kecil, tanpa tanda baca.
 */
export function normalizeScientific(name: string): string {
  return name
    .replace(/\([^)]*\)/g, " ") // buang otoritas dalam kurung
    .replace(/[^A-Za-z\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .join(" ")
    .toLowerCase();
}

/** Peta nama ilmiah ternormalisasi → id spesies korpus. Dibangun sekali. */
const BY_SCIENTIFIC: ReadonlyMap<string, string> = new Map(
  SPECIES_CATALOGUE.map((s) => [normalizeScientific(s.scientificName), s.id] as const),
);

/** Cari id korpus untuk sebuah nama ilmiah Pl@ntNet. */
export function matchCorpus(scientificName: string): string | null {
  const key = normalizeScientific(scientificName);
  if (!key) return null;
  const langsung = BY_SCIENTIFIC.get(key);
  if (langsung) return langsung;

  /*
   * Pl@ntNet kadang menyertakan subspesies/varietas di nama pertama, dan
   * kadang menuliskannya dengan sinonim. Pencocokan genus + epitet sudah
   * ditangani `normalizeScientific` (dua kata pertama); sisanya adalah
   * sinonim, yang sengaja TIDAK ditebak — salah memetakan kunyit ke
   * temulawak jauh lebih berbahaya daripada tidak memetakan sama sekali.
   */
  return null;
}

/** Bentuk mentah jawaban Pl@ntNet yang kita pakai. */
interface PlantNetResponse {
  readonly results?: readonly {
    readonly score?: number;
    readonly species?: {
      readonly scientificNameWithoutAuthor?: string;
      readonly scientificName?: string;
      readonly commonNames?: readonly string[];
      readonly family?: { readonly scientificNameWithoutAuthor?: string };
    };
  }[];
  readonly remainingIdentificationRequests?: number;
  readonly model?: { readonly name?: string };
  readonly bestMatch?: string;
}

/**
 * Ubah jawaban Pl@ntNet menjadi kandidat yang aman ditampilkan.
 *
 * Fungsi ini murni supaya dapat diuji tanpa jaringan. Ia TIDAK menebak:
 * kandidat tanpa nama ilmiah dibuang, skor dirapatkan ke 0..1, dan
 * pemetaan ke korpus hanya lewat nama yang benar-benar cocok.
 */
export function parseIdentification(raw: unknown): AiIdentification {
  const data = raw as PlantNetResponse | null;
  if (!data || typeof data !== "object") {
    throw new AiError("JAWABAN_ANEH", "Jawaban layanan tidak dikenali.");
  }

  const hasil = Array.isArray(data.results) ? data.results : [];
  const candidates: AiCandidate[] = [];

  for (const r of hasil) {
    const ilmiah =
      r?.species?.scientificNameWithoutAuthor ??
      r?.species?.scientificName ??
      "";
    if (!ilmiah.trim()) continue;

    const skor = typeof r?.score === "number" ? r.score : 0;
    const nama = matchCorpus(ilmiah);

    candidates.push({
      scientificName: ilmiah.trim(),
      commonName: r?.species?.commonNames?.[0]?.trim() || null,
      family: r?.species?.family?.scientificNameWithoutAuthor?.trim() || null,
      score: skor > 1 ? 1 : skor < 0 ? 0 : skor,
      speciesId: nama,
    });
  }

  // Urut menurun; Pl@ntNet sudah mengurutkan, tetapi jangan bergantung.
  candidates.sort((a, b) => b.score - a.score);

  return {
    candidates,
    remaining:
      typeof data.remainingIdentificationRequests === "number"
        ? data.remainingIdentificationRequests
        : null,
    model: data.model?.name?.trim() || null,
  };
}

/** Batas ukuran gambar yang diterima. Pl@ntNet sendiri membatasi 20 MB. */
export const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

/** Jenis gambar yang boleh dikirim. */
export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export function isAllowedImageType(t: string): boolean {
  return (ALLOWED_IMAGE_TYPES as readonly string[]).includes(t);
}

/**
 * Panggil Pl@ntNet.
 *
 * `apiKey` wajib. `images` berisi 1..5 gambar tanaman yang sama.
 * `organ` membantu akurasi (daun vs bunga); "auto" diserahkan ke Pl@ntNet.
 */
export async function identifyWithPlantNet(opts: {
  readonly apiKey: string;
  readonly images: readonly { data: Blob; filename: string }[];
  readonly organ?: "leaf" | "flower" | "fruit" | "bark" | "auto";
  readonly project?: string;
  readonly signal?: AbortSignal;
}): Promise<AiIdentification> {
  if (!opts.apiKey) {
    throw new AiError(
      "TANPA_KUNCI",
      "Kunci PlantNet belum diatur di server. Pemilik aplikasi perlu menambahkannya sebagai rahasia.",
    );
  }
  if (opts.images.length === 0) {
    throw new AiError("GAMBAR_DITOLAK", "Tidak ada gambar yang dikirim.");
  }

  const url = new URL(ENDPOINT);
  url.searchParams.set("api-key", opts.apiKey);
  url.searchParams.set("include-related-images", "false");
  url.searchParams.set("nb-results", "6");
  if (opts.project) url.searchParams.set("project", opts.project);

  const form = new FormData();
  for (const img of opts.images) {
    form.append("images", img.data, img.filename);
  }
  form.append("organs", opts.organ ?? "auto");

  let res: Response;
  try {
    res = await fetch(url.toString(), {
      method: "POST",
      body: form,
      signal: opts.signal,
    });
  } catch {
    throw new AiError(
      "LAYANAN_DIAM",
      "Tidak dapat menghubungi layanan pengenal. Periksa sambungan lalu coba lagi.",
    );
  }

  if (res.status === 401 || res.status === 403) {
    throw new AiError(
      "TANPA_KUNCI",
      "Kunci PlantNet ditolak. Pemilik aplikasi perlu memeriksa rahasianya.",
    );
  }
  if (res.status === 429) {
    throw new AiError(
      "KUOTA_HABIS",
      "Kuota pengenalan hari ini sudah habis (500/hari pada paket gratis). Coba lagi besok, atau pakai pemindai ciri daun yang berjalan luring.",
    );
  }
  if (res.status === 400 || res.status === 404) {
    /*
     * 404 = Pl@ntNet tidak mengenali tanamannya. Itu BUKAN kerusakan, dan
     * pesannya harus jujur: foto kurang jelas, atau spesiesnya memang tidak
     * ada di basis data. Jangan menyuruh "coba lagi" tanpa memberitahu apa
     * yang bisa diperbaiki.
     */
    throw new AiError(
      "GAMBAR_DITOLAK",
      "Tanaman belum dikenali dari foto ini. Coba foto lebih dekat pada satu organ (daun atau bunga), dengan latar polos dan cahaya cukup.",
    );
  }
  if (!res.ok) {
    throw new AiError(
      "LAYANAN_DIAM",
      `Layanan pengenal menjawab dengan kode ${res.status}. Coba lagi sebentar.`,
    );
  }

  const json = await res.json().catch(() => null);
  return parseIdentification(json);
}
