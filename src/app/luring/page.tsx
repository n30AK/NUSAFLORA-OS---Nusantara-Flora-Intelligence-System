import type { Metadata } from "next";
import Link from "next/link";
import { Coba } from "./Coba";

export const metadata: Metadata = {
  title: "Tidak ada koneksi",
  description: "Halaman ini belum tersimpan untuk dibaca luring.",
  robots: { index: false, follow: false },
};

/**
 * Halaman cadangan saat luring.
 *
 * Service worker menyajikannya ketika tidak ada jaringan DAN halaman yang
 * diminta belum pernah dibuka. Ia sengaja jujur: menyebut apa yang tersedia
 * luring, bukan berpura-pura semua halaman bisa dibuka.
 */
export default function LuringPage() {
  return (
    <div className="mx-auto max-w-lg space-y-4 py-6">
      <p className="mb-1.5 text-[10px] font-extrabold tracking-[0.28em] text-leaf uppercase">
        Luring
      </p>
      <h1 className="font-heading text-2xl font-extrabold text-deep">
        Halaman ini belum tersimpan
      </h1>
      <p className="text-[13px] leading-relaxed text-muted">
        Koneksi sedang tidak tersedia, dan halaman yang Anda minta belum pernah
        dibuka sebelumnya — jadi belum ada salinannya di perangkat ini.
      </p>

      <div className="rounded-card border border-line/80 bg-white p-4 shadow-card">
        <p className="text-[12px] font-bold text-deep">
          Yang tetap bisa dibuka luring
        </p>
        <ul className="mt-2 space-y-1.5 text-[12px]">
          {[
            { href: "/", label: "Beranda" },
            { href: "/kitab", label: "Kitab — daftar spesies" },
            { href: "/naskah", label: "Naskah Nusantara" },
            { href: "/resep", label: "Resep & ramuan" },
          ].map((t) => (
            <li key={t.href}>
              <Link
                href={t.href}
                className="font-bold text-teal-deep underline"
              >
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[11px] leading-relaxed text-muted">
          Halaman yang sudah pernah Anda buka saat daring juga tersimpan, dan
          akan terbuka sendiri meski tanpa koneksi.
        </p>
      </div>

      <Coba />
      <p className="text-center text-[11px] text-muted">
        Butuh halaman yang belum tersimpan? Sambungkan internet sekali, buka
        halamannya, lalu halaman itu ikut tersimpan.
      </p>
    </div>
  );
}
