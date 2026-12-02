import type { Metadata } from "next";
import Link from "next/link";
import { getCodexSummary, MANUSCRIPTS, RECIPES, FARMING_PRACTICES } from "@/lib/codex";
import { DataSourceNote, StatTile } from "@/components/codex/CodexUI";
import { Icon, type IconName } from "@/components/brand/Icon";

export const metadata: Metadata = {
  title: "NUSAFLORA OS — Kitab Obat Nusantara",
  description:
    "Farmakope hidup flora Nusantara: monograf spesies, naskah kuno, resep tradisional dengan status bukti, sertifikat provenans IRCC-aligned, dan direktori pendanaan.",
};

const PILLARS: readonly { href: string; icon: IconName; title: string; desc: string; cta: string }[] = [
  {
    href: "/kitab",
    icon: "kitab",
    title: "Kitab Obat",
    desc: "Monograf setiap spesies: morfologi, dosis, kontraindikasi, dan tingkat bukti.",
    cta: "Buka farmakope",
  },
  {
    href: "/naskah",
    icon: "naskah",
    title: "Naskah Kuno",
    desc: "Serat Centhini, Serat Kawruh, lontar usada Bali, Kitab Tibb Melayu — dibaca dengan hormat.",
    cta: "Masuk perpustakaan",
  },
  {
    href: "/resep",
    icon: "resep",
    title: "Resep & Ramuan",
    desc: "Kutipan resep asli dengan label status bukti yang jujur, tidak dinaikkan.",
    cta: "Lihat resep",
  },
  {
    href: "/lahan",
    icon: "lahan",
    title: "Lahan & Petani",
    desc: "Subak, tumpang sari, sasi, pranata mangsa — ilmu yang menjaga bahan tetap ada.",
    cta: "Belajar praktik",
  },
  {
    href: "/sertifikasi",
    icon: "sertifikasi",
    title: "Sertifikasi Digital",
    desc: "Bukti provenans selaras IRCC Nagoya & WIPO GRATK, bisa diverifikasi SHA-256.",
    cta: "Lihat sertifikat",
  },
  {
    href: "/mitra",
    icon: "mitra",
    title: "Pendanaan",
    desc: "Direktori program pembiayaan nyata untuk usaha flora, dari KUR hingga impact VC.",
    cta: "Cari pembiayaan",
  },
] as const;

