import type { Metadata } from "next";
import Link from "next/link";
import { FARMING_PRACTICES, getCitations } from "@/lib/codex";
import { SectionHeading, TierBadge } from "@/components/codex/CodexUI";

export const metadata: Metadata = {
  title: "Pengetahuan Lahan — Pertanian Nusantara",
  description:
    "Subak, tumpang sari, sasi, pranata mangsa, terasering, kompos, dan pengendalian hama hayati — kearifan pertanian yang terbukti dan dapat dirujuk.",
};

export default function LahanPage() {
  const unesco = FARMING_PRACTICES.filter((p) => p.unesco);

  return (
    <div className="space-y-7">
      <header className="rounded-card border border-line/70 bg-gradient-to-br from-[#0B3D2E] via-[#123f2f] to-[#1B7A4D] px-5 py-7 text-white md:px-8 md:py-9">
        <p className="mb-2 text-[10px] font-extrabold tracking-[0.3em] text-gold uppercase">
          Ilmu dari sawah
        </p>
        <h1 className="text-balance text-2xl font-extrabold leading-tight md:text-[2.1rem]">
          Pengetahuan Lahan Nusantara
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/75">
          Selama berabad-abad petani Nusantara mengelola air, tanah, dan hama tanpa
          merusak ekosistem. Pengetahuan itu bukan nostalgia — sebagian sudah diakui
          UNESCO dan FAO, dan bisa dijadikan dasar kebijakan hari ini.
        </p>
        <div className="mt-5 grid grid-cols-3 gap-2">
          {[
            { v: FARMING_PRACTICES.length, l: "Praktik terkurasi" },
            { v: unesco.length, l: "Diakui UNESCO" },
            { v: new Set(FARMING_PRACTICES.map((p) => p.region)).size, l: "Wilayah asal" },
          ].map((s) => (
            <div key={s.l} className="rounded-xl border border-white/15 bg-white/5 px-3 py-2.5">
              <p className="font-mono text-xl font-extrabold tabular-nums text-gold">{s.v}</p>
              <p className="text-[10px] font-bold tracking-wide text-white/60 uppercase">{s.l}</p>
            </div>
          ))}
        </div>
      </header>

      {unesco.length > 0 ? (
        <section aria-labelledby="diakui">
          <SectionHeading
            eyebrow="Pengakuan internasional"
            title="Sudah diakui dunia"
            description="Subak Bali terdaftar di Daftar Warisan Dunia UNESCO sejak 2012 — bukan karena indah, tetapi karena sistem irigasi komunalnya terbukti bertahan."
          />
          <h2 id="diakui" className="sr-only">Praktik yang diakui</h2>
          <ul className="space-y-3">
            {unesco.map((p) => (
              <li key={p.id} className="rounded-card border-2 border-gold/40 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold text-deep">{p.name}</h3>
                    <p className="text-xs text-muted">{p.category} · {p.region}</p>
                  </div>
                  <span className="nf-badge bg-gold text-deep">UNESCO 2012</span>
                </div>
                <p className="mt-2 text-[13px] leading-relaxed text-ink/85">{p.description}</p>
                <p className="mt-2 rounded-lg bg-cream px-2.5 py-1.5 text-[12px] leading-snug text-ink/80">
                  <strong className="text-deep">Mekanisme:</strong> {p.mechanism}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="semua-praktik">
        <SectionHeading
          eyebrow="Katalog lengkap"
          title={`${FARMING_PRACTICES.length} praktik non-destruktif`}
          description="Setiap praktik disertai mekanisme kerja, manfaat iklim, dan dasar pengakuan."
        />
        <h2 id="semua-praktik" className="sr-only">Semua praktik</h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {FARMING_PRACTICES.map((p) => {
            const citations = getCitations(p.citationIds);
            return (
              <li key={p.id} className="flex flex-col rounded-card border border-line/80 bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-extrabold text-deep">{p.name}</h3>
                    <p className="text-[11px] text-muted">{p.category} · {p.region}</p>
                  </div>
                  {p.unesco ? <span className="nf-badge bg-gold-soft text-deep">UNESCO</span> : null}
                </div>

                <p className="mt-2 text-[12px] leading-relaxed text-ink/80">{p.description}</p>

                <dl className="mt-2.5 space-y-2 border-t border-line/60 pt-2.5">
                  <div>
                    <dt className="text-[9px] font-extrabold tracking-wide text-muted uppercase">Mekanisme</dt>
                    <dd className="text-[12px] leading-snug text-ink/85">{p.mechanism}</dd>
                  </div>
                  <div>
                    <dt className="text-[9px] font-extrabold tracking-wide text-muted uppercase">Manfaat iklim</dt>
                    <dd className="text-[12px] leading-snug text-ink/85">{p.climateBenefit}</dd>
                  </div>
                </dl>

                <p className="mt-auto pt-2.5 text-[11px] leading-snug text-muted italic">{p.evidence}</p>

                <div className="mt-2 flex flex-wrap gap-1">
                  {citations.map((c) => (
                    <TierBadge key={c.id} tier={c.evidenceTier} label={c.title} />
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-card border border-leaf/25 bg-leaf/5 p-4">
        <h2 className="text-sm font-extrabold text-deep">Mengapa ini masuk aplikasi obat?</h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-ink/85">
          Bahan baku jamu lahir dari tanah yang dikelola dengan cara tertentu. Subak menjaga
          ketersediaan air; tumpang sari menjaga keragaman bahan; sasi menjaga stok agar
          tidak habis dipanen. Tanpa praktik ini, kitab obat berhenti menjadi kenyataan.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/tania" className="nf-btn-ghost min-h-10 px-3.5 text-xs">NUSA-TANIA (harga & budidaya)</Link>
          <Link href="/mitra" className="nf-btn-ghost min-h-10 px-3.5 text-xs">Pendanaan usaha tani</Link>
          <Link href="/kitab" className="nf-btn-ghost min-h-10 px-3.5 text-xs">Monograf flora</Link>
        </div>
      </section>
    </div>
  );
}
