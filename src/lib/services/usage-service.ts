/**
 * NUSAFLORA OS — statistik pemakaian, tanpa melacak orang.
 *
 * ── MASALAHNYA ────────────────────────────────────────────────────────────
 * "Berapa banyak pengguna aplikasi ini" adalah pertanyaan yang wajar, dan
 * jawaban jujurnya tidak boleh ditebak. Tetapi cara biasa menjawabnya —
 * Google Analytics, piksel pelacak, ID perangkat — mengumpulkan lebih banyak
 * dari yang dibutuhkan untuk menjawab pertanyaan itu.
 *
 * Aplikasi ini menjanjikan, di halaman kebijakan, bahwa tidak ada pihak ketiga
 * yang menerima data pembaca. Memasang pelacak akan membatalkan janji itu
 * pada baris pertama kode.
 *
 * ── YANG DIHITUNG, DAN YANG TIDAK ─────────────────────────────────────────
 * Dihitung: berapa kali aplikasi dibuka per hari, berapa pembaca berbeda per
 * hari, dan berapa akun terdaftar. Tiga angka itu cukup untuk menjawab
 * "berapa banyak pengguna".
 *
 * TIDAK disimpan: alamat IP, agen peramban, halaman yang dibuka, atau apa pun
 * yang dapat menunjuk ke satu orang. Sidik harian dibuat dari hash sehari
 * sekali pakai (`NF_COUNTER_PEPPER` + tanggal + IP + agen) — hasilnya berubah
 * setiap hari, sehingga tidak dapat dipakai melacak seseorang lintas hari.
 * Tanpa pepper, hash itu tidak dapat dibalik menjadi IP oleh siapa pun yang
 * membaca berkasnya.
 *
 * ── BATAS YANG DIKATAKAN TERANG ──────────────────────────────────────────
 * Angka ini dihitung di satu mesin, dari berkas JSON — bukan analitik
 * terdistribusi. Kalau aplikasi kelak berjalan di beberapa replika, angka ini
 * menghitung replika itu sendiri-sendiri. Itu batasnya, dan disebutkan di
 * halaman statistik alih-alih disembunyikan.
 */

import { createHash } from "node:crypto";
import { readStore, updateStore } from "@/lib/store/json-store";

const FILE = "usage.json";

interface HariPemakaian {
  /** `YYYY-MM-DD` waktu UTC. */
  readonly tanggal: string;
  /** Jumlah pembukaan aplikasi (satu per muat halaman aplikasi). */
  readonly kunjungan: number;
  /**
   * Pembaca berbeda hari itu. Disimpan sebagai hash yang tidak dapat
   * dikembalikan menjadi IP, dan hanya berlaku untuk hari itu.
   */
  readonly pembaca: readonly string[];
}

interface Store {
  readonly version: 1;
  readonly hari: readonly HariPemakaian[];
  /** Dinaikkan saat migrasi skema; bukan data pribadi. */
  readonly sejak: string;
}

const EMPTY: Store = { version: 1, hari: [], sejak: "" };

/** Berapa hari riwayat yang disimpan. Selebihnya dibuang saat menulis. */
const SIMPAN_HARI = 400;

