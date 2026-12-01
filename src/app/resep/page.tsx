import type { Metadata } from "next";
import Link from "next/link";
import { getManuscript, RECIPES } from "@/lib/codex";
import { auditRecipe } from "@/lib/agents/orchestrator";
import { SectionHeading, VerdictPill } from "@/components/codex/CodexUI";

export const metadata: Metadata = {
  title: "Resep & Ramuan",
  description:
    "Resep jamu dari Serat Centhini, Serat Kawruh, lontar usada Bali, dan Kitab Tibb Melayu — dengan status bukti yang eksplisit.",
};

const STATUS_COPY: Record<string, { label: string; cls: string }> = {
  traditional_only: { label: "Tradisional saja", cls: "bg-line/50 text-deep" },
  preclinical: { label: "Pra-klinis", cls: "bg-info-soft text-info" },
  clinical_early: { label: "Klinis awal", cls: "bg-warn-soft text-warn" },
  clinical_supported: { label: "Didukung klinis", cls: "bg-ok-soft text-ok" },
};

export default function ResepPage() {
  return (
    <div className="space-y-6">
      <header>
        <p className="mb-1.5 text-[10px] font-extrabold tracking-[0.28em] text-leaf uppercase">
          Warisan tertulis
        </p>
        <h1 className="text-balance text-2xl font-extrabold text-deep md:text-3xl">
          Resep & Ramuan Nusantara
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Setiap resep adalah kutipan dari naskah yang dapat ditelusuri. Kami tidak
          memperindah, tidak menambah bahan yang tidak ada di naskah, dan tidak menaikkan
          status bukti. Resep bukan resep dokter.
        </p>
      </header>

      <div className="rounded-card border border-warn/30 bg-warn-soft/40 p-3.5">
        <p className="text-[12px] font-bold leading-relaxed text-deep">
          <span aria-hidden="true">⚠</span> Belum ada satu pun resep di sini yang punya uji
          klinis khusus untuk kombinasi resepnya. Itu bukan kegagalan — itu fakta yang harus
          Anda tahu sebelum mencoba.
        </p>
      </div>

      <SectionHeading
        eyebrow="Katalog"
        title={`${RECIPES.length} resep terkurasi`}
        description="Diurutkan menurut naskah sumber. Buka detail untuk melihat kutipan asli, dosis historis, dan hasil audit multi-agen."
      />

      <ul className="grid gap-3 md:grid-cols-2">
        {RECIPES.map((r) => {
          const m = getManuscript(r.manuscriptId);
          const audit = auditRecipe(r.id);
          const status = STATUS_COPY[r.clinicalStatus] ?? STATUS_COPY.traditional_only;
          return (
            <li key={r.id}>
              <Link
                href={`/resep/${r.id}`}
                className="group flex h-full flex-col rounded-card border border-line/80 bg-white p-4 transition hover:-translate-y-0.5 hover:border-leaf/50 hover:shadow-card"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-extrabold text-deep group-hover:text-leaf">
                      {r.title}
                    </h2>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {m?.title}
                      {m?.yearApprox ? ` · ± ${m.yearApprox}` : ""}
                    </p>
                  </div>
                  <span className={`nf-badge shrink-0 ${status?.cls}`}>{status?.label}</span>
                </div>

                <p className="mt-2 text-[13px] leading-snug text-ink/85">
                  <strong className="font-bold text-deep">Indikasi tradisional:</strong>{" "}
                  {r.indication}
                </p>

                <p className="mt-1.5 text-[12px] text-muted">
                  {r.ingredients.map((i) => i.name).join(" · ")}
                </p>

                <div className="mt-auto flex items-center gap-2 pt-3">
                  <VerdictPill verdict={audit.verdict} />
                  <span className="text-[11px] text-muted">{r.regionalContext}</span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      <section className="rounded-card border border-line/70 bg-white p-4">
        <h2 className="text-sm font-extrabold text-deep">Apa arti label status bukti?</h2>
        <dl className="mt-2.5 space-y-2">
          {[
            {
              k: "Tradisional saja",
              v: "Resep tercatat dalam naskah atau praktik lisan. Belum ada uji laboratorium modern maupun uji klinis untuk kombinasi resep ini.",
            },
            {
              k: "Pra-klinis",
              v: "Ada penelitian laboratorium atau hewan pada bahan utamanya, tetapi belum ada uji pada manusia untuk resep ini.",
            },
            {
              k: "Klinis awal",
              v: "Ada studi kecil pada manusia, biasanya pada satu bahan tunggal — bukan pada resep gabungan.",
            },
            {
              k: "Didukung klinis",
              v: "Ada uji klinis terkontrol yang mendukung klaim. Belum ada resep di korpus ini yang mencapai tingkat ini.",
            },
          ].map((x) => (
            <div key={x.k} className="border-l-2 border-line pl-2.5">
              <dt className="text-[12px] font-extrabold text-deep">{x.k}</dt>
              <dd className="mt-0.5 text-[12px] leading-relaxed text-ink/80">{x.v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
