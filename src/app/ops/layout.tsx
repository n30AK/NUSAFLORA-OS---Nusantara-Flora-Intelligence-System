import type { Metadata } from "next";
import type { ReactNode } from "react";

/**
 * NUSAFLORA OS — layout induk pohon `/ops`.
 *
 * ── MENGAPA LAYOUT INI TIDAK MEMBACA APA PUN ──────────────────────────────
 * Berkas ini pernah memanggil `cookies()` untuk memeriksa sesi. Akibatnya,
 * SELURUH pohon di bawahnya berhenti dirender di server: HTML yang terkirim
 * hanya berisi kerangka `loading.tsx`, dan isi halaman baru muncul setelah
 * JavaScript selesai dimuat. Pada sambungan lambat itu berarti halaman admin
 * tampak kosong — dan halaman masuk tampak rusak total.
 *
 * Pemeriksaan sesi kini dilakukan di masing-masing halaman (`adminSekarang()`),
 * dan penjagaan permintaan ada di `src/proxy.ts` yang menjawab sebelum
 * routing. Layout ini tidak menyentuh cookie sama sekali.
 */
export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · NUSAFLORA OPS" },
  robots: { index: false, follow: false, nocache: true },
};

export default function LayoutOps({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
