import { redirect } from "next/navigation";
import { adminSekarang } from "@/lib/ops/sesi";
import { daftarPengelola } from "@/lib/ops/pengelola";
import { DaftarPengelola } from "./DaftarPengelola";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Pengelola",
  robots: { index: false, follow: false },
};

export default async function HalamanPengelola() {
  const sesi = await adminSekarang();
  if (!sesi) redirect("/ops/masuk");

  const items = await daftarPengelola();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          Pengelola
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-white/60">
          Siapa saja yang dapat masuk ke dashboard ini, sejak kapan, dan apakah
          akunnya masih dipakai.
        </p>
      </header>

      <DaftarPengelola
        items={items}
        peran={sesi.admin.role}
        diriku={sesi.admin.id}
      />

      <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-[11px] leading-relaxed text-white/45">
        <p>
          <strong className="text-white/70">
            Kata sandi tidak dapat diubah dari sini.
          </strong>{" "}
          Itu disengaja: pemulihan akun tidak boleh bergantung pada akun lain
          yang mungkin sudah diambil alih. Kata sandi dibuat ulang dari sisi
          server lewat{" "}
          <code className="rounded bg-white/10 px-1 py-0.5 text-white/70">
            scripts/ops-admin.mjs
          </code>
          .
        </p>
        <p className="mt-2">
          Akun pengelola terpisah sepenuhnya dari akun warga aplikasi: tabel,
          sesi, dan cookienya berbeda. Satu celah di salah satunya tidak membuka
          yang lain.
        </p>
      </div>
    </div>
  );
}
