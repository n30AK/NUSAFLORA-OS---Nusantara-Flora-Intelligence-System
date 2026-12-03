/**
 * NUSAFLORA OS — gambar flora di kartu dan hero spesies.
 *
 * ═════════════════════════════════════════════════════════════════════════
 *  GAMBAR INI ILUSTRASI SINTETIS, BUKAN FOTO.
 * ═════════════════════════════════════════════════════════════════════════
 *
 * ── MENGAPA LABELNYA DIPAKSA, BUKAN OPSIONAL ─────────────────────────────
 * `src/lib/codex/media.ts` menetapkan aturan yang berlaku di seluruh aplikasi:
 * kreasi model boleh dipajang sebagai ILUSTRASI, wajib berlabel, dan DILARANG
 * dipakai pada halaman identifikasi. Gambar di sini dibuat dari deskripsi
 * morfologi korpus ("lanset, tepi rata, pertulangan menyirip"), bukan dari
 * foto spesimen — artinya warnanya benar menurut data, tetapi bentuk dan
 * proporsinya adalah rekonstruksi.
 *
 * Karena itu, jalur ILUSTRASI selalu menempelkan lencana "Ilustrasi sintetis"
 * dan tidak menyediakan prop untuk mematikannya. Kalau suatu hari ada yang
 * butuh gambar tanpa label, jalannya bukan menambah prop — jalannya adalah
 * memakai foto berlisensi dengan atribusi.
 *
 * ── FOTO DIDAHULUKAN SEJAK BERKAS `foto-flora.ts` ADA ────────────────────
 * Bila spesies punya foto Commons yang lisensinya sudah diperiksa, foto itulah
 * yang tampil: foto adalah rekaman, ilustrasi adalah rekonstruksi, dan yang
 * rekaman lebih berhak tampil lebih dulu. Ilustrasi tetap disimpan sebagai
 * cadangan yang jujur — dipakai saat foto belum ada, dan tetap berlabel.
 *
 * Dua jalur itu tidak pernah tertukar label: foto diberi kredit pemotret dan
 * lisensinya, ilustrasi diberi lencana "Ilustrasi sintetis". Menyebut foto
 * sebagai ilustrasi menyembunyikan pemotretnya; menyebut ilustrasi sebagai foto
 * menyesatkan pembaca. Keduanya sama-sama pelanggaran.
 *
 * ── KEDUDUKAN ILUSTRASI SEKARANG: CADANGAN, BUKAN GAMBAR UTAMA ───────────
 * Sejak `src/lib/codex/foto-flora.ts` ada, ke-25 spesies punya foto Commons
 * yang lisensinya sudah diperiksa. Foto itu yang tampil lebih dulu. Ilustrasi
 * tetap disimpan untuk tiga keadaan: spesies yang belum punya foto, perangkat
 * yang luring sehingga foto gagal diunduh, dan halaman yang memang tidak boleh
 * menampilkan foto pihak ketiga.
 *
 * Yang tidak berubah: kalau yang tampil ilustrasi, labelnya tetap "Ilustrasi
 * sintetis". Kemudahan menambah foto tidak boleh menjadi alasan menghapus label
 * yang sudah ada.
 */

import { FotoFloraGambar } from "@/components/codex/FotoFlora";

export interface IlustrasiFloraProps {
  /** id korpus, mis. `sp-kelor`. */
  floraId: string;
  nama: string;
  /** Teks ciri morfologi untuk `alt` — dibaca pembaca layar. */
  ciri?: string | null;
  /** Tinggi wadah. `fill` mengisi induk yang sudah `relative`. */
  rasio?: "kartu" | "hero";
  prioritas?: boolean;
  /**
   * Sembunyikan kredit kecil di pojok gambar. Dipakai di kartu daftar yang
   * sempit, tempat kredit lengkap sudah tersedia di halaman spesies dan
   * `/kredit-foto`. Lencana "Ilustrasi sintetis" TIDAK ikut tersembunyi.
   */
  kreditRingkas?: boolean;
}

export function IlustrasiFlora({
  floraId,
  nama,
  ciri,
  rasio = "kartu",
  prioritas = false,
  kreditRingkas = false,
}: IlustrasiFloraProps) {
  /*
   * Seluruh logika gambar ada di `FotoFloraGambar`. Komponen ini dipertahankan
   * sebagai nama yang sudah dipakai halaman lain — mengganti namanya di enam
   * tempat hanya akan menghasilkan diff yang ramai tanpa perubahan perilaku.
   */
  return (
    <FotoFloraGambar
      floraId={floraId}
      nama={nama}
      ciri={ciri}
      rasio={rasio}
      prioritas={prioritas}
      kreditRingkas={kreditRingkas}
    />
  );
}

/**
 * Apakah sebuah halaman boleh menampilkan ilustrasi sintetis.
 *
 * Dipakai sebagai penanda di halaman dosis dan keselamatan. Saat ini tidak ada
 * halaman yang memanggilnya dengan `false`; fungsi ini ada supaya aturannya
 * punya tempat tinggal di kode, bukan hanya di komentar — dan supaya uji bisa
 * memeriksanya.
 */
export function bolehTampilIlustrasi(
  konteks: "kartu" | "hero" | "dosis" | "keselamatan",
): boolean {
  return konteks === "kartu" || konteks === "hero";
}
