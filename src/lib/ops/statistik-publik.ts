/**
 * NUSAFLORA OS — penyambung statistik publik ke telemetri hibrida.
 *
 * ── MENGAPA BERKAS TERPISAH, BUKAN MENYUNTING usage-service ───────────────
 * `usage-service.ts` punya uji yang mengunci janji privasi di halaman
 * kebijakan: yang tersimpan hanya angka, bukan orang. Uji itu membaca
 * berkas JSON yang benar-benar ditulis. Mengubah berkas itu berarti
 * mengubah janji yang sedang diuji.
 *
 * Karena itu lapisan di sini hanya MENAMBAH: ia memakai telemetri hibrida
 * (Supabase bila tersedia, berkas bila tidak), lalu menerjemahkan hasilnya
 * ke bentuk yang sudah dipakai halaman `/statistik`. Halaman itu tidak
 * berubah, dan bentuk `RingkasanPemakaian` lama tetap sama.
 *
 * ── SATU HAL YANG HARUS DIKATAKAN TERANG ──────────────────────────────────
 * Bila angkanya datang dari Supabase, artinya angka itu mencakup SEMUA
 * mesin tempat aplikasi berjalan — bukan hanya satu proses Node. Bila
 * datang dari berkas, ia hanya mencakup mesin ini. Perbedaan itu tidak
 * boleh tidak terlihat, jadi `sumber` ikut dikembalikan dan halaman wajib
 * menyebutnya.
 */

import {
  ringkasanPemakaian as ringkasanLama,
  type RingkasanPemakaian as RingkasanLama,
} from "@/lib/services/usage-service";
import {
  ringkasanPemakaian as ringkasanHibrida,
  type SumberTelemetri,
} from "@/lib/ops/telemetry";

export interface RingkasanStatistik extends RingkasanLama {
  /** Dari mana angka ini berasal. Harus disebut di halaman. */
  readonly sumber: SumberTelemetri;
  /** Deret 30 hari untuk grafik; kosong bila sumbernya berkas (bentuk lama tidak punya). */
  readonly deret: readonly {
    readonly tanggal: string;
    readonly kunjungan: number;
    readonly pengunjung: number;
    readonly ai: number;
    readonly aiGagal: number;
  }[];
}

/**
 * Ringkasan untuk halaman publik.
 *
 * Urutannya disengaja: coba sumber yang mencakup seluruh mesin lebih dulu.
 * Bila gagal, jatuh ke bentuk lama tanpa melempar — halaman statistik tidak
 * boleh menampilkan galat kepada pembaca hanya karena basis data tidak
 * terjangkau.
 */
export async function ringkasanStatistik(
  now = new Date(),
): Promise<RingkasanStatistik> {
  try {
    const h = await ringkasanHibrida(30);
    const lama = await ringkasanLama(now);

    // Angka kunjungan diambil dari sumber hibrida; sisanya (tanggal mulai,
    // hari tercatat, puncak) tetap dari catatan lokal karena hanya di sana
    // informasi itu ada.
    const totalSejak = lama.totalSejak;

    return {
      ...lama,
      hariIni: {
        tanggal: h.hariIni.tanggal,
        kunjungan: h.hariIni.kunjungan,
        pembaca: h.hariIni.pengunjung,
      },
      tujuhHari: {
        kunjungan: h.tujuhHari.kunjungan,
        pembacaUnik: h.tujuhHari.pengunjung,
      },
      tigaPuluhHari: {
        kunjungan: h.tigaPuluhHari.kunjungan,
        pembacaUnik: h.tigaPuluhHari.pengunjung,
      },
      totalSejak,
      sumber: h.sumber,
      deret: h.deret.map((d) => ({
        tanggal: d.tanggal,
        kunjungan: d.kunjungan,
        pengunjung: d.pengunjung,
        ai: d.ai,
        aiGagal: d.aiGagal,
      })),
    };
  } catch {
    // Sumber hibrida gagal sepenuhnya: pakai catatan lokal apa adanya.
    const lama = await ringkasanLama(now);
    return { ...lama, sumber: "berkas", deret: [] };
  }
}
