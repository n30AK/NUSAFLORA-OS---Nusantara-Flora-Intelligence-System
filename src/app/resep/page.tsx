import type { Metadata } from "next";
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
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { SectionHeading, VerdictPill } from "@/components/codex/CodexUI";

export const metadata: Metadata = {
  title: "Resep & Ramuan — Kitab Nusantara",
  description:
    "101 resep terkurasi dari sepuluh naskah Nusantara: obat dalam, obat luar, kumur, uap, rendaman, dan rajah — dengan label provenans dan status bukti.",
};

type SearchParams = Promise<{ rute?: string; kat?: string; sumber?: string; bukti?: string }>;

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

export default async function ResepPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const route = sp.rute as RecipeRoute | undefined;
  const cat = sp.kat as RecipeCategory | undefined;
  const src = sp.sumber;
  const prov = sp.bukti as RecipeProvenance | undefined;

  let list = RECIPES;
  if (route) list = list.filter((r) => r.route === route);
  if (cat) list = list.filter((r) => r.category === cat);
  if (src) list = list.filter((r) => r.manuscriptId === src);
  if (prov) list = list.filter((r) => r.provenance === prov);

  const activeFilters = [route, cat, src, prov].filter(Boolean).length;

  return (
    <div className="space-y-7">
      <Breadcrumb items={[{ href: "/", label: "Beranda" }, { label: "Resep & Ramuan" }]} />

      <header>
        <p className="mb-1.5 text-[10px] font-extrabold tracking-[0.28em] text-leaf uppercase">
          Warisan tertulis
        </p>
        <h1 className="text-balance text-2xl font-extrabold text-deep md:text-3xl">
          Resep & Ramuan Nusantara
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          {RECIPE_STATS.total} resep dari sembilan tradisi naskah. Setiap resep menyebut dari mana
          ia datang, bagaimana ia diwariskan, dan sejauh mana buktinya — tidak ada yang dinaikkan.
        </p>
      </header>

      {/* ── Literacy: what the numbers actually mean ─────────────────── */}
      <section aria-labelledby="literasi" className="rounded-card border border-line/70 bg-white p-4 md:p-5">
        <h2 id="literasi" className="text-sm font-extrabold text-deep">
          Membaca korpus ini
        </h2>
        <div className="mt-2.5 grid gap-3 text-[12px] leading-relaxed text-ink/85 md:grid-cols-3">
          <p>
            <strong className="text-deep">{RECIPE_STATS.directQuotes} resep</strong> adalah kutipan
            langsung: kami sudah membuka naskahnya dan mencatat tembang atau kacanya. Hanya ini yang
            boleh disebut &ldquo;kutipan naskah&rdquo;.
          </p>
          <p>
            <strong className="text-deep">
              {RECIPES.filter((r) => r.provenance === "attributed").length} resep
            </strong>{" "}
            adalah atribusi pustaka: literatur mencatatnya sebagai bagian tradisi naskah itu, tetapi
            kami belum memeriksa folionya sendiri.
          </p>
          <p>
            <strong className="text-deep">
              {RECIPES.filter((r) => r.provenance === "regional_variant").length} resep
            </strong>{" "}
            adalah varian lisan: praktik hidup di wilayah yang sama, diwariskan dari mulut ke mulut,
            bukan dari halaman.
          </p>
        </div>
        <p className="mt-3 border-t border-line/60 pt-2.5 text-[11px] leading-relaxed text-muted">
          Pemisahan ini disengaja. Naskah adalah artefak sejarah; mengarang nomor kaca untuk resep
          yang belum pernah kami baca akan merusak satu-satunya hal yang membuat korpus ini layak
          dipercaya.
        </p>
      </section>

      {/* ── Corpus instrument panel ──────────────────────────────────── */}
      <section aria-label="Statistik korpus" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { v: RECIPE_STATS.total, l: "Resep terkurasi", h: "dari 9 tradisi naskah" },
          {
            v: RECIPE_STATS.byRoute["luar"] ?? 0,
            l: "Obat luar",
            h: "kulihat, tapel, boreh, lulur",
            href: "/resep?rute=luar",
          },
          {
            v: RECIPE_STATS.byCategory["gigitan-racun"] ?? 0,
            l: "Gigitan & racun",
            h: "protokol darurat",
            href: "/resep?kat=gigitan-racun",
          },
          {
            v: RECIPE_STATS.byRoute["kumur"] ?? 0,
            l: "Kumur & mulut",
            h: "sirih, saga, jangu",
            href: "/resep?rute=kumur",
          },
        ].map((s) => {
          const body = (
            <>
              <p className="font-mono text-xl font-extrabold tabular-nums text-deep">{s.v}</p>
              <p className="text-[10px] font-bold tracking-wide text-muted uppercase">{s.l}</p>
              {s.h ? <p className="mt-0.5 text-[10px] text-muted/80">{s.h}</p> : null}
            </>
          );
          return s.href ? (
            <Link
              key={s.l}
              href={s.href}
              className="rounded-card border border-line/80 bg-white p-3 transition hover:border-leaf/50 hover:shadow-card"
            >
              {body}
            </Link>
          ) : (
            <div key={s.l} className="rounded-card border border-line/80 bg-white p-3">
              {body}
            </div>
          );
        })}
      </section>

      {/* ── Filters ──────────────────────────────────────────────────── */}
      <section aria-labelledby="filter" className="space-y-2.5">
        <h2 id="filter" className="text-[11px] font-extrabold tracking-[0.16em] text-deep uppercase">
          Saring
        </h2>

        <div>
          <p className="mb-1 text-[10px] font-bold tracking-wide text-muted uppercase">Cara pakai</p>
          <ul className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            <li>
              <Link
                href="/resep"
                aria-current={!activeFilters ? "page" : undefined}
                className={`whitespace-nowrap rounded-pill border px-3 py-1 text-[11px] font-bold transition ${
                  !activeFilters ? "border-deep bg-deep text-white" : "border-line bg-white text-deep"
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
                    href={`/resep?rute=${r}`}
                    aria-current={route === r ? "page" : undefined}
                    className={`whitespace-nowrap rounded-pill border px-3 py-1 text-[11px] font-bold transition ${
                      route === r ? "border-deep bg-deep text-white" : "border-line bg-white text-deep"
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
          <p className="mb-1 text-[10px] font-bold tracking-wide text-muted uppercase">Untuk apa</p>
          <ul className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {(Object.keys(CATEGORY_LABEL) as RecipeCategory[]).map((c) => {
              const n = RECIPE_STATS.byCategory[c] ?? 0;
              if (n === 0) return null;
              return (
                <li key={c}>
                  <Link
                    href={`/resep?kat=${c}`}
                    aria-current={cat === c ? "page" : undefined}
                    className={`whitespace-nowrap rounded-pill border px-3 py-1 text-[11px] font-bold transition ${
                      cat === c ? "border-deep bg-deep text-white" : "border-line bg-white text-deep"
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
          <p className="mb-1 text-[10px] font-bold tracking-wide text-muted uppercase">Provenans</p>
          <ul className="flex flex-wrap gap-1.5">
            {(Object.keys(PROVENANCE_LABEL) as RecipeProvenance[]).map((p) => (
              <li key={p}>
                <Link
                  href={`/resep?bukti=${p}`}
                  aria-current={prov === p ? "page" : undefined}
                  className={`whitespace-nowrap rounded-pill border px-3 py-1 text-[11px] font-bold transition ${
                    prov === p ? "border-deep bg-deep text-white" : "border-line bg-white text-deep"
                  }`}
                >
                  {PROVENANCE_LABEL[p]}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="rounded-card border border-warn/30 bg-warn-soft/40 p-3.5">
        <p className="text-[12px] font-bold leading-relaxed text-deep">
          <span aria-hidden="true">⚠</span> Belum ada satu pun resep di sini yang punya uji klinis
          khusus untuk kombinasi resepnya. Itu bukan kegagalan — itu fakta yang harus Anda tahu
          sebelum mencoba.
        </p>
      </div>

      <SectionHeading
        eyebrow="Katalog"
        title={`${list.length} resep${activeFilters ? " (tersaring)" : ""}`}
        description="Buka detail untuk kutipan asli, dosis historis, dan hasil audit yang diperbarui menjadi 11 agen."
      />

      <ul className="grid gap-3 md:grid-cols-2">
        {list.map((r) => {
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
                  <strong className="font-bold text-deep">Untuk:</strong> {r.indication}
                </p>

                <p className="mt-1.5 text-[12px] text-muted">
                  {r.ingredients.map((i) => i.name).slice(0, 4).join(" · ")}
                  {r.ingredients.length > 4 ? ` +${r.ingredients.length - 4}` : ""}
                </p>

                <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
                  <span className={`nf-badge ${PROV_STYLE[r.provenance]}`}>
                    {PROVENANCE_LABEL[r.provenance]}
                  </span>
                  <span className="nf-badge bg-cream text-muted">{ROUTE_LABEL[r.route]}</span>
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
          <p className="text-sm font-bold text-deep">Tidak ada resep dengan saringan ini</p>
          <Link href="/resep" className="mt-2 inline-block text-xs font-extrabold text-leaf underline">
            Tampilkan semua resep
          </Link>
        </div>
      ) : null}

      {/* ── Classification literacy ──────────────────────────────────── */}
      <section className="rounded-card border border-line/70 bg-white p-4">
        <h2 className="text-sm font-extrabold text-deep">Apa arti label status bukti?</h2>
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

      <section className="rounded-card border border-leaf/25 bg-leaf/5 p-4">
        <h2 className="text-sm font-extrabold text-deep">Masih banyak yang belum terbuka</h2>
        <p className="mt-1.5 text-[12px] leading-relaxed text-ink/85">
          Serat Centhini disebut memuat 85 resep; kami baru mengurasi sebagian. Serat Kawruh menyebut
          lebih dari seribu. Kesenjangan ini nyata dan menjadi pekerjaan yang sedang berjalan —
          sebagian dilakukan oleh{" "}
          <Link href="/riset" className="font-bold text-leaf underline underline-offset-2">
            agen riset otonom
          </Link>
          , yang mengusulkan sumber baru tetapi tidak pernah menulis ke kitab tanpa persetujuan
          kurator.
        </p>
      </section>
    </div>
  );
}
