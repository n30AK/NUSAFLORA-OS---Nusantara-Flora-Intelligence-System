"use client";

import Link from "next/link";
import { useState } from "react";
import type { ScanAgentResult, ScanResult } from "@/lib/domain/types";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { ApiError, apiPost } from "@/lib/client/api";

const STATUS_STYLE: Record<ScanAgentResult["status"], string> = {
  ok: "border-ok/40 bg-ok-soft/50",
  warn: "border-warn/50 bg-warn-soft/60",
  block: "border-danger/50 bg-danger-soft/70",
};

const STATUS_ICON: Record<ScanAgentResult["status"], string> = {
  ok: "✅",
  warn: "⚠️",
  block: "⛔",
};

interface Verdict {
  level: "MERAH" | "KUNING" | "HIJAU" | "TIDAK_DIKETAHUI";
  headline: string;
  detail: string;
  action: string;
  advisory: string;
}

export function ScanResultView({
  result,
  drugs,
  onReset,
}: {
  result: ScanResult;
  drugs: string[];
  onReset: () => void;
}) {
  const [openAgent, setOpenAgent] = useState<string | null>("farmakologi");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);

  const s = result.species;
  const blocked = result.agents.some((a) => a.status === "block");

  async function checkInteractions() {
    if (drugs.length === 0) {
      setCheckError("Pilih minimal satu obat pada langkah sebelumnya.");
      return;
    }
    setChecking(true);
    setCheckError(null);
    try {
      const data = await apiPost<{ verdict: Verdict }>("/api/interactions", {
        speciesId: s.id,
        drugs,
      });
      setVerdict(data.verdict);
    } catch (err) {
      setCheckError(err instanceof ApiError ? err.message : "Gagal memeriksa interaksi.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-extrabold text-deep">Hasil analisis</h1>
        <button type="button" onClick={onReset} className="nf-btn-ghost px-3 py-1.5 text-[12px]">
          ↺ Scan baru
        </button>
      </div>

      <section
        aria-labelledby="identitas"
        className={`nf-card ${blocked ? "border-2 border-danger" : ""}`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="nf-badge bg-info-soft text-info">
                {result.mode === "vision" ? "Mode kamera" : "Mode asistif"}
              </span>
              <span className="nf-badge bg-line/60 text-ink">
                keyakinan {(result.confidence * 100).toFixed(0)}%
              </span>
            </div>
            <h2 id="identitas" className="mt-1.5 text-2xl font-extrabold text-deep">
              {s.commonName}
            </h2>
            <p className="text-sm italic text-muted">
              {s.scientificName} · {s.family}
            </p>
          </div>
          <RiskBadge level={result.interactionTriage.level} />
        </div>

        {result.mode === "vision" ? (
          <div className="mt-3 rounded-xl border border-warn/40 bg-warn-soft p-3 text-[12px] text-amber-950">
            <p className="font-bold">Hasil pencocokan visual — belum terverifikasi</p>
            <p className="mt-0.5">
              Model identifikasi visual sedang dalam pelatihan. Sistem menampilkan
              kandidat terdekat dan menahan klaim apa pun. Konfirmasi dengan kandidat di
              bawah atau foto ulang daun dari dekat.
            </p>
            {result.alternates.length > 0 ? (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {result.alternates.map((alt) => (
                  <li
                    key={alt.speciesId}
                    className="rounded-pill border border-line bg-white px-2 py-0.5 text-[11px] font-semibold text-deep"
                  >
                    {alt.scientificName} ({(alt.confidence * 100).toFixed(0)}%)
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        {s.toxicity.isToxic ? (
          <div className="mt-3 rounded-xl border-2 border-danger bg-danger-soft p-3">
            <p className="text-sm font-extrabold text-red-900">
              ☠️ TANAMAN BERACUN — JANGAN DIKONSUMSI
            </p>
            <p className="mt-1 text-[12px] text-red-900">
              Gejala: {s.toxicity.symptoms.join(", ")}.
            </p>
            <ol className="mt-1 list-decimal pl-5 text-[12px] font-semibold text-red-900">
              {s.toxicity.firstAid.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ol>
          </div>
        ) : null}

        <p className="mt-3 text-[13px] text-ink">{s.claimAllowed}</p>
        <p className="mt-1 text-[11px] text-muted">
          Bagian: {s.partUsed.join(", ")} · Sediaan: {s.preparation.join(", ")}
        </p>
        <Link href={`/spesies/${s.id}`} className="mt-2 inline-block text-[13px] font-bold text-leaf">
          Lihat profil lengkap & sitasi →
        </Link>
      </section>

      <section aria-labelledby="agen-hasil">
        <h2 id="agen-hasil" className="mb-2 text-sm font-extrabold text-deep">
          Pipeline 7 agen
        </h2>
        <ul className="space-y-2">
          {result.agents.map((a) => {
            const open = openAgent === a.id;
            return (
              <li key={a.id} className={`rounded-card border ${STATUS_STYLE[a.status]}`}>
                <button
                  type="button"
                  onClick={() => setOpenAgent(open ? null : a.id)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left"
                >
                  <span>
                    <span className="block text-[13px] font-extrabold text-deep">
                      <span aria-hidden="true">{STATUS_ICON[a.status]} </span>
                      {a.name}
                    </span>
                    <span className="block text-[11px] text-muted">{a.role}</span>
                  </span>
                  <span aria-hidden="true" className="text-[11px] font-bold text-muted">
                    {a.durationMs} ms {open ? "▲" : "▼"}
                  </span>
                </button>
                {open ? (
                  <div className="border-t border-line/70 px-3 py-2">
                    <p className="text-[12px] font-semibold text-deep">{a.summary}</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-muted">
                      {a.evidence.map((e) => (
                        <li key={e}>{e}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="cek-interaksi" className="nf-card">
        <h2 id="cek-interaksi" className="text-sm font-extrabold text-deep">
          🔴 Tombol panik interaksi obat
        </h2>
        {drugs.length > 0 ? (
          <p className="mt-1 text-[12px] text-muted">
            Obat dipilih: <strong className="text-deep">{drugs.join(", ")}</strong>
          </p>
        ) : (
          <p className="mt-1 text-[12px] text-muted">
            Belum ada obat dipilih. Anda tetap bisa memeriksa lewat halaman interaksi.
          </p>
        )}
        <button
          type="button"
          onClick={checkInteractions}
          disabled={checking}
          className="nf-btn-danger mt-2 w-full"
        >
          {checking ? "Memeriksa…" : "Cek interaksi sekarang"}
        </button>
        {checkError ? (
          <p role="alert" className="mt-2 text-[12px] font-semibold text-danger">
            {checkError}
          </p>
        ) : null}

        {verdict ? (
          <div
            className={`mt-3 rounded-xl border p-3 ${
              verdict.level === "MERAH"
                ? "border-danger bg-danger-soft"
                : verdict.level === "KUNING"
                  ? "border-warn bg-warn-soft"
                  : verdict.level === "HIJAU"
                    ? "border-ok bg-ok-soft"
                    : "border-line bg-cream"
            }`}
            role="alert"
          >
            <RiskBadge level={verdict.level} />
            <p className="mt-1.5 text-[13px] font-extrabold text-deep">{verdict.headline}</p>
            <p className="mt-1 text-[12px] text-ink">{verdict.detail}</p>
            <p className="mt-1.5 text-[12px] font-semibold text-deep">{verdict.action}</p>
            <p className="mt-1.5 text-[11px] text-muted">{verdict.advisory}</p>
          </div>
        ) : null}
      </section>

      <section aria-labelledby="privasi" className="rounded-card border border-line bg-white p-3">
        <h2 id="privasi" className="text-[12px] font-extrabold text-deep">
          Tanda terima privasi (UU PDP 27/2022)
        </h2>
        <p className="mt-1 text-[11px] text-muted">{result.privacy.retention}</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <div>
            <p className="text-[10px] font-bold tracking-wide text-ok uppercase">Disimpan</p>
            <ul className="mt-0.5 list-disc pl-4 text-[11px] text-muted">
              {result.privacy.stored.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-[10px] font-bold tracking-wide text-danger uppercase">
              Tidak disimpan
            </p>
            <ul className="mt-0.5 list-disc pl-4 text-[11px] text-muted">
              {result.privacy.notStored.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        </div>
        <p className="mt-2 font-mono text-[10px] text-muted">Scan ID: {result.scanId}</p>
      </section>

      <p className="rounded-card border border-line bg-cream p-3 text-[11px] leading-relaxed text-muted">
        {result.disclaimer}
      </p>

      <div className="grid grid-cols-2 gap-2">
        <Link href="/toko" className="nf-btn-primary">
          Beli produk ber-NIE
        </Link>
        <Link href="/profil" className="nf-btn-gold">
          Konsultasi herbalis
        </Link>
      </div>
    </div>
  );
}
