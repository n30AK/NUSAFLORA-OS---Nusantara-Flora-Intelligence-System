import type { Metadata } from "next";
import Link from "next/link";
import { listBatches } from "@/lib/services/trace-service";
import { TraceTimeline } from "./TraceTimeline";

export const metadata: Metadata = {
  title: "Farm-to-Bottle Traceability",
  description:
    "Lacak asal produk herbal dari petani, QC laboratorium, produksi CPOTB, sertifikasi NIE/Halal, hingga rak apotek — terverifikasi hash-chain.",
};

const STAGE_LABEL: Record<string, string> = {
  farmer: "Petani",
  land: "Lahan & GPS",
  harvest: "Panen",
  qc: "QC lab",
  cpotb: "CPOTB",
  certification: "NIE & Halal",
  shelf: "Rak",
};

export default function TokoPage() {
  const batches = listBatches();

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-extrabold text-deep">Farm-to-Bottle</h1>
        <p className="mt-1 max-w-prose text-[13px] text-muted">
          Setiap botol membawa rantai bukti: petani, lahan, panen, uji lab, produksi CPOTB,
          sertifikasi NIE & Halal, sampai rak. Setiap langkah di-hash dan saling terikat —
          mengubah satu data masa lalu akan mematahkan seluruh rantai.
        </p>

        <div className="mt-3 rounded-xl border-2 border-warn/40 bg-warn-soft/50 px-3.5 py-2.5">
          <p className="text-[11px] font-extrabold text-amber-950">
            ⓘ Bets di halaman ini ilustratif
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-amber-950/85">
            Mekanisme hash-chain-nya nyata dan dapat Anda periksa sendiri, tetapi nama petani,
            laboratorium, dan nomor <strong>NIE/Halal</strong> di dalamnya adalah{" "}
            <strong>contoh</strong> — bukan registrasi BPOM atau sertifikat BPJPH. Produk nyata
            wajib memiliki NIE yang dapat diverifikasi di basis data resmi BPOM.
          </p>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/lacak" className="nf-btn-gold min-h-10 px-4 text-xs">
            Lacak asal — 7 tahap →
          </Link>
        </div>
      </header>

      <section aria-label="Prinsip verifikasi" className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-card border border-line bg-white p-3">
          <p className="text-[11px] font-bold tracking-wide text-leaf uppercase">Hash-chain</p>
          <p className="mt-0.5 text-[12px] text-muted">
            SHA-256 berantai: hash tiap langkah memuat hash langkah sebelumnya.
          </p>
        </div>
        <div className="rounded-card border border-line bg-white p-3">
          <p className="text-[11px] font-bold tracking-wide text-leaf uppercase">QR botol</p>
          <p className="mt-0.5 text-[12px] text-muted">
            QR di kemasan membuka halaman ini dan rantai batch yang sama.
          </p>
        </div>
        <div className="rounded-card border border-line bg-white p-3">
          <p className="text-[11px] font-bold tracking-wide text-leaf uppercase">CPOTB</p>
          <p className="mt-0.5 text-[12px] text-muted">
            Produk tanpa NIE dan sertifikat CPOTB tidak boleh masuk katalog.
          </p>
        </div>
      </section>

      <ul className="space-y-4">
        {batches.map((b) => (
          <li key={b.batchId} className="nf-card">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-deep">{b.productName}</h2>
                <p className="text-[12px] text-muted">
                  Batch <span className="font-mono font-bold">{b.batchId}</span> · {b.nie} ·{" "}
                  {b.halalId}
                </p>
              </div>
              <span
                className={`nf-badge ${b.integrity.valid ? "bg-ok-soft text-green-800" : "bg-danger-soft text-red-900"}`}
              >
                {b.integrity.valid ? "✓ Rantai utuh" : "✗ Rantai rusak"}
              </span>
            </div>

            <ol className="mt-3 flex flex-wrap gap-1 text-[10px] font-bold text-muted">
              {b.steps.map((s) => (
                <li key={s.stage} className="rounded-pill border border-line px-2 py-0.5">
                  {STAGE_LABEL[s.stage] ?? s.stage}
                </li>
              ))}
            </ol>

            <TraceTimeline batch={b} />
          </li>
        ))}
      </ul>

      <section className="rounded-card border border-gold/50 bg-[#FBF7EC] p-4">
        <h2 className="text-sm font-extrabold text-amber-950">Coba verifikasi sendiri</h2>
        <p className="mt-1 text-[12px] text-amber-950">
          Unduh bukti integritas batch dalam format JSON untuk diperiksa ulang secara
          independen, atau buka QR yang tercetak pada kemasan.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Link
            href="/api/trace/NF-2026-001"
            className="nf-btn-ghost text-[12px]"
            prefetch={false}
          >
            JSON batch NF-2026-001
          </Link>
          <Link href="/toko/NF-2026-001" className="nf-btn-gold text-[12px]">
            Halaman publik batch →
          </Link>
        </div>
      </section>

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link href="/lacak" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Tujuh tahap rantai bukti
        </Link>
        <Link href="/sertifikasi" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Sertifikasi provenans
        </Link>
        <Link href="/" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          ← Beranda
        </Link>
      </div>
    </div>
  );
}
