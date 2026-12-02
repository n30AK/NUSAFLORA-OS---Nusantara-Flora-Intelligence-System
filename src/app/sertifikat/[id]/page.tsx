import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FLORA, FLORA_BY_ID, RECIPES } from "@/lib/codex";
import {
  CERTIFICATE_VERSION,
  certificatePayload,
  issueFloraCertificate,
  issueRecipeCertificate,
  verifyCertificate,
  type DigitalCertificate,
} from "@/lib/codex/certification";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { TierBadge } from "@/components/codex/CodexUI";

export const revalidate = 3600;

export function generateStaticParams() {
  return [
    ...FLORA.map((f) => ({ id: `cert-${f.id}` })),
    ...RECIPES.map((r) => ({ id: `cert-${r.id}` })),
  ];
}

/** Certificates are a pure function of the subject, so the date is derived
 *  from the subject itself — stable output, reproducible hashes. */
const EPOCH = new Date("2026-12-01T00:00:00.000Z");

function buildCertificate(certId: string): DigitalCertificate | null {
  const key = certId.replace(/^cert-/, "");
  if (FLORA_BY_ID[key]) return issueFloraCertificate(key, EPOCH);
  if (RECIPES.some((r) => r.id === key))
    return issueRecipeCertificate(key, EPOCH);
  return null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const cert = buildCertificate(id);
  if (!cert) return { title: "Sertifikat tidak ditemukan" };
  return {
    title: `${cert.certificateNo} — ${cert.subject.label}`,
    description: `Digital Provenance Certificate untuk ${cert.subject.label}. Selaras IRCC Nagoya Art. 17(4) dan WIPO GRATK.`,
  };
}

