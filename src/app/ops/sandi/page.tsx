import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { adminSekarang } from "@/lib/ops/sesi";
import { sandiSementara } from "@/lib/ops/ganti-sandi";
import { FormSandi } from "./FormSandi";

export const metadata: Metadata = {
  title: "Kata sandi · Dashboard",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/**
 * Halaman ganti kata sandi sendiri.
 *
 * `paksa` bukan sekadar hiasan: bila sandi akun masih bertanda sementara,
 * dashboard tidak boleh dipakai sebelum diganti. Akun yang sandinya dibuat
 * orang lain — lewat SQL, atau oleh rekan kerja — bukan benar-benar milik
 * pemakainya sampai ia memilih sandinya sendiri.
 */
export default async function HalamanSandi() {
  const sesi = await adminSekarang();
  if (!sesi) redirect("/ops/masuk?lanjut=/ops/sandi");

  const paksa = await sandiSementara(sesi.admin.email);

  return (
    <div className="mx-auto max-w-md">
      <h1 className="font-heading text-2xl font-bold text-white">
        Ganti kata sandi
      </h1>
      <p className="mt-1 text-sm text-white/60">
        {sesi.admin.email} · {sesi.admin.role}
      </p>

      {paksa ? (
        <p
          role="alert"
          className="mt-5 rounded-xl border border-warn/40 bg-warn/10 px-3 py-2.5 text-[12px] leading-relaxed text-warn"
        >
          Kata sandi akun ini <strong>masih sementara</strong> — dibuat di luar
          halaman ini, jadi orang yang membuatnya tahu sandinya. Pilih kata
          sandi Anda sendiri sekarang. Sampai itu dilakukan, dashboard ini belum
          bisa dipakai sepenuhnya.
        </p>
      ) : null}

      <FormSandi paksa={paksa} />

      <p className="mt-6 text-[11px] leading-relaxed text-white/45">
        Mengganti kata sandi akan mengakhiri sesi Anda di perangkat lain. Sesi
        di peramban ini tetap berjalan, supaya Anda tidak terlempar keluar tepat
        setelah berhasil.
      </p>
    </div>
  );
}
