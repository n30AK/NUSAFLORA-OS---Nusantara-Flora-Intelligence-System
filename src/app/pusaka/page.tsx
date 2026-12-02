import type { Metadata } from "next";
import Link from "next/link";
import {
  ABS_POLICY,
  listRecords,
  verifyProofChain,
} from "@/lib/services/pusaka-service";
import { PusakaForm } from "./PusakaForm";

import { ModuleHeader } from "@/components/codex/ModuleHeader";
export const metadata: Metadata = {
  title: "NUSA-PUSAKA · TKDL Anti-Biopiracy",
  description:
    "Register pengetahuan tradisional Indonesia dengan FPIC, kesepakatan bagi hasil (MAT) ≥30% untuk komunitas, dan bukti hash-chain.",
};

const STATE_COLOR: Record<string, string> = {
  published: "bg-ok-soft text-green-800",
  verified: "bg-info-soft text-info",
  submitted: "bg-warn-soft text-amber-900",
  rejected: "bg-danger-soft text-red-900",
  draft: "bg-line/60 text-ink",
};

export default function PusakaPage() {
  const records = listRecords();

  return (
    <div className="space-y-5">
      <ModuleHeader
        hero="default"
        eyebrow="Modul Kedaulatan"
        title="NUSA-PUSAKA"
        stats={[
          {
            value: listRecords().length,
            label: "Catatan",
            hint: "pengetahuan tradisional",
          },
          {
            value: ABS_POLICY.requiredDocuments.join("+"),
            label: "Dokumen wajib",
            hint: "tanpa ini, tidak terbit",
          },
          {
            value: `${ABS_POLICY.minimumCommunityShare}%`,
            label: "Bagi hasil minimum",
            hint: "untuk komunitas",
          },
          {
            value: listRecords().filter((r) => verifyProofChain(r)).length,
            label: "Rantai bukti sah",
            hint: "diperiksa per catatan",
          },
        ]}
      >
        Register pengetahuan tradisional (TKDL) Indonesia. Tujuannya satu:
        mencegah biopiracy — perusahaan asing mematenkan resep leluhur tanpa
        izin dan tanpa bagi hasil. Setiap entri butuh persetujuan FPIC dan
        kesepakatan bagi hasil.
      </ModuleHeader>

      <section aria-labelledby="alur" className="nf-card">
        <h2 id="alur" className="text-sm font-extrabold text-deep">
          Alur ABS (Access & Benefit Sharing)
        </h2>
        <ol className="mt-2 space-y-2">
          {[
            [
              "FPIC",
              "Free, Prior & Informed Consent dari komunitas pemegang pengetahuan.",
            ],
            [
              "MAT",
              "Mutually Agreed Terms — bagi hasil minimal 30% untuk komunitas.",
            ],
            [
              "Verifikasi",
              "Kurator BRIN memeriksa keabsahan dokumen & pemegang hak.",
            ],
            ["Anchor", "Hash-chain bukti disegel: consent + koordinat + MAT."],
            [
              "Publikasi",
              "Hanya entri non-sakral yang tampil publik; sisanya terkunci.",
            ],
          ].map(([title, body], i) => (
            <li key={title} className="flex gap-2.5">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-leaf text-[11px] font-extrabold text-white">
                {i + 1}
              </span>
              <div>
                <p className="text-[12px] font-extrabold text-deep">{title}</p>
                <p className="text-[11px] text-muted">{body}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-3 rounded-xl bg-cream p-2 text-[11px] text-muted">
          Dasar hukum: {ABS_POLICY.legalBasis.join(" · ")}. {ABS_POLICY.note}
        </p>
      </section>

      <section aria-labelledby="register" className="space-y-2">
        <h2 id="register" className="text-sm font-extrabold text-deep">
          Register publik (
          {records.filter((r) => r.sensitivity !== "sacred").length} entri
          terlihat)
        </h2>
        <ul className="space-y-2">
          {records.map((r) => {
            const hidden = r.sensitivity === "sacred";
            return (
              <li key={r.id} className="nf-card">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-extrabold text-deep">
                      {hidden ? "🔒 Entri sakral — akses terbatas" : r.title}
                    </p>
                    <p className="text-[11px] text-muted">
                      <span className="font-mono">{r.id}</span> · {r.region}
                    </p>
                  </div>
                  <span className={`nf-badge ${STATE_COLOR[r.registry] ?? ""}`}>
                    {r.registry}
                  </span>
                </div>
                {hidden ? (
                  <p className="mt-1 text-[11px] text-muted">
                    Komunitas pemegang pengetahuan memilih menutup detail. Yang
                    ditampilkan hanya keberadaan klaim dan status verifikasinya.
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-muted">
                    {r.community} · Pemegang: {r.knowledgeKeeper}
                  </p>
                )}
                <dl className="mt-2 grid grid-cols-3 gap-1 text-center">
                  <div className="rounded-lg bg-ok-soft py-1">
                    <dt className="text-[9px] font-bold text-green-800 uppercase">
                      Komunitas
                    </dt>
                    <dd className="text-[13px] font-extrabold text-green-900">
                      {r.mat.communityPercent}%
                    </dd>
                  </div>
                  <div className="rounded-lg bg-info-soft py-1">
                    <dt className="text-[9px] font-bold text-info uppercase">
                      Riset
                    </dt>
                    <dd className="text-[13px] font-extrabold text-info">
                      {r.mat.researchPercent}%
                    </dd>
                  </div>
                  <div className="rounded-lg bg-warn-soft py-1">
                    <dt className="text-[9px] font-bold text-amber-900 uppercase">
                      Negara
                    </dt>
                    <dd className="text-[13px] font-extrabold text-amber-900">
                      {r.mat.statePercent}%
                    </dd>
                  </div>
                </dl>
                <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] text-muted">
                  <span
                    className={`nf-badge ${verifyProofChain(r) ? "bg-ok-soft text-green-800" : "bg-danger-soft text-red-900"}`}
                  >
                    {verifyProofChain(r) ? "✓ bukti sah" : "✗ bukti rusak"}
                  </span>
                  <span className="font-mono break-all">
                    {r.evidenceHash?.slice(0, 24)}…
                  </span>
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <PusakaForm />

      <Link href="/" className="nf-btn-ghost w-full">
        ← Beranda
      </Link>
    </div>
  );
}
