import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  TRACE_BATCHES,
  getBatch,
  shortHash,
} from "@/lib/services/trace-service";

interface Props {
  params: Promise<{ batchId: string }>;
}

export function generateStaticParams() {
  return TRACE_BATCHES.map((b) => ({ batchId: b.batchId }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { batchId } = await params;
  const batch = getBatch(batchId);
  return {
    title: batch ? `Verifikasi ${batch.batchId}` : "Batch tidak ditemukan",
    description: batch
      ? `Bukti rantai pasok ${batch.productName} — ${batch.steps.length} langkah terverifikasi.`
      : undefined,
    robots: { index: false, follow: false },
  };
}

export default async function BatchPublicPage({ params }: Props) {
  const { batchId } = await params;
  const batch = getBatch(batchId);
  if (!batch) notFound();

  const dateFmt = (iso: string) =>
    new Date(iso).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

  return (
    <article className="space-y-4">
      <nav aria-label="Breadcrumb" className="text-[12px] text-muted">
        <Link href="/toko" className="hover:text-deep hover:underline">
          Farm-to-Bottle
        </Link>{" "}
        / <span className="font-semibold text-deep">{batch.batchId}</span>
      </nav>

      <header className="nf-card bg-gradient-to-br from-deep to-leaf text-white">
        <p className="text-[11px] font-bold tracking-[0.18em] text-teal-deep uppercase">
          Verifikasi produk
        </p>
        <h1 className="mt-1 text-2xl font-extrabold">{batch.productName}</h1>
        <p className="mt-1 font-mono text-[12px] text-white/80">
          {batch.batchId} · {batch.nie} · {batch.halalId}
        </p>
        <p
          className={`mt-3 inline-flex items-center gap-1 rounded-pill px-3 py-1 text-[12px] font-extrabold ${
            batch.integrity.valid ? "bg-ok text-white" : "bg-danger text-white"
          }`}
        >
          {batch.integrity.valid
            ? "✓ Rantai bukti utuh"
            : "✗ Rantai bukti rusak"}
        </p>
      </header>

      <div className="rounded-xl border-2 border-warn/40 bg-warn-soft/50 px-3.5 py-2.5">
        <p className="text-[11px] font-extrabold text-amber-950">
          ⓘ Bets ilustratif
        </p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-amber-950/85">
          Rantai hash dapat diperiksa, tetapi identitas petani dan nomor
          NIE/Halal adalah contoh, bukan registrasi resmi.
        </p>
      </div>

      <ol className="space-y-2">
        {batch.steps.map((s, i) => (
          <li key={s.stage} className="nf-card">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[13px] font-extrabold text-deep">
                  {i + 1}. {s.title}
                </p>
                <p className="text-[11px] text-muted">
                  {s.actor} · {s.location} · {dateFmt(s.timestamp)}
                </p>
              </div>
              <span className="nf-badge bg-ok-soft text-green-800">✓</span>
            </div>
            <p className="mt-1 text-[12px] text-ink">{s.detail}</p>
            <p className="mt-1 break-all font-mono text-[9px] text-leaf">
              {shortHash(s.prevHash)} → {shortHash(s.hash)}
            </p>
          </li>
        ))}
      </ol>

      <aside className="rounded-card border border-line bg-white p-3 text-[11px] leading-relaxed text-muted">
        <p className="font-bold text-deep">Cara membaca halaman ini</p>
        <p className="mt-1">
          Setiap pasangan hash (<em>sebelum → sesudah</em>) dapat dihitung ulang
          dari data langkah. Bila ada satu karakter data yang diubah, semua hash
          setelahnya akan berubah — sehingga pemalsuan terdeteksi otomatis.
          Bukti mentah tersedia di{" "}
          <code className="rounded bg-cream px-1">
            /api/trace/{batch.batchId}
          </code>
          .
        </p>
      </aside>

      <div className="grid grid-cols-2 gap-2">
        <a
          href={`/api/trace/${batch.batchId}/qr`}
          className="nf-btn-ghost text-[12px]"
          download
        >
          ⬇ QR PNG
        </a>
        <Link href="/toko" className="nf-btn-primary text-[12px]">
          Batch lain
        </Link>
      </div>
    </article>
  );
}
