/**
 * NUSAFLORA OS — kerangka halaman.
 *
 * ── BENTUK BARU ───────────────────────────────────────────────────────────
 * Sebelumnya navigasi desktop adalah sepuluh tautan teks di header. Sepuluh
 * tautan tidak muat untuk tiga puluh dua tujuan, sehingga dua puluh dua
 * halaman hanya dapat dicapai lewat laci ponsel — di layar lebar, laci itu
 * bahkan disembunyikan (`lg:hidden`). Artinya: aplikasi ini punya halaman yang
 * tidak dapat dituju dari desktop sama sekali.
 *
 * Sekarang:
 *
 *   layar ≥ 1024 px   header tipis  +  sidebar kiri  +  konten
 *   layar < 1024 px   header tipis  +  laci kelompok +  konten  +  bilah bawah
 *
 * Sidebar itu `sticky` dan mengisi tinggi layar; ia tidak menggulir bersama
 * halaman. Di ponsel, laci dibuka dari tombol menu dan terbagi per kelompok —
 * bukan satu gulungan berisi tiga puluh tautan.
 *
 * ── SATU NAMA, SATU TEMPAT ────────────────────────────────────────────────
 * Semua rute, label, ikon, dan urutan kelompok berasal dari `@/lib/nav`.
 * Tidak ada tautan yang ditulis ulang di berkas ini, jadi menu tidak dapat
 * lagi memuat halaman yang tidak ada atau melewatkan halaman yang ada.
 */

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { PustakaTaru } from "@/components/companion/PustakaTaru";
import { Icon } from "@/components/brand/Icon";
import { LogoMark } from "@/components/brand/Logo";
import { PRIMARY_NAV, type NavCounts, type NavGroup } from "@/lib/nav";
import type { IconName } from "@/components/brand/Icon";
import { SidebarMenu } from "./SidebarMenu";
import { AccountBadge } from "./AccountBadge";

