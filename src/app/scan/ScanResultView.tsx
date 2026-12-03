"use client";

import Link from "next/link";
import { useState } from "react";
import type { ScanAgentResult, ScanResult } from "@/lib/domain/types";
import type { LeafObservation } from "@/lib/services/vision";
import { SHAPE_LABEL, VENATION_LABEL, HUE_LABEL, FLOWER_LABEL, MARGIN_PROSE } from "./labels";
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

const LEVEL_COLOR: Record<string, string> = {
  ok: "bg-ok-soft text-green-800",
  warn: "bg-warn-soft text-amber-900",
  block: "bg-danger-soft text-red-900",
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
  observation,
  drugs,
  onReset,
}: {
  result: ScanResult;
  observation: LeafObservation | null;
  drugs: string[];
  onReset: () => void;
}) {
  const [openAgent, setOpenAgent] = useState<string | null>("kecocokan");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);

  const s = result.species;
  const toxic = s.toxicity.isToxic;
  const held = result.agents.filter((a) => a.status === "block");
  const warns = result.agents.filter((a) => a.status === "warn");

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
        <h1 className="text-xl font-extrabold text-deep">Hasil pemeriksaan</h1>
        <button type="button" onClick={onReset} className="nf-btn-ghost px-3 py-1.5 text-[12px]">
          ↺ Periksa lagi
        </button>
      </div>

      {/* ── Keputusan ringkas ─────────────────────────────────────────── */}
      <section
        aria-labelledby="identitas"
        className={`nf-card ${toxic ? "border-2 border-danger" : ""}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="nf-badge bg-info-soft text-info">
            {result.mode === "assisted" ? "Dipilih pengguna" : "Dari foto"}
          </span>
          <span className="nf-badge bg-line/60 text-ink">
            kemiripan {Math.round(result.confidence * 100)}%
          </span>
          <span
            className={`nf-badge ${toxic ? "bg-danger-soft text-red-900" : "bg-ok-soft text-green-800"}`}
          >
            {result.interactionTriage.level}
          </span>
        </div>
        <h2 id="identitas" className="mt-1.5 text-2xl font-extrabold text-deep">
          {s.commonName}
        </h2>
        <p className="text-sm italic text-muted">
          {s.scientificName} · {s.family}
        </p>
        {/*
         * Kingdom biologis selalu Plantae untuk tumbuhan berpembuluh — itu
         * fakta yang pasti, bukan hasil tebakan foto. Menampilkannya di sini
         * menjawab pertanyaan yang paling sering muncul ("golongan kingdom
         * apa?") tanpa berpura-pura bahwa foto menentukannya.
         *
         * Perhatikan: "Kingdom" di menu aplikasi ini BUKAN kingdom biologis.
         * Itu Flora Medika / Venenum / Pangan / Tani — kategori penggunaan,
         * bukan taksonomi.
         */}
        <p className="mt-0.5 text-[11px] text-muted">
          Kingdom <strong className="text-deep">Plantae</strong> · Famili{" "}
          <strong className="text-deep">{s.family}</strong> · Spesies{" "}
          <em>{s.scientificName}</em>
        </p>
        <p className="mt-1 text-[11px] text-muted">{result.confidenceBasis}</p>

        {toxic ? (
          <div className="mt-3 rounded-xl border-2 border-danger bg-danger-soft p-3">
            <p className="text-sm font-extrabold text-red-900">
              ☠️ BERACUN — JANGAN DIKONSUMSI
            </p>
            <p className="mt-1 text-[12px] text-red-900">
              Gejala: {s.toxicity.symptoms.join(", ")}.
            </p>
            <p className="mt-1.5 text-[12px] font-extrabold text-red-900">Bila tertelan:</p>
            <ol className="mt-0.5 list-decimal pl-5 text-[12px] font-semibold text-red-900">
              {s.toxicity.firstAid.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ol>
            <a href="tel:119" className="nf-btn-danger mt-2 block text-center">
              Hubungi 119 sekarang
            </a>
          </div>
        ) : held.length > 0 ? (
          <div className="mt-3 rounded-xl border border-warn/50 bg-warn-soft p-3 text-[12px] text-amber-950">
            <p className="font-extrabold">Hasil ini belum boleh dipakai untuk minum apa pun.</p>
            <p className="mt-0.5">
              {held.length} pemeriksa menahan hasilnya:{" "}
              {held.map((h) => h.name).join(", ")}. Baca alasannya di bawah sebelum melanjutkan.
            </p>
          </div>
        ) : null}

        <p className="mt-3 text-[13px] leading-relaxed text-ink">{s.claimAllowed}</p>
        <p className="mt-1 text-[11px] text-muted">
          Bagian dipakai: {s.partUsed.join(", ")} · Sediaan: {s.preparation.join(", ")}
        </p>
        <p className="mt-1 text-[12px] font-semibold text-deep">Takaran: {s.doseNote}</p>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link href={`/spesies/${s.id}`} className="nf-btn-ghost text-center">
            Profil &amp; sitasi
          </Link>
          <Link href={`/resep?tanaman=${s.id}`} className="nf-btn-ghost text-center">
            Ramuan yang memakainya
          </Link>
        </div>
      </section>

      {/* ── Apa yang terbaca dari foto ────────────────────────────────── */}
      {observation ? (
        <section aria-labelledby="terbaca" className="rounded-card border border-line bg-cream p-3">
          <h2 id="terbaca" className="text-[11px] font-extrabold tracking-wide text-deep uppercase">
            Yang terbaca dari foto Anda
          </h2>
          <dl className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-muted">
            <div>
              <dt className="inline font-semibold text-ink">Bentuk daun: </dt>
              <dd className="inline">{SHAPE_LABEL[observation.shape]}</dd>
            </div>
            <div>
              <dt className="inline font-semibold text-ink">Pertulangan: </dt>
              <dd className="inline">{VENATION_LABEL[observation.venation]}</dd>
            </div>
            <div>
              <dt className="inline font-semibold text-ink">Tepi: </dt>
              <dd className="inline">{MARGIN_PROSE(observation.marginSmoothness)}</dd>
            </div>
            <div>
              <dt className="inline font-semibold text-ink">Warna: </dt>
              <dd className="inline">{HUE_LABEL[observation.leafHue]}</dd>
            </div>
            <div>
              <dt className="inline font-semibold text-ink">Bunga: </dt>
              <dd className="inline">{FLOWER_LABEL[observation.flowerHue]}</dd>
            </div>
            <div>
              <dt className="inline font-semibold text-ink">Ciri terbaca: </dt>
              <dd className="inline">{observation.usableFeatures} dari 6</dd>
            </div>
          </dl>
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{observation.qualityNote}</p>
        </section>
      ) : null}

      {/* ── Sepuluh pemeriksa ─────────────────────────────────────────── */}
      <section aria-labelledby="agen-hasil">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 id="agen-hasil" className="text-sm font-extrabold text-deep">
            Sepuluh pemeriksa
          </h2>
          <p className="text-[11px] text-muted">
            {result.agents.filter((a) => a.status === "ok").length} lolos · {warns.length} catatan ·{" "}
            {held.length} menahan
          </p>
        </div>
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
                    <span className="block text-[11px] text-muted">{a.summary}</span>
                  </span>
                  <span aria-hidden="true" className="shrink-0 text-[11px] font-bold text-muted">
                    {open ? "▲" : "▼"}
                  </span>
                </button>
                {open ? (
                  <div className="border-t border-line/70 px-3 py-2">
                    <p className="text-[11px] font-bold text-deep">{a.role}</p>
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
        <p className={`mt-2 inline-block rounded-pill px-2 py-0.5 text-[10px] font-extrabold uppercase ${LEVEL_COLOR[toxic ? "block" : held.length > 0 ? "warn" : "ok"]}`}>
          {toxic ? "Jangan dikonsumsi" : held.length > 0 ? "Tertahan" : "Lolos pemeriksaan"}
        </p>
      </section>

      {/* ── Interaksi obat ────────────────────────────────────────────── */}
      <section aria-labelledby="cek-interaksi" className="nf-card">
        <h2 id="cek-interaksi" className="text-sm font-extrabold text-deep">
          Obat dokter yang sedang diminum
        </h2>
        {drugs.length > 0 ? (
          <p className="mt-1 text-[12px] text-muted">
            Dicatat: <strong className="text-deep">{drugs.join(", ")}</strong>
          </p>
        ) : (
          <p className="mt-1 text-[12px] text-muted">
            Tidak ada obat yang disebut — interaksi belum bisa diperiksa.
          </p>
        )}
        <button
          type="button"
          onClick={checkInteractions}
          disabled={checking || drugs.length === 0}
          className="nf-btn-danger mt-2 w-full"
        >
          {checking ? "Memeriksa…" : drugs.length === 0 ? "Sebutkan obat dulu" : "Periksa interaksi sekarang"}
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

      {/* ── Privasi ───────────────────────────────────────────────────── */}
      <section aria-labelledby="privasi" className="rounded-card border border-line bg-white p-3">
        <h2 id="privasi" className="text-[12px] font-extrabold text-deep">
          Tanda terima privasi (UU PDP 27/2022)
        </h2>
        <p className="mt-1 text-[11px] text-muted">{result.privacy.retention}</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <div>
            <p className="text-[10px] font-bold tracking-wide text-ok uppercase">Dicatat</p>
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
        <p className="mt-2 font-mono text-[10px] text-muted">Nomor pemeriksaan: {result.scanId}</p>
      </section>

      <p className="rounded-card border border-line bg-cream p-3 text-[11px] leading-relaxed text-muted">
        {result.disclaimer}
      </p>

      <div className="grid grid-cols-2 gap-2">
        <Link href="/spesies" className="nf-btn-ghost text-center">
          Telusuri semua spesies
        </Link>
        <Link href="/pustaka-taru" className="nf-btn-gold text-center">
          Tanya Pustaka Taru
        </Link>
      </div>
    </div>
  );
}
