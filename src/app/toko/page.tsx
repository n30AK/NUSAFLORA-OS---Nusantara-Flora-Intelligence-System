import type { Metadata } from "next";
import Link from "next/link";
import { listBatches } from "@/lib/services/trace-service";
import { TraceTimeline } from "./TraceTimeline";

import { ModuleHeader } from "@/components/codex/ModuleHeader";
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
  /*
   * Angka di kepala halaman dibaca dari data, bukan diketik.
   *
   * `tahap` sebelumnya ditulis langsung sebagai `7` — kebetulan benar, tetapi
   * hanya karena tiap batch memang punya tujuh langkah. Begitu ada batch
   * dengan jumlah langkah berbeda, angka itu akan berbohong tanpa ada yang
   * menyadarinya. Sekarang ia dihitung dan diuji.
   */
  const tahap = Math.max(...batches.map((b) => b.steps.length));
  const tahapSeragam = batches.every((b) => b.steps.length === tahap);

  return (
    <div className="space-y-5">
      <ModuleHeader
        hero="resep"
        eyebrow="Farm-to-Bottle"
        title="Setiap botol membawa rantai bukti"
        stats={[
          { value: batches.length, label: "Batch", hint: "bisa dilacak" },
          { value: tahap, label: "Tahap", hint: tahapSeragam ? "petani ke rak" : "petani ke rak (terbanyak)" },
          {
            value: batches.filter((b) => b.integrity.valid).length,
            label: "Rantai sah",
            hint: "hash cocok",
          },
          /*
           * "Izin edar" sengaja TIDAK berupa angka. Tidak satu pun batch di
           * sini produk terdaftar; NIE di dalamnya berbunyi "contoh, bukan
           * registrasi". Menampilkan angka di kepala halaman akan terlihat
           * seperti hitungan izin sungguhan.
           */
          { value: "Contoh", label: "Izin edar", hint: "bukan registrasi BPOM" },
        ]}
      >
        Setiap botol membawa rantai bukti: petani, lahan, panen, uji lab,
        produksi CPOTB, sertifikasi NIE & Halal, sampai rak. Setiap langkah
        di-hash dan saling terikat — mengubah satu data masa lalu akan
        mematahkan seluruh rantai.
      </ModuleHeader>

      <section
        aria-label="Prinsip verifikasi"
        className="grid gap-2 sm:grid-cols-3"
      >
        <div className="rounded-card border border-line bg-white p-3">
          <p className="text-[11px] font-bold tracking-wide text-leaf uppercase">
            Hash-chain
          </p>
          <p className="mt-0.5 text-[12px] text-muted">
            SHA-256 berantai: hash tiap langkah memuat hash langkah sebelumnya.
          </p>
        </div>
        <div className="rounded-card border border-line bg-white p-3">
          <p className="text-[11px] font-bold tracking-wide text-leaf uppercase">
            QR botol
          </p>
          <p className="mt-0.5 text-[12px] text-muted">
            QR di kemasan membuka halaman ini dan rantai batch yang sama.
          </p>
        </div>
        <div className="rounded-card border border-line bg-white p-3">
          <p className="text-[11px] font-bold tracking-wide text-leaf uppercase">
            CPOTB
          </p>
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
                <h2 className="text-base font-extrabold text-deep">
                  {b.productName}
                </h2>
                <p className="text-[12px] text-muted">
                  Batch <span className="font-mono font-bold">{b.batchId}</span>{" "}
                  · {b.nie} · {b.halalId}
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
                <li
                  key={s.stage}
                  className="rounded-pill border border-line px-2 py-0.5"
                >
                  {STAGE_LABEL[s.stage] ?? s.stage}
                </li>
              ))}
            </ol>

            <TraceTimeline batch={b} />
          </li>
        ))}
      </ul>

      <section className="rounded-card border border-gold/50 bg-[#FBF7EC] p-4">
        <h2 className="text-sm font-extrabold text-amber-950">
          Coba verifikasi sendiri
        </h2>
        <p className="mt-1 text-[12px] text-amber-950">
          Unduh bukti integritas batch dalam format JSON untuk diperiksa ulang
          secara independen, atau buka QR yang tercetak pada kemasan.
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
        <Link
          href="/sertifikasi"
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          Sertifikasi provenans
        </Link>
        <Link href="/" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          ← Beranda
        </Link>
      </div>
    </div>
  );
}
