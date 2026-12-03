import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CITATION_BY_ID,
  FLORA_BY_ID,
  RECIPES,
  getCitations,
  getManuscript,
} from "@/lib/codex";
import { auditRecipe } from "@/lib/agents/orchestrator";
import { issueRecipeCertificate } from "@/lib/codex/certification";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { FotoFloraGambar } from "@/components/codex/FotoFlora";
import {
  leafFromDomainSignature,
  readLeafSignature,
} from "@/components/codex/LeafFigure";
import { PitaFotoFlora } from "@/components/codex/PitaFotoFlora";
import { getSpecies } from "@/lib/services/species-service";
import {
  SectionHeading,
  TierBadge,
  VerdictPill,
} from "@/components/codex/CodexUI";

export const revalidate = 3600;

export function generateStaticParams() {
  return RECIPES.map((r) => ({ id: r.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const r = RECIPES.find((x) => x.id === id);
  if (!r) return { title: "Resep tidak ditemukan" };
  return {
    title: r.title,
    description: `${r.title} — ${r.indication}. ${r.dosage}`,
  };
}

export default async function ResepDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const recipe = RECIPES.find((r) => r.id === id);
  if (!recipe) notFound();

  const manuscript = getManuscript(recipe.manuscriptId);
  const audit = auditRecipe(recipe.id);
  const citations = getCitations(recipe.citationIds);
  const cert = issueRecipeCertificate(recipe.id);

  /*
   * Daun tanaman utama resep ini — "bahan yang bisa dilihat". Diambil dari
   * bahan pertama yang punya data morfologi, karena tidak semua bahan adalah
   * tanaman yang terdaftar di korpus (mis. gula aren, air).
   */
  const utama = recipe.ingredients.find(
    (ing) => ing.floraId && FLORA_BY_ID[ing.floraId],
  );
  const taxon = utama?.floraId ? FLORA_BY_ID[utama.floraId] : undefined;
  const domainLeaf = utama?.floraId
    ? getSpecies(utama.floraId)?.leafSignature
    : undefined;
  const leaf =
    readLeafSignature(taxon?.morphology.leaf) ??
    (domainLeaf ? leafFromDomainSignature(domainLeaf) : null);

  return (
    <article className="space-y-6">
      <Breadcrumb
        items={[
          { href: "/", label: "Beranda" },
          { href: "/resep", label: "Resep" },
          { label: recipe.title },
        ]}
      />

      <header className="rounded-card border border-line/70 bg-white p-5 md:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold leading-tight text-deep md:text-3xl">
              {recipe.title}
            </h1>
            <p className="mt-1 text-sm text-muted">
              Indikasi tradisional:{" "}
              <strong className="text-ink">{recipe.indication}</strong>
            </p>
            {manuscript ? (
              <p className="mt-1 text-xs text-muted">
                Dari{" "}
                <Link
                  href={`/naskah/${manuscript.id}`}
                  className="font-bold text-leaf underline underline-offset-2"
                >
                  {manuscript.title}
                </Link>
                {manuscript.yearApprox ? ` (± ${manuscript.yearApprox})` : ""} ·{" "}
                {recipe.regionalContext}
              </p>
            ) : null}
          </div>
          <div className="flex shrink-0 flex-col items-center gap-1.5">
            <VerdictPill verdict={audit.verdict} />
            {/* Foto tanaman, bukan diagram daun. Pembaca resep ingin tahu
                "kelor itu yang mana", dan bentuk daun tidak menjawabnya. */}
            {leaf && taxon ? (
              <Link
                href={`/spesies/${taxon.id}`}
                className="hidden w-[104px] overflow-hidden rounded-xl border border-line/70 bg-white transition hover:border-leaf/50 sm:block"
                title={`Foto ${taxon.commonName}`}
              >
                <span className="relative block aspect-square w-full bg-deep">
                  <FotoFloraGambar
                    floraId={taxon.id}
                    nama={taxon.commonName}
                    ciri={`${leaf.shape}, tepi ${leaf.margin}, pertulangan ${leaf.venation}`}
                    kreditRingkas
                  />
                </span>
                <span className="block py-1 text-center text-[9px] font-extrabold tracking-wide text-leaf uppercase">
                  {taxon.commonName}
                </span>
              </Link>
            ) : null}
          </div>
        </div>

        {recipe.mantra ? (
          <blockquote className="mt-5 rounded-xl bg-cream px-4 py-3.5 font-serif text-[15px] leading-relaxed text-deep/90 italic">
            &ldquo;{recipe.mantra}&rdquo;
            <footer className="mt-1.5 font-sans text-[10px] font-extrabold tracking-wide text-muted uppercase not-italic">
              Kutipan mantra dari naskah · {recipe.regionalContext}
            </footer>
          </blockquote>
        ) : null}
      </header>

      <div
        className="rounded-card border border-warn/35 bg-warn-soft/40 p-4"
        role="note"
      >
        <p className="text-[13px] font-bold leading-relaxed text-deep">
          <span aria-hidden="true">⚠</span> {audit.literatureVsLore.note}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <section aria-labelledby="bahan">
            <SectionHeading
              eyebrow="Komposisi"
              title="Bahan & cara pembuatan"
            />
            <div className="overflow-hidden rounded-card border border-line/70 bg-white">
              <table className="w-full text-left text-[13px]">
                <thead className="hidden bg-cream/70 sm:table-header-group">
                  <tr>
                    <th
                      scope="col"
                      className="px-3 py-2 font-extrabold text-deep"
                    >
                      Bahan
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-2 font-extrabold text-deep"
                    >
                      Bagian
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-2 font-extrabold text-deep"
                    >
                      Monograf
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {recipe.ingredients.map((ing) => {
                    const flora = ing.floraId ? FLORA_BY_ID[ing.floraId] : null;
                    return (
                      <tr
                        key={ing.name}
                        className="block py-2.5 sm:table-row sm:py-0"
                      >
                        <td className="block px-3 font-semibold text-ink sm:table-cell sm:py-2">
                          {ing.name}
                        </td>
                        <td className="block px-3 text-[12px] text-muted sm:table-cell sm:py-2 sm:text-[13px]">
                          {/* On phones the "Bagian" column label is hidden, so the
                              value needs its own prefix to stay interpretable. */}
                          <span className="text-muted/70 sm:hidden">
                            Bagian:{" "}
                          </span>
                          {ing.note ?? "—"}
                        </td>
                        <td className="block px-3 text-[11px] sm:table-cell sm:py-2 sm:text-[13px]">
                          {flora ? (
                            <Link
                              href={`/kitab/${flora.id}`}
                              className="font-bold text-leaf underline underline-offset-2"
                            >
                              Monograf: {flora.commonName}
                            </Link>
                          ) : (
                            <span className="text-muted">Belum di korpus</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <ol className="mt-3 space-y-1.5">
              {recipe.preparation.map((step, i) => (
                <li key={step} className="flex gap-2.5 text-[13px] text-ink/85">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-deep font-mono text-[10px] font-bold text-white">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>

            <div className="mt-3 rounded-xl border border-line/70 bg-white p-3">
              <p className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
                Dosis historis
              </p>
              <p className="mt-0.5 text-[13px] leading-relaxed text-ink/85">
                {recipe.dosage}
              </p>
            </div>
          </section>

          <section aria-labelledby="catatan-kurator">
            <SectionHeading
              eyebrow="Catatan kurator"
              title="Kejujuran soal bukti"
            />
            <p className="rounded-card border border-line/70 bg-white p-4 text-[13px] leading-relaxed text-ink/85">
              {recipe.notes}
            </p>
          </section>

          <section aria-labelledby="audit-resep">
            <SectionHeading
              eyebrow="Pemeriksaan berlapis"
              title="Sepuluh pemeriksaan atas resep ini"
              description={audit.disclaimer}
            />
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {audit.agents.map((a) => (
                <li
                  key={a.agentId}
                  className="rounded-xl border border-line/70 bg-white p-2.5"
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <p className="text-[12px] font-extrabold text-deep">
                      {a.name}
                    </p>
                    <span
                      className={`nf-badge shrink-0 ${
                        a.status === "pass"
                          ? "bg-ok-soft text-ok"
                          : a.status === "warn"
                            ? "bg-warn-soft text-warn"
                            : "bg-danger text-white"
                      }`}
                    >
                      {a.status === "pass"
                        ? "Lolos"
                        : a.status === "warn"
                          ? "Catatan"
                          : "Blokir"}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-muted">
                    {a.summary}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="space-y-4">
          <section
            aria-labelledby="status-bukti"
            className="rounded-card border border-line/70 bg-white p-4"
          >
            <h2
              id="status-bukti"
              className="text-[11px] font-extrabold tracking-[0.16em] text-leaf uppercase"
            >
              Status bukti
            </h2>
            <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-deep">
              Tier {audit.evidenceTier}
            </p>
            <p className="mt-1 text-[12px] leading-snug text-ink/80">
              {audit.clinicalLabel}
            </p>
            <ul className="mt-2.5 space-y-1.5 border-t border-line/60 pt-2.5">
              {citations.map((c) => (
                <li
                  key={c.id}
                  className="flex items-start justify-between gap-1.5"
                >
                  <span className="text-[11px] leading-snug text-ink/80">
                    {c.title}
                  </span>
                  <TierBadge tier={c.evidenceTier} />
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-card border border-gold/40 bg-gold-soft/25 p-4">
            <h2 className="text-[11px] font-extrabold tracking-[0.16em] text-deep uppercase">
              Sertifikat provenans resep
            </h2>
            <p className="mt-1.5 text-[12px] leading-snug text-ink/80">
              Menyatakan naskah sumber, kustodian, dan status bukti secara
              eksplisit agar tidak diklaim lebih dari kenyataan.
            </p>
            <p className="mt-2 font-mono text-[10px] break-all text-muted">
              {cert.certificateNo}
            </p>
            <Link
              href={`/sertifikat/${cert.id}`}
              className="mt-2 inline-flex text-xs font-extrabold text-leaf underline underline-offset-2"
            >
              Lihat sertifikat →
            </Link>
          </section>

          <section className="rounded-card border border-danger/25 bg-danger-soft/30 p-4">
            <h2 className="text-[11px] font-extrabold tracking-[0.16em] text-danger uppercase">
              Bukan anjuran medis
            </h2>
            <p className="mt-1.5 text-[12px] leading-relaxed text-ink/85">
              Jika Anda sedang mengonsumsi obat resep, periksa dulu lewat{" "}
              <Link
                href="/interaksi"
                className="font-bold text-danger underline"
              >
                pemeriksa interaksi
              </Link>
              . Untuk keluhan yang menetap, hubungi tenaga kesehatan. Darurat:{" "}
              <a href="tel:119" className="font-bold underline">
                119
              </a>
              .
            </p>
          </section>

          {citations.length > 0 ? (
            <section className="rounded-card border border-line/70 bg-white p-4">
              <h2 className="text-[11px] font-extrabold tracking-[0.16em] text-leaf uppercase">
                Rujukan lengkap
              </h2>
              <ul className="mt-2 space-y-2">
                {recipe.citationIds.map((cid) => {
                  const c = CITATION_BY_ID[cid];
                  if (!c) return null;
                  return (
                    <li key={cid} className="border-l-2 border-line pl-2">
                      <p className="text-[11px] font-bold leading-snug text-deep">
                        {c.title}
                      </p>
                      <p className="text-[10px] text-muted">
                        {[c.author, c.year].filter(Boolean).join(", ")}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}
        </aside>
      </div>
      {/*
        Foto seluruh bahan tanaman resep ini. Bukan hanya bahan utama: pembaca
        perlu mengenali setiap tanaman yang disebut, dan foto adalah satu-satunya
        cara mengenali tumbuhan tanpa menebak dari namanya.
      */}
      <PitaFotoFlora
        floraIds={recipe.ingredients.map((ing) => ing.floraId)}
        judul="Tanaman dalam resep ini"
      />
    </article>
  );
}
