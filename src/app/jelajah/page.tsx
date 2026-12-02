import type { Metadata } from "next";
import Link from "next/link";
import { FLORA_BY_ID } from "@/lib/codex/flora";
import { MANUSCRIPTS, CITATION_BY_ID } from "@/lib/codex/manuscripts";
import { RECIPES, PROVENANCE_LABEL } from "@/lib/codex/recipes";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { SectionHeading } from "@/components/codex/CodexUI";

export const metadata: Metadata = {
  title: "Jelajah Korpus — Peta Pengetahuan",
  description:
    "Jelajahi hubungan antara naskah, resep, flora, dan sitasi dalam korpus NUSAFLORA sebagai graf yang dapat ditelusuri.",
};

type SP = Promise<{ naskah?: string; flora?: string }>;

export default async function JelajahPage({
  searchParams,
}: {
  searchParams: SP;
}) {
  const sp = await searchParams;
  const focusManuscript = sp.naskah
    ? MANUSCRIPTS.find((m) => m.id === sp.naskah)
    : undefined;
  const focusFlora = sp.flora ? FLORA_BY_ID[sp.flora] : undefined;

  // Derived graph edges
  const manuscriptRecipes = focusManuscript
    ? RECIPES.filter((r) => r.manuscriptId === focusManuscript.id)
    : [];
  const floraRecipes = focusFlora
    ? RECIPES.filter((r) =>
        r.ingredients.some((i) => i.floraId === focusFlora.id),
      )
    : [];
  const focus = focusManuscript ?? focusFlora;
  const focusRecipes = focusManuscript ? manuscriptRecipes : floraRecipes;

  // Citations referenced by the focus
  const focusCitations = [
    ...new Set(
      focusRecipes
        .flatMap((r) => r.citationIds)
        .concat(focusFlora?.citationIds ?? []),
    ),
  ]
    .map((id) => CITATION_BY_ID[id])
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  // Flora involved in focus recipes
  const focusFloraIds = [
    ...new Set(
      focusRecipes
        .flatMap((r) => r.ingredients.map((i) => i.floraId))
        .filter(Boolean),
    ),
  ].filter((id): id is string => Boolean(id));

  // Manuscripts that share those flora
  const sharedManuscripts = focusFlora
    ? MANUSCRIPTS.filter((m) =>
        RECIPES.some(
          (r) =>
            r.manuscriptId === m.id &&
            r.ingredients.some((i) => i.floraId === focusFlora.id),
        ),
      )
    : [];

  const totalEdges =
    RECIPES.reduce(
      (s, r) => s + r.ingredients.filter((i) => i.floraId).length,
      0,
    ) + RECIPES.reduce((s, r) => s + r.citationIds.length, 0);

  return (
    <div className="space-y-7">
      <Breadcrumb
        items={[{ href: "/", label: "Beranda" }, { label: "Jelajah Korpus" }]}
      />

      <ModuleHeader
        hero="kitab"
        eyebrow="Peta pengetahuan"
        title="Jelajah korpus"
        stats={[
          { value: MANUSCRIPTS.length, label: "Naskah", hint: "titik masuk" },
          { value: RECIPES.length, label: "Resep", hint: "menghubungkan" },
          {
            value: Object.keys(FLORA_BY_ID).length,
            label: "Spesies",
            hint: "dipakai resep",
          },
          { value: totalEdges, label: "Tautan", hint: "graf, bukan daftar" },
        ]}
      >
        Kitab ini bukan daftar datar — ia graf. Naskah melahirkan resep, resep
        memakai tumbuhan, tumbuhan menunjuk sitasi, sitasi kembali ke naskah.
        Mulai dari mana saja dan ikuti tautannya.
      </ModuleHeader>

      {/* ── Entry points ─────────────────────────────────────────────── */}
      <section aria-labelledby="masuk">
        <SectionHeading
          eyebrow="Pintu masuk"
          title="Mulai dari naskah atau dari tumbuhan"
        />
        <h2 id="masuk" className="sr-only">
          Pintu masuk
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <p className="mb-1.5 text-[10px] font-extrabold tracking-wide text-muted uppercase">
              Naskah
            </p>
            <ul className="space-y-1">
              {MANUSCRIPTS.map((m) => {
                const n = RECIPES.filter((r) => r.manuscriptId === m.id).length;
                return (
                  <li key={m.id}>
                    <Link
                      href={`/jelajah?naskah=${m.id}`}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[12px] transition ${
                        focusManuscript?.id === m.id
                          ? "border-deep bg-deep text-white"
                          : "border-line bg-white text-deep hover:border-leaf/50"
                      }`}
                    >
                      <span className="truncate">{m.title}</span>
                      <span className="shrink-0 font-mono text-[10px] opacity-70">
                        {n}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <p className="mb-1.5 text-[10px] font-extrabold tracking-wide text-muted uppercase">
              Tumbuhan
            </p>
            <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {Object.values(FLORA_BY_ID).map((f) => {
                const n = RECIPES.filter((r) =>
                  r.ingredients.some((i) => i.floraId === f.id),
                ).length;
                return (
                  <li key={f.id}>
                    <Link
                      href={`/jelajah?flora=${f.id}`}
                      className={`flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] transition ${
                        focusFlora?.id === f.id
                          ? "border-deep bg-deep text-white"
                          : "border-line bg-white text-deep hover:border-leaf/50"
                      }`}
                    >
                      <span className="truncate">{f.commonName}</span>
                      <span className="shrink-0 font-mono text-[9px] opacity-70">
                        {n}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      {/* ── The graph for the focused node ───────────────────────────── */}
      {focus ? (
        <section aria-labelledby="graf">
          <SectionHeading
            eyebrow="Graf fokus"
            title={
              focusManuscript ? focusManuscript.title : focusFlora!.commonName
            }
            description={
              focusManuscript
                ? "Resep yang lahir dari naskah ini, tumbuhan yang dipakainya, dan literatur yang menopangnya."
                : "Resep yang memakai tumbuhan ini, naskah asalnya, dan literatur pendukung."
            }
          />
          <h2 id="graf" className="sr-only">
            Graf
          </h2>

          <div className="grid gap-4 md:grid-cols-3">
            {/* Node column 1: source */}
            <div className="rounded-card border border-line/70 bg-white p-3">
              <p className="mb-2 text-[10px] font-extrabold tracking-wide text-muted uppercase">
                {focusManuscript ? "Naskah" : "Tumbuhan"}
              </p>
              {focusManuscript ? (
                <Link href={`/naskah/${focusManuscript.id}`} className="block">
                  <p className="text-[13px] font-extrabold text-deep">
                    {focusManuscript.title}
                  </p>
                  <p className="text-[11px] text-muted">
                    {focusManuscript.era}
                    {focusManuscript.yearApprox
                      ? ` · ± ${focusManuscript.yearApprox}`
                      : ""}
                  </p>
                </Link>
              ) : (
                <Link href={`/kitab/${focusFlora!.id}`} className="block">
                  <p className="text-[13px] font-extrabold text-deep">
                    {focusFlora!.commonName}
                  </p>
                  <p className="text-[11px] italic text-muted">
                    {focusFlora!.scientificName}
                  </p>
                </Link>
              )}
            </div>

            {/* Node column 2: recipes */}
            <div className="rounded-card border border-line/70 bg-white p-3">
              <p className="mb-2 text-[10px] font-extrabold tracking-wide text-muted uppercase">
                Resep ({focusRecipes.length})
              </p>
              <ul className="space-y-1">
                {focusRecipes.slice(0, 12).map((r) => (
                  <li key={r.id}>
                    <Link
                      href={`/resep/${r.id}`}
                      className="block truncate rounded bg-cream/70 px-2 py-1 text-[11px] font-semibold text-deep hover:bg-cream"
                    >
                      {r.title}
                      <span className="ml-1 text-[9px] font-normal text-muted">
                        {PROVENANCE_LABEL[r.provenance]}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Node column 3: flora / manuscripts */}
            <div className="rounded-card border border-line/70 bg-white p-3">
              <p className="mb-2 text-[10px] font-extrabold tracking-wide text-muted uppercase">
                {focusFlora
                  ? `Naskah (${sharedManuscripts.length})`
                  : `Tumbuhan (${focusFloraIds.length})`}
              </p>
              <ul className="space-y-1">
                {focusFlora
                  ? sharedManuscripts.map((m) => (
                      <li key={m.id}>
                        <Link
                          href={`/jelajah?naskah=${m.id}`}
                          className="block truncate rounded bg-cream/70 px-2 py-1 text-[11px] font-semibold text-deep hover:bg-cream"
                        >
                          {m.title}
                        </Link>
                      </li>
                    ))
                  : focusFloraIds.map((id) => {
                      const f = FLORA_BY_ID[id];
                      return (
                        <li key={id}>
                          <Link
                            href={`/jelajah?flora=${id}`}
                            className="block truncate rounded bg-cream/70 px-2 py-1 text-[11px] font-semibold text-deep hover:bg-cream"
                          >
                            {f?.commonName ?? id}
                          </Link>
                        </li>
                      );
                    })}
              </ul>
            </div>
          </div>

          {focusCitations.length > 0 ? (
            <div className="mt-3 rounded-card border border-line/70 bg-cream/60 p-3">
              <p className="mb-1.5 text-[10px] font-extrabold tracking-wide text-muted uppercase">
                Literatur yang menopang ({focusCitations.length})
              </p>
              <ul className="flex flex-wrap gap-1.5">
                {focusCitations.map((c) => (
                  <li key={c.id}>
                    <span
                      className="rounded-pill bg-white px-2.5 py-1 text-[10px] font-bold text-deep"
                      title={c.title}
                    >
                      Tier {c.evidenceTier} · {c.title.slice(0, 40)}
                      {c.title.length > 40 ? "…" : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : (
        <SectionHeading
          eyebrow="Menunggu"
          title="Pilih satu naskah atau satu tumbuhan"
          description="Graf akan muncul di sini dengan semua tautannya."
        />
      )}

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link href="/kitab" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Kitab obat
        </Link>
        <Link href="/naskah" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Naskah
        </Link>
        <Link href="/resep" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Resep
        </Link>
      </div>
    </div>
  );
}
