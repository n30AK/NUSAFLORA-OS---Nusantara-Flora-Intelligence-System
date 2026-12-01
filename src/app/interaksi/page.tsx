import type { Metadata } from "next";
import { Suspense } from "react";
import { listPublished } from "@/lib/services/species-service";
import { InteraksiClient } from "./InteraksiClient";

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
  );
}
