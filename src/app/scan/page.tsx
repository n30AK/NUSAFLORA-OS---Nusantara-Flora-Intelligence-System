import type { Metadata } from "next";
import { Suspense } from "react";
import { ScanClient } from "./ScanClient";

export const metadata: Metadata = {
  title: "Herba-Scan AI",
  description:
    "Pindai daun, bunga, buah, atau rimpang. Tujuh agen AI memeriksa identifikasi, farmakologi, toksikologi, regulasi, formulasi, bahasa, dan anti-hoax.",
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
