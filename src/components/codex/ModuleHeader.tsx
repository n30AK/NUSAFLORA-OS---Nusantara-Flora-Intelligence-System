/**
 * NUSAFLORA OS — kepala halaman modul.
 *
 * ── MENGAPA KOMPONEN INI ADA ──────────────────────────────────────────────
 * Setiap halaman modul dulu menulis kepala sendiri: panel `bg-deep`, paragraf
 * pembuka, lalu empat kotak angka. Isinya mirip, tetapi tidak pernah sama —
 * ada yang memakai gradien, ada yang tidak; ada yang empat angka, ada yang
 * tiga; ukuran judulnya berbeda-beda. Hasilnya aplikasi terasa dirakit dari
 * potongan, bukan dirancang.
 *
 * Komponen ini menyatukan pola itu:
 *
 *   · label kecil (eyebrow) — konteks modul
 *   · judul + satu paragraf yang menyebut batas modul, bukan memuji modul
 *   · pita angka yang bisa diklik bila angkanya menuju halaman lain
 *   · aksi opsional di kanan
 *
 * Latar: dua lapis cahaya tenun (`nf-header-deep`) yang sama dengan beranda,
 * supaya kepala halaman berhubungan dengan hero tanpa perlu gambar besar di
 * setiap halaman.
 */

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

export interface HeaderStat {
  readonly value: string | number;
  readonly label: string;
  /** Keterangan satu baris di bawah label; dipakai bila angkanya butuh konteks. */
  readonly hint?: string;
  /** Bila diisi, angka menjadi tautan ke halaman yang menjelaskannya. */
  readonly href?: string;
}

/**
 * Berkas hero yang tersedia. Daftar ini sengaja ditulis tangan: satu berkas
 * yang hilang akan menjadi galat TypeScript di halaman pemakainya, bukan latar
 * kosong yang tidak disadari siapa pun.
 */
const HERO = {
  kitab: "/img/hero/kitab.svg",
  naskah: "/img/hero/naskah.svg",
  resep: "/img/hero/resep.svg",
  lahan: "/img/hero/lahan.svg",
  konservasi: "/img/hero/konservasi.svg",
  interaksi: "/img/hero/interaksi.svg",
  riset: "/img/hero/riset.svg",
  data: "/img/hero/data.svg",
  default: "/img/hero/default.svg",
} as const;

export function ModuleHeader({
  eyebrow,
  title,
  children,
  stats,
  action,
  breadcrumb,
  tone = "deep",
  hero,
}: {
  eyebrow: string;
  title: string;
  /** Paragraf pembuka. Sebutkan batas modul, bukan menjualnya. */
  children?: ReactNode;
  stats?: readonly HeaderStat[];
  action?: ReactNode;
  breadcrumb?: ReactNode;
  /**
   * Nada kepala halaman. `danger` dipakai modul yang isinya peringatan
   * (indeks risiko kepunahan) — warna bukan hiasan, melainkan pembeda makna.
   */
  tone?: "deep" | "danger";
  /**
   * Ilustrasi latar, dipilih dari `public/img/hero/`.
   *
   * ── MENGAPA PROP, BUKAN GAMBAR OTOMATIS ────────────────────────────────
   * Awalnya sempat terpikir memetakan nama rute ke nama berkas secara
   * otomatis. Itu akan gagal diam-diam: rute yang tidak ada di peta mendapat
   * latar kosong tanpa ada yang memberi tahu, dan tidak ada uji yang bisa
   * menangkapnya karena berkasnya memang ada. Prop eksplisit memaksa setiap
   * halaman menyebut pilihannya sendiri.
   *
   * Ilustrasi ini SUASANA MODUL, bukan identitas tumbuhan. Ia tidak pernah
   * dipakai untuk pengenalan spesies — lihat docs/ASSETS-LISENSI.md.
   */
  hero?: keyof typeof HERO;
}) {
  return (
    <header
      className={`relative isolate nf-header-deep overflow-hidden rounded-card border px-5 py-6 text-white md:px-9 md:py-8 ${
        tone === "danger"
          ? "border-danger/40 bg-deep"
          : "border-line/60 bg-deep"
      }`}
    >
      {/*
        Ilustrasi latar. `aria-hidden` karena gambar ini tidak membawa
        informasi yang tidak sudah ada di judul — pembaca layar tidak perlu
        mendengarkannya. `-z-10` menaruhnya di bawah teks, dan lapisan gradien
        di atasnya menjaga kontras teks tetap terhadap hijau tua, bukan
        terhadap bagian terang ilustrasinya.
      */}
      <Image
        src={HERO[hero ?? "default"]}
        alt=""
        aria-hidden="true"
        fill
        sizes="(min-width: 1024px) 60rem, 100vw"
        className="-z-20 object-cover object-right opacity-90"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-r from-deep/92 via-deep/55 to-transparent"
      />

      {breadcrumb ? (
        <div className="relative mb-3 text-white/60">{breadcrumb}</div>
      ) : null}

      <p
        className={`text-[10px] font-extrabold tracking-[0.3em] uppercase ${
          tone === "danger" ? "text-danger" : "text-gold"
        }`}
      >
        {eyebrow}
      </p>

      <h1 className="mt-2 max-w-[24ch] text-balance text-[1.65rem] font-extrabold leading-[1.15] tracking-[-0.015em] md:max-w-[30ch] md:text-[2.15rem]">
        {title}
      </h1>

      {children ? (
        <div className="mt-3 max-w-2xl text-[0.92rem] leading-relaxed text-white/75">
          {children}
        </div>
      ) : null}

      {stats && stats.length > 0 ? (
        <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {stats.map((st) => (
            <div
              key={st.label}
              className={
                "relative flex flex-col-reverse rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2.5 transition" +
                (st.href ? " hover:border-gold/45 hover:bg-white/10" : "")
              }
            >
              {/* Urutan DOM: label dulu, angka kemudian — seperti pasangan
                  dt/dd yang sah. `flex-col-reverse` menaruh angka di atas
                  tanpa membalik urutan bagi pembaca layar. */}
              <dt className="mt-1.5 text-[10px] font-extrabold tracking-wide text-white/70 uppercase">
                {st.label}
              </dt>
              <dd className="font-mono text-[1.35rem] font-extrabold leading-none tabular-nums text-gold md:text-[1.55rem]">
                {st.value}
                {st.hint ? (
                  <span className="mt-0.5 block font-sans text-[10px] font-normal leading-snug tracking-normal text-white/45">
                    {st.hint}
                  </span>
                ) : null}
              </dd>
              {/* Seluruh kartu menjadi sasaran klik tanpa membuat <a> menjadi
                  anak langsung <dl>, yang tidak sah menurut spesifikasi. */}
              {st.href ? (
                <Link
                  href={st.href}
                  className="absolute inset-0 rounded-xl"
                  aria-label={`${st.label}: ${st.value}`}
                />
              ) : null}
            </div>
          ))}
        </dl>
      ) : null}

      {action ? (
        <div className="mt-5 flex flex-wrap gap-2">{action}</div>
      ) : null}
    </header>
  );
}
