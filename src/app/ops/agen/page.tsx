import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { adminSekarang } from "@/lib/ops/sesi";
import { susunPotret } from "@/lib/ops/potret";
import { jalankanSemuaAgen, ringkasLaporan } from "@/lib/ops/agents";
import { ringkasRiwayatAgen } from "@/lib/ops/riwayat-agen";
import { AdminShell } from "../AdminShell";
import { PanelAgen } from "./PanelAgen";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Agen pemantau",
  robots: { index: false, follow: false },
};

export default async function HalamanAgen() {
  const sesi = await adminSekarang();
  if (!sesi) redirect("/ops/masuk");

  const { potret, tidakDiperiksa } = await susunPotret();
  const laporan = jalankanSemuaAgen(potret);
  const ringkas = ringkasLaporan(laporan);
  const riwayat = await ringkasRiwayatAgen();
  const bolehTindakan =
    sesi.admin.role === "pemilik" || sesi.admin.role === "operator";

  return (
    <AdminShell
      admin={{ name: sesi.admin.name, role: sesi.admin.role }}
      angka={{ kritis: ringkas.kritis, peringatan: ringkas.peringatan }}
    >
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          Agen pemantau
        </h1>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-white/55">
          Tujuh pemeriksaan yang dapat diulang: aturannya tertulis di kode,
          hasilnya sama setiap kali dijalankan pada keadaan yang sama, dan
          masing-masing menyebut apa yang tidak dapat ia periksa. Tidak satu pun
          memakai model bahasa — temuan tentang keamanan dan kesehatan data
          harus dapat diaudit.
        </p>
      </div>

      <PanelAgen
        laporan={laporan.map((l) => ({
          id: l.id,
          nama: l.nama,
          pertanyaan: l.pertanyaan,
          cakupan: l.cakupan,
          temuan: l.temuan.map((t) => ({
            fingerprint: t.fingerprint,
            severity: t.severity,
            title: t.title,
            detail: t.detail,
            remedy: t.remedy,
            action: t.action,
          })),
        }))}
        tidakDiperiksa={[...tidakDiperiksa]}
        bolehTindakan={bolehTindakan}
        riwayat={riwayat}
      />
    </AdminShell>
  );
}
