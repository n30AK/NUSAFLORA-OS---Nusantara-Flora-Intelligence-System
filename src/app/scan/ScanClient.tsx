"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AGENTS } from "@/lib/services/scan-engine";
import type { ScanResult } from "@/lib/domain/types";
import { ApiError, apiPost, fileToBase64 } from "@/lib/client/api";
import { ScanResultView } from "./ScanResultView";

type Phase = "idle" | "preview" | "running" | "done" | "error";

const DRUG_PRESETS = [
  "Warfarin (Pengencer Darah)",
  "Amlodipin (Darah Tinggi)",
  "Metformin (Diabetes)",
  "Paracetamol",
];

export function ScanClient() {
  const params = useSearchParams();
  const preselectId = params.get("species");

  const [phase, setPhase] = useState<Phase>("idle");
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [drugs, setDrugs] = useState<string[]>([]);
  const [activeAgent, setActiveAgent] = useState(-1);
  const [completed, setCompleted] = useState<number[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const timers = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const t of timers.current) window.clearTimeout(t);
    timers.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  useEffect(() => {
    if (preview) return;
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const onChoose = useCallback((f: File | null) => {
    if (!f) return;
    setError(null);
    setResult(null);
    setPhase("preview");
    setFile(f);
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(f);
    });
  }, []);

  const reset = useCallback(() => {
    clearTimers();
    setPhase("idle");
    setFile(null);
    setResult(null);
    setError(null);
    setActiveAgent(-1);
    setCompleted([]);
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return null;
    });
    if (inputRef.current) inputRef.current.value = "";
  }, [clearTimers]);

  const runAssisted = useCallback(
    async (speciesId: string) => {
      clearTimers();
      setPhase("running");
      setError(null);
      setResult(null);
      setCompleted([]);
      AGENTS.forEach((_, i) => {
        timers.current.push(
          window.setTimeout(() => setActiveAgent(i), i * 260),
        );
      });
      try {
        const data = await apiPost<ScanResult>("/api/scan", { speciesId, drugs });
        const elapsed = AGENTS.length * 260 + 240;
        timers.current.push(
          window.setTimeout(() => {
            setResult(data);
            setPhase("done");
            setCompleted(AGENTS.map((_, i) => i));
          }, elapsed),
        );
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Gagal memproses scan.");
        setPhase("error");
      }
    },
    [drugs, clearTimers],
  );

  const runVision = useCallback(async () => {
    if (!file) return;
    clearTimers();
    setPhase("running");
    setError(null);
    setResult(null);
    setCompleted([]);
    try {
      const base64 = await fileToBase64(file);
      AGENTS.forEach((_, i) => {
        timers.current.push(window.setTimeout(() => setActiveAgent(i), i * 300));
      });
      const data = await apiPost<ScanResult>("/api/scan", {
        imageBase64: base64,
        mimeType: file.type,
        drugs,
      });
      const elapsed = AGENTS.length * 300 + 300;
      timers.current.push(
        window.setTimeout(() => {
          setResult(data);
          setPhase("done");
          setCompleted(AGENTS.map((_, i) => i));
        }, elapsed),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal memproses foto.");
      setPhase("error");
    }
  }, [file, drugs, clearTimers]);

  const toggleDrug = (drug: string) => {
    setDrugs((cur) =>
      cur.includes(drug) ? cur.filter((d) => d !== drug) : [...cur, drug].slice(0, 8),
    );
  };

  const progress = useMemo(
    () => (phase === "running" ? Math.min(completed.length + 0.5, AGENTS.length) : 0),
    [phase, completed.length],
  );

  if (phase === "done" && result) {
    return <ScanResultView result={result} drugs={drugs} onReset={reset} />;
  }

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-extrabold text-deep">Herba-Scan AI</h1>
        <p className="mt-1 text-[13px] text-muted">
          Bidik tanaman — daun, bunga, buah, atau rimpang. Tujuh agen memeriksa
          identifikasi sampai klaim hoax sebelum hasil ditampilkan.
        </p>
      </header>

      <section aria-label="Pratinjau kamera" className="nf-card">
        <div
          className="relative flex h-64 items-center justify-center overflow-hidden rounded-xl border-3 border-dashed border-gold bg-cream"
          style={{ borderWidth: 3 }}
        >
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- local blob preview only
            <img
              src={preview}
              alt="Pratinjau foto tanaman yang akan dipindai"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="px-6 text-center">
              <p className="text-4xl" aria-hidden="true">
                🔍
              </p>
              <p className="mt-2 text-base font-extrabold text-deep">BIDIK TANAMAN DI SINI</p>
              <p className="mt-1 text-[12px] text-muted">
                Daun · Bunga · Buah · Rimpang — foto jelas, cahaya cukup
              </p>
            </div>
          )}
          {phase === "running" ? (
            <div
              className="absolute inset-0 grid place-items-center bg-deep/70 text-center text-white"
              role="status"
              aria-live="polite"
            >
              <div>
                <p className="animate-pulse text-2xl" aria-hidden="true">
                  🧠
                </p>
                <p className="mt-1 text-sm font-bold">
                  {activeAgent >= 0
                    ? `${AGENTS[Math.min(activeAgent, AGENTS.length - 1)]!.name} bekerja…`
                    : "Menyiapkan agen…"}
                </p>
              </div>
            </div>
          ) : null}
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Filter bagian tanaman">
          {["Daun", "Bunga", "Buah", "Rimpang"].map((t) => (
            <span key={t} className="nf-badge bg-info-soft text-info">
              {t}
            </span>
          ))}
          <span className="nf-badge bg-ok-soft text-green-800">Offline-ready</span>
        </div>

        <input
          ref={inputRef}
          id="herba-file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          className="sr-only"
          onChange={(e) => onChoose(e.target.files?.[0] ?? null)}
        />

        <div className="mt-3 grid grid-cols-2 gap-2">
          <label
            htmlFor="herba-file"
            className="nf-btn-primary cursor-pointer"
            aria-disabled={phase === "running"}
          >
            📷 Ambil foto
          </label>
          <button
            type="button"
            className="nf-btn-ghost"
            onClick={() => inputRef.current?.click()}
            disabled={phase === "running"}
          >
            🖼️ Pilih galeri
          </button>
        </div>

        {phase === "preview" && file ? (
          <div className="mt-3 rounded-xl border border-line bg-cream p-3">
            <p className="text-[12px] text-muted">
              Pratinjau: <span className="font-semibold text-deep">{file.name}</span> ·{" "}
              {(file.size / 1024).toFixed(0)} KB
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" className="nf-btn-primary" onClick={runVision}>
                Jalankan 7 agen
              </button>
              <button type="button" className="nf-btn-ghost" onClick={reset}>
                Batal
              </button>
            </div>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="mt-3 rounded-xl bg-danger-soft p-3 text-[13px] font-semibold text-red-900">
            {error}
          </p>
        ) : null}
      </section>

      <section aria-labelledby="obat" className="nf-card">
        <h2 id="obat" className="text-sm font-extrabold text-deep">
          Obat dokter yang sedang Anda konsumsi (opsional)
        </h2>
        <p className="mt-0.5 text-[12px] text-muted">
          Dipakai agen Farmakologi & Toksikologi untuk menyaring interaksi berbahaya.
        </p>
        <ul className="mt-2 grid grid-cols-2 gap-2">
          {DRUG_PRESETS.map((d) => {
            const active = drugs.includes(d);
            return (
              <li key={d}>
                <button
                  type="button"
                  onClick={() => toggleDrug(d)}
                  aria-pressed={active}
                  className={`w-full rounded-xl border px-3 py-2 text-left text-[12px] font-bold transition ${
                    active
                      ? "border-danger bg-danger-soft text-red-900"
                      : "border-line bg-white text-deep hover:border-leaf/40"
                  }`}
                >
                  {active ? "✓ " : "+ "}
                  {d}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="demo" className="nf-card">
        <h2 id="demo" className="text-sm font-extrabold text-deep">
          Mode asistif (disarankan untuk demo)
        </h2>
        <p className="mt-0.5 text-[12px] text-muted">
          Pilih kandidat spesies dari katalog terkurasi — pipeline 7 agen tetap berjalan
          penuh, tanpa mengirim foto ke mana pun.
        </p>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {[
            { id: "sp-sambiloto", name: "Sambiloto", note: "Interaksi warfarin MERAH" },
            { id: "sp-kunyit", name: "Kunyit", note: "Antikoagulan MERAH" },
            { id: "sp-kecubung", name: "Kecubung", note: "Tanaman beracun" },
            { id: "sp-kelor", name: "Kelor", note: "Tekanan darah KUNING" },
          ].map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => runAssisted(c.id)}
                disabled={phase === "running"}
                className={`w-full rounded-xl border px-3 py-2 text-left transition ${
                  preselectId === c.id
                    ? "border-leaf bg-ok-soft"
                    : "border-line bg-white hover:border-leaf/40"
                }`}
              >
                <span className="block text-[13px] font-extrabold text-deep">{c.name}</span>
                <span className="block text-[11px] text-muted">{c.note}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {phase === "running" ? (
        <section aria-labelledby="agen" className="nf-card" aria-busy="true">
          <h2 id="agen" className="text-sm font-extrabold text-deep">
            7 Agen AI sedang bekerja
          </h2>
          <div
            className="mt-2 h-1.5 overflow-hidden rounded-pill bg-line"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={AGENTS.length}
            aria-valuenow={Math.floor(progress)}
            aria-label="Progres pipeline agen"
          >
            <div
              className="h-full rounded-pill bg-leaf transition-all duration-300"
              style={{ width: `${(progress / AGENTS.length) * 100}%` }}
            />
          </div>
          <ul className="mt-3 space-y-1.5">
            {AGENTS.map((a, i) => {
              const state =
                completed.includes(i) || (phase === "running" && activeAgent > i)
                  ? "done"
                  : activeAgent === i
                    ? "active"
                    : "wait";
              return (
                <li
                  key={a.id}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-[12px] ${
                    state === "active"
                      ? "border-leaf bg-ok-soft font-bold"
                      : "border-line bg-white"
                  }`}
                >
                  <span>
                    <span className="font-bold text-deep">{a.name}</span>
                    <span className="text-muted"> · {a.role}</span>
                  </span>
                  <span aria-hidden="true">
                    {state === "done" ? "✅" : state === "active" ? "⏳" : "…"}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <aside className="rounded-card border border-line bg-white p-3 text-[11px] leading-relaxed text-muted">
        <p className="font-bold text-deep">Privasi (UU PDP 27/2022)</p>
        <p className="mt-0.5">
          Foto diproses di memori server dan <strong>tidak disimpan</strong>. Yang
          tercatat hanya spesies, tingkat keyakinan, dan waktu kasar. Hasil adalah
          edukasi — bukan diagnosis.
        </p>
      </aside>

      <Link href="/interaksi" className="nf-btn-ghost w-full">
        Belum punya foto? Cek interaksi manual →
      </Link>
    </div>
  );
}
