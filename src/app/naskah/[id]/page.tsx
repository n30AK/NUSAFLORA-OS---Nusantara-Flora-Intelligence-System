import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MANUSCRIPTS, getManuscript, getCitations } from "@/lib/codex";
import {
  CATEGORY_LABEL,
  PROVENANCE_LABEL,
  PROVENANCE_NOTE,
  RECIPES,
  ROUTE_LABEL,
  recipesOf,
} from "@/lib/codex/recipes";
import { auditRecipe } from "@/lib/agents/orchestrator";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { domainOf, usableUrl } from "@/lib/url/source-url";
import {
  SectionHeading,
  TierBadge,
  VerdictPill,
} from "@/components/codex/CodexUI";
import { PitaFotoFlora } from "@/components/codex/PitaFotoFlora";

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

const PROV_STYLE: Record<string, string> = {
  direct_quote: "bg-ok-soft text-ok",
  attributed: "bg-info-soft text-info",
  regional_variant: "bg-warn-soft text-warn",
};

export default async function NaskahDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const manuscript = getManuscript(id);
  if (!manuscript) notFound();

  const digitizedHref = usableUrl(manuscript.sourceUrl);

  const recipes = recipesOf(manuscript.id);
  const citations = getCitations([
    ...new Set(recipes.flatMap((r) => r.citationIds)),
  ]);
  const documented = manuscript.recipeCount ?? 0;
  const pct =
    documented > 0
      ? Math.min(100, Math.round((recipes.length / documented) * 100))
      : null;

  const byRoute = Object.entries(
    recipes.reduce<Record<string, number>>((acc, r) => {
      acc[r.route] = (acc[r.route] ?? 0) + 1;
      return acc;
    }, {}),
  );

  return (
    <article className="space-y-7">
      <Breadcrumb
        items={[
          { href: "/", label: "Beranda" },
          { href: "/naskah", label: "Naskah" },
          { label: manuscript.title },
        ]}
      />

      {/* ── Colophon: how the book presents itself ───────────────────── */}
      <header className="overflow-hidden rounded-card border border-gold/30 bg-white">
        <div className="relative isolate nf-header-deep overflow-hidden border-b border-line/60 bg-deep px-5 py-6 text-white md:px-7">
          {/*
            Ilustrasi naskah. Ini BUKAN foto manuskripnya, dan tidak boleh
            tampil seolah demikian: naskah asli berada di kustodiannya, dan
            memindai lalu memasang fotonya di sini tanpa izin bukan hal yang
            boleh dilakukan. Yang digambar adalah suasana kitab dan daun —
            latar, bukan bukti.
          */}
          <Image
            src="/img/hero/naskah.svg"
            alt=""
            aria-hidden="true"
            fill
            sizes="(min-width: 1024px) 56rem, 100vw"
            className="-z-20 object-cover object-right opacity-90"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-gradient-to-r from-deep/92 via-deep/55 to-transparent"
          />

          <p className="relative text-[10px] font-extrabold tracking-[0.28em] text-gold uppercase">
            {manuscript.kind.replace(/-/g, " ")}
          </p>
          <h1 className="relative mt-1.5 text-balance font-serif text-2xl font-bold leading-tight md:text-3xl">
            {manuscript.title}
          </h1>
          {manuscript.alternateTitles.length > 0 ? (
            <p className="relative mt-1 text-sm italic text-white/60">
              juga dikenal: {manuscript.alternateTitles.join(" · ")}
            </p>
          ) : null}

          <dl className="relative mt-5 grid grid-cols-2 gap-3 border-t border-white/15 pt-4 sm:grid-cols-4">
            {[
              { l: "Era", v: manuscript.era },
              {
                l: "Tarikh",
                v: manuscript.yearApprox
                  ? `± ${manuscript.yearApprox}`
                  : "Tidak pasti",
              },
              {
                l: "Bahasa / aksara",
                v: `${manuscript.language} · ${manuscript.script}`,
              },
              { l: "Kustodian", v: manuscript.custodian },
            ].map((x) => (
              <div
                key={x.l}
                className="rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2"
              >
                <dt className="text-[9px] font-extrabold tracking-wide text-white/45 uppercase">
                  {x.l}
                </dt>
                <dd className="mt-0.5 text-[12px] font-semibold leading-snug text-white/90">
                  {x.v}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="px-5 py-5 md:px-7">
          <p className="max-w-3xl text-[14px] leading-relaxed text-ink/85">
            {manuscript.summary}
          </p>

          {documented > 0 ? (
            <div className="mt-5 rounded-xl border border-line/70 bg-cream/70 p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-[11px] font-extrabold tracking-[0.16em] text-leaf uppercase">
                  Kelengkapan kitab
                </h2>
                <p className="font-mono text-sm font-extrabold text-deep">
                  {recipes.length} / {documented.toLocaleString("id-ID")} resep
                  {pct !== null ? (
                    <span className="ml-1.5 text-muted">({pct}%)</span>
                  ) : null}
                </p>
              </div>
              <div
                role="progressbar"
                aria-valuenow={pct ?? 0}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Kelengkapan resep ${manuscript.title}`}
                className="mt-2 h-2 overflow-hidden rounded-full bg-line"
              >
                <div
                  className="h-full rounded-full bg-leaf transition-all"
                  style={{ width: `${Math.max(pct ?? 0, 1)}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                Angka{" "}
                <strong className="text-deep">
                  {documented.toLocaleString("id-ID")}
                </strong>{" "}
                berasal dari katalog filologis naskah ini. Yang kami tampilkan
                baru yang sudah kami buka dan kurasi satu per satu — sisanya
                adalah antrean kerja, bukan klaim.{" "}
                <Link
                  href="/riset"
                  className="font-bold text-leaf underline underline-offset-2"
                >
                  Lihat penelusuran sumber
                </Link>
              </p>
            </div>
          ) : (
            <p className="mt-4 rounded-xl border border-line/70 bg-cream/70 px-3 py-2.5 text-[12px] leading-relaxed text-muted">
              Jumlah resep dalam naskah ini belum tercatat dalam katalog. Kami
              hanya menampilkan kutipan yang sudah terverifikasi dan tidak
              memperkirakan angkanya.
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-1.5">
            <span className="nf-badge bg-line/50 text-deep">
              {manuscript.originRegion}
            </span>
            {manuscript.digitized ? (
              <span className="nf-badge bg-ok-soft text-ok">
                Telah didigitalkan
              </span>
            ) : (
              <span className="nf-badge bg-warn-soft text-warn">
                Akses terbatas
              </span>
            )}
            {manuscript.plantCount ? (
              <span className="nf-badge bg-leaf/10 text-leaf">
                {manuscript.plantCount} jenis tumbuhan
              </span>
            ) : null}
            {byRoute.map(([route, n]) => (
              <span key={route} className="nf-badge bg-cream text-muted">
                {ROUTE_LABEL[route as keyof typeof ROUTE_LABEL] ?? route} · {n}
              </span>
            ))}
          </div>
        </div>
      </header>

      {/* ── Custody & access ─────────────────────────────────────────── */}
      <section className="rounded-card border border-line/70 bg-cream/60 p-4">
        <p className="text-[11px] font-extrabold tracking-[0.16em] text-leaf uppercase">
          Kustodian & akses
        </p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-ink/85">
          <strong className="text-deep">{manuscript.custodian}</strong> —{" "}
          {manuscript.accessNote}. NUSAFLORA hanya menampilkan kutipan yang
          sudah dipublikasikan atau yang diizinkan untuk dikutip. Isi ritual dan
          resep sakral tidak disalin.
        </p>
        {/*
          Tautan hanya ditampilkan bila alamatnya menunjuk naskah atau
          koleksi yang memuatnya. Beranda perpustakaan ditolak `usableUrl`:
          dulu tombol ini membuka biodiversitylibrary.org/ dan pembaca mendarat
          di halaman yang tidak memuat kitab yang sedang ia baca.
        */}
        {digitizedHref ? (
          <div className="mt-2.5">
            <a
              href={digitizedHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-leaf underline underline-offset-2"
            >
              Sumber digitalisasi
              <span className="font-normal text-muted">
                ({domainOf(digitizedHref)})
              </span>
              <span aria-hidden="true">↗</span>
            </a>
            {manuscript.sourceLabel ? (
              <p className="mt-1 text-[11px] leading-relaxed text-muted">
                {manuscript.sourceLabel}
              </p>
            ) : null}
          </div>
        ) : (
          <p className="mt-2 max-w-xl text-[11px] leading-relaxed text-muted">
            {manuscript.digitized
              ? "Kami belum menemukan pindaian utuh yang dapat dipastikan alamatnya. Naskah ini dapat dibaca di kustodian yang disebut di atas."
              : "Belum ada pindaian daring. Naskah ini hanya dapat dibaca di kustodian yang disebut di atas."}
          </p>
        )}
      </section>

      {/* ── The book itself: every curated recipe ────────────────────── */}
      <section aria-labelledby="resep-naskah">
        <SectionHeading
          eyebrow="Isi kitab"
          title={
            recipes.length > 0
              ? `${recipes.length} resep terkurasi`
              : "Belum ada resep terkurasi"
          }
          description="Dikelompokkan menurut cara pemberian, seperti sebuah kitab: obat dalam, obat luar, kumur, uap, rendaman, dan rajah."
        />
        <h2 id="resep-naskah" className="sr-only">
          Daftar resep
        </h2>

        {recipes.length === 0 ? (
          <div className="rounded-card border border-dashed border-line bg-white/60 p-6 text-center">
            <p className="text-sm font-bold text-deep">Antrean kurasi</p>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted">
              Naskah ini tercatat dalam korpus dan menjadi rujukan sejarah,
              tetapi kutipan resepnya belum diverifikasi baris per baris.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {(
              ["dalam", "luar", "kumur", "hirup", "mandi", "rajah"] as const
            ).map((route) => {
              const group = recipes.filter((r) => r.route === route);
              if (group.length === 0) return null;
              return (
                <div key={route}>
                  <h3 className="mb-2 flex items-center gap-2 text-[12px] font-extrabold tracking-[0.14em] text-deep uppercase">
                    <span aria-hidden="true" className="h-px w-4 bg-gold" />
                    {ROUTE_LABEL[route]}
                    <span className="font-mono text-[10px] text-muted">
                      {group.length}
                    </span>
                  </h3>
                  <ul className="grid gap-2.5 md:grid-cols-2">
                    {group.map((r) => {
                      const audit = auditRecipe(r.id);
                      return (
                        <li key={r.id}>
                          <article className="flex h-full flex-col rounded-card border border-line/80 bg-white p-3.5 transition hover:border-leaf/50 hover:shadow-card">
                            <div className="flex flex-wrap items-start justify-between gap-1.5">
                              <div className="min-w-0">
                                <h4 className="text-[14px] font-extrabold leading-snug text-deep">
                                  {r.title}
                                </h4>
                                <p className="text-[11px] text-muted">
                                  {CATEGORY_LABEL[r.category]}
                                </p>
                              </div>
                              <span
                                className={`nf-badge shrink-0 ${PROV_STYLE[r.provenance]}`}
                              >
                                {PROVENANCE_LABEL[r.provenance]}
                              </span>
                            </div>

                            <p className="mt-1.5 text-[12px] leading-snug text-ink/85">
                              <strong className="font-bold text-deep">
                                Untuk:
                              </strong>{" "}
                              {r.indication}
                            </p>

                            {r.locus ? (
                              <p className="mt-1 font-mono text-[10px] text-muted">
                                {r.locus}
                              </p>
                            ) : null}

                            {r.mantra ? (
                              <blockquote className="mt-2 border-l-2 border-gold/60 pl-2.5 font-serif text-[12px] leading-relaxed text-deep/85 italic">
                                &ldquo;{r.mantra}&rdquo;
                              </blockquote>
                            ) : null}

                            <details className="mt-2">
                              <summary className="cursor-pointer text-[11px] font-extrabold text-leaf">
                                Bahan, cara, dan dosis
                              </summary>
                              <div className="mt-2 space-y-1.5 border-t border-line/60 pt-2">
                                <p className="text-[11px] leading-snug text-ink/85">
                                  <span className="font-bold text-deep">
                                    Bahan:
                                  </span>{" "}
                                  {r.ingredients
                                    .map(
                                      (i) =>
                                        `${i.name}${i.note ? ` (${i.note})` : ""}`,
                                    )
                                    .join(", ")}
                                </p>
                                <p className="text-[11px] leading-snug text-ink/85">
                                  <span className="font-bold text-deep">
                                    Cara:
                                  </span>{" "}
                                  {r.preparation.join(" → ")}
                                </p>
                                <p className="text-[11px] leading-snug text-ink/85">
                                  <span className="font-bold text-deep">
                                    Dosis:
                                  </span>{" "}
                                  {r.dosage}
                                </p>
                                <p className="rounded bg-cream px-2 py-1 text-[10px] leading-snug text-muted">
                                  {r.notes}
                                </p>
                              </div>
                            </details>

                            <div className="mt-auto flex items-center gap-1.5 pt-2.5">
                              <VerdictPill verdict={audit.verdict} />
                              <Link
                                href={`/resep/${r.id}`}
                                className="ml-auto text-[11px] font-extrabold text-leaf underline underline-offset-2"
                              >
                                Buka →
                              </Link>
                            </div>
                          </article>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ── Provenance legend ─────────────────────────────────────────── */}
      {recipes.length > 0 ? (
        <section
          aria-labelledby="provenans"
          className="rounded-card border border-line/70 bg-cream/60 p-4"
        >
          <h2
            id="provenans"
            className="text-[11px] font-extrabold tracking-[0.16em] text-leaf uppercase"
          >
            Arti label provenans
          </h2>
          <dl className="mt-2 space-y-2">
            {(["direct_quote", "attributed", "regional_variant"] as const).map(
              (p) => (
                <div key={p} className="border-l-2 border-gold/40 pl-2.5">
                  <dt className="text-[12px] font-extrabold text-deep">
                    {PROVENANCE_LABEL[p]}
                  </dt>
                  <dd className="mt-0.5 text-[11px] leading-relaxed text-muted">
                    {PROVENANCE_NOTE[p]}
                  </dd>
                </div>
              ),
            )}
          </dl>
        </section>
      ) : null}

      {citations.length > 0 ? (
        <section
          aria-labelledby="sitasi-naskah"
          className="rounded-card border border-line/70 bg-white p-4"
        >
          <h2
            id="sitasi-naskah"
            className="text-[11px] font-extrabold tracking-[0.16em] text-leaf uppercase"
          >
            Literatur pendukung
          </h2>
          <ul className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
            {citations.map((c) => (
              <li key={c.id} className="border-l-2 border-line pl-2.5">
                <div className="flex items-start justify-between gap-1.5">
                  <p className="text-[12px] font-bold leading-snug text-deep">
                    {c.title}
                  </p>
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

      <nav
        aria-label="Naskah lain"
        className="flex flex-wrap gap-2 border-t border-line/60 pt-4"
      >
        {MANUSCRIPTS.filter((m) => m.id !== manuscript.id)
          .slice(0, 4)
          .map((m) => {
            const n = RECIPES.filter((r) => r.manuscriptId === m.id).length;
            return (
              <Link
                key={m.id}
                href={`/naskah/${m.id}`}
                className="rounded-pill border border-line bg-white px-3 py-1.5 text-xs font-bold text-deep transition hover:border-leaf/50"
              >
                {m.title} · {n} resep →
              </Link>
            );
          })}
      </nav>

      {/*
        Tanaman yang disebut resep-resep naskah ini. Satu naskah bisa memuat
        puluhan tanaman; pita ini menampilkan yang fotonya tersedia, sehingga
        pembaca dapat mengenali nama yang selama ini hanya ia baca.
      */}
      <PitaFotoFlora
        floraIds={recipes.flatMap((r) => r.ingredients.map((i) => i.floraId))}
        judul="Tanaman dalam naskah ini"
      />
    </article>
  );
}