function hariIni(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/**
 * Sidik harian.
 *
 * `pepper` dibaca dari lingkungan. Bila tidak diset, dipakai nilai tetap yang
 * MEMANG dapat ditebak — dalam keadaan itu hash tidak melindungi apa pun, dan
 * itu lebih baik daripada gagal menghitung sama sekali, tetapi disebutkan di
 * sini supaya tidak ada yang mengira perlindungannya lebih kuat dari aslinya.
 */
export function sidikHarian(
  ip: string,
  ua: string,
  tanggal = hariIni(),
): string {
  const pepper = process.env.NF_COUNTER_PEPPER ?? "tanpa-pepper";
  return createHash("sha256")
    .update(`${pepper}|${tanggal}|${ip}|${ua}`)
    .digest("hex")
    .slice(0, 24);
}

export interface CatatHasil {
  readonly dihitung: boolean;
}

/**
 * Catat satu pembukaan aplikasi.
 *
 * `ip` dan `ua` hanya dipakai untuk membuat sidik harian di dalam fungsi ini;
 * keduanya tidak pernah ditulis ke penyimpanan.
 */
export async function catatKunjungan(
  input: { ip: string; ua: string },
  now = new Date(),
): Promise<CatatHasil> {
  const tanggal = hariIni(now);
  const sidik = sidikHarian(input.ip, input.ua, tanggal);

  await updateStore<Store>(FILE, EMPTY, (store) => {
    const hari = store.hari.find((h) => h.tanggal === tanggal);
    const diperbarui: HariPemakaian = hari
      ? {
          tanggal,
          kunjungan: hari.kunjungan + 1,
          pembaca: hari.pembaca.includes(sidik)
            ? hari.pembaca
            : [...hari.pembaca, sidik],
        }
      : { tanggal, kunjungan: 1, pembaca: [sidik] };

    const tanpaHariIni = store.hari.filter((h) => h.tanggal !== tanggal);
    return {
      version: 1,
      sejak: store.sejak || tanggal,
      hari: [...tanpaHariIni, diperbarui]
        .sort((a, b) => (a.tanggal < b.tanggal ? -1 : 1))
        .slice(-SIMPAN_HARI),
    };
  });

  return { dihitung: true };
}

export interface RingkasanPemakaian {
  readonly hariIni: {
    readonly tanggal: string;
    readonly kunjungan: number;
    readonly pembaca: number;
  };
  readonly tujuhHari: {
    readonly kunjungan: number;
    readonly pembacaUnik: number;
  };
  readonly tigaPuluhHari: {
    readonly kunjungan: number;
    readonly pembacaUnik: number;
  };
  readonly totalSejak: string;
  readonly hariTercatat: number;
  /** Puncak harian, untuk menjawab "ramai tidaknya" tanpa tabel penuh. */
  readonly puncak: {
    readonly tanggal: string;
    readonly kunjungan: number;
  } | null;
}

/**
 * Ringkasan untuk halaman statistik.
 *
 * Pembaca unik dihitung dengan menggabungkan sidik harian dari beberapa hari.
 * Karena sidik itu sengaja berubah setiap hari, penggabungan ini MENGHITUNG
 * ORANG YANG SAMA LEBIH DARI SEKALI bila ia datang di hari berbeda. Angka itu
 * karena itu dinamai "pembaca unik" per rentang dan disebutkan batasnya di
 * halaman — bukan disebut "pengguna aktif" yang terdengar lebih pasti daripada
 * kenyataannya.
 */
export async function ringkasanPemakaian(
  now = new Date(),
): Promise<RingkasanPemakaian> {
  const store = await readStore<Store>(FILE, EMPTY);
  const iso = now.toISOString().slice(0, 10);
  const mundur = (n: number) =>
    new Date(now.getTime() - (n - 1) * 86_400_000).toISOString().slice(0, 10);

  const dalam = (hari: number) => {
    const batas = mundur(hari);
    return store.hari.filter((h) => h.tanggal >= batas && h.tanggal <= iso);
  };

  const hariIniData = store.hari.find((h) => h.tanggal === iso);
  const tujuh = dalam(7);
  const tigaPuluh = dalam(30);

  const gabung = (daftar: readonly HariPemakaian[]) =>
    new Set(daftar.flatMap((h) => h.pembaca)).size;

  const puncak = store.hari.reduce<HariPemakaian | null>(
    (terbaik, h) =>
      terbaik === null || h.kunjungan > terbaik.kunjungan ? h : terbaik,
    null,
  );

  return {
    hariIni: {
      tanggal: iso,
      kunjungan: hariIniData?.kunjungan ?? 0,
      pembaca: hariIniData?.pembaca.length ?? 0,
    },
    tujuhHari: {
      kunjungan: tujuh.reduce((n, h) => n + h.kunjungan, 0),
      pembacaUnik: gabung(tujuh),
    },
    tigaPuluhHari: {
      kunjungan: tigaPuluh.reduce((n, h) => n + h.kunjungan, 0),
      pembacaUnik: gabung(tigaPuluh),
    },
    totalSejak: store.sejak || "belum ada catatan",
    hariTercatat: store.hari.length,
    puncak: puncak
      ? { tanggal: puncak.tanggal, kunjungan: puncak.kunjungan }
      : null,
  };
}
