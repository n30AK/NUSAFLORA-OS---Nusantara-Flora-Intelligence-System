import { redirect } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { adminSekarang } from "@/lib/ops/sesi";
import { susunPotret } from "@/lib/ops/potret";
import { jalankanSemuaAgen, ringkasLaporan } from "@/lib/ops/agents";
import { ringkasanPemakaian } from "@/lib/ops/telemetry";
import { daftarTemuan } from "@/lib/ops/temuan";
import { daftarPeristiwa, modeRepo } from "@/lib/ops/repo";
import { sandiSementara } from "@/lib/ops/ganti-sandi";
import { AdminShell } from "./AdminShell";
import { DeretPemakaian } from "./DeretPemakaian";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ringkasan sistem",
  robots: { index: false, follow: false },
};

function angka(n: number): string {
  return new Intl.NumberFormat("id-ID").format(n);
}

function waktu(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function HalamanOps() {
  const sesi = await adminSekarang();
  if (!sesi) redirect("/ops/masuk");

  /*
   * Sandi sementara memaksa jalan ke halaman ganti sandi SEBELUM apa pun
   * ditampilkan. Akun yang sandinya dibuat orang lain — lewat SQL atau oleh
   * rekan kerja — dapat dibuka oleh orang itu kapan saja. Membiarkan
   * dashboard dipakai dengan keadaan itu berarti memberi rasa aman yang tidak
   * dimiliki pemakainya.
   *
   * Diperiksa di sini, bukan di layout: layout /ops sengaja tidak membaca
   * cookie sama sekali (lihat komentar di layout.tsx).
   */
  if (await sandiSementara(sesi.admin.email)) redirect("/ops/sandi");

  const [{ potret, tidakDiperiksa }, pemakaian, temuan, peristiwa] =
    await Promise.all([
      susunPotret(),
      ringkasanPemakaian(30).catch(() => null),
      daftarTemuan({ state: "terbuka", batas: 8 }).catch(() => []),
      daftarPeristiwa(6).catch(() => []),
    ]);

  const laporan = jalankanSemuaAgen(potret);
  const ringkas = ringkasLaporan(laporan);
  const sumber = modeRepo() ?? "berkas";

  const kartu = [
    {
      label: "Pengguna hari ini",
      nilai: pemakaian ? angka(pemakaian.hariIni.pengunjung) : "—",
      ket: pemakaian
        ? `${angka(pemakaian.hariIni.kunjungan)} kunjungan · pengunjung berbeda`
        : "tidak terbaca",
      warna: "text-gold",
    },
    {
      label: "Tujuh hari",
      nilai: pemakaian ? angka(pemakaian.tujuhHari.pengunjung) : "—",
      ket: pemakaian
        ? `${angka(pemakaian.tujuhHari.kunjungan)} kunjungan`
        : "tidak terbaca",
      warna: "text-white",
    },
    {
      label: "Pindai AI hari ini",
      nilai: pemakaian ? angka(pemakaian.hariIni.ai) : "—",
      ket:
        pemakaian?.ai.kuotaTerakhir != null
          ? `sisa kuota ${angka(pemakaian.ai.kuotaTerakhir)}`
          : "kuota tidak terbaca",
      warna: "text-white",
    },
    {
      label: "Temuan kritis",
      nilai: angka(ringkas.kritis),
      ket: `${angka(ringkas.peringatan)} peringatan · ${angka(ringkas.info)} info`,
      warna: ringkas.kritis > 0 ? "text-danger" : "text-ok",
    },
  ];

  return (
    <AdminShell
      admin={{ name: sesi.admin.name, role: sesi.admin.role }}
      angka={{ kritis: ringkas.kritis, peringatan: ringkas.peringatan }}
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            Ringkasan sistem
          </h1>
          <p className="mt-1 text-sm text-white/55">
            Diambil {waktu(potret.diambilPada)} · sumber data{" "}
            <span className={sumber === "supabase" ? "text-ok" : "text-warn"}>
              {sumber}
            </span>
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/ops/agen"
            className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-deep transition hover:brightness-110"
          >
            Periksa sekarang
          </Link>
          <Link
            href="/health"
            className="hidden rounded-lg border border-white/20 px-4 py-2 text-sm text-white/80 transition hover:bg-white/10 sm:block"
          >
            Status publik
          </Link>
        </div>
      </div>

      {/* Kartu angka utama */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kartu.map((k) => (
          <div
            key={k.label}
            className="rounded-2xl bg-white/6 p-4 ring-1 ring-white/10"
          >
            <div className="text-[11px] uppercase tracking-wider text-white/45">
              {k.label}
            </div>
            <div
              className={`mt-1 font-heading text-3xl font-bold tabular-nums ${k.warna}`}
            >
              {k.nilai}
            </div>
            <div className="mt-1 text-[11px] text-white/45">{k.ket}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Grafik */}
        <section className="lg:col-span-2 rounded-2xl bg-white/6 p-5 ring-1 ring-white/10">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-white/70">
              Pemakaian 30 hari
            </h2>
            {pemakaian ? (
              <span className="text-[11px] text-white/40">
                total {angka(pemakaian.total.kunjungan)} kunjungan
              </span>
            ) : null}
          </div>
          <DeretPemakaian deret={pemakaian?.deret ?? []} />
        </section>

        {/* Agen */}
        <section className="rounded-2xl bg-white/6 p-5 ring-1 ring-white/10">
          <h2 className="mb-4 font-heading text-sm font-semibold uppercase tracking-wider text-white/70">
            {laporan.length} agen
          </h2>
          <ul className="space-y-2.5">
            {laporan.map((l) => (
              <li key={l.id} className="flex items-start gap-2.5">
                <span
                  className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                    l.temuan.some((t) => t.severity === "kritis")
                      ? "bg-danger"
                      : l.temuan.length > 0
                        ? "bg-warn"
                        : "bg-ok"
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-medium leading-tight">
                    {l.nama}
                  </div>
                  <div className="text-[10px] leading-tight text-white/40">
                    {l.temuan.length === 0
                      ? "tidak ada temuan"
                      : `${l.temuan.length} temuan`}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <Link
            href="/ops/agen"
            className="mt-4 block text-[11px] text-gold hover:underline"
          >
            Lihat detail tiap agen →
          </Link>
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Temuan */}
        <section className="rounded-2xl bg-white/6 p-5 ring-1 ring-white/10">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-white/70">
              Perlu perhatian
            </h2>
            <Link
              href="/ops/temuan"
              className="text-[11px] text-gold hover:underline"
            >
              semua temuan →
            </Link>
          </div>
          {temuan.length === 0 ? (
            <p className="text-xs text-white/45">
              Tidak ada temuan tersimpan. Temuan muncul setelah pemeriksaan
              disimpan — buka halaman Agen untuk memeriksa dan menyimpan.
            </p>
          ) : (
            <ul className="divide-y divide-white/8">
              {temuan.slice(0, 6).map((t) => (
                <li key={t.id} className="py-2.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase ${
                        t.severity === "kritis"
                          ? "bg-danger/20 text-red-300"
                          : t.severity === "peringatan"
                            ? "bg-warn/20 text-amber-300"
                            : "bg-info/20 text-blue-300"
                      }`}
                    >
                      {t.severity}
                    </span>
                    <span className="truncate text-xs">{t.title}</span>
                  </div>
                  <div className="mt-0.5 text-[10px] text-white/40">
                    {t.agent} · terlihat {t.seen_count}× · terakhir{" "}
                    {waktu(t.last_seen)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Peristiwa */}
        <section className="rounded-2xl bg-white/6 p-5 ring-1 ring-white/10">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-white/70">
              Peristiwa terakhir
            </h2>
            <Link
              href="/ops/peristiwa"
              className="text-[11px] text-gold hover:underline"
            >
              semua →
            </Link>
          </div>
          {peristiwa.length === 0 ? (
            <p className="text-xs text-white/45">
              Belum ada peristiwa tercatat.
            </p>
          ) : (
            <ul className="space-y-2">
              {peristiwa.map((e) => (
                <li key={e.id} className="text-[11px] leading-snug">
                  <span className="text-white/35">{waktu(e.at)}</span>{" "}
                  <span
                    className={
                      e.severity === "kritis"
                        ? "text-red-300"
                        : e.severity === "peringatan"
                          ? "text-amber-300"
                          : "text-white/80"
                    }
                  >
                    {e.message}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Kejujuran tentang apa yang tidak diperiksa */}
      <section className="mt-6 rounded-2xl border border-warn/25 bg-warn/5 p-4">
        <h2 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300/90">
          Yang tidak diperiksa
        </h2>
        <ul className="space-y-1 text-[11px] leading-relaxed text-white/55">
          {tidakDiperiksa.length === 0 ? (
            <li>
              Semua sumber yang dibutuhkan agen tersedia pada pemeriksaan ini.
            </li>
          ) : (
            tidakDiperiksa.map((t) => <li key={t}>· {t}</li>)
          )}
        </ul>
        <p className="mt-2 text-[11px] leading-relaxed text-white/40">
          Hal yang tidak dapat diperiksa disebut di sini alih-alih ditampilkan
          sebagai nol. Angka nol berarti &quot;tidak ada&quot;, dan itu berbeda
          dari &quot;tidak diketahui&quot;.
        </p>
      </section>
    </AdminShell>
  );
}
