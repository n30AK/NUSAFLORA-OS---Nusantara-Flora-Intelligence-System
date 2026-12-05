"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Panel agen interaktif.
 *
 * ── MENGAPA PEMERIKSAAN HARUS DITEKAN, BUKAN OTOMATIS ─────────────────────
 * Menjalankan tujuh agen pada setiap pemuatan halaman berarti setiap
 * penyegaran dashboard membaca korpus, memanggil basis data, dan menulis
 * peristiwa — untuk hasil yang hampir selalu sama dengan dua menit lalu.
 * Operator yang ingin hasil baru menekan tombol; yang hanya ingin melihat
 * keadaan tidak membebani sistem.
 *
 * ── MENGAPA HASIL AWAL TETAP DITAMPILKAN ──────────────────────────────────
 * Halaman kosong dengan tulisan "tekan tombol" adalah halaman yang tidak
 * menjawab apa pun. Server menghitung potret sekali saat memuat halaman, dan
 * tombol itu menyegarkan.
 */

interface Temuan {
  fingerprint: string;
  severity: "info" | "peringatan" | "kritis";
  title: string;
  detail: string;
  remedy: string | null;
  action: string | null;
}

interface Laporan {
  id: string;
  nama: string;
  pertanyaan: string;
  cakupan: string;
  temuan: Temuan[];
}

const WARNA: Record<string, string> = {
  kritis: "bg-danger/20 text-red-300",
  peringatan: "bg-warn/20 text-amber-300",
  info: "bg-info/20 text-blue-300",
};

