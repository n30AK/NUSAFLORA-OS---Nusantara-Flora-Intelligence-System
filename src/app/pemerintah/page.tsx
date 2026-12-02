import type { Metadata } from "next";
import Link from "next/link";
import { catalogueStats } from "@/lib/services/scan-engine";
import { listPublished } from "@/lib/services/species-service";
import { listRecords } from "@/lib/services/pusaka-service";
import { listBatches } from "@/lib/services/trace-service";
import { readAudit, verifyAuditLog } from "@/lib/services/audit-service";
import { StatTile } from "@/components/ui/Cards";

import { ModuleHeader } from "@/components/codex/ModuleHeader";
export const metadata: Metadata = {
  title: "Dashboard Pemerintah",
  description:
    "Ringkasan katalog flora, kepatuhan TKDL/ABS, integritas rantai pasok, dan rekam proses data pribadi untuk BRIN, Kemenkes, dan Kementan.",
};

export default function PemerintahPage() {
  const stats = catalogueStats();
  const species = listPublished();
  const pusaka = listRecords();
  const batches = listBatches();
  const audit = readAudit();
  const auditReport = verifyAuditLog(audit);

  const byKingdom = species.reduce<Record<string, number>>((acc, s) => {
    for (const k of s.kingdoms) acc[k] = (acc[k] ?? 0) + 1;
    return acc;
  }, {});
  const maxKingdom = Math.max(...Object.values(byKingdom), 1);

  const fpicWaiting = pusaka.filter((r) => r.registry === "submitted").length;
  const sacred = pusaka.filter((r) => r.sensitivity === "sacred").length;
  const validChains = batches.filter((b) => b.integrity.valid).length;

  return (
    <div className="space-y-5">
      <ModuleHeader
        hero="data"
        eyebrow="Pilar 3 · Gov Dashboard"
        title="Dashboard Pemerintah"
        stats={[
          {
            value: stats.published,
            label: "Spesies terbit",
            hint: "sudah diverifikasi",
          },
          {
            value: fpicWaiting,
            label: "Menunggu FPIC",
            hint: "perlu tindakan kurator",
          },
          {
            value: sacred,
            label: "Entri sakral",
            hint: "tidak dipublikasikan",
          },
          {
            value: `${validChains}/${batches.length}`,
            label: "Rantai pasok",
            hint: "integritas sah",
          },
        ]}
        action={
          <a
            href="/api/audit/export"
            className="nf-btn-ghost text-[12px]"
            download
          >
            ⬇ Ekspor bukti audit
          </a>
        }
      >
        Ringkasan untuk BRIN, Kemenkes, dan Kementan. Data demo — sumber tunggal
        katalog terkurasi.
      </ModuleHeader>

      <section
        aria-label="KPI utama"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        <StatTile
          label="Spesies published"
          value={stats.published}
          tone="ok"
          hint="Terverifikasi"
        />
        <StatTile
          label="Menunggu FPIC"
          value={fpicWaiting}
          tone="gold"
          hint="Perlu tindakan kurator"
        />
        <StatTile
          label="Entri sakral"
          value={sacred}
          tone="neutral"
          hint="Terlindungi"
        />
        <StatTile
          label="Rantai pasok valid"
          value={`${validChains}/${batches.length}`}
          tone={validChains === batches.length ? "ok" : "danger"}
          hint="Hash-chain"
        />
      </section>

      <section aria-labelledby="komposisi" className="nf-card">
        <h2 id="komposisi" className="text-sm font-extrabold text-deep">
          Komposisi per kingdom
        </h2>
        <ul className="mt-3 space-y-2">
          {Object.entries(byKingdom)
            .sort(([, a], [, b]) => b - a)
            .map(([k, count]) => (
              <li key={k} className="flex items-center gap-2">
                <span className="w-20 shrink-0 text-[11px] font-bold capitalize text-deep">
                  {k}
                </span>
                <div className="h-3 flex-1 overflow-hidden rounded-pill bg-line">
                  <div
                    className="h-full rounded-pill bg-leaf"
                    style={{ width: `${(count / maxKingdom) * 100}%` }}
                  />
                </div>
                <span className="w-6 shrink-0 text-right text-[11px] font-bold text-muted">
                  {count}
                </span>
              </li>
            ))}
        </ul>
      </section>

      <section aria-labelledby="kepatuhan" className="nf-card">
        <h2 id="kepatuhan" className="text-sm font-extrabold text-deep">
          Status kepatuhan
        </h2>
        <ul className="mt-2 space-y-2">
          {[
            {
              label: "UU 27/2022 · PDP",
              ok: auditReport.valid,
              detail: `${audit.length} rekam proses, rantai ${auditReport.valid ? "utuh" : "rusak"}`,
            },
            {
              label: "UU 11/2013 · Nagoya (ABS)",
              ok: pusaka.every((r) => r.mat.communityPercent >= 30),
              detail: "Semua entri MAT ≥ 30% komunitas",
            },
            {
              label: "CPOTB · BPOM",
              ok: batches.every((b) => b.integrity.valid),
              detail: "Semua batch ber-NIE + rantai valid",
            },
            {
              label: "UU 17/2023 · Klaim berbasis bukti",
              ok: species.every((s) => s.citations.length > 0),
              detail: "Semua klaim punya sitasi",
            },
            {
              label: "UU 33/2014 · Halal",
              ok: batches.every((b) => b.halalId.length > 4),
              detail: "Semua produk punya ID halal",
            },
          ].map((row) => (
            <li key={row.label} className="flex items-start gap-2">
              <span
                aria-hidden="true"
                className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-extrabold text-white ${row.ok ? "bg-ok" : "bg-danger"}`}
              >
                {row.ok ? "✓" : "!"}
              </span>
              <div>
                <p className="text-[12px] font-bold text-deep">{row.label}</p>
                <p className="text-[11px] text-muted">{row.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="antrian" className="nf-card">
        <h2 id="antrian" className="text-sm font-extrabold text-deep">
          Antrian verifikasi TKDL
        </h2>
        <ul className="mt-2 divide-y divide-line">
          {pusaka
            .filter(
              (r) => r.registry === "submitted" || r.registry === "verified",
            )
            .map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between gap-2 py-1.5"
              >
                <div>
                  <p className="text-[12px] font-bold text-deep">
                    {r.sensitivity === "sacred" ? "🔒 entri sakral" : r.title}
                  </p>
                  <p className="font-mono text-[10px] text-muted">{r.id}</p>
                </div>
                <span
                  className={`nf-badge ${
                    r.registry === "submitted"
                      ? "bg-warn-soft text-amber-900"
                      : "bg-info-soft text-info"
                  }`}
                >
                  {r.registry}
                </span>
              </li>
            ))}
          {pusaka.filter(
            (r) => r.registry === "submitted" || r.registry === "verified",
          ).length === 0 ? (
            <li className="py-2 text-[12px] text-muted">Tidak ada antrian.</li>
          ) : null}
        </ul>
      </section>

      <section aria-labelledby="audit" className="nf-card">
        <h2 id="audit" className="text-sm font-extrabold text-deep">
          Rekam proses terakhir (PDP art. 30–31)
        </h2>
        <ul className="mt-2 space-y-1.5">
          {audit
            .slice(-4)
            .reverse()
            .map((e) => (
              <li key={e.seq} className="rounded-lg bg-cream p-2">
                <p className="text-[11px] font-bold text-deep">
                  #{e.seq} {e.action}{" "}
                  <span className="font-normal text-muted">· {e.subject}</span>
                </p>
                <p className="text-[10px] text-muted">
                  {e.actor} · {new Date(e.at).toLocaleString("id-ID")}
                </p>
              </li>
            ))}
        </ul>
        <Link
          href="/api/audit"
          className="mt-2 inline-block text-[12px] font-bold text-leaf"
        >
          Lihat JSON lengkap →
        </Link>
      </section>

      <p className="rounded-card border border-line bg-white p-3 text-[11px] leading-relaxed text-muted">
        Dashboard ini menampilkan hanya agregat dan metadata. Tidak ada data
        pribadi pengguna, foto, atau lokasi presisi yang dipaparkan — sesuai
        prinsip minimisasi UU PDP 27/2022.
      </p>
    </div>
  );
}
