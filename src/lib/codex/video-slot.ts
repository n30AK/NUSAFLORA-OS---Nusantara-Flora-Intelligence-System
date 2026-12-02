/**
 * NUSAFLORA OS — Slot video komunitas (maksimal 6).
 *
 * ── IDE YANG DIPAKAI ───────────────────────────────────────────────────────
 * Partisipan TIDAK mengunggah berkas. Mereka menempelkan tautan ke video yang
 * sudah mereka unggah sendiri di YouTube/TikTok, lalu kurator menonton dan
 * menyetujuinya.
 *
 * Ini menyelesaikan dua hal sekaligus:
 *   - biaya: tidak ada berkas yang kita host, jadi tagihan tetap Rp 0;
 *   - kepemilikan: video tetap di kanal pembuatnya, jadi kredit dan hak
 *     ciptanya tidak berpindah tangan.
 *
 * Batas 6 disengaja. Galeri yang tak terbatas berubah menjadi tempat sampah;
 * enam slot memaksa pilihan, dan pilihan memaksa mutu.
 */

export const MAX_VIDEO = 6;

export interface VideoSlot {
  readonly urutan: number;
  readonly judul: string;
  readonly tautan: string;
  readonly platform: "youtube" | "tiktok";
  readonly kontributor: string;
  readonly daerah: string;
  /** Apa yang diperlihatkan video ini, dalam satu kalimat. */
  readonly isi: string;
  /** Siapa yang sudah menonton utuh sebelum disetujui. */
  readonly ditontonOleh: string;
}

/**
 * Slot yang sudah disetujui. SENGAJA KOSONG.
 *
 * Tidak ada video yang ditempelkan di sini tanpa ditonton manusia. Selama
 * kosong, halaman menampilkan slot kosong bertuliskan "belum ada" — bukan
 * kotak abu-abu misterius yang membuat orang mengira videonya gagal dimuat.
 */
export const VIDEO_SLOTS: readonly VideoSlot[] = [];

export interface VideoCandidate {
  readonly judul: string;
  readonly tautan: string;
  readonly kontributor: string;
  readonly isi: string;
}

export type VideoVerdict =
  | { readonly ok: true; readonly platform: "youtube" | "tiktok" }
  | { readonly ok: false; readonly reason: string };

/**
 * Memeriksa tautan tanpa jaringan. Yang bisa diperiksa tanpa menonton:
 * platformnya, bentuk tautannya, dan apakah videonya memakai jalur "embed"
 * yang memang dimaksudkan untuk dipasang di situs lain.
 */
export function periksaTautanVideo(v: VideoCandidate): VideoVerdict {
  const raw = v.tautan.trim();
  if (raw.length === 0) return { ok: false, reason: "Tautan masih kosong." };

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, reason: "Tautan tidak berbentuk alamat web yang sah." };
  }

  if (url.protocol !== "https:") {
    return { ok: false, reason: "Hanya tautan https yang diterima." };
  }

  const host = url.hostname.replace(/^www\./, "").replace(/^m\./, "");

  if (host === "youtu.be" || host === "youtube.com") {
    /* Jalur /results atau /@kanal bukan video tunggal. */
    if (
      url.pathname === "/" ||
      url.pathname.startsWith("/results") ||
      url.pathname.startsWith("/@") ||
      url.pathname.startsWith("/channel")
    ) {
      return {
        ok: false,
        reason: "Ini alamat kanal atau hasil pencarian, bukan satu video. Slot hanya menerima satu video tertentu.",
      };
    }
    if (url.pathname.startsWith("/watch") && !url.searchParams.get("v")) {
      return { ok: false, reason: "Tautan /watch tidak memuat parameter ?v= (id video)." };
    }
    return { ok: true, platform: "youtube" };
  }

  if (host === "tiktok.com") {
    const isVideo = /^\/@[^/]+\/video\/\d+/.test(url.pathname);
    if (!isVideo) {
      return {
        ok: false,
        reason: "Tautan TikTok harus menunjuk ke satu video (/@nama/video/…), bukan ke profil.",
      };
    }
    return { ok: true, platform: "tiktok" };
  }

  return {
    ok: false,
    reason: "Hanya YouTube dan TikTok. Slot video hanya untuk dua platform itu — bukan karena lebih baik, tetapi karena keduanya bisa ditonton tanpa akun berbayar.",
  };
}

/** Alasan penolakan lain yang tidak bisa diperiksa dari tautan saja. */
export function periksaKelengkapan(v: VideoCandidate): string | null {
  if (v.judul.trim().length < 8) return "Judul terlalu pendek untuk menjelaskan isinya.";
  if (v.kontributor.trim().length < 2) return "Nama kontributor wajib diisi — video tetap milik pembuatnya.";
  if (v.isi.trim().length < 20) {
    return "Tulis satu kalimat tentang apa yang diperlihatkan video ini. Tanpa itu, kurator tidak tahu apa yang harus dicari saat menonton.";
  }
  return null;
}

/**
 * Ringkasan status galeri untuk halaman — dihitung dari data, bukan ditulis.
 */
export function videoStatus() {
  return {
    max: MAX_VIDEO,
    terisi: VIDEO_SLOTS.length,
    kosong: MAX_VIDEO - VIDEO_SLOTS.length,
    penuh: VIDEO_SLOTS.length >= MAX_VIDEO,
  };
}

export const VIDEO_ATURAN = [
  {
    t: "Video tetap di kanal Anda",
    d: "Kami tidak menyalin atau menyimpan berkasnya. Kredit dan penayangan tetap milik pembuatnya.",
  },
  {
    t: "Enam slot, bukan tak terbatas",
    d: "Batas membuat setiap slot berarti. Slot yang kosong ditampilkan sebagai kosong, bukan dikarang.",
  },
  {
    t: "Ditonton manusia sebelum tayang",
    d: "Tautan tidak otomatis tayang. Satu orang harus menontonnya utuh dan dicatat namanya.",
  },
  {
    t: "Video tidak menaikkan status bukti",
    d: "Sama seperti foto: tingkatnya ilustratif. Video tidak membuat sebuah klaim khasiat menjadi terbukti.",
  },
] as const;
