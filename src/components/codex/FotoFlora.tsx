"use client";

/**
 * NUSAFLORA OS — foto flora yang diambil langsung oleh peramban.
 *
 * ═════════════════════════════════════════════════════════════════════════
 *  MENGAPA FOTO INI TIDAK LEWAT PENJALAN GAMBAR NEXT.JS
 * ═════════════════════════════════════════════════════════════════════════
 *
 * Kalau memakai `<Image>` dengan URL Commons, Next.js akan MEMBANGUN versi
 * kecil foto itu di server. Server yang dimaksud bisa berupa mesin tanpa akses
 * ke Wikimedia — dan saat itu terjadi, gambar tidak muncul sama sekali, bukan
 * sekadar lambat.
 *
 * Dengan `<img>` biasa, yang mengunduh adalah peramban pembaca, langsung dari
 * Commons. Dua keuntungannya nyata: tidak ada server perantara yang perlu
 * menjangkau Wikimedia, dan beban pengolahan gambar tidak ditanggung server
 * aplikasi ini. Kerugiannya format modern dan ukuran responsif tidak otomatis;
 * itu ditutup dengan `sizes`, `loading`, dan `decoding`, bukan dengan
 * mengorbankan gambar yang tampil.
 *
 * ── CADANGAN SAAT GAGAL, DAN MENGAPA ITU PENTING ────────────────────────
 * Bila perangkat sedang luring, atau Commons tidak terjangkau, gambar yang
 * gagal dimuat akan tampil sebagai kotak kosong. Karena itu `onError` menukar
 * foto dengan ilustrasi sintetis yang sudah dibundel — dan labelnya berubah
 * menjadi "Ilustrasi sintetis", karena yang tampil memang bukan foto lagi.
 * Label tidak pernah dibiarkan menyebut foto padahal yang terlihat ilustrasi.
 */

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { FotoFlora } from "@/lib/codex/foto-flora";

export interface FotoFloraGambarProps {
  foto: FotoFlora;
  nama: string;
  /** Teks ciri morfologi, untuk `alt` cadangan ilustrasi. */
  ciri?: string | null;
  floraId: string;
  ukuran: string;
  prioritas: boolean;
  kreditRingkas: boolean;
}

export function FotoFloraGambar({
  foto,
  nama,
  ciri,
  floraId,
  ukuran,
  prioritas,
  kreditRingkas,
}: FotoFloraGambarProps) {
  const [gagal, setGagal] = useState(false);

  if (gagal) {
    return (
      <>
        <Image
          src={`/img/flora/ilustrasi-${floraId}.svg`}
          alt={`Ilustrasi sintetis ${nama}${ciri ? ` — ${ciri}` : ""}. Foto tidak dapat dimuat.`}
          fill
          sizes={ukuran}
          className="object-cover"
        />
        <span className="pointer-events-none absolute right-1.5 bottom-1.5 rounded-pill bg-deep/85 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-gold uppercase backdrop-blur-sm">
          Ilustrasi sintetis
        </span>
      </>
    );
  }

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- lihat catatan di kepala berkas */}
      <img
        src={foto.url}
        alt={`${nama} — foto oleh ${foto.kredit}, lisensi ${foto.lisensi}.${foto.catatan ? ` Catatan: ${foto.catatan}` : ""}`}
        width={foto.lebar}
        height={foto.tinggi}
        sizes={ukuran}
        loading={prioritas ? "eager" : "lazy"}
        decoding="async"
        onError={() => setGagal(true)}
        className="absolute inset-0 h-full w-full object-cover"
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