export default async function CertificatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cert = buildCertificate(id);
  if (!cert) notFound();

  const verification = verifyCertificate(cert);
  const payload = certificatePayload(cert);

  return (
    <article className="space-y-6">
      <div className="no-print">
        <Breadcrumb
          items={[
            { href: "/", label: "Beranda" },
            { href: "/sertifikasi", label: "Sertifikasi" },
            { label: cert.certificateNo },
          ]}
        />
      </div>

      {/* The certificate itself — printable. */}
      <div className="overflow-hidden rounded-card border-2 border-gold/50 bg-white shadow-card">
        <div className="border-b-2 border-gold/30 bg-deep nf-header-deep px-5 py-5 text-white md:px-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[9px] font-extrabold tracking-[0.34em] text-teal-deep uppercase">
                NUSAFLORA OS · {CERTIFICATE_VERSION}
              </p>
              <h1 className="mt-1.5 text-xl font-extrabold leading-tight md:text-2xl">
                Digital Provenance Certificate
              </h1>
              <p className="text-[11px] text-white/60">
                Bukti provenans digital · Bukan izin resmi negara
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono text-sm font-bold tracking-wide text-teal-deep">
                {cert.certificateNo}
              </p>
              <p className="mt-0.5 text-[10px] text-white/60">
                {new Date(cert.issuedAt).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>
        </div>

        <div className="px-5 py-5 md:px-7">
          <p className="text-[10px] font-extrabold tracking-[0.2em] text-muted uppercase">
            Subjek sertifikat
          </p>
          <p className="mt-1 text-lg font-extrabold leading-tight text-deep">
            {cert.subject.label}
          </p>
          <p className="text-xs text-muted">
            {cert.subject.kind === "flora"
              ? "Spesies flora"
              : "Resep tradisional"}
            {cert.subject.region ? ` · ${cert.subject.region}` : ""}
          </p>

          <h2 className="mt-5 text-[10px] font-extrabold tracking-[0.2em] text-leaf uppercase">
            Sembilan field IRCC Nagoya Protocol Art. 17(4)
          </h2>
          <dl className="mt-2 grid gap-x-5 gap-y-2.5 sm:grid-cols-2">
            {[
              { k: "a · Otoritas penerbit", v: cert.ircc.issuingAuthority },
              { k: "b · Tanggal penerbitan", v: cert.ircc.dateOfIssuance },
              { k: "c · Penyedia", v: cert.ircc.provider },
              { k: "d · Pengenal unik", v: cert.ircc.uniqueIdentifier },
              { k: "e · Pemegang PIC", v: cert.ircc.picHolder },
              { k: "f · Materi yang dicakup", v: cert.ircc.subjectMatter },
              {
                k: "g · MAT dikonfirmasi",
                v: cert.ircc.matConfirmed ? "Ya" : "Belum",
              },
              {
                k: "h · PIC dikonfirmasi",
                v: cert.ircc.picConfirmed ? "Ya" : "Belum",
              },
              {
                k: "i · Jenis penggunaan",
                v:
                  cert.ircc.useType === "both"
                    ? "Komersial & non-komersial"
                    : cert.ircc.useType,
              },
            ].map((f) => (
              <div key={f.k} className="border-l-2 border-gold/40 pl-2.5">
                <dt className="text-[9px] font-extrabold tracking-wide text-muted uppercase">
                  {f.k}
                </dt>
                <dd className="mt-0.5 text-[12px] font-semibold leading-snug text-ink">
                  {f.v}
                </dd>
              </div>
            ))}
          </dl>

          <h2 className="mt-5 text-[10px] font-extrabold tracking-[0.2em] text-leaf uppercase">
            Pernyataan GRATK (asal-usul)
          </h2>
          <p className="mt-1 rounded-lg bg-cream p-3 text-[12px] leading-relaxed text-ink/85">
            {cert.gratkDisclosure}
          </p>

          <h2 className="mt-5 text-[10px] font-extrabold tracking-[0.2em] text-leaf uppercase">
            Dasar bukti ({cert.evidenceSummary.total} sitasi · tier terkuat{" "}
            {cert.evidenceSummary.highestTier})
          </h2>
          <ul className="mt-2 space-y-1.5">
            {cert.evidence.map((e) => (
              <li
                key={e.citationId}
                className="flex items-start justify-between gap-2"
              >
                <span className="min-w-0 text-[12px] leading-snug text-ink/85">
                  {e.title}
                  {e.year ? (
                    <span className="text-muted"> ({e.year})</span>
                  ) : null}
                </span>
                <TierBadge tier={e.evidenceTier} />
              </li>
            ))}
            {cert.evidence.length === 0 ? (
              <li className="text-[12px] text-muted">
                Belum ada sitasi terlampir.
              </li>
            ) : null}
          </ul>

          {cert.warnings.length > 0 ? (
            <div className="mt-4 rounded-lg border border-warn/40 bg-warn-soft/50 p-3">
              <p className="text-[10px] font-extrabold tracking-wide text-warn uppercase">
                Peringatan yang tercatat dalam sertifikat
              </p>
              <ul className="mt-1 space-y-1">
                {cert.warnings.map((w) => (
                  <li
                    key={w}
                    className="flex gap-1.5 text-[12px] leading-snug text-deep"
                  >
                    <span aria-hidden="true">•</span>
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-5 rounded-lg border border-line bg-cream/60 p-3">
            <p className="text-[9px] font-extrabold tracking-wide text-muted uppercase">
              Sidik jari kriptografis · SHA-256
            </p>
            <p className="mt-1 font-mono text-[10px] leading-relaxed break-all text-deep">
              {cert.contentHash}
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-bold">
              <span
                aria-hidden="true"
                className={`grid h-4 w-4 place-items-center rounded-full text-[9px] text-white ${
                  verification.valid ? "bg-ok" : "bg-danger"
                }`}
              >
                {verification.valid ? "✓" : "✕"}
              </span>
              {verification.valid
                ? "Hash dihitung ulang dan cocok — isi sertifikat utuh."
                : "Hash tidak cocok — sertifikat telah diubah."}
            </p>
          </div>

          <p className="mt-4 text-[10px] leading-relaxed text-muted">
            {cert.disclaimer}
          </p>
        </div>
      </div>

      {/* ── Related modules for this specific subject ─────────────── */}
      <nav
        aria-label="Modul terkait subjek"
        className="no-print rounded-card border border-line/70 bg-cream/60 p-4"
      >
        <h2 className="text-[10px] font-extrabold tracking-[0.16em] text-deep uppercase">
          Lanjutkan ke modul lain untuk subjek ini
        </h2>
        <ul className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {(cert.subject.kind === "flora"
            ? [
                {
                  href: `/kitab/${cert.subject.id}`,
                  label: "Monograf lengkap",
                  desc: "Dosis, kontraindikasi, bukti",
                },
                {
                  href: `/budidaya/${cert.subject.id}`,
                  label: "Cara budidaya",
                  desc: "Jarak tanam, panen, sumber",
                },
                {
                  href: `/spesies/${cert.subject.id}`,
                  label: "Profil spesies",
                  desc: "Taksonomi & sebaran",
                },
                {
                  href: `/resep/asal/${cert.subject.id}`,
                  label: "Resep terkait",
                  desc: "Ramuan yang memakainya",
                },
                {
                  href: `/konservasi`,
                  label: "Status konservasi",
                  desc: "Risiko & perlindungan",
                },
                {
                  href: "/sertifikasi",
                  label: "Semua sertifikat",
                  desc: "Kembali ke daftar",
                },
              ]
            : [
                {
                  href: `/resep/${cert.subject.id}`,
                  label: "Resep lengkap",
                  desc: "Bahan, cara, dosis",
                },
                {
                  href: `/naskah`,
                  label: "Naskah asal",
                  desc: "Sumber ramuan ini",
                },
                {
                  href: `/triage`,
                  label: "Triage gejala",
                  desc: "Tanda bahaya & keluhan",
                },
                {
                  href: "/resep",
                  label: "Semua resep",
                  desc: "Telusuri korpus",
                },
                {
                  href: "/konservasi",
                  label: "Flora berisiko",
                  desc: "Bahan yang bisa hilang",
                },
                {
                  href: "/sertifikasi",
                  label: "Semua sertifikat",
                  desc: "Kembali ke daftar",
                },
              ]
          ).map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="group block rounded-xl border border-line/70 bg-white px-3 py-2 transition hover:border-gold/60"
              >
                <span className="block text-[12px] font-extrabold text-deep group-hover:text-leaf">
                  {l.label}
                </span>
                <span className="block text-[10px] text-muted">{l.desc}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="no-print grid gap-4 lg:grid-cols-2">
        <section
          aria-labelledby="verifikasi"
          className="rounded-card border border-line/70 bg-white p-4"
        >
          <h2 id="verifikasi" className="text-sm font-extrabold text-deep">
            Cara memverifikasi sendiri
          </h2>
          <ol className="mt-2 space-y-2">
            {[
              "Unduh payload JSON lewat endpoint /api/certificates/" +
                cert.subject.id +
                ".",
              "Kanonikalisasi: urutkan kunci objek secara alfabetis, hapus field contentHash dan verifyPath.",
              "Hitung SHA-256 atas string JSON kanonik tersebut.",
              "Bandingkan dengan contentHash di halaman ini. Jika sama, sertifikat tidak diubah.",
            ].map((s, i) => (
              <li
                key={s}
                className="flex gap-2 text-[12px] leading-relaxed text-ink/85"
              >
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-deep font-mono text-[10px] font-bold text-white">
                  {i + 1}
                </span>
                {s}
              </li>
            ))}
          </ol>
          <a
            href={`/api/certificates/${cert.subject.id}`}
            className="mt-3 inline-flex text-xs font-extrabold text-leaf underline underline-offset-2"
          >
            Buka payload JSON →
          </a>
        </section>

        <section
          aria-labelledby="standar-sert"
          className="rounded-card border border-line/70 bg-white p-4"
        >
          <h2 id="standar-sert" className="text-sm font-extrabold text-deep">
            Standar yang dirujuk
          </h2>
          <ul className="mt-2 space-y-1.5">
            {cert.standards.map((s) => (
              <li
                key={s}
                className="flex gap-2 text-[12px] leading-snug text-ink/85"
              >
                <span aria-hidden="true" className="text-leaf">
                  ✓
                </span>
                {s}
              </li>
            ))}
          </ul>
          <details className="mt-3">
            <summary className="cursor-pointer text-[12px] font-extrabold text-deep">
              Lihat payload kanonik
            </summary>
            <pre className="mt-2 max-h-64 overflow-auto rounded-lg bg-deep p-3 text-[10px] leading-relaxed text-white/80">
              {JSON.stringify(payload, null, 2)}
            </pre>
          </details>
          <p className="mt-3 text-[11px] leading-relaxed text-muted">
            Standar rujukan versi {cert.standards.length} butir. Semua nama
            standar di atas nyata dan dapat diperiksa di sumber resminya.
          </p>
        </section>
      </div>

      <div className="no-print flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link
          href="/sertifikasi"
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          ← Semua sertifikat
        </Link>
        <Link
          href={
            cert.subject.kind === "flora"
              ? `/kitab/${cert.subject.id}`
              : `/resep/${cert.subject.id}`
          }
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          {cert.subject.kind === "flora" ? "Buka monograf" : "Buka resep"}
        </Link>
      </div>
    </article>
  );
}
