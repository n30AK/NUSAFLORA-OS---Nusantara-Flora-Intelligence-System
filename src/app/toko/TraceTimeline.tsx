"use client";

import { useState } from "react";
import Image from "next/image";
import type { TraceBatch } from "@/lib/services/trace-service";
import { shortHash } from "@/lib/services/trace-service";

const STAGE_COLOR: Record<string, string> = {
  farmer: "bg-leaf",
  land: "bg-leaf",
  harvest: "bg-gold",
  qc: "bg-info",
  cpotb: "bg-deep",
  certification: "bg-ok",
  shelf: "bg-muted",
};

export function TraceTimeline({ batch }: { batch: TraceBatch }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="nf-btn-ghost w-full text-[12px]"
      >
        {open ? "Sembunyikan rantai bukti ▲" : `🔍 Lacak asal ${batch.steps.length} langkah ▼`}
      </button>

      {open ? (
        <div className="mt-3">
          <ol className="relative border-l-2 border-gold/60 pl-4">
            {batch.steps.map((step, i) => (
              <li key={step.stage} className="relative pb-4 last:pb-0">
                <span
                  aria-hidden="true"
                  className={`absolute -left-[1.42rem] top-1 h-3 w-3 rounded-full ring-2 ring-white ${STAGE_COLOR[step.stage] ?? "bg-muted"}`}
                />
                <p className="text-[12px] font-extrabold text-deep">
                  {i + 1}. {step.title}
                </p>
                <p className="text-[11px] text-muted">{step.detail}</p>
                <p className="mt-0.5 text-[10px] text-muted">
                  {step.actor} · {step.location} ·{" "}
                  {new Date(step.timestamp).toLocaleDateString("id-ID", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
                <p className="mt-1 break-all font-mono text-[9px] text-leaf">
                  {shortHash(step.prevHash)} → <strong>{shortHash(step.hash)}</strong>
                </p>
              </li>
            ))}
          </ol>

          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-cream p-2">
            <Image
              src={`/api/trace/${batch.batchId}/qr`}
              alt={`Kode QR verifikasi untuk batch ${batch.batchId}`}
              width={84}
              height={84}
              unoptimized
              className="rounded-lg border border-line bg-white"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold text-deep">QR provenans kemasan</p>
              <p className="text-[10px] text-muted">
                Cetak & tempel di botol. Memindai QR membuka halaman publik batch ini.
              </p>
              <a
                href={`/api/trace/${batch.batchId}/qr`}
                download={`qr-${batch.batchId}.png`}
                className="mt-1 inline-block text-[11px] font-bold text-leaf underline"
              >
                Unduh PNG →
              </a>
            </div>
          </div>

          <p className="mt-2 rounded-lg bg-ok-soft p-2 text-[10px] text-green-900">
            ✓ {batch.steps.length} langkah terverifikasi ulang. Integritas hash-chain:{" "}
            <strong>{batch.integrity.valid ? "UTUH" : "RUSAK"}</strong>
            {batch.integrity.brokenAt ? ` pada tahap ${batch.integrity.brokenAt}` : ""}.
          </p>
        </div>
      ) : null}
    </div>
  );
}
