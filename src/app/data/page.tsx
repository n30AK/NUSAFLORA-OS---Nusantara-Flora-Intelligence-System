import type { Metadata } from "next";
import Link from "next/link";
import { CODEX_TOTALS } from "@/lib/codex";
import { FLORA } from "@/lib/codex/flora";
import { RECIPES } from "@/lib/codex/recipes";
import { MANUSCRIPTS } from "@/lib/codex/manuscripts";
import { CULTIVATION_STATS } from "@/lib/codex/cultivation";
import { DISTRIBUTION_STATS } from "@/lib/codex/distribution";
import { riskRegister } from "@/lib/codex/risk";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { SectionHeading } from "@/components/codex/CodexUI";

export const metadata: Metadata = {
  title: "Data Terbuka — Untuk Pemerintah & Peneliti",
  description:
    "Ekspor korpus NUSAFLORA dalam format JSON berskema, untuk kementerian, BRIN, peneliti, dan peninjau internasional. Setiap dataset membawa blok provenans dan pengecualian.",
};

const RISK_ROWS = riskRegister().length;

const DATASETS = [
  {
    id: "flora",
    title: "Flora",
    desc: `${FLORA.length} spesies: taksonomi, sebaran, status konservasi IUCN, status perlindungan, sitasi.`,
    n: `${FLORA.length}`,
  },
  {
    id: "recipes",
    title: "Resep",
    desc: `${RECIPES.length} resep dengan naskah asal, cara pakai, provenans, status klinis, dan lokus bila ada.`,
    n: `${RECIPES.length}`,
  },
  {
    id: "manuscripts",
    title: "Naskah",
    desc: `${MANUSCRIPTS.length} naskah dan praktik lisan: era, bahasa, aksara, wilayah asal, status digitalisasi.`,
    n: `${MANUSCRIPTS.length}`,
  },
  {
    id: "citations",
    title: "Sitasi",
    desc: `${CODEX_TOTALS.citations} sitasi bertingkat: regulasi, monografi, kajian sejawat, etnobotani.`,
    n: `${CODEX_TOTALS.citations}`,
  },
  {
    id: "cultivation",
    title: "Budidaya",
    desc: `${CULTIVATION_STATS.documented} panduan agronomi: ketinggian, jarak tanam, pemupukan, umur panen.`,
    n: `${CULTIVATION_STATS.documented}`,
  },
  {
    id: "distribution",
    title: "Sebaran & produksi",
    desc: `${DISTRIBUTION_STATS.provincesWithProduction} provinsi, ${DISTRIBUTION_STATS.occurrenceRegions} wilayah sebaran.`,
    n: `${DISTRIBUTION_STATS.occurrenceRegions}`,
  },
  {
    id: "risk",
    title: "Risiko konservasi",
    desc: `${RISK_ROWS} skor tekanan dengan rincian faktor; dibatasi kategori IUCN resmi.`,
    n: `${RISK_ROWS}`,
  },
];

