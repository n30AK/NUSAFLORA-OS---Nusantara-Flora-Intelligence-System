import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { adminSekarang } from "@/lib/ops/sesi";
import { TINDAKAN_AMAN } from "@/lib/ops/agents";
import { daftarPeristiwa } from "@/lib/ops/repo";
import { AdminShell } from "../AdminShell";
import { PanelTindakan } from "./PanelTindakan";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tindakan",
  robots: { index: false, follow: false },
};

/**
 * Halaman tindakan.
 *
 * Daftar tindakan yang dikirim ke klien berasal dari `TINDAKAN_AMAN` di
 * server, bukan dari salinan di berkas ini. Salinan di klien akan menampilkan
 * tombol untuk tindakan yang sudah dihapus, atau menyembunyikan yang baru.
 */
export default async function HalamanTindakan() {
  const sesi = await adminSekarang();
  if (!sesi) redirect("/ops/masuk");

  const riwayat = await daftarPeristiwa(60).catch(() => []);
  const tindakan = riwayat.filter(
    (e) => e.kind === "tindakan" || e.kind === "insiden",
  );
  const boleh = sesi.admin.role === "pemilik" || sesi.admin.role === "operator";

  return (
    <AdminShell admin={{ name: sesi.admin.name, role: sesi.admin.role }}>
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          Tindakan
        </h1>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-white/55">
          Tiga tindakan yang boleh dijalankan mesin tanpa persetujuan, dan
          alasannya. Apa pun yang menyentuh kode, konfigurasi, kredensial, atau
          data pengguna tidak ada di daftar ini — hal seperti itu tetap
          diusulkan sebagai temuan dengan langkah perbaikan, dan manusia yang
          menjalankannya.
        </p>
      </div>

      <PanelTindakan
        tersedia={[...TINDAKAN_AMAN]}
        boleh={boleh}
        riwayat={tindakan.map((e) => ({
          id: e.id,
          at: e.at,
          message: e.message,
          actor: e.actor,
          severity: e.severity,
        }))}
      />
    </AdminShell>
  );
}
