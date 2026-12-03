/**
 * NUSAFLORA OS — pita foto flora untuk halaman modul.
 *
 * ═════════════════════════════════════════════════════════════════════════
 *  SATU FOTO PER SPESIES, DITAMPILKAN DI SETIAP HALAMAN YANG MENYEBUTNYA.
 * ═════════════════════════════════════════════════════════════════════════
 *
 * ── MENGAPA KOMPONEN INI ADA ─────────────────────────────────────────────
 * Foto sebelumnya hanya muncul di `/kitab` dan halaman spesies. Halaman
 * resep, naskah, lahan, dan budidaya menyebut nama tanaman tanpa satu pun
 * gambar — padahal itulah halaman yang paling butuh: orang yang membaca resep
 * "Sayur Kelor" ingin tahu kelor itu seperti apa, bukan hanya namanya.
 *
 * ── MENGAPA BERBENTUK PITA, BUKAN FOTO BESAR ─────────────────────────────
 * Resep punya 2–4 bahan tanaman. Menaruh satu foto besar di atas akan
 * mengistimewakan satu bahan tanpa alasan. Pita mendatar memberi setiap bahan
 * ruang yang sama, dan setiap kartu kecil menautkan ke halaman spesiesnya.
 *
 * ── ATRIBUSI ─────────────────────────────────────────────────────────────
 * Nama pemotret ada di `alt` dan di `title`; lisensi dan tautan berkas ada di
 * `/kredit-foto`, yang ditautkan dari setiap kartu. Menyembunyikan atribusi
 * bukan pilihan — lisensi CC BY dan CC BY-SA mensyaratkannya.
 */

import Image from "next/image";
import Link from "next/link";
import { fotoFlora } from "@/lib/codex/foto-flora";
import { FLORA_BY_ID } from "@/lib/codex/flora";

export interface PitaFotoFloraProps {
  /** Id korpus yang akan ditampilkan, berurutan. Duplikat dibuang. */
  floraIds: readonly (string | null | undefined)[];
  /** Judul kecil di atas pita. Boleh kosong. */
  judul?: string;
}

export function PitaFotoFlora({
  floraIds,
  judul = "Tanaman yang disebut di halaman ini",
}: PitaFotoFloraProps) {
  // Buang id kosong dan duplikat, pertahankan urutan asli.
  const unik = [
    ...new Set(floraIds.filter((x): x is string => Boolean(x))),
  ].filter((id) => FLORA_BY_ID[id]);
  if (unik.length === 0) return null;

  return (
    <section
      aria-label={judul}
      className="rounded-card border border-line bg-surface p-3"
    >
      <h2 className="px-1 text-[11px] font-extrabold tracking-[0.14em] text-muted uppercase">
        {judul}
      </h2>
      <ul className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
        {unik.map((id) => {
          const flora = FLORA_BY_ID[id];
          if (!flora) return null;
          const foto = fotoFlora(id);
          return (
            <li key={id}>
              <Link
                href={`/kitab/${id}`}
                className="group block overflow-hidden rounded-xl border border-line bg-cream transition hover:border-leaf/60"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-cream">
                  {foto ? (
                    <Image
                      src={foto.src}
                      alt={`${flora.commonName} — foto oleh ${foto.kredit}, lisensi ${foto.lisensi}, dari Wikimedia Commons`}
                      fill
                      sizes="(min-width: 768px) 20vw, 45vw"
                      className="object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <>
                      <Image
                        src={`/img/flora/ilustrasi-${id}.svg`}
                        alt={`Ilustrasi sintetis ${flora.commonName}. Bukan foto spesimen.`}
                        fill
                        sizes="(min-width: 768px) 20vw, 45vw"
                        className="object-cover"
                      />
                      <span className="pointer-events-none absolute right-1 bottom-1 rounded-pill bg-deep/85 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-gold uppercase">
                        Ilustrasi sintetis
                      </span>
                    </>
                  )}
                </div>
                <div className="px-2 py-1.5">
                  <span className="block truncate text-[13px] font-bold text-ink group-hover:text-leaf">
                    {flora.commonName}
                  </span>
                  <span className="block truncate text-[11px] text-muted italic">
                    {flora.scientificName}
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 px-1 text-[11px] leading-snug text-muted">
        Foto dari Wikimedia Commons. Pemotret dan lisensinya tercatat di{" "}
        <Link
          href="/kredit-foto"
          className="font-semibold underline underline-offset-2 hover:text-ink"
        >
          halaman kredit foto
        </Link>
        .
      </p>
    </section>
  );
}
