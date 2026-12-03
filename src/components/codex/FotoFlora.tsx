/**
 * NUSAFLORA OS — foto flora.
 *
 * ═════════════════════════════════════════════════════════════════════════
 *  FOTO ADALAH GAMBAR UTAMA. ILUSTRASI VEKTOR TIDAK DIPAKAI LAGI.
 * ═════════════════════════════════════════════════════════════════════════
 *
 * ── MENGAPA VERSI SEBELUMNYA GAGAL ───────────────────────────────────────
 * Foto dulu dimuat langsung dari `upload.wikimedia.org` dengan `<img src="…">`.
 * Bila perangkat tidak dapat menjangkau Wikimedia — pratinjau dalam sandbox,
 * jaringan kantor yang memblokir, atau perangkat luring — `onError` menukarnya
 * dengan ilustrasi vektor. Akibatnya yang terlihat di layar hampir selalu
 * vektor, dan pengguna berhak menyebutnya bukan foto.
 *
 * Itu kesalahan rancangan, bukan nasib buruk. Gambar utama sebuah aplikasi
 * tidak boleh bergantung pada host pihak ketiga yang mungkin tidak terjangkau.
 *
 * ── YANG BERUBAH ─────────────────────────────────────────────────────────
 * 25 foto kini DIBUNDEL di `public/img/foto/foto-<id>.webp`. Berkasnya berasal
 * dari Wikimedia Commons dengan lisensi yang sudah diperiksa, diproses ke
 * ukuran maksimum 1000px, dan ikut ter-deploy bersama aplikasi. Tidak ada
 * permintaan jaringan, jadi tidak ada lagi jalur "foto gagal → vektor".
 *
 * Ilustrasi vektor tetap disimpan di `public/img/flora/` untuk satu keadaan
 * saja: spesies baru yang belum punya foto. Saat itu terjadi, labelnya wajib
 * berbunyi "Ilustrasi sintetis" — dan itu bukan keadaan yang diinginkan,
 * melainkan keadaan yang harus diakui.
 */

import Image from "next/image";
import Link from "next/link";
import { fotoFlora } from "@/lib/codex/foto-flora";

export interface FotoFloraGambarProps {
  /** id korpus, mis. `sp-kelor`. */
  floraId: string;
  nama: string;
  /** Teks ciri morfologi untuk `alt` cadangan ilustrasi. */
  ciri?: string | null;
  /** `kartu` untuk 16:9 di daftar, `hero` untuk panel besar. */
  rasio?: "kartu" | "hero";
  prioritas?: boolean;
  /** Sembunyikan pita kredit di kartu sempit. */
  kreditRingkas?: boolean;
}

export function FotoFloraGambar({
  floraId,
  nama,
  ciri,
  rasio = "kartu",
  prioritas = false,
  kreditRingkas = false,
}: FotoFloraGambarProps) {
  const foto = fotoFlora(floraId);
  const ukuran =
    rasio === "hero"
      ? "(min-width: 1024px) 40rem, 100vw"
      : "(min-width: 768px) 33vw, 100vw";

  /*
   * Spesies tanpa foto: ilustrasi berlabel. Bukan jalur yang diinginkan, dan
   * karena itu labelnya dipaksa tampil — tidak ada prop untuk mematikannya.
   */
  if (!foto) {
    return (
      <>
        <Image
          src={`/img/flora/ilustrasi-${floraId}.svg`}
          alt={`Ilustrasi sintetis ${nama}${ciri ? ` — ${ciri}` : ""}. Bukan foto spesimen.`}
          fill
          priority={prioritas}
          sizes={ukuran}
          className="object-cover"
        />
        <span className="pointer-events-none absolute right-1.5 bottom-1.5 rounded-pill bg-deep/85 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-gold uppercase backdrop-blur-sm">
          Ilustrasi sintetis
        </span>
      </>
    );
  }

  /*
   * Jalur foto. `alt` menyebut pemotret dan lisensinya: pembaca layar
   * mendapat atribusi yang sama dengan pembaca visual.
   */
  return (
    <>
      <Image
        src={foto.src}
        alt={`${nama} — foto oleh ${foto.kredit}, lisensi ${foto.lisensi}.${foto.catatan ? ` Catatan: ${foto.catatan}` : ""}`}
        fill
        priority={prioritas}
        sizes={ukuran}
        className="object-cover"
      />
      {kreditRingkas ? null : (
        <Link
          href="/kredit-foto"
          className="absolute inset-x-0 bottom-0 truncate bg-deep/80 px-2 py-1 text-[9px] font-semibold text-white/85 backdrop-blur-sm transition hover:text-white"
        >
          Foto: {foto.kredit} · {foto.lisensi}
        </Link>
      )}
    </>
  );
}
