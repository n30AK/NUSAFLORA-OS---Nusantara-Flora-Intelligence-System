import type { Metadata } from "next";
import {
  FUNDERS,
  FUNDER_CATEGORY_LABEL,
  FUNDER_DISCLAIMER,
  type FunderCategory,
} from "@/lib/codex/funders";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { SectionHeading } from "@/components/codex/CodexUI";

export const metadata: Metadata = {
  title: "Direktori Pendanaan — Mitra Pembiayaan",
  description:
    "Program pendanaan nyata untuk usaha berbasis flora Nusantara: KUR, LPDB KUMKM, IFC, impact VC, hibah, dan crowdfunding. Tanpa klaim kemitraan.",
};

const ORDER: readonly FunderCategory[] = [
  "government",
  "development_finance",
  "impact_vc",
  "accelerator",
  "grant",
  "corporate",
  "crowdfunding",
];

export default function MitraPage() {
  const grouped = ORDER.map((cat) => ({
    cat,
    label: FUNDER_CATEGORY_LABEL[cat],
    items: FUNDERS.filter((f) => f.category === cat),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="space-y-7">
      <Breadcrumb
        items={[{ href: "/", label: "Beranda" }, { label: "Pendanaan" }]}
      />

      <ModuleHeader
        hero="default"
        eyebrow="Akses pembiayaan"
        title="Direktori pendanaan untuk usaha flora"
        stats={[
          { value: FUNDERS.length, label: "Program", hint: "benar-benar ada" },
          {
            value: new Set(FUNDERS.flatMap((f) => f.stage)).size,
            label: "Tahap",
            hint: "dari awal",
          },
          {
            value: new Set(FUNDERS.map((f) => f.category)).size,
            label: "Kategori",
            hint: "hibah, kredit, modal",
          },
          {
            value: "0",
            label: "Klaim kemitraan",
            hint: "kami hanya mengarahkan",
          },
        ]}
      >
        Inilah pihak ketiga yang benar-benar ada dan membiayai usaha seperti
        Anda — dari kredit bersubsidi pemerintah sampai modal ventura dan hibah
        internasional. Kami mengumpulkannya, menjelaskan tahap dan tiketnya, dan
        mengarahkan Anda ke situs resminya. Tidak ada pernyataan bahwa kami
        mitra mereka.
      </ModuleHeader>

      <div className="rounded-card border-2 border-warn/40 bg-warn-soft/40 p-4">
        <p className="text-[13px] font-extrabold text-deep">
          <span aria-hidden="true">⚠</span> Baca ini sebelum menghubungi siapa
          pun
        </p>
        <p className="mt-1.5 text-[12px] leading-relaxed text-ink/85">
          {FUNDER_DISCLAIMER}
        </p>
        <dl className="mt-2.5 grid gap-1.5 sm:grid-cols-3">
          <div>
            <dt className="text-[9px] font-extrabold tracking-wide text-muted uppercase">
              Hubungan kami
            </dt>
            <dd className="text-[12px] font-bold text-deep">
              Tidak ada afiliasi
            </dd>
          </div>
          <div>
            <dt className="text-[9px] font-extrabold tracking-wide text-muted uppercase">
              Komisi
            </dt>
            <dd className="text-[12px] font-bold text-deep">Tidak ada biaya</dd>
          </div>
          <div>
            <dt className="text-[9px] font-extrabold tracking-wide text-muted uppercase">
              Jaminan lolos
            </dt>
            <dd className="text-[12px] font-bold text-deep">Tidak ada</dd>
          </div>
        </dl>
      </div>

      <section aria-labelledby="mulai">
        <SectionHeading
          eyebrow="Urutan praktis"
          title="Dari mana mulai, tergantung tahap Anda"
        />
        <h2 id="mulai" className="sr-only">
          Panduan tahap
        </h2>
        <ol className="grid gap-3 md:grid-cols-3">
          {[
            {
              n: "01",
              t: "Belum berbadan hukum",
              d: "Mulai dari kredit kelompok ultra-mikro (PNM Mekaar), pembiayaan koperasi, atau crowdfunding untuk program pelestarian. Entitas hukum menyusul.",
            },
            {
              n: "02",
              t: "Sudah ada PT/Koperasi",
              d: "KUR dan LPDB KUMKM untuk modal kerja. Untuk ekspansi agribisnis, akselerator membuka jaringan investor tahap awal.",
            },
            {
              n: "03",
              t: "Siap skala",
              d: "Impact VC dan lembaga pembangunan (IFC) masuk ketika dampak terukur dan unit economics sudah terbukti.",
            },
          ].map((s) => (
            <li
              key={s.n}
              className="rounded-card border border-line/80 bg-white p-4"
            >
              <p className="font-mono text-xs font-extrabold text-teal-deep">
                {s.n}
              </p>
              <h3 className="mt-1 text-sm font-extrabold text-deep">{s.t}</h3>
              <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
                {s.d}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {grouped.map((g) => (
        <section key={g.cat} aria-labelledby={`kat-${g.cat}`}>
          <h2
            id={`kat-${g.cat}`}
            className="mb-2.5 flex items-center gap-2 text-sm font-extrabold text-deep"
          >
            {g.label}
            <span className="nf-badge bg-line/50 text-deep">
              {g.items.length}
            </span>
          </h2>
          <ul className="space-y-2.5">
            {g.items.map((f) => (
              <li
                key={f.id}
                className="rounded-card border border-line/80 bg-white p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-extrabold text-deep">
                      {f.name}
                    </h3>
                    <p className="text-[11px] text-muted">{f.legalName}</p>
                  </div>
                  <a
                    href={f.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 rounded-pill border border-leaf/40 px-3 py-1 text-[11px] font-extrabold text-leaf transition hover:bg-leaf/5"
                  >
                    Situs resmi ↗
                  </a>
                </div>

                <dl className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <dt className="text-[9px] font-extrabold tracking-wide text-muted uppercase">
                      Tahap
                    </dt>
                    <dd className="text-[12px] leading-snug text-ink/85">
                      {f.stage.join(", ")}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[9px] font-extrabold tracking-wide text-muted uppercase">
                      Kisaran tiket
                    </dt>
                    <dd className="text-[12px] leading-snug text-ink/85">
                      {f.ticket}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[9px] font-extrabold tracking-wide text-muted uppercase">
                      Instrumen
                    </dt>
                    <dd className="text-[12px] leading-snug text-ink/85">
                      {f.instrument.join(", ")}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[9px] font-extrabold tracking-wide text-muted uppercase">
                      Fokus
                    </dt>
                    <dd className="text-[12px] leading-snug text-ink/85">
                      {f.focus.join(", ")}
                    </dd>
                  </div>
                </dl>

                <p className="mt-2 text-[12px] leading-relaxed text-ink/80">
                  {f.notes}
                </p>

                <p className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-muted">
                  <span className="nf-badge bg-cream text-muted">
                    Tanpa afiliasi
                  </span>
                  <span>{f.country}</span>
                  <span aria-hidden="true">·</span>
                  <span>Dibaca {f.verifiedOn}</span>
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="rounded-card border border-line/70 bg-cream/60 p-4">
        <h2 className="text-sm font-extrabold text-deep">
          Yang tidak kami lakukan
        </h2>
        <ul className="mt-2 space-y-1.5">
          {[
            "Kami tidak menandatangani perjanjian dengan lembaga mana pun di halaman ini.",
            "Kami tidak memungut biaya pengantar, komisi, atau fee aplikasi.",
            "Kami tidak menjanjikan Anda akan lolos seleksi.",
            "Kami tidak menampilkan program yang sudah tidak aktif — tetapi syarat bisa berubah, jadi selalu periksa situs resminya.",
          ].map((t) => (
            <li
              key={t}
              className="flex gap-2 text-[12px] leading-relaxed text-ink/85"
            >
              <span aria-hidden="true" className="text-muted">
                ×
              </span>
              {t}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
