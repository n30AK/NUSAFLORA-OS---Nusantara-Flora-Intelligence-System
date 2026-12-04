import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { adminSekarang } from "@/lib/ops/sesi";
import { daftarPeristiwa } from "@/lib/ops/repo";
import { AdminShell } from "../AdminShell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Peristiwa",
  robots: { index: false, follow: false },
};

function waktu(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

const WARNA: Record<string, string> = {
  kritis: "text-red-300",
  peringatan: "text-amber-300",
  info: "text-white/75",
};

/**
 * Riwayat peristiwa.
 *
 * ── MENGAPA BUKAN "LOG" ───────────────────────────────────────────────────
 * Yang disimpan hanya hal yang PERLU DIKETAHUI operator: login gagal, tindakan
 * dijalankan, temuan disimpan, insiden dicatat. Menyimpan setiap permintaan
 * akan menghasilkan ribuan baris yang tidak ada yang membacanya, dan membuat
 * kejadian penting tenggelam. Log permintaan adalah urusan penyedia hosting;
 * ini catatan operasional.
 */
export default async function HalamanPeristiwa() {
  const sesi = await adminSekarang();
  if (!sesi) redirect("/ops/masuk");

  const peristiwa = await daftarPeristiwa(200).catch(() => []);

  return (
    <AdminShell admin={{ name: sesi.admin.name, role: sesi.admin.role }}>
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          Peristiwa
        </h1>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-white/55">
          {peristiwa.length} kejadian terakhir yang perlu diketahui operator —
          masuk dan gagal masuk, tindakan yang dijalankan, pemeriksaan yang
          disimpan, dan insiden yang dicatat.
        </p>
      </div>

      {peristiwa.length === 0 ? (
        <div className="rounded-2xl bg-white/6 p-6 text-center ring-1 ring-white/10">
          <p className="text-sm text-white/60">Belum ada peristiwa tercatat.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white/6 ring-1 ring-white/10">
          <ul className="divide-y divide-white/8">
            {peristiwa.map((e) => (
              <li
                key={e.id}
                className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-2.5"
              >
                <span className="w-32 shrink-0 font-mono text-[10px] text-white/35">
                  {waktu(e.at)}
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase ${
                    e.severity === "kritis"
                      ? "bg-danger/20 text-red-300"
                      : e.severity === "peringatan"
                        ? "bg-warn/20 text-amber-300"
                        : "bg-white/8 text-white/45"
                  }`}
                >
                  {e.kind}
                </span>
                <span
                  className={`flex-1 text-[11px] leading-snug ${WARNA[e.severity] ?? "text-white/75"}`}
                >
                  {e.message}
                </span>
                <span className="text-[10px] text-white/30">{e.actor}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </AdminShell>
  );
}
