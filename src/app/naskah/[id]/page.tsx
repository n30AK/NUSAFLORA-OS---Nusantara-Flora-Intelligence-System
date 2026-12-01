import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  MANUSCRIPTS,
  getManuscript,
  getRecipesForManuscript,
  getCitations,
} from "@/lib/codex";
import { auditRecipe } from "@/lib/agents/orchestrator";
import { SectionHeading, TierBadge, VerdictPill } from "@/components/codex/CodexUI";

export const revalidate = 3600;

export function generateStaticParams() {
  return MANUSCRIPTS.map((m) => ({ id: m.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const m = getManuscript(id);
  if (!m) return { title: "Naskah tidak ditemukan" };
  return { title: m.title, description: m.summary };
}

export default async function NaskahDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const manuscript = getManuscript(id);
  if (!manuscript) notFound();

  const recipes = getRecipesForManuscript(manuscript.id);
  const citations = getCitations([...new Set(recipes.flatMap((r) => r.citationIds))]);

  return (
    <article className="space-y-7">
      <nav aria-label="Remah roti" className="text-xs text-muted">
        <Link href="/naskah" className="font-semibold hover:text-leaf">
          Naskah
        </Link>
        <span aria-hidden="true" className="mx-1.5">/</span>
        <span className="text-ink">{manuscript.title}</span>
      </nav>

      <header className="rounded-card border border-line/70 bg-white p-5 md:p-7">
        <p className="text-[10px] font-extrabold tracking-[0.24em] text-leaf uppercase">
          {manuscript.kind.replace(/-/g, " ")}
        </p>
        <h1 className="mt-1.5 text-balance text-2xl font-extrabold leading-tight text-deep md:text-3xl">
          {manuscript.title}
        </h1>
        {manuscript.alternateTitles.length > 0 ? (
          <p className="mt-1 text-sm italic text-muted">
            juga dikenal: {manuscript.alternateTitles.join(" · ")}
          </p>
        ) : null}

        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { l: "Era", v: manuscript.era },
            { l: "Tarikh", v: manuscript.yearApprox ? `± ${manuscript.yearApprox}` : "Tidak pasti" },
            { l: "Bahasa", v: manuscript.language },
            { l: "Aksara", v: manuscript.script },
          ].map((x) => (
            <div key={x.l}>
              <dt className="text-[10px] font-extrabold tracking-wide text-muted uppercase">{x.l}</dt>
              <dd className="mt-0.5 text-[13px] font-semibold leading-snug text-deep">{x.v}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-5 max-w-3xl text-[14px] leading-relaxed text-ink/85">{manuscript.summary}</p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          <span className="nf-badge bg-line/50 text-deep">{manuscript.originRegion}</span>
          {manuscript.digitized ? (
            <span className="nf-badge bg-ok-soft text-ok">Telah didigitalkan</span>
          ) : (
            <span className="nf-badge bg-warn-soft text-warn">Akses terbatas</span>
          )}
          {manuscript.recipeCount ? (
            <span className="nf-badge bg-gold-soft text-deep">
              ± {manuscript.recipeCount.toLocaleString("id-ID")} resep
            </span>
          ) : null}
          {manuscript.plantCount ? (
            <span className="nf-badge bg-leaf/10 text-leaf">{manuscript.plantCount} jenis tumbuhan</span>
          ) : null}
        </div>
      </header>

      <section className="rounded-card border border-line/70 bg-cream/60 p-4">
        <p className="text-[11px] font-extrabold tracking-[0.16em] text-leaf uppercase">
          Kustodian & Akses
        </p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-ink/85">
          <strong className="text-deep">{manuscript.custodian}</strong> — {manuscript.accessNote}.
          {" "}
          NUSAFLORA hanya menampilkan kutipan yang sudah dipublikasikan atau yang diizinkan
          untuk dikutip. Isi ritual dan resep sakral tidak disalin.
        </p>
        {manuscript.sourceUrl ? (
          <a
            href={manuscript.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-xs font-extrabold text-leaf underline underline-offset-2"
          >
            Sumber digitalisasi ↗
          </a>
        ) : null}
      </section>

      <section aria-labelledby="resep-naskah">
        <SectionHeading
          eyebrow="Kutipan"
          title="Resep yang dikurasi dari naskah ini"
          description="Setiap resep disertai status bukti. Tidak ada yang dinaikkan statusnya menjadi 'terbukti' tanpa uji klinis."
        />
        <h2 id="resep-naskah" className="sr-only">
          Daftar resep
        </h2>
        {recipes.length === 0 ? (
          <div className="rounded-card border border-dashed border-line bg-white/60 p-6 text-center">
            <p className="text-sm font-bold text-deep">Belum ada resep terkurasi individu</p>
            <p className="mx-auto mt-1 max-w-md text-xs text-muted">
              Naskah ini tercatat dalam korpus dan menjadi rujukan sejarah, tetapi kutipan
              resepnya belum diverifikasi baris per baris oleh kurator kami.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {recipes.map((r) => {
              const audit = auditRecipe(r.id);
              return (
                <li key={r.id} className="rounded-card border border-line/80 bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-extrabold text-deep">{r.title}</h3>
                      <p className="text-xs text-muted">{r.indication}</p>
                    </div>
                    <VerdictPill verdict={audit.verdict} />
                  </div>

                  {r.mantra ? (
                    <blockquote className="mt-3 border-l-2 border-gold pl-3 font-serif text-[13px] leading-relaxed text-deep/90 italic">
                      &ldquo;{r.mantra}&rdquo;
                      <footer className="mt-1 not-italic font-sans text-[10px] font-bold tracking-wide text-muted uppercase">
                        Kutipan mantra · {r.regionalContext}
                      </footer>
                    </blockquote>
                  ) : null}

                  <dl className="mt-3 grid gap-2.5 sm:grid-cols-3">
                    <div>
                      <dt className="text-[10px] font-extrabold tracking-wide text-muted uppercase">Bahan</dt>
                      <dd className="mt-0.5 text-[12px] leading-snug text-ink/85">
                        {r.ingredients.map((i) => `${i.name}${i.note ? ` (${i.note})` : ""}`).join(", ")}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-extrabold tracking-wide text-muted uppercase">Cara</dt>
                      <dd className="mt-0.5 text-[12px] leading-snug text-ink/85">
                        {r.preparation.join(" → ")}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-extrabold tracking-wide text-muted uppercase">Status</dt>
                      <dd className="mt-0.5 text-[12px] leading-snug text-ink/85">
                        {r.clinicalStatus === "traditional_only"
                          ? "Tradisional — belum ada uji klinis"
                          : "Pra-klinis — dukungan laboratorium"}
                      </dd>
                    </div>
                  </dl>

                  <p className="mt-2.5 text-[12px] leading-relaxed text-muted">{r.dosage}</p>
                  <p className="mt-1.5 rounded-lg bg-cream px-2.5 py-1.5 text-[11px] leading-snug text-muted">
                    {r.notes}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {r.citationIds.map((cid) => {
                      const c = citations.find((x) => x.id === cid);
                      return c ? <TierBadge key={cid} tier={c.evidenceTier} label={c.title} /> : null;
                    })}
                    <Link
                      href={`/resep/${r.id}`}
                      className="ml-auto text-xs font-extrabold text-leaf underline underline-offset-2"
                    >
                      Detail resep →
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {citations.length > 0 ? (
        <section aria-labelledby="sitasi-naskah" className="rounded-card border border-line/70 bg-white p-4">
          <h2 id="sitasi-naskah" className="text-[11px] font-extrabold tracking-[0.16em] text-leaf uppercase">
            Literatur pendukung
          </h2>
          <ul className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
            {citations.map((c) => (
              <li key={c.id} className="border-l-2 border-line pl-2.5">
                <div className="flex items-start justify-between gap-1.5">
                  <p className="text-[12px] font-bold leading-snug text-deep">{c.title}</p>
                  <TierBadge tier={c.evidenceTier} />
                </div>
                <p className="mt-0.5 text-[11px] text-muted">
                  {[c.author, c.year, c.publisher].filter(Boolean).join(" · ")}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <nav aria-label="Naskah lain" className="flex flex-wrap gap-2">
        {MANUSCRIPTS.filter((m) => m.id !== manuscript.id)
          .slice(0, 3)
          .map((m) => (
            <Link
              key={m.id}
              href={`/naskah/${m.id}`}
              className="rounded-pill border border-line bg-white px-3 py-1.5 text-xs font-bold text-deep transition hover:border-leaf/50"
            >
              {m.title} →
            </Link>
          ))}
      </nav>
    </article>
  );
}
