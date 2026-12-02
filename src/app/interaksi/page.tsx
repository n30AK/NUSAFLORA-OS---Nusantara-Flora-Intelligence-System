import type { Metadata } from "next";
import { Suspense } from "react";
import { listPublished } from "@/lib/services/species-service";
import { InteraksiClient } from "./InteraksiClient";
import { DRUG_PRESETS } from "@/lib/domain/drug-groups";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { Breadcrumb } from "@/components/codex/Breadcrumb";

export const metadata: Metadata = {
  title: "Cek Interaksi Jamu & Obat",
  description:
    "Periksa potensi interaksi tanaman herbal dengan obat dokter. Peringatan MERAH/KUNING/HIJAU berbasis FHI dan bukti klinis.",
};

export default function InteraksiPage() {
  const species = listPublished().map((s) => ({
    id: s.id,
    commonName: s.commonName,
    scientificName: s.scientificName,
    toxic: s.toxicity.isToxic,
  }));

  return (
    <div className="space-y-4">
      {/* Kepala halaman dirender di server, di luar `Suspense`. Sebelumnya ia
          berada di dalam komponen klien sehingga pembaca melihat kerangka
          kosong lebih dulu — kepala halaman tidak boleh bergantung pada JS. */}
      <Breadcrumb
        items={[{ href: "/", label: "Beranda" }, { label: "Interaksi" }]}
      />
      <ModuleHeader
        hero="interaksi"
        eyebrow="Keselamatan obat"
        title="Cek Interaksi Jamu & Obat"
        tone="danger"
        stats={[
          {
            value: species.length,
            label: "Spesies",
            hint: "yang bisa diperiksa",
          },
          {
            value: DRUG_PRESETS.length,
            label: "Obat lazim",
            hint: "atau tulis sendiri",
          },
          { value: 3, label: "Tingkat", hint: "merah · kuning · hijau" },
          { value: "0", label: "Akun", hint: "tanpa daftar, tanpa simpan" },
        ]}
      >
        Banyak orang mencampur herbal dan obat dokter tanpa tahu risikonya.
        Periksa dulu — gratis, dapat dipakai luring, tanpa akun. Hasilnya
        peringatan, bukan izin minum.
      </ModuleHeader>
      <Suspense
        fallback={
          <div className="space-y-3" aria-busy="true">
            <div className="nf-skeleton h-24 w-full" />
            <div className="nf-skeleton h-48 w-full" />
          </div>
        }
      >
        <InteraksiClient species={species} />
      </Suspense>
    </div>
  );
}
