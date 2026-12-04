"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Penjelasan tiap tindakan ditulis di sini, bukan diambil dari server.
 *
 * Ini pengecualian yang disengaja terhadap aturan "jangan salin daftar":
 * DAFTAR-nya tetap dari server (supaya tombol tidak pernah menunjuk tindakan
 * yang tidak ada), tetapi KETERANGAN tentang apa yang dilakukan tiap tindakan
 * adalah teks penjelasan yang harus dibaca manusia sebelum menekan. Teks itu
 * tidak berubah bersama data, dan mengirimnya lewat jaringan hanya untuk
 * ditampilkan kembali tidak menambah keamanan.
 */
const KETERANGAN: Record<
  string,
  { judul: string; apa: string; risiko: string }
> = {
  "purge-kedaluwarsa": {
    judul: "Bersihkan data kedaluwarsa",
    apa: "Menghapus sidik pengunjung yang lebih tua dari 35 hari dan sesi yang sudah mati.",
    risiko:
      "Tidak menghapus data yang masih berlaku. Sidik pengunjung memang dirancang kedaluwarsa; menghapusnya justru memenuhi janji privasi.",
  },
  "segarkan-mirror": {
    judul: "Segarkan cache korpus",
    apa: "Membuang cache baca korpus sehingga permintaan berikutnya mengambil data terbaru.",
    risiko:
      "Tidak ada yang dihapus permanen. Paling buruk, permintaan berikutnya sedikit lebih lambat.",
  },
  "catat-insiden": {
    judul: "Catat insiden",
    apa: "Menulis satu baris peristiwa agar masalah ini terlihat di riwayat, bukan hanya di layar.",
    risiko: "Hanya menambah catatan. Tidak mengubah apa pun yang lain.",
  },
};

function waktu(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function PanelTindakan({
  tersedia,
  boleh,
  riwayat,
}: {
  tersedia: string[];
  boleh: boolean;
  riwayat: {
    id: number;
    at: string;
    message: string;
    actor: string;
    severity: string;
  }[];
}) {
  const router = useRouter();
  const [sedang, setSedang] = useState<string | null>(null);
  const [hasil, setHasil] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);

  async function jalankan(jenis: string) {
    setSedang(jenis);
    setHasil(null);
    setGalat(null);
    try {
      const res = await fetch("/api/ops/tindakan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jenis }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: { message?: string; code?: string };
        data?: { ringkas?: string; ok?: boolean };
      };
      if (!res.ok || !data.ok) {
        setGalat(
          data.error?.code === "FORBIDDEN"
            ? "Peran Anda hanya dapat melihat; tindakan memerlukan peran operator atau pemilik."
            : (data.error?.message ?? "Tindakan gagal."),
        );
      } else if (data.data?.ok === false) {
        setGalat(data.data.ringkas ?? "Tindakan gagal dijalankan.");
      } else {
        setHasil(data.data?.ringkas ?? "Tindakan dijalankan.");
        router.refresh();
      }
    } catch {
      setGalat("Tidak dapat menghubungi server.");
    } finally {
      setSedang(null);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-3 lg:col-span-2">
        {hasil ? (
          <p
            role="status"
            className="rounded-lg bg-ok/15 px-3 py-2 text-xs text-green-200"
          >
            {hasil}
          </p>
        ) : null}
        {galat ? (
          <p
            role="alert"
            className="rounded-lg bg-danger/15 px-3 py-2 text-xs text-red-200"
          >
            {galat}
          </p>
        ) : null}

        {tersedia.map((t) => {
          const k = KETERANGAN[t] ?? { judul: t, apa: "—", risiko: "—" };
          return (
            <div
              key={t}
              className="rounded-2xl bg-white/6 p-4 ring-1 ring-white/10"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold">{k.judul}</h2>
                  <p className="mt-1 text-[11px] leading-relaxed text-white/60">
                    {k.apa}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-white/35">
                    <span className="text-white/50">Batasnya:</span> {k.risiko}
                  </p>
                  <code className="mt-1.5 inline-block rounded bg-black/25 px-1.5 py-0.5 text-[10px] text-white/40">
                    {t}
                  </code>
                </div>
                {boleh ? (
                  <button
                    type="button"
                    onClick={() => jalankan(t)}
                    disabled={sedang !== null}
                    className="shrink-0 rounded-lg bg-ok/20 px-3 py-1.5 text-xs text-green-200 transition hover:bg-ok/30 disabled:opacity-50"
                  >
                    {sedang === t ? "Menjalankan…" : "Jalankan"}
                  </button>
                ) : (
                  <span className="shrink-0 rounded-lg border border-white/12 px-3 py-1.5 text-[11px] text-white/35">
                    perlu peran operator
                  </span>
                )}
              </div>
            </div>
          );
        })}

        <div className="rounded-2xl border border-white/10 bg-white/3 p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-white/50">
            Yang TIDAK dapat dijalankan dari sini
          </h2>
          <ul className="mt-2 space-y-1 text-[11px] leading-relaxed text-white/45">
            <li>
              · Mengubah kode atau menerapkan versi baru — itu lewat alur rilis,
              dengan tinjauan.
            </li>
            <li>· Menghapus data pengguna, temuan, atau riwayat insiden.</li>
            <li>
              · Mengubah kredensial, kunci API, atau konfigurasi penerapan.
            </li>
            <li>· Menonaktifkan akun atau mengubah peran.</li>
          </ul>
          <p className="mt-2 text-[11px] leading-relaxed text-white/35">
            Semua itu tetap dapat diusulkan sebagai temuan dengan langkah
            perbaikan, dan dikerjakan manusia. Mesin boleh merawat; ia tidak
            boleh memutuskan sendiri untuk menghapus.
          </p>
        </div>
      </div>

      <aside className="rounded-2xl bg-white/6 p-4 ring-1 ring-white/10">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-white/50">
          Riwayat tindakan
        </h2>
        {riwayat.length === 0 ? (
          <p className="text-[11px] leading-relaxed text-white/35">
            Belum ada tindakan yang dijalankan. Setiap tindakan tercatat di sini
            beserta siapa yang menjalankannya.
          </p>
        ) : (
          <ul className="space-y-2">
            {riwayat.slice(0, 30).map((r) => (
              <li
                key={r.id}
                className="border-l-2 border-white/12 pl-2.5 text-[11px] leading-snug"
              >
                <div className="text-white/60">{r.message}</div>
                <div className="text-[10px] text-white/30">
                  {waktu(r.at)} · {r.actor}
                </div>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}
