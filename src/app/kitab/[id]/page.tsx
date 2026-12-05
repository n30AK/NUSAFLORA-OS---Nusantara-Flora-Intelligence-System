import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  EVIDENCE_TIER_LABEL,
  getCitations,
  getFlora,
  getAllFlora,
  getManuscript,
  getRecipesForFlora,
  strongestTier,
} from "@/lib/codex";
import { bacaKorpus } from "@/lib/ops/korpus";
import { auditFlora } from "@/lib/agents/orchestrator";
import { issueFloraCertificate } from "@/lib/codex/certification";
import { getSpecies } from "@/lib/services/species-service";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { IlustrasiFlora } from "@/components/codex/IlustrasiFlora";
import {
  leafFromDomainSignature,
  readLeafSignature,
} from "@/components/codex/LeafFigure";
import {
  ConservationBadge,
  Prose,
  SectionHeading,
  TierBadge,
  VerdictPill,
} from "@/components/codex/CodexUI";

export const revalidate = 3600;

export async function generateStaticParams() {
  return getAllFlora().map((f) => ({ id: f.id }));
}

/**
 * Satu spesies, dengan suntingan dashboard diterapkan.
 *
 * Monograf dibaca dari korpus yang BERLAKU — kode, dengan suntingan basis
 * data di atasnya. Bila Supabase tidak terjangkau, `bacaKorpus` jatuh ke kode
 * dan halaman tetap tampil utuh; yang hilang hanya suntingan terakhir.
 */
async function floraBerlaku(id: string) {
  const dasar = getFlora(id);
  if (!dasar) return undefined;
  const { flora } = await bacaKorpus([dasar]);
  return flora[0];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const flora = await floraBerlaku(id);
  if (!flora) return { title: "Spesies tidak ditemukan" };
  return {
    title: `${flora.commonName} — ${flora.scientificName}`,
    description: `${flora.commonName} (${flora.scientificName}), famili ${flora.family}. Status IUCN ${flora.conservation}. Klaim: ${flora.claimAllowed}`,
  };
}