function isActive(pathname: string, href: string, exact = false): boolean {
  return exact
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({
  children,
  counts,
  groups,
  primary,
}: {
  children: ReactNode;
  /** Angka korpus untuk lencana sidebar. Diisi `layout.tsx` dari `getCodexSummary`. */
  counts?: NavCounts;
  /** Menu yang sudah menerapkan ubahan dari dashboard (CMS). */
  groups?: readonly NavGroup[];
  /** Bilah bawah ponsel, juga sudah menerapkan ubahan. */
  primary?: readonly {
    href: string;
    label: string;
    icon: IconName;
    exact: boolean;
    center?: boolean;
  }[];
}) {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);

  /*
   * Rute berubah berarti laci sudah tidak diperlukan — termasuk saat tombol
   * "kembali" peramban ditekan, yang tidak melewati `onClick` tautan.
   *
   * Ditutup saat render, bukan lewat efek: `setState` di dalam efek memicu
   * render kedua hanya untuk menutup panel yang sudah tidak terlihat. Pola
   * "sesuaikan state saat prop berubah" ini yang dianjurkan React.
   */
  const [openedAt, setOpenedAt] = useState(pathname);
  if (pathname !== openedAt) {
    setOpenedAt(pathname);
    setOpen(false);
  }

  /* Kunci gulir latar selama laci terbuka, dan kembalikan saat ditutup. */
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  /* Escape menutup laci — kebiasaan yang diharapkan dari panel apa pun. */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="min-h-dvh bg-cream">
      {/*
        Topbar MediCio: pita tosca tipis berisi status korpus dan nomor darurat.
        Isinya bukan hiasan — MediCio memakai topbar untuk kontak, dan di sini
        isinya dua hal yang memang perlu terlihat sebelum apa pun: korpus dapat
        dibaca luring, dan 119 disebut lebih dulu daripada resep apa pun.

        Disembunyikan di bawah `sm` supaya tidak memakan 32px layar ponsel,
        dan `no-print` supaya tidak muncul di halaman cetak.
      */}
      {/*
        Topbar dan header dibungkus SATU blok lengket.

        Kalau keduanya lengket sendiri-sendiri, jarak dari atas layar ke bawah
        header berubah 32px tergantung posisi gulir — sementara laci (`top-14`)
        dan sidebar (`sticky top-14`) menganggap jarak itu tetap. Di halaman
        paling atas laci lalu menimpa bagian bawah header. Satu pembungkus
        membuatnya konstan, jadi 3.5rem di bawah ini selalu tepat.
      */}
      {/*
        `safe-top` WAJIB di sini. Dengan viewportFit "cover", koordinat (0,0)
        berada di bawah status bar Android — jadi tanpa padding ini judul
        halaman tertutup jam, baterai, dan lubang kamera. Kelasnya bernilai 0
        di desktop, jadi tidak mengubah apa pun selain ponsel.
      */}
      <div className="no-print safe-top sticky top-0 z-40 [--nf-header:calc(3.5rem+env(safe-area-inset-top))] sm:[--nf-header:calc(5.5rem+env(safe-area-inset-top))]">
        <div className="hidden bg-gold text-deep sm:block">
          <div className="mx-auto flex h-8 max-w-[100rem] items-center justify-between gap-4 px-4 text-[11px] font-semibold">
            <p className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-1.5 w-1.5 rounded-full bg-deep"
              />
              Korpus lengkap — dapat dibaca luring, tanpa akun
            </p>
            <p className="flex items-center gap-3">
              <span className="hidden md:inline text-deep/75">
                Darurat: hubungi 119
              </span>
              <Link
                href="/kebijakan"
                className="underline underline-offset-2 hover:no-underline"
              >
                Batas &amp; kebijakan
              </Link>
            </p>
          </div>
        </div>

        <header className="border-b border-white/10 bg-deep text-white">
          <div className="flex h-14 items-center gap-2 px-3 sm:px-4">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="menu-laci"
              aria-label={open ? "Tutup menu" : "Buka menu"}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/20 text-white/90 transition hover:bg-white/10 lg:hidden"
            >
              <svg
                viewBox="0 0 24 24"
                width={18}
                height={18}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.9}
                strokeLinecap="round"
                aria-hidden="true"
              >
                {open ? (
                  <>
                    <path d="M6 6l12 12M18 6 6 18" />
                  </>
                ) : (
                  <>
                    <path d="M4 7h16M4 12h16M4 17h11" />
                  </>
                )}
              </svg>
            </button>

            <Link
              href="/"
              className="flex min-w-0 items-center gap-2.5"
              aria-label="NUSAFLORA OS — Beranda"
            >
              <LogoMark size={32} variant="terang" title="" />
              <span className="min-w-0 leading-none">
                <span className="block truncate font-heading text-[14px] font-extrabold tracking-[0.1em]">
                  NUSAFLORA
                </span>
                <span className="mt-1 block truncate font-nav text-[9px] font-medium tracking-[0.22em] text-gold uppercase">
                  Kitab Obat Nusantara
                </span>
              </span>
            </Link>

            <div className="ml-auto flex shrink-0 items-center gap-1.5">
              <Link
                href="/cari"
                aria-label="Cari korpus"
                className="grid h-9 w-9 place-items-center rounded-xl text-white/70 transition hover:bg-white/10 hover:text-white"
              >
                <Icon name="cari" size={18} />
              </Link>
              <AccountBadge tone="terang" />
              <Link
                href="/profil#aksesibilitas"
                className="hidden rounded-pill border border-white/25 px-2.5 py-1.5 text-[11px] font-bold text-white/90 transition hover:bg-white/10 sm:block"
              >
                A−
              </Link>
            </div>
          </div>

          {/*
          Laci ponsel: panel gelap yang mengisi tinggi layar di bawah header.
          Kelompok dilipat satu per satu, jadi yang tampak pertama hanya lima
          judul — bukan tiga puluh tautan.
        */}
          {open ? (
            <div
              id="menu-laci"
              className="fixed inset-x-0 top-(--nf-header) bottom-0 z-40 border-t border-white/10 bg-deep lg:hidden"
            >
              <SidebarMenu
                counts={counts}
                groups={groups}
                withLogo={false}
                onNavigate={() => setOpen(false)}
                className="h-full"
              />
            </div>
          ) : null}
        </header>
      </div>

      <div className="lg:flex lg:items-start">
        {/* Sidebar tetap: hanya di layar lebar. */}
        <aside
          aria-label="Menu samping"
          className="no-print sticky top-(--nf-header) hidden h-[calc(100dvh-var(--nf-header))] w-72 shrink-0 border-r border-white/10 bg-deep lg:block xl:w-80"
        >
          <SidebarMenu counts={counts} groups={groups} />
        </aside>

        <main
          id="konten-utama"
          className="mx-auto w-full min-w-0 max-w-6xl px-4 pt-5 pb-nav md:pb-24 lg:px-8 lg:pb-12"
        >
          {children}
        </main>
      </div>

      <PustakaTaru />

      <nav
        aria-label="Navigasi bawah"
        className="no-print safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur lg:hidden"
      >
        <ul className="mx-auto flex max-w-md items-stretch justify-around px-1 pt-1.5">
          {(primary && primary.length > 0 ? primary : PRIMARY_NAV).map(
            (item) => {
              const active = isActive(pathname, item.href, item.exact);
              return (
                <li key={item.href} className="flex-1">
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-bold tracking-wide transition ${
                      active ? "text-leaf" : "text-muted"
                    }`}
                  >
                    <span
                      className={
                        "center" in item && item.center
                          ? "-mt-6 grid h-14 w-14 place-items-center rounded-full border-4 border-cream bg-leaf text-white shadow-float"
                          : "grid h-8 w-8 place-items-center rounded-full"
                      }
                    >
                      <Icon
                        name={item.icon}
                        size={"center" in item && item.center ? 24 : 20}
                      />
                    </span>
                    {item.label}
                  </Link>
                </li>
              );
            },
          )}
        </ul>
      </nav>
    </div>
  );
}
