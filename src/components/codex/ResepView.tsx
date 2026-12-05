import Link from "next/link";
import {
  CATEGORY_LABEL,
  PROVENANCE_LABEL,
  RECIPES,
  RECIPE_STATS,
  ROUTE_LABEL,
  type RecipeCategory,
  type RecipeProvenance,
  type RecipeRoute,
} from "@/lib/codex/recipes";
import { getManuscript } from "@/lib/codex";
import { auditRecipe } from "@/lib/agents/orchestrator";
import { Breadcrumb, type Crumb } from "@/components/codex/Breadcrumb";
import { SectionHeading, VerdictPill } from "@/components/codex/CodexUI";
import { ModuleHeader } from "@/components/codex/ModuleHeader";

/**
 * Shared body for /resep and its dedicated filter pages.
 *
 * The filter pages are REAL routes (/resep/rute/luar, /resep/untuk/perawatan,
 * /resep/asal/serat-centhini) rather than ?query= variants, so that:
 *   - every filter is a bookmarkable, shareable page with its own <title>
 *   - search engines can index "obat luar" without crawling a query string
 *   - the back control always has a real parent to return to
 *
 * The legacy ?rute= / ?kat= / ?bukti= URLs keep working: the page component
 * reads them too, so no link from an earlier version breaks.
 */

const STATUS_COPY: Record<string, { label: string; cls: string }> = {
  traditional_only: { label: "Tradisional", cls: "bg-line/50 text-deep" },
  preclinical: { label: "Pra-klinis", cls: "bg-info-soft text-info" },
  clinical_early: { label: "Klinis awal", cls: "bg-warn-soft text-warn" },
  clinical_supported: { label: "Didukung klinis", cls: "bg-ok-soft text-ok" },
};

const PROV_STYLE: Record<string, string> = {
  direct_quote: "bg-ok-soft text-ok",
  attributed: "bg-info-soft text-info",
  regional_variant: "bg-warn-soft text-warn",
};

export type ResepFilter =
  | { kind: "rute"; value: RecipeRoute }
  | { kind: "kategori"; value: RecipeCategory }
  | { kind: "asal"; value: string }
  | { kind: "bukti"; value: RecipeProvenance }
  /** How far the *evidence* goes — distinct from provenance (where the text came from). */
  | { kind: "uji"; value: ClinicalStatusFilter }
  | undefined;

export type ClinicalStatusFilter =
  "traditional_only" | "preclinical" | "clinical_early" | "clinical_supported";

export interface ResepViewProps {
  readonly filter?: ResepFilter;
  readonly crumbs: readonly Crumb[];
}

/** Human label for the active filter, used in headings and empty states. */
function filterLabel(f: ResepFilter): string {
  if (!f) return "Semua resep";
  if (f.kind === "rute") return `${ROUTE_LABEL[f.value]} (cara pakai)`;
  if (f.kind === "kategori") return `${CATEGORY_LABEL[f.value]} (tujuan)`;
  if (f.kind === "bukti") return PROVENANCE_LABEL[f.value];
  if (f.kind === "uji")
    return `${STATUS_COPY[f.value]?.label ?? f.value} (status bukti)`;
  return getManuscript(f.value)?.title ?? f.value;
}

function applyFilter(f: ResepFilter) {
  if (!f) return RECIPES;
  if (f.kind === "rute") return RECIPES.filter((r) => r.route === f.value);
  if (f.kind === "kategori")
    return RECIPES.filter((r) => r.category === f.value);
  if (f.kind === "bukti")
    return RECIPES.filter((r) => r.provenance === f.value);
  if (f.kind === "uji")
    return RECIPES.filter((r) => r.clinicalStatus === f.value);
  return RECIPES.filter((r) => r.manuscriptId === f.value);
}

