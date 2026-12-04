import { redirect } from "next/navigation";
import { adminSekarang } from "@/lib/ops/sesi";
import { ringkasanDurasi } from "@/lib/ops/cms";
import { ringkasanPemakaian } from "@/lib/ops/telemetry";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Pemakaian",
  robots: { index: false, follow: false },
};

/** Detik menjadi kalimat yang dapat dibaca tanpa menghitung di kepala. */
function durasi(d: number): string {
  if (d < 60) return `${Math.round(d)} detik`;
  const m = Math.floor(d / 60);
  const s = Math.round(d % 60);
  if (m < 60) return s > 0 ? `${m} mnt ${s} dtk` : `${m} menit`;
  const j = Math.floor(m / 60);
  return `${j} jam ${m % 60} mnt`;
}

export default async function HalamanPemakaian() {
  const sesi = await adminSekarang();
  if (!sesi) redirect("/ops/masuk");

  const [pakai, durasi30] = await Promise.all([
    ringkasanPemakaian(30),
    ringkasanDurasi(30),
  ]);

  const maks = Math.max(1, ...durasi30.sebaran.map((s) => s.n));
  const totalSebaran = durasi30.sebaran.reduce((n, s) => n + s.n, 0);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          Pemakaian
        </h1>
        <p className="mt-1 text-sm text-white/60">
          Berapa orang memakai aplikasi, dan berapa lama mereka tinggal.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            label: "Pengunjung hari ini",
            nilai: pakai.hariIni.pengunjung.toLocaleString("id-ID"),
            ket: `${pakai.hariIni.kunjungan.toLocaleString("id-ID")} kunjungan`,
          },
          {
            label: "Sesi terukur (30 hari)",
            nilai: durasi30.sesi.toLocaleString("id-ID"),
            ket: "Satu sesi = satu kunjungan yang durasinya terkirim",
          },
          {
            label: "Rata-rata durasi",
            nilai: durasi30.sesi > 0 ? durasi(durasi30.rataDetik) : "—",
            ket: "Dihitung dari sesi yang terukur saja",
          },
        ].map((k) => (
          <div
            key={k.label}
            className="rounded-xl border border-white/10 bg-white/5 p-4"
          >
            <p className="text-[11px] font-semibold tracking-wide text-white/50 uppercase">
              {k.label}
            </p>
            <p className="mt-1 font-heading text-2xl font-bold text-gold">
              {k.nilai}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-white/45">
              {k.ket}
            </p>
          </div>
        ))}
      </div>

      <section className="rounded-xl border border-white/10 bg-white/5 p-5">
        <h2 className="font-heading text-sm font-semibold">Sebaran durasi</h2>
        <p className="mt-1 text-[11px] leading-relaxed text-white/45">
          Yang disimpan hanya keranjang durasi per hari. Tidak ada durasi yang
          terhubung ke orang tertentu, dan tidak ada halaman yang dicatat.
        </p>

        {totalSebaran === 0 ? (
          <p className="mt-4 rounded-lg bg-white/5 px-3 py-6 text-center text-xs text-white/40">
            Belum ada sesi terukur dalam 30 hari terakhir.
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {durasi30.sebaran.map((s) => (
              <li key={s.label} className="flex items-center gap-3 text-xs">
                <span className="w-24 shrink-0 text-white/60">{s.label}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gold"
                    style={{ width: `${Math.max(2, (s.n / maks) * 100)}%` }}
                  />
                </div>
                <span className="w-20 shrink-0 text-right tabular-nums text-white/70">
                  {s.n.toLocaleString("id-ID")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-white/10 bg-white/5 p-5">
        <h2 className="font-heading text-sm font-semibold">Harian</h2>
        {durasi30.deret.length === 0 ? (
          <p className="mt-3 text-xs text-white/40">Belum ada data harian.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-white/45">
                <tr>
                  <th className="pb-2 font-medium">Tanggal</th>
                  <th className="pb-2 text-right font-medium">Sesi</th>
                  <th className="pb-2 text-right font-medium">Rata-rata</th>
                </tr>
              </thead>
              <tbody className="tabular-nums text-white/75">
                {[...durasi30.deret].reverse().map((d) => (
                  <tr key={d.tanggal} className="border-t border-white/5">
                    <td className="py-1.5">{d.tanggal}</td>
                    <td className="py-1.5 text-right">{d.sesi}</td>
                    <td className="py-1.5 text-right">{durasi(d.rataDetik)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-[11px] leading-relaxed text-white/45">
        <strong className="text-white/70">Batas yang disengaja.</strong>{" "}
        Dashboard tidak menyimpan alamat IP, tidak mencatat halaman yang dibuka,
        dan tidak dapat menyusun lintasan seseorang. Karena itu pertanyaan
        &ldquo;berapa lama orang memakai&rdquo; dijawab sebagai sebaran, bukan
        sebagai profil. Sumber angka:{" "}
        <span className="text-white/70">{durasi30.sumber}</span>.
      </p>
    </div>
  );
}
