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
import Link from "next/link";

export interface HeaderStat {
  readonly value: string | number;
  readonly label: string;
  /** Keterangan satu baris di bawah label; dipakai bila angkanya butuh konteks. */
  readonly hint?: string;
  /** Bila diisi, angka menjadi tautan ke halaman yang menjelaskannya. */
  readonly href?: string;
}

export function ModuleHeader({
  eyebrow,
  title,
  children,
  stats,
  action,
  breadcrumb,
  tone = "deep",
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
}) {
  return (
    <header
      className={`nf-header-deep overflow-hidden rounded-card border px-5 py-6 text-white md:px-9 md:py-8 ${
        tone === "danger" ? "border-danger/40 bg-deep" : "border-line/60 bg-deep"
      }`}
    >
      {breadcrumb ? <div className="mb-3 text-white/60">{breadcrumb}</div> : null}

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
        <div className="mt-3 max-w-2xl text-[0.92rem] leading-relaxed text-white/75">{children}</div>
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
                <Link href={st.href} className="absolute inset-0 rounded-xl" aria-label={`${st.label}: ${st.value}`} />
              ) : null}
            </div>
          ))}
        </dl>
      ) : null}

      {action ? <div className="mt-5 flex flex-wrap gap-2">{action}</div> : null}
    </header>
  );
}
