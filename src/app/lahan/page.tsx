import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORY_SLUG, FARMING_PRACTICES, getCitations } from "@/lib/codex";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { SectionHeading, TierBadge } from "@/components/codex/CodexUI";

export const metadata: Metadata = {
  title: "Pengetahuan Lahan — Pertanian Nusantara",
  description:
    "Sepuluh praktik pertanian non-destruktif Nusantara: mekanisme, langkah, metrik terukur, batasan, dan relevansi kebijakan. Subak (UNESCO 2012), sasi, tumpang sari, pranata mangsa.",
};

const CATEGORIES = [...new Set(FARMING_PRACTICES.map((p) => p.category))];

export default function LahanPage() {
  const unesco = FARMING_PRACTICES.filter((p) => p.unesco);
  const withMetrics = FARMING_PRACTICES.filter((p) => p.metrics.length > 0);

  return (
    <div className="space-y-8">
      <Breadcrumb
        items={[
          { href: "/", label: "Beranda" },
          { label: "Pengetahuan Lahan" },
        ]}
      />

      <ModuleHeader
        hero="lahan"
        eyebrow="Ilmu dari tanah"
        title="Pengetahuan Lahan Nusantara"
        stats={[
          {
            value: FARMING_PRACTICES.length,
            label: "Praktik",
            hint: "terkurasi",
          },
          {
            value: unesco.length,
            label: "Diakui UNESCO",
            hint: "subak, sasi, dll.",
          },
          {
            value: withMetrics.length,
            label: "Punya metrik",
            hint: "angka terukur",
          },
          {
            value: new Set(FARMING_PRACTICES.map((p) => p.region)).size,
            label: "Wilayah",
            hint: "asal praktik",
          },
        ]}
      >
        Bahan baku jamu lahir dari tanah yang dikelola dengan cara tertentu.
        Halaman ini mendokumentasikan cara itu secara teknis — mekanisme,
        langkah kerja, angka yang pernah diukur beserta sumbernya, dan
        batasannya.
      </ModuleHeader>

      {/* ── Why this belongs in a pharmacopoeia ──────────────────────── */}
      <section
        aria-labelledby="mengapa"
        className="rounded-card border border-line/70 bg-white p-4 md:p-5"
      >
        <h2 id="mengapa" className="text-sm font-extrabold text-deep">
          Mengapa ini masuk kitab obat
        </h2>
        <div className="mt-2.5 grid gap-3 text-[12px] leading-relaxed text-ink/85 md:grid-cols-3">
          <p>
            <strong className="text-deep">Ketersediaan.</strong> Subak
            memastikan air sampai ke sawah; tanpa air, tidak ada kunyit yang
            bisa dipanen pada musim kemarau.
          </p>
          <p>
            <strong className="text-deep">Keragaman.</strong> Tumpang sari dan
            kebun talun menjaga banyak spesies tetap hidup dalam satu petak —
            bank plasma nutfah yang berjalan.
          </p>
          <p>
            <strong className="text-deep">Keberlanjutan.</strong> Sasi memaksa
            panen berhenti agar stok pulih. Farmakopoeia yang bahan bakunya
            habis bukan farmakopoeia.
          </p>
        </div>
      </section>

      <nav
        aria-label="Kategori praktik"
        className="rounded-card border border-line/70 bg-white p-3.5"
      >
        <p className="text-[10px] font-extrabold tracking-[0.16em] text-deep uppercase">
          Sepuluh kategori · pilih untuk membuka modulnya
        </p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <li key={c}>
              <Link
                href={`/lahan/kategori/${CATEGORY_SLUG[c] ?? ""}`}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-pill border border-line bg-white px-3 py-1 text-[11px] font-bold text-deep transition hover:border-leaf/60 hover:bg-cream"
              >
                {c}
                <span aria-hidden="true" className="text-leaf">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* ── Full entries ─────────────────────────────────────────────── */}
      <section aria-labelledby="katalog">
        <SectionHeading
          eyebrow="Katalog teknis"
          title={`${FARMING_PRACTICES.length} praktik non-destruktif`}
          description="Setiap entri menyertakan mekanisme, langkah, metrik bersumber, batasan jujur, dan relevansi kebijakan."
        />
        <h2 id="katalog" className="sr-only">
          Katalog praktik
        </h2>

        <div className="space-y-4">
          {FARMING_PRACTICES.map((p, idx) => {
            const citations = getCitations(p.citationIds);
            return (
              <article
                key={p.id}
                id={p.id}
                className="overflow-hidden rounded-card border border-line/80 bg-white"
              >
                <header
                  className={`flex flex-wrap items-start justify-between gap-2 px-4 py-3.5 ${
                    p.unesco
                      ? "border-b-2 border-gold/40 bg-gold-soft/25"
                      : "border-b border-line/60"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span
                        aria-hidden="true"
                        className="font-mono text-[11px] font-bold text-teal-deep"
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <h3 className="text-[16px] font-extrabold text-deep">
                        {p.name}
                      </h3>
                      {p.localName ? (
                        <span className="text-[11px] italic text-muted">
                          {p.localName}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {p.category} · {p.region} · {p.period}
                    </p>
                  </div>
                  {p.unesco ? (
                    <span className="nf-badge shrink-0 bg-gold text-deep">
                      UNESCO 2012
                    </span>
                  ) : null}
                </header>

                <div className="px-4 py-4">
                  <p className="text-[13px] leading-relaxed text-ink/85">
                    {p.description}
                  </p>

                  <div className="mt-3.5 grid gap-4 md:grid-cols-2">
                    <div>
                      <h4 className="text-[10px] font-extrabold tracking-[0.14em] text-leaf uppercase">
                        Mekanisme
                      </h4>
                      <p className="mt-1 text-[12px] leading-relaxed text-ink/80">
                        {p.mechanism}
                      </p>

                      <h4 className="mt-3 text-[10px] font-extrabold tracking-[0.14em] text-leaf uppercase">
                        Langkah kerja
                      </h4>
                      <ol className="mt-1 space-y-1">
                        {p.steps.map((s, i) => (
                          <li
                            key={s}
                            className="flex gap-2 text-[12px] leading-snug text-ink/85"
                          >
                            <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-deep font-mono text-[9px] font-bold text-white">
                              {i + 1}
                            </span>
                            {s}
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div>
                      {p.metrics.length > 0 ? (
                        <>
                          <h4 className="text-[10px] font-extrabold tracking-[0.14em] text-leaf uppercase">
                            Metrik terukur
                          </h4>
                          <dl className="mt-1 space-y-2">
                            {p.metrics.map((m) => (
                              <div
                                key={m.label}
                                className="rounded-lg bg-cream/80 px-2.5 py-2"
                              >
                                <dt className="text-[10px] font-bold text-muted">
                                  {m.label}
                                </dt>
                                <dd className="text-[13px] font-extrabold text-deep">
                                  {m.value}
                                  {m.unit ? (
                                    <span className="ml-1 text-[10px] font-normal text-muted">
                                      {m.unit}
                                    </span>
                                  ) : null}
                                </dd>
                                <dd className="mt-0.5 text-[10px] leading-snug text-muted/85">
                                  Sumber: {m.source}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        </>
                      ) : (
                        <p className="rounded-lg bg-cream/80 px-2.5 py-2 text-[11px] leading-snug text-muted">
                          Belum ada angka terukur yang dapat kami kutip untuk
                          praktik ini. Kami tidak mengarangnya.
                        </p>
                      )}

                      <h4 className="mt-3 text-[10px] font-extrabold tracking-[0.14em] text-danger uppercase">
                        Batasan
                      </h4>
                      <ul className="mt-1 space-y-1">
                        {p.limits.map((l) => (
                          <li
                            key={l}
                            className="flex gap-1.5 text-[11px] leading-snug text-muted"
                          >
                            <span aria-hidden="true" className="text-danger">
                              −
                            </span>
                            {l}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-3.5 border-t border-line/60 pt-3">
                    <h4 className="text-[10px] font-extrabold tracking-[0.14em] text-deep uppercase">
                      Relevansi hari ini
                    </h4>
                    <p className="mt-1 text-[12px] leading-relaxed text-ink/85">
                      {p.modernRelevance}
                    </p>
                    <p className="mt-1.5 text-[11px] leading-snug text-muted italic">
                      {p.evidence}
                    </p>
                    {p.unescoDetail ? (
                      <p className="mt-1 font-mono text-[10px] text-teal-deep">
                        {p.unescoDetail}
                      </p>
                    ) : null}
                    <div className="mt-2 flex flex-wrap gap-1">
                      {citations.map((c) => (
                        <TierBadge
                          key={c.id}
                          tier={c.evidenceTier}
                          label={c.title}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1">
                    {p.plantedWith.map((t) => (
                      <span
                        key={t}
                        className="rounded-pill bg-cream px-2 py-0.5 text-[10px] text-muted"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* ── Policy brief ─────────────────────────────────────────────── */}
      <section
        aria-labelledby="kebijakan"
        className="rounded-card border border-line/70 bg-cream/70 p-4 md:p-5"
      >
        <SectionHeading
          eyebrow="Ringkasan kebijakan"
          title="Apa yang bisa diambil pemerintah dari halaman ini"
        />
        <ol className="space-y-2.5">
          {[
            {
              n: "01",
              t: "Subak sebagai model tata kelola irigasi",
              d: "Prinsip 'hilir dulu' dan sanksi kolektif dapat diterapkan pada daerah irigasi di luar Bali tanpa mengimpor seremonialnya. Yang dibutuhkan adalah kelembagaan petani yang berbadan hukum, bukan hanya saluran beton.",
            },
            {
              n: "02",
              t: "Sasi sebagai instrumen konservasi perairan",
              d: "Banyak sasi berjalan tanpa dasar hukum formal. Pengakuan dalam KKPD dan peraturan desa akan memberi payung tanpa mengambil kewenangan adat.",
            },
            {
              n: "03",
              t: "Pranata mangsa sebagai data fenologi",
              d: "Penanda mangsa adalah deret waktu pengamatan ratusan tahun. Digabung dengan prakiraan BMKG, ia bisa memperbaiki kalender tanam daerah yang selama ini memakai rata-rata nasional.",
            },
            {
              n: "04",
              t: "Agroforestri untuk kredit karbon",
              d: "Kebun talun dan tumpang sari menyimpan karbon dalam biomassa. Dengan metode pengukuran yang diterima, keduanya dapat masuk skema nilai ekonomi karbon.",
            },
            {
              n: "05",
              t: "PHT untuk kepatuhan residu ekspor",
              d: "Ambang batas residu pasar Eropa sulit dipenuhi dengan penyemprotan rutin. Refugia dan musuh alami adalah jalur termurah menuju kepatuhan.",
            },
          ].map((x) => (
            <li key={x.n} className="flex gap-3">
              <span className="font-mono text-[11px] font-extrabold text-teal-deep">
                {x.n}
              </span>
              <div>
                <p className="text-[13px] font-extrabold text-deep">{x.t}</p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
                  {x.d}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Method note ──────────────────────────────────────────────── */}
      <section className="rounded-card border border-line/70 bg-white p-4">
        <h2 className="text-sm font-extrabold text-deep">Catatan metode</h2>
        <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
          Angka pada halaman ini hanya dicantumkan bila ada sumber yang dapat
          ditunjuk. Bila tidak ada, kolomnya dibiarkan kosong dan dinyatakan
          kosong. Rentang angka (misalnya 30–50%) mencerminkan variasi
          antarlokasi, bukan ketidakpastian retoris. Untuk praktik yang belum
          punya pengukuran formal, kami menulis &ldquo;belum ada angka
          terukur&rdquo; alih-alih memperkirakan.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/kitab" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
            Monograf flora
          </Link>
          <Link href="/tania" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
            Harga & budidaya
          </Link>
          <Link href="/mitra" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
            Pendanaan usaha tani
          </Link>
        </div>
      </section>
    </div>
  );
}
