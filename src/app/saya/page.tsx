import type { Metadata } from "next";
import Link from "next/link";
import { getCodexSummary } from "@/lib/codex";
import { SectionHeading } from "@/components/codex/CodexUI";
import { Icon } from "@/components/brand/Icon";
import { NAV_GROUPS } from "@/lib/nav";

export const metadata: Metadata = {
  title: "Saya — Ruang Kerja",
  description:
    "Pusat navigasi NUSAFLORA: kitab, naskah, sertifikasi, pendanaan, dan aksesibilitas.",
};

/*
 * Halaman ini TIDAK menyimpan daftar tujuan sendiri.
 *
 * Versi sebelumnya menyalin sebagian menu ke dalam tiga kelompok kartu, dan
 * salinan itu langsung menyimpang: menyebut "10 manuskrip" dan "17 program"
 * sementara menu menyebut angka lain, lalu melewatkan sebelas rute yang ada
 * di laci. Sekarang seluruh tujuan dibaca dari `@/lib/nav`, sehingga halaman
 * ini dan sidebar tidak dapat berbeda isi.
 */

export default async function SayaPage() {
  const summary = await getCodexSummary();

  return (
    <div className="space-y-7">
      <header>
        <p className="mb-1.5 text-[10px] font-extrabold tracking-[0.28em] text-leaf uppercase">
          Ruang kerja
        </p>
        <h1 className="text-2xl font-extrabold text-deep md:text-3xl">
          Pusat navigasi
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
          Semua yang ada di NUSAFLORA, dalam satu halaman. Tidak ada menu
          tersembunyi dan tidak ada fitur berbayar.
        </p>
        {/*
          Penunjuk ke dashboard admin.

          Tanpa baris ini, orang yang memegang akun admin tetapi mengetik
          kredensialnya di halaman masuk warga akan mendarat di sini dan
          menyimpulkan dashboardnya rusak — pintunya tidak pernah terlihat.
          Tautan ini tidak membocorkan apa pun: yang dilindungi adalah isi
          dashboard, bukan keberadaannya.
        */}
        <p className="mt-3 text-xs text-muted">
          Mengelola aplikasi?{" "}
          <Link
            href="/ops/masuk"
            className="font-semibold text-teal-deep underline decoration-line underline-offset-2 hover:decoration-teal-deep"
          >
            Masuk ke dashboard pemantauan
          </Link>
          .
        </p>
      </header>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { v: summary.flora, l: "Spesies" },
          { v: summary.manuscripts, l: "Naskah" },
          { v: summary.recipes, l: "Resep" },
          { v: summary.citations, l: "Sitasi" },
        ].map((s) => (
          <div
            key={s.l}
            className="rounded-card border border-line/80 bg-white p-3"
          >
            <p className="font-mono text-xl font-extrabold tabular-nums text-deep">
              {s.v}
            </p>
            <p className="text-[10px] font-bold tracking-wide text-muted uppercase">
              {s.l}
            </p>
          </div>
        ))}
      </div>

      {NAV_GROUPS.map((g) => (
        <section key={g.id} aria-labelledby={`g-${g.id}`}>
          <SectionHeading title={g.title} />
          <h2 id={`g-${g.id}`} className="sr-only">
            {g.title}
          </h2>
          <p className="mb-2 text-[12px] text-muted">{g.hint}</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {g.items.map((i) => (
              <li key={i.href}>
                <Link
                  href={i.href}
                  className="group flex items-center gap-2.5 rounded-xl border border-line/80 bg-white px-3.5 py-3 transition hover:border-leaf/50 hover:shadow-card"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-cream text-leaf">
                    <Icon name={i.icon} size={17} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-extrabold text-deep group-hover:text-leaf">
                      {i.label}
                    </span>
                    <span className="block truncate text-[11px] text-muted">
                      {i.desc}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section
        id="aksesibilitas"
        aria-labelledby="a11y"
        className="rounded-card border border-line/70 bg-white p-4"
      >
        <h2 id="a11y" className="text-sm font-extrabold text-deep">
          Aksesibilitas
        </h2>
        <ul className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-ink/85">
          <li>
            Aktifkan <strong>Mode Mbah</strong> di halaman{" "}
            <Link href="/profil" className="font-bold text-leaf underline">
              Profil
            </Link>{" "}
            untuk teks 18% lebih besar.
          </li>
          <li>
            Mode kontras tinggi tersedia dengan latar putih dan teks hitam
            penuh.
          </li>
          <li>
            Semua tautan dapat dijangkau dengan tombol Tab; fokus ditandai garis
            hijau tebal.
          </li>
          <li>
            Animasi dimatikan otomatis bila sistem Anda meminta{" "}
            <em>reduce motion</em>.
          </li>
          <li>
            Halaman sertifikat dapat dicetak atau disimpan sebagai PDF dari
            browser.
          </li>
        </ul>
      </section>

      <section className="rounded-card border border-line/70 bg-cream/60 p-4">
        <h2 className="text-sm font-extrabold text-deep">
          Cara kerja penilaian
        </h2>
        <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
          Setiap entri diperiksa oleh sepuluh pemeriksa dengan keahlian berbeda:
          botani, fitokimia, farmakologi, toksikologi, regulasi, etnobotani,
          kurasi naskah, budidaya, penjaga batas antara literatur dan legenda,
          serta provenans. Hasilnya{" "}
          <strong className="text-deep">dapat diulang</strong>: entri yang sama
          selalu memberi penilaian yang sama, sehingga siapa pun bisa
          memeriksanya kembali.
        </p>
        <p className="mt-1.5 text-[11px] leading-relaxed text-amber-950">
          Penilaian ini bersifat edukasi dan tidak menggantikan diagnosis tenaga
          kesehatan.
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <a
            href="/api/agents"
            className="rounded-pill border border-line bg-white px-3 py-1.5 text-[11px] font-extrabold text-deep"
          >
            Daftar pemeriksa (JSON)
          </a>
          <a
            href="/api/codex"
            className="rounded-pill border border-line bg-white px-3 py-1.5 text-[11px] font-extrabold text-deep"
          >
            Data korpus (JSON)
          </a>
        </div>
      </section>
    </div>
  );
}
