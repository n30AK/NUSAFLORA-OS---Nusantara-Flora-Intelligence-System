import type { ReactNode } from "react";

/**
 * Pintu masuk dashboard: satu-satunya bagian pohon `/ops` yang boleh dibuka
 * tanpa sesi. Tidak ada data di sini — hanya formulir dan penjelasan.
 */
export const dynamic = "force-dynamic";

export default function LayoutPublik({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
