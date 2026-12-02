import type { Metadata } from "next";
import Link from "next/link";
import { AGRONOMY, CULTIVATION_STATS } from "@/lib/codex/cultivation";
import { FLORA_BY_ID } from "@/lib/codex/flora";
import { getManuscript } from "@/lib/codex";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { SectionHeading } from "@/components/codex/CodexUI";

export const metadata: Metadata = {
  title: "Cara Budidaya Tanaman Obat — Panduan Bersitasi",
  description:
    "Panduan budidaya tanaman obat Nusantara: ketinggian, curah hujan, jarak tanam, pemupukan, umur panen, dan pascapanen — setiap angka bersumber dari Balittro, Kementan, atau BPS.",
};

const DIFF_STYLE: Record<string, string> = {
  mudah: "bg-ok-soft text-ok",
  sedang: "bg-warn-soft text-warn",
  sulit: "bg-danger-soft text-danger",
};

export default function BudidayaPage() {
  return (
    <div className="space-y-7">
      <Breadcrumb items={[{ href: "/", label: "Beranda" }, { label: "Budidaya" }]} />

      <header>
        <p className="mb-1.5 text-[10px] font-extrabold tracking-[0.28em] text-leaf uppercase">
          Dari kebun ke simplisia
        </p>
        <h1 className="text-balance text-2xl font-extrabold text-deep md:text-3xl">
          Cara membudidayakan tanaman obat
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Mengetahui khasiat tanpa mengetahui cara menanamnya hanya berguna bagi orang yang sudah
          punya kebun. Halaman ini menurunkan setiap angka agronomi ke sumber yang bisa Anda periksa
          sendiri — Balittro, Kementerian Pertanian, dan BPS.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { v: CULTIVATION_STATS.documented, l: "Spesies terpandu" },
          { v: CULTIVATION_STATS.byDifficulty.mudah, l: "Tingkat mudah" },
          { v: CULTIVATION_STATS.byDifficulty.sedang, l: "Tingkat sedang" },
          {
            v: CULTIVATION_STATS.shortCycleRangeDays
              ? `${Math.round(CULTIVATION_STATS.shortCycleRangeDays.min / 30)}–${Math.round(
                  CULTIVATION_STATS.shortCycleRangeDays.max / 30,
                )} bln`
              : "—",
            l: "Panen tanaman semusim",
          },
        ].map((s) => (
          <div key={s.l} className="rounded-card border border-line/80 bg-white p-3">
            <p className="font-mono text-xl font-extrabold tabular-nums text-deep">{s.v}</p>
            <p className="text-[10px] font-bold tracking-wide text-muted uppercase">{s.l}</p>
          </div>
        ))}
      </div>

      <div className="rounded-card border-2 border-warn/40 bg-warn-soft/40 p-4">
        <p className="text-[12px] font-extrabold text-deep">
          <span aria-hidden="true">⚠</span> Bila sumber berbeda, kami catat rentangnya
        </p>
        <p className="mt-1.5 text-[12px] leading-relaxed text-ink/85">
          Jarak tanam kunyit, misalnya, tercatat 40 × 40 cm di satu pedoman dan 50 × 60 cm di
          pedoman lain. Kami tidak memilih angka yang paling mengesankan — kami menampilkan rentang
          dan menyebut kondisi tanah yang membuat angka itu berlaku. Angka yang tidak dapat kami
          verifikasi ditulis <em>belum terverifikasi</em>, bukan dikarang.
        </p>
      </div>

      <SectionHeading
        eyebrow="Panduan"
        title={`${AGRONOMY.length} spesies dengan panduan budidaya`}
        description="Klik satu spesies untuk ketinggian, jarak tanam, pemupukan, umur panen, pascapanen, dan jebakan yang paling sering menggagalkan panen."
      />

      <ul className="grid gap-3 md:grid-cols-2">
        {AGRONOMY.map((a) => {
          const f = FLORA_BY_ID[a.floraId];
          if (!f) return null;
          return (
            <li key={a.floraId}>
              <Link
                href={`/budidaya/${a.floraId}`}
                className="group flex h-full flex-col rounded-card border border-line/80 bg-white p-4 transition hover:-translate-y-0.5 hover:border-leaf/50 hover:shadow-card"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-extrabold text-deep group-hover:text-leaf">
                      {f.commonName}
                    </h2>
                    <p className="text-[11px] italic text-muted">{f.scientificName}</p>
                  </div>
                  <span className={`nf-badge shrink-0 ${DIFF_STYLE[a.difficulty]}`}>
                    {a.difficulty}
                  </span>
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
                  <div>
                    <dt className="text-muted">Ketinggian</dt>
                    <dd className="font-bold text-deep">
                      {a.altitude ? `${a.altitude.min}–${a.altitude.max} m dpl` : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Umur panen</dt>
                    <dd className="font-bold text-deep">
                      {a.harvestDays
                        ? a.harvestDays.max > 730
                          ? `± ${(a.harvestDays.min / 365).toFixed(1)}–${(a.harvestDays.max / 365).toFixed(0)} tahun`
                          : `${a.harvestDays.min}–${a.harvestDays.max} hari`
                        : a.doNotCultivate
                          ? "tidak dipanen"
                          : "belum terverifikasi"}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-muted">Jarak tanam</dt>
                    <dd className="font-bold leading-snug text-deep">
                      {a.doNotCultivate ? "tidak dianjurkan ditanam" : (a.spacing ?? "belum terverifikasi")}
                    </dd>
                  </div>
                </dl>

                <p className="mt-3 border-t border-line/60 pt-2 text-[10px] text-muted">
                  {a.citationIds
                    .map((id) => getManuscript(id)?.title ?? id)
                    .join(" · ")}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>

      <section className="rounded-card border border-line/70 bg-cream/60 p-4">
        <h2 className="text-sm font-extrabold text-deep">Mengapa baru enam spesies?</h2>
        <p className="mt-1.5 text-[12px] leading-relaxed text-ink/85">
          Karena hanya enam yang panduan budidayanya dapat kami tautkan ke pedoman resmi atau
          publikasi Balittro. Spesies lain di korpus — kecubung, cendana, anggrek bulan, jati, pule —
          belum punya SOP budidaya terbuka yang setara. Menuliskan panduan untuk mereka berarti
          mengarang, dan kebun yang gagal karena panduan karangan lebih buruk daripada kebun yang
          tidak pernah dimulai.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/lahan" className="nf-btn-ghost min-h-9 px-3 text-[11px]">
            Praktik lahan lestari
          </Link>
          <Link href="/sebaran" className="nf-btn-ghost min-h-9 px-3 text-[11px]">
            Sebaran & produksi
          </Link>
          <Link href="/kitab" className="nf-btn-ghost min-h-9 px-3 text-[11px]">
            Monograf flora
          </Link>
        </div>
      </section>
    </div>
  );
}
