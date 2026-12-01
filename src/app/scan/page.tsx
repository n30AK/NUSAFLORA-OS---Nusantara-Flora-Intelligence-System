import type { Metadata } from "next";
import { Suspense } from "react";
import { ScanClient } from "./ScanClient";

export const metadata: Metadata = {
  title: "Herba-Scan — kenali golongan tanaman Anda",
  description:
    "Foto daun, bunga, buah, atau rimpang. Bentuk, tepi, dan pertulangan diukur di perangkat Anda tanpa internet, golongan tumbuhannya ditentukan di sana juga, lalu sepuluh pemeriksa menimbang keamanannya.",
};

export default function ScanPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-3" aria-busy="true">
          <div className="nf-skeleton h-24 w-full" />
          <div className="nf-skeleton h-64 w-full" />
        </div>
      }
    >
      <ScanClient />
    </Suspense>
  );
}
