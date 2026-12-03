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
 * Karena itu komponen ini SELALU menempelkan lencana "Ilustrasi sintetis" dan
 * tidak menyediakan prop untuk mematikannya. Kalau suatu hari ada yang butuh
 * gambar tanpa label, jalannya bukan menambah prop — jalannya adalah memakai
 * foto berlisensi dengan atribusi, dan itu berkas yang berbeda.
 *
 * ── MENGAPA SVG "FOTOGRAFIS", BUKAN FOTO SUNGGUHAN ───────────────────────
 * Foto asli 25 spesies tidak dapat dibundel: `upload.wikimedia.org` tidak
 * terjangkau dari lingkungan pengembangan, dan mesin pencari gambar hanya
 * mengembalikan foto stok berbayar yang dilarang kebijakan aset. Yang bisa
 * dipertanggungjawabkan adalah gambar dari data — dan gambar dari data harus
 * mengaku sebagai gambar dari data.
 */

import Image from "next/image";

export interface IlustrasiFloraProps {
  /** id korpus, mis. `sp-kelor`. */
  floraId: string;
  nama: string;
  /** Teks ciri morfologi untuk `alt` — dibaca pembaca layar. */
  ciri?: string | null;
  /** Tinggi wadah. `fill` mengisi induk yang sudah `relative`. */
  rasio?: "kartu" | "hero";
  prioritas?: boolean;
}

export function IlustrasiFlora({
  floraId,
  nama,
  ciri,
  rasio = "kartu",
  prioritas = false,
}: IlustrasiFloraProps) {
  return (
    <>
      <Image
        src={`/img/flora/ilustrasi-${floraId}.svg`}
        alt={`Ilustrasi sintetis ${nama}${ciri ? ` — ${ciri}` : ""}. Bukan foto spesimen.`}
        fill
        priority={prioritas}
        sizes={
          rasio === "hero"
            ? "(min-width: 1024px) 40rem, 100vw"
            : "(min-width: 768px) 33vw, 100vw"
        }
        className="object-cover"
      />
      {/* Lencana ini tidak dapat dimatikan dari luar. Lihat catatan di atas. */}
      <span className="pointer-events-none absolute right-1.5 bottom-1.5 rounded-pill bg-deep/85 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-gold uppercase backdrop-blur-sm">
        Ilustrasi sintetis
      </span>
    </>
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
