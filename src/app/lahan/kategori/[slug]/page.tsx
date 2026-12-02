import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CATEGORY_SLUG,
  FARMING_PRACTICES,
  SLUG_TO_CATEGORY,
  practicesInCategory,
  type FarmingPractice,
} from "@/lib/codex/farming";
import { getCitations } from "@/lib/codex";
import { Breadcrumb } from "@/components/codex/Breadcrumb";

type Params = Promise<{ slug: string }>;

export const revalidate = 3600;

export function generateStaticParams() {
  return Object.values(CATEGORY_SLUG).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = SLUG_TO_CATEGORY[slug];
  if (!cat) return { title: "Kategori tidak dikenal" };
  const n = practicesInCategory(cat).length;
  return {
    title: `${cat} — ${n} Praktik Lahan`,
    description: `${cat}: ${n} praktik pertanian Nusantara dengan mekanisme, langkah kerja, metrik terukur, dan sitasi yang dapat diperiksa.`,
  };
}

/** One practice rendered in full — the same depth as /lahan, scoped to a topic. */
function PracticeEntry({ p, idx }: { p: FarmingPractice; idx: number }) {
  const cites = getCitations(p.citationIds);
  return (
    <article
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
            <h2 className="text-[17px] font-extrabold text-deep">{p.name}</h2>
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

      <div className="space-y-4 px-4 py-4">
        <p className="text-[13px] leading-relaxed text-ink/85">
          {p.description}
        </p>

        <section>
          <h3 className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
            Mekanisme
          </h3>
          <p className="mt-1 text-[13px] leading-relaxed text-ink/85">
            {p.mechanism}
          </p>
        </section>

        <section>
          <h3 className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
            Langkah kerja
          </h3>
          <ol className="mt-1.5 space-y-1.5">
            {p.steps.map((st, i) => (
              <li
                key={st}
                className="flex gap-2.5 text-[13px] leading-relaxed text-ink/85"
              >
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-deep font-mono text-[10px] font-bold text-white">
                  {i + 1}
                </span>
                {st}
              </li>
            ))}
          </ol>
        </section>

        {p.metrics.length > 0 ? (
          <section>
            <h3 className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
              Metrik yang pernah diukur
            </h3>
            <ul className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
              {p.metrics.map((m) => (
                <li
                  key={m.label}
                  className="rounded-lg border border-line/60 bg-cream/40 p-2.5"
                >
                  <p className="text-[10px] font-bold tracking-wide text-muted uppercase">
                    {m.label}
                  </p>
                  <p className="text-[13px] font-extrabold text-deep">
                    {m.value}
                  </p>
                  <p className="mt-0.5 text-[10px] leading-snug text-muted">
                    {m.source}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <p className="rounded-lg border border-dashed border-line bg-cream/40 p-2.5 text-[11px] text-muted">
            Belum ada angka terukur yang kami pegang untuk praktik ini. Kami
            tidak mengarangnya.
          </p>
        )}

        {p.limits.length > 0 ? (
          <section>
            <h3 className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
              Batasan
            </h3>
            <ul className="mt-1.5 space-y-1">
              {p.limits.map((l) => (
                <li
                  key={l}
                  className="flex gap-1.5 text-[12px] leading-relaxed text-ink/85"
                >
                  <span aria-hidden="true" className="text-warn">
                    •
                  </span>
                  {l}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="border-t border-line/60 pt-2.5">
          <h3 className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
            Sumber ({cites.length})
          </h3>
          <ul className="mt-1 space-y-1">
            {cites.map((c) => (
              <li key={c.id} className="text-[11px] leading-snug text-muted">
                <span className="font-bold text-deep">
                  Tier {c.evidenceTier}
                </span>{" "}
                · {c.title}
                {c.year ? ` (${c.year})` : ""}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </article>
  );
}

export default async function LahanKategoriPage({
  params,
}: {
  params: Params;
}) {
  const { slug } = await params;
  const cat = SLUG_TO_CATEGORY[slug];
  if (!cat) notFound();

  const items = practicesInCategory(cat);
  const others = Object.values(CATEGORY_SLUG).filter((s) => s !== slug);

  return (
    <div className="space-y-7">
      <Breadcrumb
        items={[
          { href: "/", label: "Beranda" },
          { href: "/lahan", label: "Pengetahuan Lahan" },
          { label: cat },
        ]}
      />

      <header>
        <p className="mb-1.5 text-[10px] font-extrabold tracking-[0.28em] text-leaf uppercase">
          Kategori praktik
        </p>
        <h1 className="text-balance text-2xl font-extrabold text-deep md:text-3xl">
          {cat}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          {items.length} praktik terkurasi dalam kategori ini, ditulis lengkap:
          mekanisme, langkah kerja, angka yang pernah diukur beserta sumbernya,
          dan batasannya.
        </p>
      </header>

      <div className="space-y-5">
        {items.map((p, i) => (
          <PracticeEntry key={p.id} p={p} idx={i} />
        ))}
      </div>

      <nav
        aria-label="Kategori lain"
        className="rounded-card border border-line/70 bg-cream/60 p-4"
      >
        <h2 className="text-[10px] font-extrabold tracking-[0.16em] text-deep uppercase">
          Kategori lain · {FARMING_PRACTICES.length} praktik total
        </h2>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {others.map((s) => (
            <li key={s}>
              <Link
                href={`/lahan/kategori/${s}`}
                className="inline-block rounded-pill border border-line bg-white px-3 py-1 text-[11px] font-bold text-deep transition hover:border-leaf/50"
              >
                {SLUG_TO_CATEGORY[s]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link href="/lahan" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          ← Semua praktik lahan
        </Link>
        <Link href="/budidaya" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Cara budidaya
        </Link>
        <Link href="/sebaran" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Sebaran & produksi
        </Link>
      </div>
    </div>
  );
}