export default async function MonographPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  /*
   * Monograf dibaca dari korpus yang BERLAKU — kode, dengan suntingan basis
   * data di atasnya. Bila Supabase tidak terjangkau, `bacaKorpus` jatuh ke
   * kode dan halaman tetap tampil utuh.
   */
  const flora = await floraBerlaku(id);
  if (!flora) notFound();

  const audit = auditFlora(flora.id);
  const recipes = getRecipesForFlora(flora.id);
  const citations = getCitations(flora.citationIds);
  const tier = strongestTier(flora);
  const cert = issueFloraCertificate(flora.id);
  /* Ciri daun: utamakan prosa morfologi di korpus; bila tidak ada, jatuhkan ke
     `leafSignature` domain (Latin) yang diterjemahkan ke istilah Indonesia. */
  const domainLeaf = getSpecies(flora.id)?.leafSignature;
  const leaf =
    readLeafSignature(flora.morphology.leaf) ??
    (domainLeaf ? leafFromDomainSignature(domainLeaf) : null);

  const manuscripts = [...new Set(recipes.map((r) => r.manuscriptId))]
    .map(getManuscript)
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  return (
    <article className="space-y-7">
      <Breadcrumb
        items={[
          { href: "/", label: "Beranda" },
          { href: "/kitab", label: "Kitab Obat" },
          { label: flora.commonName },
        ]}
      />

      <header className="nf-header-deep overflow-hidden rounded-card border border-line/70 bg-white p-5 md:p-7">
        <div className="grid items-start gap-5 md:grid-cols-[1fr_auto]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <h1 className="text-2xl font-extrabold leading-tight text-deep md:text-3xl">
                  {flora.commonName}
                </h1>
                <p className="mt-0.5 font-serif text-base italic text-muted">
                  {flora.scientificName}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {flora.family} · {flora.genus} · {flora.lifeForm}
                </p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <VerdictPill verdict={audit.verdict} />
                <span className="font-mono text-[10px] text-muted">
                  {audit.agents.length} agen · keyakinan{" "}
                  {(audit.confidence * 100).toFixed(0)}%
                </span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              <TierBadge tier={tier} label={EVIDENCE_TIER_LABEL[tier as 1]} />
              <ConservationBadge code={flora.conservation} />
              {flora.toxic ? (
                <span className="nf-badge bg-danger text-white">Beracun</span>
              ) : null}
              {flora.protectedId ? (
                <span className="nf-badge bg-deep text-teal-deep">
                  Dilindungi Indonesia
                </span>
              ) : null}
              {flora.endemic ? (
                <span className="nf-badge bg-gold-soft text-deep">Endemik</span>
              ) : null}
              {flora.kingdoms.map((k) => (
                <span key={k} className="nf-badge bg-line/50 text-deep">
                  {k}
                </span>
              ))}
            </div>
          </div>

          {flora.toxic ? (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-danger/40 bg-danger-soft p-3"
            >
              <p className="text-sm font-extrabold text-danger">
                Peringatan toksikologi
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-danger/90">
                {flora.contraindications.join(". ")}. Interaksi:{" "}
                {flora.interactionSummary}
              </p>
              <Link
                href="/interaksi"
                className="mt-2 inline-block text-xs font-extrabold text-danger underline"
              >
                Periksa interaksi obat →
              </Link>
            </div>
          ) : null}

          <p className="mt-4 rounded-xl bg-cream px-3 py-2.5 text-[13px] leading-relaxed text-ink/85">
            <strong className="text-deep">Klaim yang diizinkan:</strong>{" "}
            {flora.claimAllowed}
          </p>
        </div>

        {/*
          Foto spesimen di samping ringkasan. Dulu blok ini memuat ilustrasi
          sintetis ditambah diagram daun: dua-duanya gambar buatan, dan
          pembaca yang ingin melihat tanamannya tidak mendapatkannya.
          Data morfologi tetap tampil — sebagai teks di bawah foto.
        */}
        <figure className="hidden w-[300px] shrink-0 self-start overflow-hidden rounded-xl border border-line/70 bg-white md:block">
          <div className="relative aspect-[4/3] w-full bg-deep">
            <IlustrasiFlora
              floraId={flora.id}
              nama={flora.commonName}
              ciri={
                leaf
                  ? `${leaf.shape}, tepi ${leaf.margin}, pertulangan ${leaf.venation}`
                  : flora.lifeForm
              }
              rasio="hero"
              prioritas
            />
          </div>
          <figcaption className="flex items-center gap-2 border-t border-line/70 px-3 py-2">
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg border border-line/70 bg-cream/60 font-mono text-[9px] font-extrabold leading-none text-leaf"
            >
              {leaf?.shape.slice(0, 3).toUpperCase() ?? "—"}
            </span>
            <span className="min-w-0">
              <span className="block text-[9px] font-extrabold tracking-[0.16em] text-teal-deep uppercase">
                Ciri daun
              </span>
              <span className="mt-0.5 block text-[10px] font-bold leading-snug text-deep">
                {leaf?.shape ?? "bentuk belum dicatat"} · tepi{" "}
                {leaf?.margin ?? "—"}
              </span>
              <span className="block text-[9px] leading-snug text-muted">
                pertulangan {leaf?.venation ?? "—"}
              </span>
            </span>
          </figcaption>
        </figure>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <section aria-labelledby="penggunaan">
            <SectionHeading
              eyebrow="Penggunaan"
              title="Bagian, olahan, dan dosis"
            />
            <div className="overflow-hidden rounded-card border border-line/70">
              <table className="w-full text-left text-[13px]">
                <tbody className="divide-y divide-line/60">
                  <tr className="block sm:table-row">
                    <th scope="row" className="nf-throw">
                      Bagian
                    </th>
                    <td className="nf-tdrow">{flora.partsUsed.join(", ")}</td>
                  </tr>
                  <tr className="block sm:table-row">
                    <th scope="row" className="nf-throw">
                      Olahan
                    </th>
                    <td className="nf-tdrow">
                      {flora.preparations.join(", ")}
                    </td>
                  </tr>
                  <tr className="block sm:table-row">
                    <th scope="row" className="nf-throw">
                      Dosis
                    </th>
                    <td className="nf-tdrow">{flora.doseNote}</td>
                  </tr>
                  <tr className="block sm:table-row">
                    <th scope="row" className="nf-throw">
                      Kontraindikasi
                    </th>
                    <td className="nf-tdrow">
                      {flora.contraindications.length > 0
                        ? flora.contraindications.join(" · ")
                        : "Tidak ada catatan khusus"}
                    </td>
                  </tr>
                  <tr className="block sm:table-row">
                    <th scope="row" className="nf-throw">
                      Interaksi
                    </th>
                    <td className="nf-tdrow">{flora.interactionSummary}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="morfologi">
            <SectionHeading eyebrow="Botani" title="Morfologi & sebaran" />
            <dl className="grid gap-2 sm:grid-cols-2">
              {Object.entries(flora.morphology).map(([key, value]) =>
                value ? (
                  <div
                    key={key}
                    className="rounded-xl border border-line/70 bg-white p-3"
                  >
                    <dt className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
                      {key}
                    </dt>
                    <dd className="mt-0.5 text-[13px] leading-snug text-ink/85">
                      {value}
                    </dd>
                  </div>
                ) : null,
              )}
              <div className="rounded-xl border border-line/70 bg-white p-3">
                <dt className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
                  Sebaran
                </dt>
                <dd className="mt-0.5 text-[13px] leading-snug text-ink/85">
                  {flora.distribution.join(", ")}
                </dd>
              </div>
              <div className="rounded-xl border border-line/70 bg-white p-3">
                <dt className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
                  Habitat
                </dt>
                <dd className="mt-0.5 text-[13px] leading-snug text-ink/85">
                  {flora.habitat}
                </dd>
              </div>
            </dl>
          </section>

          {recipes.length > 0 ? (
            <section aria-labelledby="resep">
              <SectionHeading
                eyebrow="Warisan tertulis"
                title="Resep yang memakai tumbuhan ini"
                description="Ditampilkan sebagai pengetahuan historis. Label status bukti ada di setiap resep."
              />
              <ul className="space-y-2">
                {recipes.map((r) => {
                  const m = getManuscript(r.manuscriptId);
                  return (
                    <li key={r.id}>
                      <Link
                        href={`/resep/${r.id}`}
                        className="block rounded-card border border-line/80 bg-white p-3.5 transition hover:border-leaf/50 hover:shadow-card"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-extrabold text-deep">
                              {r.title}
                            </p>
                            <p className="truncate text-xs text-muted">
                              {m?.title} · {r.regionalContext}
                            </p>
                          </div>
                          <span className="nf-badge shrink-0 bg-line/50 text-deep">
                            {r.clinicalStatus === "traditional_only"
                              ? "Tradisional"
                              : "Pra-klinis"}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[13px] text-ink/80">
                          <strong className="font-bold text-deep">
                            Indikasi:
                          </strong>{" "}
                          {r.indication}
                        </p>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          <section aria-labelledby="agen">
            <SectionHeading
              eyebrow="Pemeriksaan berlapis"
              title="Sepuluh pemeriksaan atas entri ini"
              description={audit.disclaimer}
            />
            <h3 id="agen" className="sr-only">
              Hasil pemeriksaan
            </h3>
            <ul className="space-y-1.5">
              {audit.agents.map((a) => (
                <li
                  key={a.agentId}
                  className="rounded-xl border border-line/70 bg-white p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[13px] font-extrabold text-deep">
                        {a.name}
                      </p>
                      <p className="text-[11px] text-muted">{a.role}</p>
                    </div>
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
                  <p className="mt-1.5 text-[12px] leading-snug text-ink/80">
                    {a.summary}
                  </p>
                  {a.findings.length > 0 ? (
                    <ul className="mt-1.5 space-y-0.5">
                      {a.findings.slice(0, 3).map((f) => (
                        <li
                          key={f}
                          className="flex gap-1.5 text-[11px] leading-snug text-muted"
                        >
                          <span aria-hidden="true" className="text-leaf">
                            —
                          </span>
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <section
            aria-labelledby="sitasi"
            className="rounded-card border border-line/70 bg-white p-4"
          >
            <h2
              id="sitasi"
              className="text-[11px] font-extrabold tracking-[0.16em] text-leaf uppercase"
            >
              Sitasi & sumber
            </h2>
            <ul className="mt-2.5 space-y-2.5">
              {citations.map((c) => (
                <li key={c.id} className="border-l-2 border-line pl-2.5">
                  <div className="flex items-start justify-between gap-1.5">
                    <p className="text-[12px] font-bold leading-snug text-deep">
                      {c.title}
                    </p>
                    <TierBadge tier={c.evidenceTier} />
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {[c.author, c.year, c.publisher]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {c.note ? (
                    <p className="mt-0.5 text-[11px] text-muted/85">{c.note}</p>
                  ) : null}
                </li>
              ))}
              {citations.length === 0 ? (
                <li className="text-xs text-muted">
                  Belum ada sitasi terkurasi.
                </li>
              ) : null}
            </ul>
          </section>

          {manuscripts.length > 0 ? (
            <section
              aria-labelledby="naskah-sumber"
              className="rounded-card border border-line/70 bg-white p-4"
            >
              <h2
                id="naskah-sumber"
                className="text-[11px] font-extrabold tracking-[0.16em] text-leaf uppercase"
              >
                Naskah sumber
              </h2>
              <ul className="mt-2.5 space-y-2">
                {manuscripts.map((m) => (
                  <li key={m.id}>
                    <Link href={`/naskah/${m.id}`} className="group block">
                      <p className="text-[12px] font-bold text-deep group-hover:text-leaf">
                        {m.title}
                      </p>
                      <p className="text-[11px] text-muted">
                        {m.era} · {m.language}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="rounded-card border border-gold/40 bg-gold-soft/25 p-4">
            <h2 className="text-[11px] font-extrabold tracking-[0.16em] text-deep uppercase">
              Sertifikat provenans
            </h2>
            <p className="mt-1.5 text-[12px] leading-snug text-ink/80">
              Memuat 9 field minimum IRCC Nagoya dan pernyataan GRATK. Dapat
              diverifikasi dengan menghitung ulang SHA-256.
            </p>
            <p className="mt-2 font-mono text-[10px] break-all text-muted">
              {cert.certificateNo}
            </p>
            <Link
              href={`/sertifikat/${cert.id}`}
              className="mt-2 inline-flex text-xs font-extrabold text-leaf underline underline-offset-2"
            >
              Lihat & verifikasi sertifikat →
            </Link>
          </section>

          <Prose>
            <p className="text-[11px] leading-relaxed text-muted">
              Monograf ini bagian dari korpus NUSAFLORA. Setiap pernyataannya
              dapat dilacak ke naskah atau literatur sumbernya, dan korpus ini
              hanya-baca: perubahannya tercatat, bukan disunting diam-diam.
            </p>
          </Prose>
        </aside>
      </div>
    </article>
  );
}
