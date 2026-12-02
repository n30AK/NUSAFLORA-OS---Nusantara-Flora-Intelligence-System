import type { Metadata } from "next";
import Link from "next/link";
import {
  CONTRACT_OFFERS,
  changePercent,
  estimatePayout,
  formatRupiah,
  getPriceSeries,
  listPrices,
} from "@/lib/services/tania-service";

import { ModuleHeader } from "@/components/codex/ModuleHeader";
export const metadata: Metadata = {
  title: "NUSA-TANIA · Pasar & Kontrak Petani",
  description:
    "Harga acuan komoditas herbal, tren 14 hari, dan kontrak pabrik dengan estimasi pembayaran transparan untuk petani.",
};

function Sparkline({ points }: { points: readonly { price: number }[] }) {
  if (points.length < 2) return null;
  const values = points.map((p) => p.price);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const w = 120;
  const h = 32;
  const d = points
    .map((p, i) => {
      const x = (i / (points.length - 1)) * w;
      const y = h - ((p.price - min) / range) * (h - 4) - 2;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const rising = values[values.length - 1]! >= values[0]!;
  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label={`Tren 14 hari, ${rising ? "naik" : "turun"}`}
      className="shrink-0"
    >
      <path
        d={d}
        fill="none"
        stroke={rising ? "#16A34A" : "#DC2626"}
        strokeWidth={2}
      />
    </svg>
  );
}

export default function TaniaPage() {
  const prices = listPrices();

  return (
    <div className="space-y-5">
      <ModuleHeader
        hero="lahan"
        eyebrow="Modul Kedaulatan"
        title="NUSA-TANIA"
        stats={[
          {
            value: listPrices().length,
            label: "Komoditas",
            hint: "harga acuan",
          },
          {
            value: CONTRACT_OFFERS.length,
            label: "Kontrak",
            hint: "estimasi terbuka",
          },
          { value: "14", label: "Hari tren", hint: "dua minggu" },
          { value: "0", label: "Potongan", hint: "tanpa biaya tersembunyi" },
        ]}
      >
        Pasar komoditas herbal untuk petani kecil: harga acuan, tren dua minggu,
        dan kontrak pabrik dengan estimasi bayaran transparan — tanpa potongan
        tersembunyi.
      </ModuleHeader>

      <div className="rounded-card border border-line bg-white p-3 text-[11px] text-muted">
        ⓘ Harga di bawah adalah <strong>data demo</strong> yang meniru format
        Bapanas. Integrasi harga produksi akan mengambil feed resmi Bapanas/BI.
      </div>

      <section aria-labelledby="harga">
        <h2 id="harga" className="mb-2 text-sm font-extrabold text-deep">
          Harga acuan (Rp/kg)
        </h2>
        <ul className="space-y-2">
          {prices.map((p) => {
            const change = changePercent(p);
            const series = getPriceSeries(p.id);
            return (
              <li
                key={p.id}
                className="nf-card flex items-center justify-between gap-2 py-3"
              >
                <div className="min-w-0">
                  <p className="text-[13px] font-extrabold text-deep">
                    {p.name}
                  </p>
                  <p className="truncate text-[11px] text-muted">
                    {p.grade} · {p.region}
                  </p>
                </div>
                <Sparkline points={series} />
                <div className="text-right">
                  <p className="text-[13px] font-extrabold text-deep">
                    {formatRupiah(p.price)}
                  </p>
                  <p
                    className={`text-[11px] font-bold ${
                      change > 0
                        ? "text-ok"
                        : change < 0
                          ? "text-danger"
                          : "text-muted"
                    }`}
                  >
                    {change > 0 ? "▲" : change < 0 ? "▼" : "■"}{" "}
                    {Math.abs(change)}%
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="kontrak">
        <h2 id="kontrak" className="mb-2 text-sm font-extrabold text-deep">
          Kontrak pabrik tersedia
        </h2>
        <ul className="space-y-2">
          {CONTRACT_OFFERS.map((o) => {
            const payout = estimatePayout(o);
            const commodity = prices.find((p) => p.id === o.commodityId);
            const premium = commodity
              ? Number(
                  (
                    ((o.pricePerKg - commodity.price) / commodity.price) *
                    100
                  ).toFixed(1),
                )
              : 0;
            return (
              <li key={o.id} className="nf-card">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-extrabold text-deep">
                      {o.buyer}
                    </p>
                    <p className="text-[11px] text-muted">
                      {commodity?.name ?? o.commodityId} · {o.volumeKg} kg ·{" "}
                      {o.grade}
                    </p>
                  </div>
                  <span
                    className={`nf-badge ${o.escrow ? "bg-ok-soft text-green-800" : "bg-warn-soft text-amber-900"}`}
                  >
                    {o.escrow ? "Escrow aktif" : "Tanpa escrow"}
                  </span>
                </div>
                <dl className="mt-2 grid grid-cols-3 gap-1 text-center">
                  <div className="rounded-lg bg-cream py-1">
                    <dt className="text-[9px] font-bold text-muted uppercase">
                      Harga kontrak
                    </dt>
                    <dd className="text-[12px] font-extrabold text-deep">
                      {formatRupiah(o.pricePerKg)}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-cream py-1">
                    <dt className="text-[9px] font-bold text-muted uppercase">
                      Premium
                    </dt>
                    <dd className="text-[12px] font-extrabold text-ok">
                      +{premium}%
                    </dd>
                  </div>
                  <div className="rounded-lg bg-cream py-1">
                    <dt className="text-[9px] font-bold text-muted uppercase">
                      Batas
                    </dt>
                    <dd className="text-[12px] font-extrabold text-deep">
                      {new Date(o.deadline).toLocaleDateString("id-ID", {
                        day: "2-digit",
                        month: "short",
                      })}
                    </dd>
                  </div>
                </dl>
                <div className="mt-2 flex items-center justify-between rounded-xl border border-line px-3 py-2">
                  <span className="text-[11px] text-muted">
                    Estimasi diterima (fee 0%)
                  </span>
                  <span className="text-[14px] font-extrabold text-leaf">
                    {formatRupiah(payout.net)}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-card border border-gold/50 bg-[#FBF7EC] p-4 text-[12px] text-amber-950">
        <h2 className="font-extrabold">Alur dari kebun ke pabrik</h2>
        <ol className="mt-1 list-decimal space-y-0.5 pl-4">
          <li>Lihat harga & pilih kontrak yang cocok.</li>
          <li>Panen sesuai grade, antar ke titik QC.</li>
          <li>Uji lab LIMS: mikroba, logam berat, aflatoksin.</li>
          <li>Lolos QC → pembayaran escrow otomatis dalam 2×24 jam.</li>
          <li>Produk jadi mencantumkan nama petani di traceability.</li>
        </ol>
      </section>

      <div className="grid grid-cols-2 gap-2">
        <Link href="/toko" className="nf-btn-primary text-[12px]">
          Lacak produk jadi
        </Link>
        <Link href="/pemerintah" className="nf-btn-ghost text-[12px]">
          Dashboard pemerintah
        </Link>
      </div>
    </div>
  );
}