export function PanelAgen({
  laporan,
  tidakDiperiksa,
  bolehTindakan,
  riwayat,
}: {
  laporan: Laporan[];
  tidakDiperiksa: string[];
  bolehTindakan: boolean;
  /**
   * Ringkasan pemeriksaan sebelumnya, atau `null` bila tidak dapat dibaca.
   * `null` sengaja dibedakan dari array kosong: yang pertama berarti
   * "riwayatnya tidak terbaca", yang kedua "belum pernah ada pemeriksaan
   * tersimpan" — dan menampilkan keduanya sebagai "belum ada" akan
   * menyembunyikan kegagalan basis data.
   */
  riwayat:
    | readonly {
        agent: string;
        jalan: number;
        gagal: number;
        temuanTerakhir: number;
        terakhir: string;
      }[]
    | null;
}) {
  const router = useRouter();
  const [sedang, setSedang] = useState<string | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);

  const total = laporan.reduce((n, l) => n + l.temuan.length, 0);

  async function jalankan(id: string | "semua") {
    setSedang(id);
    setPesan(null);
    setGalat(null);
    try {
      const res = await fetch("/api/ops/agen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agen: id }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: { message?: string };
        data?: { laporan?: { temuan?: unknown[] }[]; durasiMs?: number };
      };
      if (!res.ok || !data.ok) {
        setGalat(data.error?.message ?? "Pemeriksaan gagal.");
      } else {
        const n = (data.data?.laporan ?? []).reduce(
          (a, l) => a + (l.temuan?.length ?? 0),
          0,
        );
        setPesan(
          `Pemeriksaan selesai dalam ${data.data?.durasiMs ?? 0} ms — ${n} temuan.`,
        );
        router.refresh();
      }
    } catch {
      setGalat("Tidak dapat menghubungi server.");
    } finally {
      setSedang(null);
    }
  }

  async function simpan() {
    setSedang("simpan");
    setPesan(null);
    setGalat(null);
    try {
      const res = await fetch("/api/ops/temuan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ simpan: true }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: { message?: string };
        data?: { disimpan?: { baru: number; berulang: number } };
      };
      if (!res.ok || !data.ok) {
        setGalat(data.error?.message ?? "Gagal menyimpan temuan.");
      } else {
        setPesan(
          `Tersimpan: ${data.data?.disimpan?.baru ?? 0} temuan baru, ${data.data?.disimpan?.berulang ?? 0} berulang.`,
        );
        router.refresh();
      }
    } catch {
      setGalat("Tidak dapat menghubungi server.");
    } finally {
      setSedang(null);
    }
  }

  async function jalankanTindakan(jenis: string) {
    setSedang(jenis);
    setPesan(null);
    setGalat(null);
    try {
      const res = await fetch("/api/ops/tindakan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jenis }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: { message?: string };
        data?: { ringkas?: string; ok?: boolean };
      };
      if (!res.ok || !data.ok) {
        setGalat(data.error?.message ?? "Tindakan gagal.");
      } else {
        setPesan(data.data?.ringkas ?? "Tindakan dijalankan.");
        router.refresh();
      }
    } catch {
      setGalat("Tidak dapat menghubungi server.");
    } finally {
      setSedang(null);
    }
  }

  const tindakanTersedia = [
    ...new Set(
      laporan.flatMap((l) => l.temuan.map((t) => t.action).filter(Boolean)),
    ),
  ] as string[];

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => jalankan("semua")}
          disabled={sedang !== null}
          className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-deep transition hover:brightness-110 disabled:opacity-60"
        >
          {sedang === "semua" ? "Memeriksa…" : "Periksa semua"}
        </button>
        <button
          type="button"
          onClick={simpan}
          disabled={sedang !== null || total === 0}
          className="rounded-lg border border-white/20 px-4 py-2 text-sm text-white/85 transition hover:bg-white/10 disabled:opacity-40"
        >
          {sedang === "simpan" ? "Menyimpan…" : "Simpan temuan"}
        </button>
        <span className="text-[11px] text-white/40">
          {total} temuan dari {laporan.length} agen
        </span>
      </div>

      {pesan ? (
        <p
          role="status"
          className="mb-3 rounded-lg bg-ok/15 px-3 py-2 text-xs text-green-200"
        >
          {pesan}
        </p>
      ) : null}
      {galat ? (
        <p
          role="alert"
          className="mb-3 rounded-lg bg-danger/15 px-3 py-2 text-xs text-red-200"
        >
          {galat}
        </p>
      ) : null}

      {tindakanTersedia.length > 0 && bolehTindakan ? (
        <div className="mb-4 rounded-xl border border-white/10 bg-white/4 p-3">
          <div className="mb-2 text-[11px] uppercase tracking-wider text-white/50">
            Tindakan aman yang disarankan temuan di atas
          </div>
          <div className="flex flex-wrap gap-2">
            {tindakanTersedia.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => jalankanTindakan(t)}
                disabled={sedang !== null}
                className="rounded-lg border border-ok/40 bg-ok/10 px-3 py-1.5 text-xs text-green-200 transition hover:bg-ok/20 disabled:opacity-50"
              >
                {sedang === t ? "Menjalankan…" : t}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-white/35">
            Hanya tindakan yang tidak menghapus data permanen dan tidak mengubah
            kode yang dapat dijalankan dari sini.
          </p>
        </div>
      ) : null}

      <div className="space-y-3">
        {laporan.map((l) => (
          <section
            key={l.id}
            className="rounded-2xl bg-white/6 ring-1 ring-white/10"
          >
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/8 px-4 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      l.temuan.some((t) => t.severity === "kritis")
                        ? "bg-danger"
                        : l.temuan.length > 0
                          ? "bg-warn"
                          : "bg-ok"
                    }`}
                  />
                  <h2 className="font-heading text-sm font-semibold">
                    {l.nama}
                  </h2>
                  <span className="text-[10px] text-white/35">
                    {l.temuan.length === 0
                      ? "bersih"
                      : `${l.temuan.length} temuan`}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-white/50">
                  {l.pertanyaan}
                </p>
              </div>
              <button
                type="button"
                onClick={() => jalankan(l.id)}
                disabled={sedang !== null}
                className="shrink-0 rounded-lg border border-white/15 px-2.5 py-1 text-[11px] text-white/70 transition hover:bg-white/10 disabled:opacity-50"
              >
                {sedang === l.id ? "…" : "Periksa"}
              </button>
            </div>

            <div className="px-4 py-3">
              {l.temuan.length === 0 ? (
                <p className="text-[11px] text-white/40">
                  Tidak ada temuan. Ini berarti pemeriksaan berjalan dan tidak
                  menemukan masalah — bukan berarti tidak ada yang diperiksa.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {l.temuan.map((t) => (
                    <li
                      key={t.fingerprint}
                      className="border-l-2 border-white/12 pl-3"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase ${WARNA[t.severity]}`}
                        >
                          {t.severity}
                        </span>
                        <span className="text-xs font-medium">{t.title}</span>
                        {t.action ? (
                          <span className="rounded bg-ok/15 px-1.5 py-0.5 text-[9px] text-green-300">
                            bisa ditangani otomatis
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-white/60">
                        {t.detail}
                      </p>
                      {t.remedy ? (
                        <p className="mt-1 text-[11px] leading-relaxed text-white/40">
                          <span className="text-white/55">
                            Yang perlu dilakukan:
                          </span>{" "}
                          {t.remedy}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}

              <p className="mt-3 border-t border-white/6 pt-2 text-[10px] leading-relaxed text-white/30">
                Batas agen ini: {l.cakupan}
              </p>
            </div>
          </section>
        ))}
      </div>

      {riwayat !== null ? (
        <section className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <h2 className="mb-1 text-xs font-semibold uppercase tracking-wider text-white/60">
            Riwayat pemeriksaan
          </h2>
          <p className="mb-3 text-[11px] text-white/40">
            Dari{" "}
            {riwayat.length > 0 ? riwayat.reduce((n, r) => n + r.jalan, 0) : 0}{" "}
            baris tersimpan. Hanya pemeriksaan yang dijalankan lewat API yang
            tercatat; membuka halaman ini menghitung tanpa menyimpan.
          </p>
          {riwayat.length === 0 ? (
            <p className="text-[11px] text-white/45">
              Belum ada riwayat tersimpan. Tekan &ldquo;Periksa sekarang&rdquo;
              untuk menjalankan dan mencatatnya.
            </p>
          ) : (
            <ul className="space-y-1">
              {riwayat.map((r) => (
                <li
                  key={r.agent}
                  className="flex items-center justify-between gap-2 text-[11px]"
                >
                  <span className="font-mono text-white/60">{r.agent}</span>
                  <span className="text-white/45">
                    {r.jalan}× · {r.temuanTerakhir} temuan terakhir ·{" "}
                    {new Date(r.terakhir).toLocaleString("id-ID", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    {r.gagal > 0 ? (
                      <span className="text-amber-300/80">
                        {" "}
                        · {r.gagal} kritis
                      </span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {tidakDiperiksa.length > 0 ? (
        <section className="mt-4 rounded-2xl border border-warn/25 bg-warn/5 p-4">
          <h2 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300/90">
            Tidak dapat diperiksa saat ini
          </h2>
          <ul className="space-y-1 text-[11px] text-white/55">
            {tidakDiperiksa.map((t) => (
              <li key={t}>· {t}</li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
