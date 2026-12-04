"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Daftar temuan dengan aksi tutup.
 *
 * ── MENGAPA "DITANGANI" DAN "DIABAIKAN" DIBEDAKAN ─────────────────────────
 * Dua hal yang sangat berbeda: "sudah diperbaiki" dan "sengaja dibiarkan".
 * Menggabungkannya menjadi satu tombol "tutup" berarti enam bulan lagi tidak
 * ada yang tahu apakah sebuah temuan hilang karena beres atau karena
 * seseorang lelah melihatnya. Keduanya menutup temuan, tetapi hanya satu yang
 * berarti masalahnya hilang.
 */

interface T {
  id: string;
  agent: string;
  severity: "info" | "peringatan" | "kritis";
  title: string;
  detail: string;
  remedy: string | null;
  action: string | null;
  first_seen: string;
  last_seen: string;
  seen_count: number;
}

function waktu(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function umur(iso: string): string {
  const hari = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (hari <= 0) return "hari ini";
  if (hari === 1) return "sejak kemarin";
  return `sejak ${hari} hari lalu`;
}

const WARNA: Record<string, string> = {
  kritis: "bg-danger/20 text-red-300",
  peringatan: "bg-warn/20 text-amber-300",
  info: "bg-info/20 text-blue-300",
};

export function DaftarTemuan({
  terbuka,
  selesai,
  bolehMenutup,
}: {
  terbuka: T[];
  selesai: {
    id: string;
    title: string;
    severity: string;
    resolved_at: string | null;
  }[];
  bolehMenutup: boolean;
}) {
  const router = useRouter();
  const [sedang, setSedang] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [saring, setSaring] = useState<"semua" | "kritis" | "peringatan">(
    "semua",
  );

  const tampil = terbuka.filter(
    (t) => saring === "semua" || t.severity === saring,
  );

  async function tutup(id: string, aksi: "ditangani" | "diabaikan") {
    setSedang(id);
    setGalat(null);
    try {
      const res = await fetch("/api/ops/temuan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tutup: { id, aksi } }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: { message?: string };
      };
      if (!res.ok || !data.ok)
        setGalat(data.error?.message ?? "Gagal menutup temuan.");
      else router.refresh();
    } catch {
      setGalat("Tidak dapat menghubungi server.");
    } finally {
      setSedang(null);
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {(["semua", "kritis", "peringatan"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSaring(s)}
            className={`rounded-lg px-3 py-1.5 text-xs transition ${
              saring === s
                ? "bg-white/15 text-white"
                : "text-white/55 hover:bg-white/8"
            }`}
          >
            {s === "semua"
              ? `Semua (${terbuka.length})`
              : s === "kritis"
                ? `Kritis (${terbuka.filter((t) => t.severity === "kritis").length})`
                : `Peringatan (${terbuka.filter((t) => t.severity === "peringatan").length})`}
          </button>
        ))}
      </div>

      {galat ? (
        <p
          role="alert"
          className="mb-3 rounded-lg bg-danger/15 px-3 py-2 text-xs text-red-200"
        >
          {galat}
        </p>
      ) : null}

      {tampil.length === 0 ? (
        <div className="rounded-2xl bg-white/6 p-6 text-center ring-1 ring-white/10">
          <p className="text-sm text-white/60">
            {terbuka.length === 0
              ? "Belum ada temuan tersimpan."
              : "Tidak ada temuan pada saringan ini."}
          </p>
          <p className="mx-auto mt-2 max-w-md text-[11px] leading-relaxed text-white/35">
            Temuan masuk setelah pemeriksaan disimpan. Buka halaman Agen,
            jalankan pemeriksaan, lalu tekan &quot;Simpan temuan&quot; — sesudah
            itu setiap masalah punya catatan sejak kapan ia ada.
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {tampil.map((t) => (
            <li
              key={t.id}
              className="rounded-2xl bg-white/6 p-4 ring-1 ring-white/10"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase ${WARNA[t.severity]}`}
                >
                  {t.severity}
                </span>
                <h2 className="text-sm font-semibold">{t.title}</h2>
                <span className="text-[10px] text-white/35">{t.agent}</span>
              </div>

              <p className="mt-1.5 text-[11px] leading-relaxed text-white/60">
                {t.detail}
              </p>

              {t.remedy ? (
                <p className="mt-1.5 text-[11px] leading-relaxed text-white/45">
                  <span className="text-white/65">Yang perlu dilakukan:</span>{" "}
                  {t.remedy}
                </p>
              ) : null}

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-white/35">
                <span>
                  pertama {waktu(t.first_seen)} ({umur(t.first_seen)})
                </span>
                <span>terakhir {waktu(t.last_seen)}</span>
                <span>terlihat {t.seen_count}×</span>
                {t.action ? (
                  <span className="rounded bg-ok/15 px-1.5 py-0.5 text-green-300">
                    bisa ditangani otomatis
                  </span>
                ) : null}
              </div>

              {bolehMenutup ? (
                <div className="mt-2.5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => tutup(t.id, "ditangani")}
                    disabled={sedang !== null}
                    className="rounded-lg bg-ok/20 px-3 py-1 text-[11px] text-green-200 transition hover:bg-ok/30 disabled:opacity-50"
                  >
                    {sedang === t.id ? "…" : "Sudah ditangani"}
                  </button>
                  <button
                    type="button"
                    onClick={() => tutup(t.id, "diabaikan")}
                    disabled={sedang !== null}
                    className="rounded-lg border border-white/15 px-3 py-1 text-[11px] text-white/55 transition hover:bg-white/10 disabled:opacity-50"
                  >
                    Sengaja diabaikan
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {selesai.length > 0 ? (
        <section className="mt-6">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/45">
            Sudah ditutup ({selesai.length})
          </h2>
          <ul className="space-y-1">
            {selesai.map((t) => (
              <li
                key={t.id}
                className="flex flex-wrap items-center gap-2 text-[11px] text-white/35"
              >
                <span className="text-ok/70">✓</span>
                <span className="text-white/55">{t.title}</span>
                <span>{waktu(t.resolved_at)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
