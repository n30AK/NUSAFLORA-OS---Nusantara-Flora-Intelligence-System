import type { Metadata } from "next";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { COOKIE_ADMIN } from "@/lib/ops/auth";

/**
 * ── PINTU DASHBOARD: DIPERIKSA SEBELUM HALAMAN DIBENTUK ───────────────────
 * Setiap halaman sudah memeriksa sesinya sendiri lewat `adminSekarang()`,
 * tetapi pemeriksaan itu berjalan setelah Next mulai merakit halaman. Saat
 * dashboard ini pertama diuji, `curl` atas `/ops` tanpa sesi menjawab **200
 * beserta markup dashboard** — peramban baru berpindah sesudah JavaScript
 * berjalan. Bagi peramban itu tidak berbahaya, tetapi bagi siapa pun yang
 * memeriksa keamanan, "200 berisi dashboard" adalah jawaban yang salah.
 *
 * Penjagaan di layout ini berjalan SEBELUM satu pun anak dirender. Tanpa
 * cookie sesi, jawabannya redirect sungguhan dan tidak satu bita markup
 * dashboard pun dibentuk.
 *
 * Halaman masuk diletakkan di grup `(publik)` dan punya layout sendiri,
 * sehingga ia tidak terjebak di gerbang ini — tanpa pemisahan itu, halaman
 * masuk akan me-redirect ke dirinya sendiri selamanya.
 */
export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · NUSAFLORA OPS" },
  robots: { index: false, follow: false, nocache: true },
};

export const dynamic = "force-dynamic";

export default async function LayoutOps({ children }: { children: ReactNode }) {
  const jar = await cookies();
  if (!jar.get(COOKIE_ADMIN)?.value) redirect("/ops/masuk");
  return <>{children}</>;
}
