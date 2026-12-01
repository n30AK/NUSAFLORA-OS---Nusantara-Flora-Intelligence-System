import type { Metadata } from "next";
import Link from "next/link";
import { getCodexSummary } from "@/lib/codex";
import { SectionHeading } from "@/components/codex/CodexUI";

export const metadata: Metadata = {
  title: "Saya — Ruang Kerja",
  description: "Pusat navigasi NUSAFLORA: kitab, naskah, sertifikasi, pendanaan, dan aksesibilitas.",
};

const GROUPS = [
  {
    title: "Belajar & menelusuri",
    items: [
      { href: "/kitab", label: "Kitab Obat", desc: "Monograf semua spesies" },
      { href: "/naskah", label: "Naskah Nusantara", desc: "10 manuskrip bersejarah" },
      { href: "/resep", label: "Resep & Ramuan", desc: "Kutipan dengan status bukti" },
      { href: "/kingdom", label: "Tujuh Kingdom", desc: "Medika · Venenum · Pangan · Tani · Horti · Silva · Gulma" },
    ],
  },
  {
    title: "Praktik & usaha",
    items: [
      { href: "/lahan", label: "Pengetahuan Lahan", desc: "Subak, sasi, tumpang sari" },
      { href: "/tania", label: "NUSA-TANIA", desc: "Harga komoditas & budidaya" },
      { href: "/mitra", label: "Direktori Pendanaan", desc: "17 program pembiayaan" },
      { href: "/toko", label: "Toko & Traceability", desc: "Farm-to-bottle" },
    ],
  },
  {
    title: "Bukti & tata kelola",
    items: [
      { href: "/sertifikasi", label: "Sertifikasi Digital", desc: "IRCC-aligned, GRATK" },
      { href: "/pusaka", label: "NUSA-PUSAKA", desc: "Perlindungan pengetahuan adat" },
      { href: "/pemerintah", label: "Dashboard Pemerintah", desc: "Data agregat kawasan" },
      { href: "/interaksi", label: "Cek Interaksi", desc: "Jamu × obat dokter" },
    ],
  },
] as const;

export default async function SayaPage() {
  const summary = await getCodexSummary();

  return (
    <div className="space-y-7">
      <header>
        <p className="mb-1.5 text-[10px] font-extrabold tracking-[0.28em] text-leaf uppercase">
          Ruang kerja
        </p>
        <h1 className="text-2xl font-extrabold text-deep md:text-3xl">Pusat navigasi</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
          Semua yang ada di NUSAFLORA, dalam satu halaman. Tidak ada menu tersembunyi dan
          tidak ada fitur berbayar.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { v: summary.flora, l: "Spesies" },
          { v: summary.manuscripts, l: "Naskah" },
          { v: summary.recipes, l: "Resep" },
          { v: summary.citations, l: "Sitasi" },
        ].map((s) => (
          <div key={s.l} className="rounded-card border border-line/80 bg-white p-3">
            <p className="font-mono text-xl font-extrabold tabular-nums text-deep">{s.v}</p>
            <p className="text-[10px] font-bold tracking-wide text-muted uppercase">{s.l}</p>
          </div>
        ))}
      </div>

      {GROUPS.map((g) => (
        <section key={g.title} aria-labelledby={`g-${g.title}`}>
          <SectionHeading title={g.title} />
          <h2 id={`g-${g.title}`} className="sr-only">{g.title}</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {g.items.map((i) => (
              <li key={i.href}>
                <Link
                  href={i.href}
                  className="group flex items-center justify-between gap-2 rounded-xl border border-line/80 bg-white px-3.5 py-3 transition hover:border-leaf/50 hover:shadow-card"
                >
                  <span className="min-w-0">
                    <span className="block text-[13px] font-extrabold text-deep group-hover:text-leaf">
                      {i.label}
                    </span>
                    <span className="block truncate text-[11px] text-muted">{i.desc}</span>
                  </span>
                  <span aria-hidden="true" className="shrink-0 text-leaf">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section id="aksesibilitas" aria-labelledby="a11y" className="rounded-card border border-line/70 bg-white p-4">
        <h2 id="a11y" className="text-sm font-extrabold text-deep">Aksesibilitas</h2>
        <ul className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-ink/85">
          <li>Aktifkan <strong>Mode Mbah</strong> di halaman <Link href="/profil" className="font-bold text-leaf underline">Profil</Link> untuk teks 18% lebih besar.</li>
          <li>Mode kontras tinggi tersedia dengan latar putih dan teks hitam penuh.</li>
          <li>Semua tautan dapat dijangkau dengan tombol Tab; fokus ditandai garis hijau tebal.</li>
          <li>Animasi dimatikan otomatis bila sistem Anda meminta <em>reduce motion</em>.</li>
          <li>Halaman sertifikat dapat dicetak atau disimpan sebagai PDF dari browser.</li>
        </ul>
      </section>

      <section className="rounded-card border border-line/70 bg-cream/60 p-4">
        <h2 className="text-sm font-extrabold text-deep">Cara kerja penilaian</h2>
        <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
          Setiap entri diperiksa oleh sepuluh pemeriksa dengan keahlian berbeda: botani,
          fitokimia, farmakologi, toksikologi, regulasi, etnobotani, kurasi naskah, budidaya,
          penjaga batas antara literatur dan legenda, serta provenans. Hasilnya{" "}
          <strong className="text-deep">dapat diulang</strong>: entri yang sama selalu memberi
          penilaian yang sama, sehingga siapa pun bisa memeriksanya kembali.
        </p>
        <p className="mt-1.5 text-[11px] leading-relaxed text-amber-950">
          Penilaian ini bersifat edukasi dan tidak menggantikan diagnosis tenaga kesehatan.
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
