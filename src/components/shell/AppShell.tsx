"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode } from "react";

const PRIMARY_NAV = [
  { href: "/", label: "Beranda", icon: "🏠", exact: true },
  { href: "/kingdom", label: "Kingdom", icon: "🌿", exact: false },
  { href: "/scan", label: "Scan", icon: "📷", exact: false, center: true },
  { href: "/toko", label: "Toko", icon: "🛒", exact: false },
  { href: "/profil", label: "Profil", icon: "👤", exact: false },
] as const;

const SECONDARY_NAV = [
  { href: "/pusaka", label: "NUSA-PUSAKA" },
  { href: "/tania", label: "NUSA-TANIA" },
  { href: "/pemerintah", label: "Dashboard Pemerintah" },
  { href: "/interaksi", label: "Cek Interaksi" },
] as const;

function isActive(pathname: string, href: string, exact: boolean): boolean {
  return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";

  return (
    <div className="min-h-dvh bg-cream">
      <header className="no-print sticky top-0 z-40 border-b border-white/10 bg-deep text-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
          <Link href="/" className="flex items-center gap-2.5" aria-label="NUSAFLORA OS — Beranda">
            <span
              aria-hidden="true"
              className="grid h-9 w-9 place-items-center rounded-xl bg-leaf text-lg shadow-card"
            >
              🌱
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-extrabold tracking-wide">NUSAFLORA OS</span>
              <span className="block text-[10px] tracking-wider text-gold uppercase">
                Nusantara Flora Intelligence
              </span>
            </span>
          </Link>

          <nav aria-label="Navigasi sekunder" className="hidden items-center gap-1 md:flex">
            {SECONDARY_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(pathname, item.href, false) ? "page" : undefined}
                className={`rounded-pill px-3 py-1.5 text-[13px] font-semibold transition hover:bg-white/10 ${
                  isActive(pathname, item.href, false) ? "bg-white/15 text-gold" : "text-white/80"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <Link
            href="/profil#aksesibilitas"
            className="rounded-pill border border-white/25 px-3 py-1.5 text-xs font-bold text-white/90 transition hover:bg-white/10"
          >
            A- Aksesibilitas
          </Link>
        </div>
      </header>

      <main id="konten-utama" className="mx-auto w-full max-w-5xl pb-nav px-4 pt-4 md:pb-10">
        {children}
      </main>

      <nav
        aria-label="Navigasi utama"
        className="no-print safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur"
      >
        <ul className="mx-auto flex max-w-5xl items-stretch justify-around px-1 pt-1.5">
          {PRIMARY_NAV.map((item) => {
            const active = isActive(pathname, item.href, item.exact);
            return (
              <li key={item.href} className="flex-1">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-bold tracking-wide transition ${
                    active ? "text-leaf" : "text-muted hover:text-deep"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={
                      "center" in item && item.center
                        ? "-mt-6 grid h-14 w-14 place-items-center rounded-full border-4 border-cream bg-leaf text-2xl text-white shadow-float"
                        : "grid h-9 w-9 place-items-center rounded-full text-lg"
                    }
                  >
                    {item.icon}
                  </span>
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
