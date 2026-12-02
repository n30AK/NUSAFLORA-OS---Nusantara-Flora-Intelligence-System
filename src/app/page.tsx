import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  getCodexSummary,
  MANUSCRIPTS,
  RECIPES,
  FARMING_PRACTICES,
} from "@/lib/codex";
import { DataSourceNote, StatTile } from "@/components/codex/CodexUI";
import { Icon, type IconName } from "@/components/brand/Icon";

export const metadata: Metadata = {
  title: "NUSAFLORA OS — Kitab Obat Nusantara",
  description:
    "Farmakope hidup flora Nusantara: monograf spesies, naskah kuno, resep tradisional dengan status bukti, sertifikat provenans IRCC-aligned, dan direktori pendanaan.",
};

const PILLARS: readonly {
  href: string;
  icon: IconName;
  title: string;
  desc: string;
  cta: string;
}[] = [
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

  /*
   * Jumlah resep kunyit dihitung dari korpus, tidak ditulis sebagai angka
   * tetap. Angka yang diketik di prosa akan diam-diam salah begitu korpus
   * bertambah — dan tes klaim menangkapnya sebagai klaim tanpa sumber.
   */
  const turmericRecipes = RECIPES.filter((r) =>
    r.ingredients.some((i) => i.floraId === "sp-kunyit"),
  ).length;

  return (
    <div className="space-y-8">
      {/* ══ HERO ════════════════════════════════════════════════════════════
          Struktur mengikuti pola situs medis profesional (foto + panel
          gelap, lalu pita angka), tetapi isinya tetap milik NUSAFLORA:
          yang dijual bukan "layanan", melainkan ketertelusuran. */}
      <section className="relative overflow-hidden rounded-[28px] border border-line/40 bg-deep text-white">
        <Image
          src="/img/hero-kitab.jpg"
          alt="Lontar terbuka di meja kayu, diapit kunyit, lengkuas, dan kayu manis"
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 1100px"
          className="object-cover object-[68%_78%] md:object-[62%_center]"
        />
        {/* Panel gelap: di kiri teks tetap terbaca, di kanan foto menguat. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-deep via-deep/85 to-deep/10 md:via-deep/66 md:to-transparent"
        />

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-deep/70 via-transparent to-deep/25"
        />

        <div className="relative px-5 py-10 md:px-11 md:py-16">
          <p className="inline-flex items-center gap-2 rounded-pill border border-gold/35 bg-deep/60 px-3 py-1 text-[10px] font-extrabold tracking-[0.24em] text-teal-deep uppercase backdrop-blur">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-gold"
            />
            Nusantara Flora Intelligence System
          </p>

          <h1 className="mt-4 max-w-[17ch] text-balance text-[2rem] font-extrabold leading-[1.08] tracking-[-0.02em] md:max-w-[20ch] md:text-[3.05rem]">
            Kitab obat yang tumbuh dari naskah,{" "}
            <span className="text-teal-deep">bukan dari iklan.</span>
          </h1>

          <p className="mt-4 max-w-xl text-[0.94rem] leading-relaxed text-white/78 md:text-[1rem]">
            Setiap tumbuhan obat Nusantara ditelusuri sampai naskah asalnya dan
            literatur ilmiahnya. Setiap klaim dibatasi oleh bukti yang ada.
            Setiap resep menyebut bahwa ia belum diuji klinis — karena memang
            belum.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-2.5">
            <Link href="/kitab" className="nf-btn-gold min-h-12 px-6">
              Mulai dari Kitab Obat
            </Link>
            <Link
              href="/scan"
              className="inline-flex min-h-12 items-center gap-2 rounded-btn border border-white/30 bg-white/5 px-6 text-[.95rem] font-extrabold text-white backdrop-blur transition hover:bg-white/15"
            >
              <Icon name="pindai" size={17} />
              Kenali lewat foto
            </Link>
          </div>

          <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-white/55">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${summary.source === "live" ? "bg-gold" : "bg-white/40"}`}
              />
              {summary.source === "live"
                ? "Korpus terkini · tersinkron"
                : "Mode luring · korpus lengkap"}
            </span>
            <span
              aria-hidden="true"
              className="hidden h-3 w-px bg-white/20 sm:block"
            />
            <span>Tidak ada klaim tanpa sitasi</span>
            <span
              aria-hidden="true"
              className="hidden h-3 w-px bg-white/20 sm:block"
            />
            <span>Bukan nasihat medis</span>
          </p>
        </div>
      </section>

      {/* Pita angka — dipisah dari hero supaya terbaca sebagai bukti, bukan hiasan. */}
      <section
        aria-label="Isi korpus"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line/70 bg-line/60 sm:grid-cols-4"
      >
        {[
          { v: summary.flora, l: "Monograf spesies", s: "satu per satu" },
          { v: summary.manuscripts, l: "Naskah sumber", s: "dengan kustodian" },
          { v: summary.citations, l: "Sitasi terkurasi", s: "bertier bukti" },
          { v: summary.practices, l: "Praktik lahan", s: "dari petani" },
        ].map((st) => (
          <div key={st.l} className="bg-white px-4 py-4 text-center">
            <p className="font-mono text-[1.7rem] font-extrabold leading-none tabular-nums text-deep md:text-[2rem]">
              {st.v}
            </p>
            <p className="mt-1.5 text-[11px] font-extrabold tracking-wide text-ink uppercase">
              {st.l}
            </p>
            <p className="mt-0.5 text-[10px] text-muted">{st.s}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="pilar">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 id="pilar" className="text-lg font-extrabold text-deep">
              Enam pintu masuk
            </h2>
            <p className="text-[13px] text-muted">
              Semua menghadap korpus yang sama — tidak ada data yang berbeda
              antarpintu.
            </p>
          </div>
        </div>
        <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {PILLARS.map((p) => (
            <li key={p.href}>
              <Link
                href={p.href}
                className="nf-lift group flex h-full flex-col rounded-card border border-line/80 bg-white p-4"
              >
                {/* Ikon di kotak bergradien tipis: membedakannya dari daftar
                    teks biasa tanpa menambah warna baru ke palet. */}
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-cream to-leaf/10 text-leaf ring-1 ring-leaf/10">
                  <Icon name={p.icon} size={22} />
                </span>
                <h3 className="mt-2.5 text-[15px] font-extrabold text-deep group-hover:text-leaf">
                  {p.title}
                </h3>
                <p className="mt-1 text-[12px] leading-relaxed text-muted">
                  {p.desc}
                </p>
                <span className="mt-auto flex items-center gap-1 pt-3.5 text-[11px] font-extrabold tracking-wide text-leaf uppercase">
                  {p.cta}
                  <span
                    aria-hidden="true"
                    className="transition group-hover:translate-x-0.5"
                  >
                    →
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ══ METODE ══════════════════════════════════════════════════════════
          Pola "kenapa memilih kami" pada situs medis: foto di satu sisi,
          tiga penjelasan di sisi lain. Di sini isinya metode kerja, bukan
          janji pemasaran — karena itu setiap butir menyebut batasnya. */}
      <section
        aria-labelledby="metode"
        className="overflow-hidden rounded-[28px] border border-line/70 bg-white"
      >
        <div className="grid gap-0 lg:grid-cols-[1.05fr_1fr] lg:items-stretch">
          <div className="relative min-h-[19rem] lg:min-h-[26rem]">
            <Image
              src="/img/metode-spesimen.jpg"
              alt="Tangan memeriksa lembar spesimen herbarium dengan loupe"
              fill
              sizes="(max-width: 1024px) 100vw, 560px"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-deep/55 via-transparent to-transparent"
            />
            <p className="absolute bottom-3 left-3 right-3 rounded-xl bg-deep/80 px-3 py-2 text-[10px] font-bold leading-snug text-white/85 backdrop-blur">
              Ilustrasi suasana kerja herbarium. Bukan foto spesimen dalam
              korpus.
            </p>
          </div>

          <div className="px-5 py-7 md:px-8 md:py-9">
            <p className="text-[10px] font-extrabold tracking-[0.22em] text-leaf uppercase">
              Cara kerja
            </p>
            <h2
              id="metode"
              className="mt-2 text-balance text-2xl font-extrabold leading-tight text-deep md:text-[1.7rem]"
            >
              Tiga hal yang membuat angka di sini bisa dipercaya
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              Bukan karena korpusnya besar — justru karena kecil. Yang dijaga
              adalah hubungan antara satu kalimat dan satu sumber.
            </p>

            <ul className="mt-5 space-y-4">
              {[
                {
                  icon: "naskah" as IconName,
                  t: "Setiap entri menyebut naskahnya",
                  d: "Nama kitab, kustodian, dan halaman digitalisasi bila ada. Tautan yang tidak menunjuk isi tidak ditampilkan sama sekali.",
                },
                {
                  icon: "batas" as IconName,
                  t: "Tingkat bukti tidak dinaikkan",
                  d: "Resep tradisional tetap ditandai tradisional. Klaim klinis hanya bila ada sitasi Tier 1–2, dan jumlahnya kecil.",
                },
                {
                  icon: "venenum" as IconName,
                  t: "Yang beracun tidak disembunyikan",
                  d: "Kecubung dan jarak pagar tampil dengan label merah, bukan dihapus dari daftar demi katalog yang terlihat aman.",
                },
              ].map((row) => (
                <li key={row.t} className="flex gap-3.5">
                  <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cream text-leaf">
                    <Icon name={row.icon} size={18} />
                  </span>
                  <div>
                    <p className="text-[13px] font-extrabold text-deep">
                      {row.t}
                    </p>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
                      {row.d}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            <Link
              href="/batas"
              className="mt-6 inline-flex items-center gap-1.5 text-[12px] font-extrabold text-leaf hover:underline"
            >
              Baca batas lengkapnya
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="prinsip"
        className="rounded-card border border-line/70 bg-cream/70 p-5"
      >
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
              <span className="font-mono text-xs font-extrabold text-teal-deep">
                {r.n}
              </span>
              <div>
                <p className="text-[13px] font-extrabold text-deep">{r.t}</p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
                  {r.d}
                </p>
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
                className="nf-lift group flex h-full flex-col rounded-card border border-line/80 bg-white p-3.5"
              >
                <p className="text-[10px] font-extrabold tracking-wide text-teal-deep uppercase">
                  {m.yearApprox ? `± ${m.yearApprox}` : "Tarikh tak pasti"}
                </p>
                <h3 className="mt-1 text-[14px] font-extrabold leading-snug text-deep group-hover:text-leaf">
                  {m.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted">
                  {m.summary}
                </p>
                <p className="mt-auto pt-2 text-[10px] font-bold text-muted">
                  {m.originRegion}
                </p>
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
                className="nf-lift group block h-full rounded-card border border-line/80 bg-white p-3.5"
              >
                <h3 className="text-[14px] font-extrabold text-deep group-hover:text-leaf">
                  {r.title}
                </h3>
                <p className="mt-0.5 text-[11px] text-muted">{r.indication}</p>
                <span className="mt-2 inline-block nf-badge bg-line/50 text-deep">
                  {r.clinicalStatus === "traditional_only"
                    ? "Tradisional"
                    : "Pra-klinis"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <StatTile
          value={FARMING_PRACTICES.length}
          label="Praktik lahan"
          hint="Subak diakui UNESCO"
          href="/lahan"
        />
        <StatTile
          value={summary.recipes_verified}
          label="Resep pra-klinis"
          hint="Sisanya tradisional"
          href="/resep/bukti-uji/preclinical"
        />
        <StatTile
          value={summary.flora_protected}
          label="Spesies dilindungi"
          hint="Ditandai, bukan disembunyikan"
          href="/kitab"
        />
      </section>

      {/* ══ AJAKAN ══════════════════════════════════════════════════════════
          Satu ajakan, bukan tiga. Yang paling berguna bagi pengunjung baru:
          membaca satu monograf utuh dan melihat sendiri bagaimana sumbernya
          disusun — itu membuktikan metode lebih baik daripada halaman ini. */}
      <section className="relative overflow-hidden rounded-[28px] border border-line/40 bg-deep text-white">
        <Image
          src="/img/band-korpus.jpg"
          alt="Rak apotek herbal dengan jar kaca berisi rempah kering"
          fill
          sizes="(max-width: 1024px) 100vw, 1100px"
          className="object-cover opacity-45"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-deep via-deep/85 to-deep/40"
        />
        <div className="relative grid gap-5 px-5 py-8 md:grid-cols-[1.4fr_auto] md:items-center md:px-10 md:py-10">
          <div>
            <h2 className="text-balance text-xl font-extrabold leading-tight md:text-2xl">
              Mulai dari satu spesies. Lihat sendiri bagaimana sumbernya
              disusun.
            </h2>
            <p className="mt-2 max-w-lg text-[13px] leading-relaxed text-white/70">
              Monograf kunyit memuat {turmericRecipes} resep, dosis,
              kontraindikasi, dan setiap sitasi yang menyokongnya. Itu contoh
              tercepat untuk menilai apakah korpus ini layak Anda percaya.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/spesies/sp-kunyit"
              className="nf-btn-gold min-h-12 px-5"
            >
              Baca monograf kunyit
            </Link>
            <Link
              href="/kitab"
              className="inline-flex min-h-12 items-center rounded-btn border border-white/25 px-5 text-[.95rem] font-extrabold text-white transition hover:bg-white/10"
            >
              Semua spesies
            </Link>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-4">
        <DataSourceNote source={summary.source} />
        <p className="text-[11px] text-muted">
          Darurat keracunan:{" "}
          <a href="tel:119" className="font-bold text-danger underline">
            119
          </a>
        </p>
      </div>
    </div>
  );
}
