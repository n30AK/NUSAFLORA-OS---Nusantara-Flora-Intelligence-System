"use client";

/**
 * Grafik deret pemakaian 30 hari.
 *
 * ── MENGAPA SVG TANGAN, BUKAN PUSTAKA GRAFIK ──────────────────────────────
 * Pustaka grafik menambahkan 40–90 KB ke bundel untuk menampilkan dua puluh
 * batang. Dashboard ini dibuka oleh satu orang, sering dari ponsel, kadang
 * saat ada masalah — saat kecepatan paling penting. Tiga puluh batang dapat
 * digambar dengan dua puluh baris SVG.
 *
 * ── MENGAPA BATANG, BUKAN GARIS ───────────────────────────────────────────
 * Nilai harian adalah hitungan diskret, bukan pengukuran kontinu. Garis
 * menyiratkan nilai di antara dua hari, dan nilai itu tidak ada: tidak ada
 * "setengah kunjungan" pada pukul 12 malam. Batang menyatakan hari sebagai
 * satuan, dan kekosongan terlihat sebagai kekosongan.
 */

export interface TitikDeret {
  readonly tanggal: string;
  readonly kunjungan: number;
  readonly pengunjung: number;
  readonly ai: number;
  readonly aiGagal: number;
}

export function DeretPemakaian({ deret }: { deret: readonly TitikDeret[] }) {
  if (deret.length === 0) {
    return (
      <p className="py-8 text-center text-xs text-white/40">
        Belum ada data pemakaian tersimpan. Angka muncul setelah aplikasi
        dipakai dengan telemetri aktif.
      </p>
    );
  }

  const maks = Math.max(1, ...deret.map((d) => d.kunjungan));
  const tinggi = 120;
  const lebar = 100;
  const jarak = lebar / deret.length;

  const totalAI = deret.reduce((n, d) => n + d.ai, 0);
  const totalGagal = deret.reduce((n, d) => n + d.aiGagal, 0);

  return (
    <div>
      <svg
        viewBox={`0 0 ${lebar} ${tinggi}`}
        preserveAspectRatio="none"
        className="h-32 w-full"
        role="img"
        aria-label={`Kunjungan harian selama ${deret.length} hari terakhir`}
      >
        {deret.map((d, i) => {
          const h = (d.kunjungan / maks) * (tinggi - 4);
          return (
            <rect
              key={d.tanggal}
              x={i * jarak + jarak * 0.18}
              y={tinggi - h}
              width={jarak * 0.64}
              height={Math.max(d.kunjungan > 0 ? 1.2 : 0, h)}
              rx={0.6}
              className="fill-gold/80"
            >
              <title>
                {d.tanggal}: {d.kunjungan} kunjungan, {d.pengunjung} pengunjung
              </title>
            </rect>
          );
        })}
      </svg>

      <div className="mt-2 flex justify-between text-[10px] text-white/35">
        <span>{deret[0]?.tanggal.slice(5)}</span>
        <span>puncak {maks}/hari</span>
        <span>{deret[deret.length - 1]?.tanggal.slice(5)}</span>
      </div>

      {totalAI > 0 ? (
        <p className="mt-3 border-t border-white/8 pt-2.5 text-[11px] text-white/50">
          Pindai AI: {totalAI} berhasil
          {totalGagal > 0 ? (
            <span className="text-amber-300/80"> · {totalGagal} gagal</span>
          ) : null}{" "}
          dalam 30 hari.
        </p>
      ) : (
        <p className="mt-3 border-t border-white/8 pt-2.5 text-[11px] text-white/35">
          Belum ada pindai AI tercatat dalam 30 hari.
        </p>
      )}
    </div>
  );
}
