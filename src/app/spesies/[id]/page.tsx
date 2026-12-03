import Link from "next/link";
import { notFound } from "next/navigation";
import {
  readLeafSignature,
  leafFromDomainSignature,
} from "@/components/codex/LeafFigure";
import type { Metadata } from "next";
import { getSpecies, listPublished } from "@/lib/services/species-service";
import { CITATIONS } from "@/lib/domain/kingdoms";
import { getFlora } from "@/lib/codex";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { ScanCta } from "./ScanCta";
import { FotoFloraGambar } from "@/components/codex/FotoFlora";

interface Props {
  params: Promise<{ id: string }>;
}

export function generateStaticParams() {
  return listPublished().map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const s = getSpecies(id);
  if (!s) return { title: "Spesies tidak ditemukan" };
  return {
    title: `${s.commonName} (${s.scientificName})`,
    description: s.claimAllowed,
  };
}

export default async function SpeciesPage({ params }: Props) {
  const { id } = await params;
  const s = getSpecies(id);
  if (!s) notFound();

  /*
   * Ciri daun dibaca dari data korpus: deskripsi morfologi (`leaf`) di codex
   * lebih kaya daripada ringkasan bentuk di domain. `getFlora` dipakai lebih
   * dulu; `leafSignature` menjadi cadangan bagi spesies lama yang hanya punya
   * ringkasan domain. Ciri ini tampil sebagai teks di bawah foto, bukan
   * sebagai gambar.
   */
  const taxon = getFlora(id);
  const leaf =
    readLeafSignature(taxon?.morphology.leaf) ??
    (s.leafSignature ? leafFromDomainSignature(s.leafSignature) : null);

  return (
    <article className="space-y-4">
      <nav aria-label="Breadcrumb" className="text-[12px] text-muted">
        <Link href="/kingdom" className="hover:text-deep hover:underline">
          Kingdom
        </Link>{" "}
        /{" "}
        <Link
          href={`/kingdom/${s.kingdoms[0]}`}
          className="hover:text-deep hover:underline"
        >
          {s.kingdoms[0]}
        </Link>{" "}
        / <span className="font-semibold text-deep">{s.commonName}</span>
      </nav>

      <header className="nf-card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-deep">
              {s.commonName}
            </h1>
            <p className="text-sm italic text-muted">
              {s.scientificName} · {s.family}
            </p>
            <p className="mt-1 text-[12px] text-muted">
              Nama lokal: {s.localNames.join(", ")}
              {s.jawaName ? ` · Jawa: ${s.jawaName}` : ""}
            </p>
          </div>
          <RiskBadge
            level={s.toxicity.isToxic ? "MERAH" : s.toxicity.level}
            context="toksikologi"
          />
        </div>

        {/*
         * Foto spesimen, bukan diagram garis. Sebelumnya blok ini menampilkan
         * `LeafFigure` — gambar vektor yang dibuat dari data morfologi — dan
         * teks yang menjelaskan bahwa itu memang bukan foto. Penjelasannya
         * benar, tetapi pengguna datang untuk melihat tanamannya.
         *
         * Data morfologi tidak dibuang: ia tetap tampil sebagai teks ciri di
         * bawah foto, dan tetap menjadi `alt` bila kelak ada spesies tanpa
         * foto. Yang berubah hanya mana yang menjadi gambar utama.
         */}
        <figure className="mt-4 overflow-hidden rounded-xl border border-line/70 bg-gradient-to-b from-cream to-white">
          <div className="relative aspect-[16/9] w-full bg-deep">
            <FotoFloraGambar
              floraId={s.id}
              nama={s.commonName}
              ciri={
                leaf
                  ? `${leaf.shape}, tepi ${leaf.margin}, pertulangan ${leaf.venation}`
                  : null
              }
              rasio="hero"
              prioritas
            />
          </div>
          <figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5">
            <span className="text-[10px] font-extrabold tracking-[0.16em] text-leaf uppercase">
              Ciri daun
            </span>
            {leaf ? (
              <span className="text-[13px] font-bold text-deep">
                {leaf.shape} · tepi {leaf.margin} · {leaf.venation}
              </span>
            ) : (
              <span className="text-[11px] leading-relaxed text-muted">
                Korpus belum mencatat bentuk daun spesies ini —{" "}
                {s.imageAlt.toLowerCase()}.
              </span>
            )}
          </figcaption>
        </figure>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="nf-badge bg-ok-soft text-green-800">
            {s.verificationStatus}
          </span>
          <span className="nf-badge bg-info-soft text-info">
            IUCN {s.conservationStatus}
          </span>
          <span className="nf-badge bg-line/60 text-ink">v{s.version}</span>
          {s.kingdoms.map((k) => (
            <span key={k} className="nf-badge bg-cream text-muted">
              {k}
            </span>
          ))}
        </div>
      </header>

      {s.toxicity.isToxic ? (
        <section
          aria-labelledby="bahaya"
          className="rounded-card border-2 border-danger bg-danger-soft p-4"
        >
          <h2 id="bahaya" className="text-sm font-extrabold text-red-900">
            ☠️ BAHAYA — JANGAN DIKONSUMSI
          </h2>
          <p className="mt-1 text-[13px] text-red-900">
            Gejala: {s.toxicity.symptoms.join(", ")}.
          </p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-[13px] font-semibold text-red-900">
            {s.toxicity.firstAid.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
      ) : null}

      <section aria-labelledby="klaim" className="nf-card">
        <h2 id="klaim" className="text-sm font-extrabold text-deep">
          Klaim yang diizinkan
        </h2>
        <p className="mt-1 text-[13px] text-ink">{s.claimAllowed}</p>
        <p className="mt-2 text-[11px] text-muted">
          Sesuai Peraturan BPOM 32/2022 — klaim terbatas, bukan klaim
          penyembuhan.
        </p>
      </section>

      <section aria-labelledby="guna" className="nf-card">
        <h2 id="guna" className="text-sm font-extrabold text-deep">
          Bagian & cara pakai
        </h2>
        <dl className="mt-2 space-y-2 text-[13px]">
          <div>
            <dt className="font-bold text-deep">Bagian digunakan</dt>
            <dd className="text-muted">{s.partUsed.join(", ")}</dd>
          </div>
          <div>
            <dt className="font-bold text-deep">Sediaan</dt>
            <dd className="text-muted">{s.preparation.join(", ")}</dd>
          </div>
          <div>
            <dt className="font-bold text-deep">Dosis & catatan</dt>
            <dd className="text-muted">{s.doseNote}</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="kontra" className="nf-card">
        <h2 id="kontra" className="text-sm font-extrabold text-deep">
          Kontraindikasi
        </h2>
        {s.contraindications.length === 0 ? (
          <p className="mt-1 text-[13px] text-muted">
            Belum ada data kontraindikasi.
          </p>
        ) : (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] text-muted">
            {s.contraindications.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="interaksi" className="nf-card">
        <h2 id="interaksi" className="text-sm font-extrabold text-deep">
          Interaksi obat terverifikasi
        </h2>
        <ul className="mt-2 space-y-2">
          {s.interactions.map((rule) => (
            <li
              key={rule.with.join("|")}
              className="rounded-xl border border-line p-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <RiskBadge level={rule.level} />
                <span className="text-[12px] font-bold text-deep">
                  {rule.with.join(" · ")}
                </span>
              </div>
              <p className="mt-1 text-[12px] text-muted">{rule.note}</p>
            </li>
          ))}
        </ul>
        <ScanCta speciesId={s.id} />
      </section>

      <section aria-labelledby="sumber" className="nf-card">
        <h2 id="sumber" className="text-sm font-extrabold text-deep">
          Sumber & sitasi
        </h2>
        <ul className="mt-2 space-y-1 text-[12px] text-muted">
          {s.citations.map((c) => {
            const known = CITATIONS[c.id];
            return (
              <li key={c.id} className="flex gap-1.5">
                <span aria-hidden="true">📚</span>
                <span>
                  {known?.source ?? c.source}
                  {known?.year
                    ? ` (${known.year})`
                    : c.year
                      ? ` (${c.year})`
                      : ""}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-[11px] text-muted">
          Data ini bersifat edukasi (UU 17/2023). Konsultasikan penggunaan
          dengan tenaga kesehatan.
        </p>
      </section>
    </article>
  );
}