export function ResepView({ filter, crumbs }: ResepViewProps) {
  const list = applyFilter(filter);
  const isFiltered = Boolean(filter);

  // The "Semua" chip points at the canonical index; each other chip at its
  // own real route.
  const isActive = (
    kind: "rute" | "kategori" | "asal" | "bukti" | "uji",
    value: string,
  ): boolean => filter?.kind === kind && filter.value === value;

  return (
    <div className="space-y-7">
      <Breadcrumb items={crumbs} />

      <ModuleHeader
        hero="resep"
        eyebrow="Warisan tertulis"
        title={isFiltered ? filterLabel(filter) : "Resep & Ramuan Nusantara"}
        stats={
          isFiltered
            ? [
                {
                  value: list.length,
                  label: "Hasil saringan",
                  hint: `dari ${RECIPE_STATS.total}`,
                },
                {
                  value: Object.keys(RECIPE_STATS.byManuscript).length,
                  label: "Naskah sumber",
                  hint: "tradisi asal",
                },
                {
                  value: Object.keys(RECIPE_STATS.byRoute).length,
                  label: "Jalur pakai",
                  hint: "dalam, luar, uap",
                },
                {
                  value: RECIPE_STATS.directQuotes,
                  label: "Kutipan langsung",
                  hint: "dari naskah",
                },
              ]
            : [
                {
                  value: RECIPE_STATS.total,
                  label: "Resep",
                  hint: "terkurasi",
                },
                {
                  value: Object.keys(RECIPE_STATS.byManuscript).length,
                  label: "Naskah",
                  hint: "tradisi sumber",
                },
                {
                  value: Object.keys(RECIPE_STATS.byRoute).length,
                  label: "Jalur pakai",
                  hint: "cara pemberian",
                },
                {
                  value: RECIPE_STATS.directQuotes,
                  label: "Kutipan langsung",
                  hint: "dari naskah",
                },
              ]
        }
      >
        {isFiltered ? (
          <>
            {list.length} dari {RECIPE_STATS.total} resep terkurasi. Saringan
            aktif: <strong className="text-white">{filterLabel(filter)}</strong>
            .{" "}
            <Link
              href="/resep"
              className="font-bold text-teal-deep underline underline-offset-2"
            >
              Lihat semua
            </Link>
          </>
        ) : (
          <>
            {RECIPE_STATS.total} resep dari{" "}
            {Object.keys(RECIPE_STATS.byManuscript).length} tradisi naskah.
            Setiap resep menyebut dari mana ia datang, bagaimana ia diwariskan,
            dan sejauh mana buktinya — tidak ada yang dinaikkan.
          </>
        )}
      </ModuleHeader>

      {/* ── Literacy: what the numbers actually mean ─────────────────── */}
      {!isFiltered ? (
        <section
          aria-labelledby="literasi"
          className="rounded-card border border-line/70 bg-white p-4 md:p-5"
        >
          <h2 id="literasi" className="text-sm font-extrabold text-deep">
            Membaca korpus ini
          </h2>
          <div className="mt-2.5 grid gap-3 text-[12px] leading-relaxed text-ink/85 md:grid-cols-3">
            <p>
              <Link
                href="/resep?bukti=direct_quote"
                className="font-extrabold text-deep underline decoration-leaf/40 underline-offset-2 hover:text-leaf"
              >
                {RECIPE_STATS.directQuotes} resep
              </Link>{" "}
              adalah <strong>kutipan langsung</strong>: kami sudah membuka
              naskahnya dan mencatat tembang atau kacanya. Hanya ini yang boleh
              disebut &ldquo;kutipan naskah&rdquo;.
            </p>
            <p>
              <Link
                href="/resep?bukti=attributed"
                className="font-extrabold text-deep underline decoration-leaf/40 underline-offset-2 hover:text-leaf"
              >
                {RECIPES.filter((r) => r.provenance === "attributed").length}{" "}
                resep
              </Link>{" "}
              adalah <strong>atribusi pustaka</strong>: literatur mencatatnya
              sebagai bagian tradisi naskah itu, tetapi kami belum memeriksa
              folionya sendiri.
            </p>
            <p>
              <Link
                href="/resep?bukti=regional_variant"
                className="font-extrabold text-deep underline decoration-leaf/40 underline-offset-2 hover:text-leaf"
              >
                {
                  RECIPES.filter((r) => r.provenance === "regional_variant")
                    .length
                }{" "}
                resep
              </Link>{" "}
              adalah <strong>varian lisan</strong>: praktik hidup di wilayah
              yang sama, diwariskan dari mulut ke mulut, bukan dari halaman.
            </p>
          </div>
          <div className="mt-3 border-t border-line/60 pt-3">
            <p className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
              Sumbu kedua · sejauh mana buktinya
            </p>
            <ul className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
              {(
                [
                  ["traditional_only", "tradisional saja"],
                  ["preclinical", "pra-klinis"],
                  ["clinical_early", "klinis awal"],
                  ["clinical_supported", "didukung klinis"],
                ] as const
              ).map(([key, label]) => {
                const n = RECIPES.filter(
                  (r) => r.clinicalStatus === key,
                ).length;
                return (
                  <li key={key}>
                    <Link
                      href={`/resep/bukti-uji/${key}`}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] transition ${
                        n > 0
                          ? "border-line bg-white text-deep hover:border-leaf/50"
                          : "border-dashed border-line/60 bg-cream/40 text-muted"
                      }`}
                    >
                      <span className="font-bold">{label}</span>
                      <span className="font-mono text-[11px] font-extrabold tabular-nums">
                        {n}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Provenans berbicara tentang <em>asal teks</em>; status bukti
              berbicara tentang <em>kekuatan uji</em>. Sebuah resep bisa
              merupakan kutipan naskah yang sah sekaligus tidak punya dukungan
              klinis sama sekali. Menyatukan keduanya akan menyesatkan.
            </p>
          </div>

          <p className="mt-3 border-t border-line/60 pt-2.5 text-[11px] leading-relaxed text-muted">
            Pemisahan ini disengaja. Naskah adalah artefak sejarah; mengarang
            nomor kaca untuk resep yang belum pernah kami baca akan merusak
            satu-satunya hal yang membuat korpus ini layak dipercaya.
          </p>
        </section>
      ) : null}

      {/* ── Corpus instrument panel ──────────────────────────────────── */}
      <section
        aria-label="Statistik korpus"
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
      >
        {[
          {
            v: RECIPE_STATS.total,
            l: "Resep terkurasi",
            h: "dari 9 tradisi naskah",
            href: "/resep",
          },
          {
            v: RECIPE_STATS.byRoute["luar"] ?? 0,
            l: "Obat luar",
            h: "kulihat, tapel, boreh, lulur",
            href: "/resep/rute/luar",
          },
          {
            v: RECIPE_STATS.byCategory["gigitan-racun"] ?? 0,
            l: "Gigitan & racun",
            h: "protokol darurat",
            href: "/resep/untuk/gigitan-racun",
          },
          {
            v: RECIPE_STATS.byRoute["kumur"] ?? 0,
            l: "Kumur & mulut",
            h: "sirih, saga, jangu",
            href: "/resep/rute/kumur",
          },
        ].map((s) => (
          <Link
            key={s.l}
            href={s.href}
            className="rounded-card border border-line/80 bg-white p-3 transition hover:border-leaf/50 hover:shadow-card"
          >
            <p className="font-mono text-xl font-extrabold tabular-nums text-deep">
              {s.v}
            </p>
            <p className="text-[10px] font-bold tracking-wide text-muted uppercase">
              {s.l}
            </p>
            {s.h ? (
              <p className="mt-0.5 text-[10px] text-muted/80">{s.h}</p>
            ) : null}
          </Link>
        ))}
      </section>

      {/* ── Filters: every chip is its own page ──────────────────────── */}
      <section aria-labelledby="filter" className="space-y-2.5">
        <h2
          id="filter"
          className="text-[11px] font-extrabold tracking-[0.16em] text-deep uppercase"
        >
          Saring
        </h2>

        <div>
          <p className="mb-1 text-[10px] font-bold tracking-wide text-muted uppercase">
            Cara pakai
          </p>
          <ul className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            <li>
              <Link
                href="/resep"
                aria-current={!isFiltered ? "page" : undefined}
                className={`whitespace-nowrap rounded-pill border px-3 py-1 text-[11px] font-bold transition ${
                  !isFiltered
                    ? "border-deep bg-deep text-white"
                    : "border-line bg-white text-deep"
                }`}
              >
                Semua · {RECIPES.length}
              </Link>
            </li>
            {(Object.keys(ROUTE_LABEL) as RecipeRoute[]).map((r) => {
              const n = RECIPE_STATS.byRoute[r] ?? 0;
              if (n === 0) return null;
              return (
                <li key={r}>
                  <Link
                    href={`/resep/rute/${r}`}
                    aria-current={isActive("rute", r) ? "page" : undefined}
                    className={`whitespace-nowrap rounded-pill border px-3 py-1 text-[11px] font-bold transition ${
                      isActive("rute", r)
                        ? "border-deep bg-deep text-white"
                        : "border-line bg-white text-deep"
                    }`}
                  >
                    {ROUTE_LABEL[r]} · {n}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <p className="mb-1 text-[10px] font-bold tracking-wide text-muted uppercase">
            Untuk apa
          </p>
          <ul className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {(Object.keys(CATEGORY_LABEL) as RecipeCategory[]).map((c) => {
              const n = RECIPE_STATS.byCategory[c] ?? 0;
              if (n === 0) return null;
              return (
                <li key={c}>
                  <Link
                    href={`/resep/untuk/${c}`}
                    aria-current={isActive("kategori", c) ? "page" : undefined}
                    className={`whitespace-nowrap rounded-pill border px-3 py-1 text-[11px] font-bold transition ${
                      isActive("kategori", c)
                        ? "border-deep bg-deep text-white"
                        : "border-line bg-white text-deep"
                    }`}
                  >
                    {CATEGORY_LABEL[c]} · {n}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <p className="mb-1 text-[10px] font-bold tracking-wide text-muted uppercase">
            Provenans
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {(Object.keys(PROVENANCE_LABEL) as RecipeProvenance[]).map((p) => (
              <li key={p}>
                <Link
                  href={`/resep?bukti=${p}`}
                  aria-current={isActive("bukti", p) ? "page" : undefined}
                  className={`whitespace-nowrap rounded-pill border px-3 py-1 text-[11px] font-bold transition ${
                    isActive("bukti", p)
                      ? "border-deep bg-deep text-white"
                      : "border-line bg-white text-deep"
                  }`}
                >
                  {PROVENANCE_LABEL[p]}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="mb-1 text-[10px] font-bold tracking-wide text-muted uppercase">
            Naskah asal
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {Object.entries(RECIPE_STATS.byManuscript)
              .sort((a, b) => b[1] - a[1])
              .map(([id, n]) => {
                const m = getManuscript(id);
                if (!m) return null;
                return (
                  <li key={id}>
                    <Link
                      href={`/resep/asal/${id}`}
                      aria-current={isActive("asal", id) ? "page" : undefined}
                      className={`whitespace-nowrap rounded-pill border px-3 py-1 text-[11px] font-bold transition ${
                        isActive("asal", id)
                          ? "border-deep bg-deep text-white"
                          : "border-line bg-white text-deep"
                      }`}
                    >
                      {m.title} · {n}
                    </Link>
                  </li>
                );
              })}
          </ul>
        </div>
      </section>

      <div className="rounded-card border border-warn/30 bg-warn-soft/40 p-3.5">
        <p className="text-[12px] font-bold leading-relaxed text-deep">
          <span aria-hidden="true">⚠</span> Belum ada satu pun resep di sini
          yang punya uji klinis khusus untuk kombinasi resepnya. Itu bukan
          kegagalan — itu fakta yang harus Anda tahu sebelum mencoba.
        </p>
      </div>

      <SectionHeading
        eyebrow="Katalog"
        title={`${list.length} resep${isFiltered ? ` · ${filterLabel(filter)}` : ""}`}
        description="Buka detail untuk kutipan asli, dosis historis, dan hasil audit yang diperbarui setiap kali agen dijalankan."
        action={
          isFiltered ? (
            <Link
              href="/resep"
              className="nf-btn-ghost min-h-9 px-3 text-[11px]"
            >
              ← Semua resep
            </Link>
          ) : undefined
        }
      />

      <ul className="grid gap-3 md:grid-cols-2">
        {list.map((r) => {
          const m = getManuscript(r.manuscriptId);
          const audit = auditRecipe(r.id);
          const status =
            STATUS_COPY[r.clinicalStatus] ?? STATUS_COPY.traditional_only;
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
                  <span className={`nf-badge shrink-0 ${status?.cls}`}>
                    {status?.label}
                  </span>
                </div>

                <p className="mt-2 text-[13px] leading-snug text-ink/85">
                  <strong className="font-bold text-deep">Untuk:</strong>{" "}
                  {r.indication}
                </p>

                <p className="mt-1.5 text-[12px] text-muted">
                  {r.ingredients
                    .map((i) => i.name)
                    .slice(0, 4)
                    .join(" · ")}
                  {r.ingredients.length > 4
                    ? ` +${r.ingredients.length - 4}`
                    : ""}
                </p>

                <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
                  <span className={`nf-badge ${PROV_STYLE[r.provenance]}`}>
                    {PROVENANCE_LABEL[r.provenance]}
                  </span>
                  <span className="nf-badge bg-cream text-muted">
                    {ROUTE_LABEL[r.route]}
                  </span>
                  <span className="ml-auto">
                    <VerdictPill verdict={audit.verdict} />
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      {list.length === 0 ? (
        <div className="rounded-card border border-dashed border-line bg-white/60 p-8 text-center">
          <p className="text-sm font-bold text-deep">
            Tidak ada resep dengan saringan ini
          </p>
          <Link
            href="/resep"
            className="mt-2 inline-block text-xs font-extrabold text-leaf underline"
          >
            Tampilkan semua resep
          </Link>
        </div>
      ) : null}

      {/* ── Classification literacy ──────────────────────────────────── */}
      <section className="rounded-card border border-line/70 bg-white p-4">
        <h2 className="text-sm font-extrabold text-deep">
          Apa arti label status bukti?
        </h2>
        <dl className="mt-2.5 space-y-2">
          {[
            {
              k: "Tradisional",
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
              v: "Ada uji klinik terkontrol yang mendukung klaim. Belum ada resep di korpus ini yang mencapai tingkat ini.",
            },
          ].map((x) => (
            <div key={x.k} className="border-l-2 border-line pl-2.5">
              <dt className="text-[12px] font-extrabold text-deep">{x.k}</dt>
              <dd className="mt-0.5 text-[12px] leading-relaxed text-ink/80">
                {x.v}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="rounded-card border border-leaf/25 bg-leaf/5 p-4">
        <h2 className="text-sm font-extrabold text-deep">
          Masih banyak yang belum terbuka
        </h2>
        <p className="mt-1.5 text-[12px] leading-relaxed text-ink/85">
          Serat Centhini disebut memuat 85 resep dan Serat Kawruh lebih dari
          seribu. Yang tercantum di sini adalah bagian yang sudah diperiksa —
          bukan seluruh isinya. Kesenjangan itu sengaja ditampilkan supaya Anda
          tahu batasnya, dan{" "}
          <Link
            href="/pustaka-taru/cakupan"
            className="font-bold text-leaf underline underline-offset-2"
          >
            halaman cakupan
          </Link>{" "}
          menunjukkan angkanya per naskah.
        </p>
      </section>
    </div>
  );
}