export default function DataPage() {
  return (
    <div className="space-y-7">
      <Breadcrumb items={[{ href: "/", label: "Beranda" }, { label: "Data Terbuka" }]} />

      <header className="rounded-card border border-deep/20 bg-white px-5 py-7 md:px-8">
        <p className="mb-2 text-[10px] font-extrabold tracking-[0.3em] text-leaf uppercase">
          Data terbuka
        </p>
        <h1 className="text-balance text-2xl font-extrabold leading-tight text-deep md:text-[2.1rem]">
          Korpus yang dapat diaudit, bukan dipresentasikan
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
          Kementerian, BRIN, universitas, dan peninjau internasional tidak seharusnya menyalin angka
          dari tangkapan layar. Setiap dataset di bawah dapat diunduh sebagai JSON berskema, lengkap
          dengan blok provenans yang menyebut metode, pengecualian, dan lisensinya.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { v: CODEX_TOTALS.flora, l: "Spesies" },
            { v: CODEX_TOTALS.recipes, l: "Resep" },
            { v: CODEX_TOTALS.manuscripts, l: "Naskah" },
            { v: CODEX_TOTALS.citations, l: "Sitasi" },
          ].map((s) => (
            <div key={s.l} className="rounded-xl border border-line/70 bg-cream/60 px-3 py-2.5">
              <p className="font-mono text-xl font-extrabold tabular-nums text-deep">{s.v}</p>
              <p className="text-[10px] font-bold tracking-wide text-muted uppercase">{s.l}</p>
            </div>
          ))}
        </div>
      </header>

      {/* ── The contract ─────────────────────────────────────────────── */}
      <section className="rounded-card border-2 border-leaf/30 bg-leaf/5 p-4">
        <h2 className="text-sm font-extrabold text-deep">Yang kami janjikan pada setiap berkas</h2>
        <ul className="mt-2 grid gap-2 text-[12px] leading-relaxed text-ink/85 md:grid-cols-2">
          {[
            "Blok provenance: metode, kurator, tanggal, versi skema.",
            "Blok pengecualian: apa yang TIDAK termasuk dalam dataset ini.",
            "Lisensi tertulis: CC BY 4.0 untuk data, MIT untuk kode.",
            "Setiap angka berasal dari transkripsi naskah dan dapat dilacak ke sumbernya.",
          ].map((x) => (
            <li key={x} className="flex gap-2">
              <span aria-hidden="true" className="text-leaf">✓</span>
              <span>{x}</span>
            </li>
          ))}
        </ul>
      </section>

      <SectionHeading
        eyebrow="Unduhan"
        title="Tujuh dataset"
        description="Klik untuk membuka JSON di tab baru. Untuk penggunaan program, panggil endpoint yang sama dari skrip Anda."
      />

      <ul className="grid gap-2.5 md:grid-cols-2">
        {DATASETS.map((d) => (
          <li key={d.id}>
            <div className="flex h-full flex-col rounded-card border border-line/80 bg-white p-4">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-[14px] font-extrabold text-deep">{d.title}</h2>
                <span className="font-mono text-[11px] font-bold text-gold">{d.n}</span>
              </div>
              <p className="mt-1 flex-1 text-[12px] leading-relaxed text-muted">{d.desc}</p>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <a
                  href={`/api/export?dataset=${d.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nf-btn-ghost min-h-8 px-2.5 text-[11px]"
                >
                  JSON ↗
                </a>
                <code className="rounded bg-cream/80 px-2 py-1 font-mono text-[10px] text-muted">
                  /api/export?dataset={d.id}
                </code>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {/* ── For agencies ─────────────────────────────────────────────── */}
      <section aria-labelledby="instansi" className="rounded-card border border-line/70 bg-white p-4 md:p-5">
        <h2 id="instansi" className="text-sm font-extrabold text-deep">
          Bagaimana instansi memakainya
        </h2>
        <div className="mt-3 space-y-3">
          {[
            {
              who: "Kementerian Kesehatan / BPOM",
              use: "Verifikasi klaim yang boleh dan tidak boleh dipakai produk herbal, dengan rujukan langsung ke PerBPOM 32/2022 dan FHI Ed. II.",
            },
            {
              who: "BRIN / akademisi",
              use: "Cek status bukti per resep sebelum merancang penelitian. Kolom clinicalStatus memisahkan klaim tradisional dari dukungan pra-klinis.",
            },
            {
              who: "Kementerian Pertanian",
              use: "Panduan budidaya bersitasi per spesies, ditautkan ke pedoman Ditjen Hortikultura dan Balittro.",
            },
            {
              who: "BPS / perencana daerah",
              use: "Kerangka pemetaan produksi komoditas biofarmaka per provinsi, dengan penanda jelas baris yang belum diekstrak.",
            },
            {
              who: "Peninjau internasional (CBD/IRCC, WIPO GRATK)",
              use: "Bukti bahwa pengetahuan tradisional didokumentasikan dengan atribusi, locus, dan larangan klaim berlebihan.",
            },
          ].map((x) => (
            <div key={x.who} className="border-l-2 border-gold/60 pl-3">
              <p className="text-[12px] font-extrabold text-deep">{x.who}</p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-ink/80">{x.use}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 border-t border-line/60 pt-2.5 text-[11px] leading-relaxed text-muted">
          Kami belum memiliki perjanjian data dengan instansi mana pun. Halaman ini menjelaskan
          kegunaan, bukan klaim kemitraan.
        </p>
      </section>

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link href="/sertifikasi" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Sertifikasi digital
        </Link>
        <Link href="/pemerintah" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Dashboard pemerintah
        </Link>
        <Link href="/saya" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Metodologi & batasan
        </Link>
      </div>
    </div>
  );
}