export default async function HomePage() {
  const summary = await getCodexSummary();

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-card border border-line/60 bg-deep px-5 py-9 text-white md:px-9 md:py-12">
        <p className="mb-2.5 text-[10px] font-extrabold tracking-[0.32em] text-gold uppercase">
          Nusantara Flora Intelligence System
        </p>
        <h1 className="max-w-3xl text-balance text-3xl font-extrabold leading-[1.15] md:text-[2.6rem]">
          Kitab obat yang tumbuh dari naskah, bukan dari iklan.
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/75 md:text-[0.95rem]">
          Setiap tumbuhan obat Nusantara, ditelusuri sampai naskah asalnya dan literatur
          ilmiahnya. Setiap klaim dibatasi oleh bukti yang ada. Setiap resep menyebut
          bahwa ia belum diuji klinis — karena memang belum.
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/kitab" className="nf-btn-gold min-h-11 px-5">
            Mulai dari Kitab Obat
          </Link>
          <Link
            href="/scan"
            className="inline-flex min-h-11 items-center gap-2 rounded-btn border border-white/25 px-5 text-[.95rem] font-extrabold text-white transition hover:bg-white/10"
          >
            Kenali lewat foto
          </Link>
        </div>

        <dl className="mt-8 grid grid-cols-2 gap-3 border-t border-white/15 pt-6 sm:grid-cols-4">
          {[
            { v: summary.flora, l: "monograf spesies" },
            { v: summary.manuscripts, l: "naskah sumber" },
            { v: summary.citations, l: "sitasi terkurasi" },
            { v: summary.practices, l: "praktik lahan" },
          ].map((s) => (
            <div key={s.l}>
              <dd className="font-mono text-2xl font-extrabold tabular-nums text-gold md:text-3xl">
                {s.v}
              </dd>
              <dt className="text-[10px] font-bold tracking-wide text-white/55 uppercase">{s.l}</dt>
            </div>
          ))}
        </dl>

        <div className="mt-4">
          <p className="flex items-center gap-1.5 text-[11px] text-white/50">
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${summary.source === "live" ? "bg-gold" : "bg-white/40"}`}
            />
            {summary.source === "live"
              ? "Korpus terkini · data tersinkron"
              : "Mode luring · isi korpus tetap lengkap"}
          </p>
        </div>
      </section>

      <section aria-labelledby="pilar">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 id="pilar" className="text-lg font-extrabold text-deep">
              Enam pintu masuk
            </h2>
            <p className="text-[13px] text-muted">
              Semua menghadap korpus yang sama — tidak ada data yang berbeda antarpintu.
            </p>
          </div>
        </div>
        <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {PILLARS.map((p) => (
            <li key={p.href}>
              <Link
                href={p.href}
                className="group flex h-full flex-col rounded-card border border-line/80 bg-white p-4 transition hover:-translate-y-0.5 hover:border-leaf/50 hover:shadow-card"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-cream text-leaf">
                  <Icon name={p.icon} size={21} />
                </span>
                <h3 className="mt-1.5 text-[15px] font-extrabold text-deep group-hover:text-leaf">
                  {p.title}
                </h3>
                <p className="mt-1 text-[12px] leading-relaxed text-muted">{p.desc}</p>
                <span className="mt-auto pt-3 text-[11px] font-extrabold tracking-wide text-leaf uppercase">
                  {p.cta} →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="prinsip" className="rounded-card border border-line/70 bg-cream/70 p-5">
        <h2 id="prinsip" className="text-sm font-extrabold text-deep">
          Empat aturan yang tidak kami langgar
        </h2>
        <ol className="mt-3 grid gap-3 sm:grid-cols-2">
          {[
            {
              n: "01",
              t: "Tidak menaikkan status bukti",
              d: "Resep tradisional tetap disebut tradisional. Klaim klinis hanya muncul bila ada sitasi Tier 1–2.",
            },
            {
              n: "02",
              t: "Tidak menyembunyikan yang beracun",
              d: "Kecubung, jarak pagar, tembakau, dan pule tampil dengan label merah, bukan dihapus.",
            },
            {
              n: "03",
              t: "Tidak mengklaim otoritas palsu",
              d: "Sertifikat kami menyatakan dirinya selaras IRCC, bukan IRCC resmi. Tidak ada klaim akreditasi.",
            },
            {
              n: "04",
              t: "Tidak menjual komitmen mitra",
              d: "Direktori pendanaan mencantumkan program yang benar-benar ada, tanpa klaim kemitraan.",
            },
          ].map((r) => (
            <li key={r.n} className="flex gap-3">
              <span className="font-mono text-xs font-extrabold text-gold">{r.n}</span>
              <div>
                <p className="text-[13px] font-extrabold text-deep">{r.t}</p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{r.d}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="naskah-terbaru">
        <div className="mb-3 flex items-end justify-between gap-3">
          <h2 id="naskah-terbaru" className="text-lg font-extrabold text-deep">
            Dari perpustakaan
          </h2>
          <Link href="/naskah" className="text-xs font-extrabold text-leaf">
            Semua naskah →
          </Link>
        </div>
        <ul className="no-scrollbar -mx-1 flex snap-x gap-2.5 overflow-x-auto px-1 pb-1">
          {MANUSCRIPTS.slice(0, 5).map((m) => (
            <li key={m.id} className="min-w-[15rem] snap-start">
              <Link
                href={`/naskah/${m.id}`}
                className="group flex h-full flex-col rounded-card border border-line/80 bg-white p-3.5 transition hover:border-leaf/50 hover:shadow-card"
              >
                <p className="text-[10px] font-extrabold tracking-wide text-gold uppercase">
                  {m.yearApprox ? `± ${m.yearApprox}` : "Tarikh tak pasti"}
                </p>
                <h3 className="mt-1 text-[14px] font-extrabold leading-snug text-deep group-hover:text-leaf">
                  {m.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted">{m.summary}</p>
                <p className="mt-auto pt-2 text-[10px] font-bold text-muted">{m.originRegion}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="resep-pilihan">
        <div className="mb-3 flex items-end justify-between gap-3">
          <h2 id="resep-pilihan" className="text-lg font-extrabold text-deep">
            Resep yang paling sering ditanyakan
          </h2>
          <Link href="/resep" className="text-xs font-extrabold text-leaf">
            Semua resep →
          </Link>
        </div>
        <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {RECIPES.slice(0, 3).map((r) => (
            <li key={r.id}>
              <Link
                href={`/resep/${r.id}`}
                className="group block h-full rounded-card border border-line/80 bg-white p-3.5 transition hover:border-leaf/50 hover:shadow-card"
              >
                <h3 className="text-[14px] font-extrabold text-deep group-hover:text-leaf">{r.title}</h3>
                <p className="mt-0.5 text-[11px] text-muted">{r.indication}</p>
                <span className="mt-2 inline-block nf-badge bg-line/50 text-deep">
                  {r.clinicalStatus === "traditional_only" ? "Tradisional" : "Pra-klinis"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <StatTile value={FARMING_PRACTICES.length} label="Praktik lahan" hint="Subak diakui UNESCO" href="/lahan" />
        <StatTile
          value={summary.recipes_verified}
          label="Resep pra-klinis"
          hint="Sisanya tradisional"
          href="/resep/bukti-uji/preclinical"
        />
        <StatTile value={summary.flora_protected} label="Spesies dilindungi" hint="Ditandai, bukan disembunyikan" href="/kitab" />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-4">
        <DataSourceNote source={summary.source} />
        <p className="text-[11px] text-muted">
          Darurat keracunan: <a href="tel:119" className="font-bold text-danger underline">119</a>
        </p>
      </div>
    </div>
  );
}
