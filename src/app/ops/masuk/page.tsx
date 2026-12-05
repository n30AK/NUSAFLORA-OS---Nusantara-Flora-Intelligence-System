import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { adminSekarang } from "@/lib/ops/sesi";
import { modeRepo, peringatanMode } from "@/lib/ops/repo";
import { FormMasuk } from "./FormMasuk";

export const metadata: Metadata = {
  title: "Masuk · Dashboard",
  robots: { index: false, follow: false },
};

/**
 * Halaman masuk dashboard admin.
 *
 * `robots: noindex` bukan formalitas: halaman ini tidak boleh muncul di
 * hasil pencarian, karena setiap pengunjung yang menemukannya akan mencoba
 * menebak kata sandi — dan percobaan itu nyata, bukan ancaman teoretis.
 */
export default async function HalamanMasuk({
  searchParams,
}: {
  searchParams: Promise<{ lanjut?: string }>;
}) {
  /*
   * `lanjut` dibaca DI SINI, di server, lalu diteruskan sebagai prop.
   * Hanya jalur di dalam `/ops` yang diterima: nilainya datang dari URL, dan
   * tanpa pemeriksaan ini ia menjadi tempat melempar orang ke situs lain
   * setelah masuk.
   */
  const { lanjut } = await searchParams;
  const tujuan =
    lanjut && lanjut.startsWith("/ops") && !lanjut.startsWith("//")
      ? lanjut
      : "/ops";

  const sesi = await adminSekarang();
  if (sesi) redirect(tujuan);

  const peringatan = peringatanMode(modeRepo());

  return (
    <div className="grid min-h-dvh place-items-center bg-deep px-4 py-10 text-white">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-gold text-xl font-bold text-deep">
            N
          </div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            NUSAFLORA OPS
          </h1>
          <p className="mt-1 text-sm text-white/60">
            Dashboard pemantauan sistem
          </p>
        </div>

        {/*
          Peringatan mode berkas DITARUH DI ATAS formulir, bukan di bawah.
          Keadaan yang dijelaskan di sini — server tidak menyentuh Supabase —
          membuat setiap percobaan masuk dengan akun produksi gagal tanpa sebab
          yang terlihat. Menjelaskannya setelah orang gagal berarti mereka
          sudah lebih dulu menyimpulkan sandinya salah.
        */}
        {peringatan ? (
          <p
            role="status"
            className="mb-4 rounded-xl border border-warn/40 bg-warn/10 px-3 py-2.5 text-[11px] leading-relaxed text-warn"
          >
            {peringatan}
          </p>
        ) : null}

        <FormMasuk tujuan={tujuan} />

        <p className="mt-6 text-center text-[11px] leading-relaxed text-white/45">
          Halaman ini khusus akun pengelola dashboard. Aplikasi ini tidak punya
          akun untuk pengunjung biasa.
        </p>

        <p className="mt-8 text-center text-[11px] leading-relaxed text-white/35">
          Akun dashboard tidak dapat dibuat sendiri. Akun dibuat dari sisi
          server oleh pemegang kunci, dan setiap percobaan masuk dicatat beserta
          hasilnya.
        </p>

        <p className="mt-4 text-center">
          <Link
            href="/"
            className="text-[11px] text-white/45 underline-offset-2 hover:underline"
          >
            Kembali ke aplikasi
          </Link>
        </p>
      </div>
    </div>
  );
}
