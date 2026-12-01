"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { PustakaTaru } from "@/components/companion/PustakaTaru";

const PRIMARY_NAV = [
  { href: "/", label: "Beranda", icon: "🏠", exact: true },
  { href: "/kitab", label: "Kitab", icon: "📖", exact: false },
  { href: "/scan", label: "Scan", icon: "◎", exact: false, center: true },
  { href: "/naskah", label: "Naskah", icon: "✒️", exact: false },
  { href: "/saya", label: "Saya", icon: "◍", exact: false },
] as const;

const DESKTOP_NAV = [
  { href: "/kitab", label: "Kitab Obat" },
  { href: "/triage", label: "Triage" },
  { href: "/naskah", label: "Naskah" },
  { href: "/lahan", label: "Lahan" },
  { href: "/budidaya", label: "Budidaya" },
  { href: "/sebaran", label: "Sebaran" },
  { href: "/sertifikasi", label: "Sertifikasi" },
  { href: "/mitra", label: "Pendanaan" },
  { href: "/riset", label: "Riset" },
  { href: "/interaksi", label: "Interaksi" },
] as const;

const DRAWER_SECTIONS = [
  {
    title: "Kitab & Ilmu",
    items: [
      { href: "/kitab", label: "Kitab Obat — farmakope hidup", desc: "19 spesies · 101 resep · 46 sitasi" },
      { href: "/naskah", label: "Naskah Nusantara", desc: "10 manuskrip, 26 sitasi" },
      { href: "/resep", label: "Resep & Ramuan", desc: "101 resep, dalam & luar" },
      { href: "/budidaya", label: "Cara Budidaya", desc: "19 panduan agronomi bersitasi" },
      { href: "/jelajah", label: "Jelajah Korpus", desc: "Peta graf naskah–resep–flora" },
      { href: "/riset", label: "Penelusuran Sumber", desc: "Antrean usulan sumber" },
      { href: "/interaksi", label: "Cek Interaksi Jamu–Obat", desc: "Warfarin, antihipertensi, dll." },
    ],
  },
  {
    title: "Petani & Lahan",
    items: [
      { href: "/lahan", label: "Pengetahuan Lahan", desc: "Subak, tumpang sari, sasi" },
      { href: "/sebaran", label: "Sebaran & Produksi", desc: "BPS 2022, per provinsi" },
      { href: "/tania", label: "NUSA-TANIA", desc: "Harga & budidaya" },
      { href: "/kingdom", label: "Tujuh Kingdom", desc: "Medika hingga Gulma" },
      { href: "/kontribusi", label: "Kontribusi Pengetahuan", desc: "Kirim lewat tiga gerbang" },
      { href: "/media", label: "Media Komunitas", desc: "Foto, video, ilustrasi AI" },
      { href: "/arsip", label: "Arsip Rujukan", desc: "Sumber luar, terkurasi" },
      { href: "/telusur", label: "Penelusuran Hari Ini", desc: "Satu resep, satu tumbuhan" },
      { href: "/cari", label: "Cari Korpus", desc: "Spesies, resep, naskah" },
      { href: "/batas", label: "Batas Penyimpanan", desc: "Apa yang boleh masuk" },
      { href: "/spesies", label: "Profil Spesies", desc: "Indeks 19 spesies" },
      { href: "/sertifikat", label: "Sertifikat", desc: "Provenans yang bisa dihitung" },
    ],
  },
  {
    title: "Bukti & Kemitraan",
    items: [
      { href: "/pustaka-taru", label: "Pustaka Taru", desc: "Pendamping teks & suara" },
      { href: "/triage", label: "Triage Gejala", desc: "Tanda bahaya sebelum resep" },
      { href: "/konservasi", label: "Indeks Risiko Konservasi", desc: "Spesies yang bisa hilang" },
      { href: "/toko", label: "Farm-to-Bottle", desc: "Rantai bets & QR kemasan" },
      { href: "/lacak", label: "Lacak Asal — 7 Tahap", desc: "Rantai bukti CPOTB ke rak" },
      { href: "/sertifikasi", label: "Sertifikasi Digital", desc: "IRCC-aligned + GRATK" },
      { href: "/mitra", label: "Direktori Pendanaan", desc: "17 program nyata" },
      { href: "/pusaka", label: "NUSA-PUSAKA", desc: "Perlindungan pengetahuan adat" },
      { href: "/pemerintah", label: "Dashboard Pemerintah", desc: "Data agregat kawasan" },
      { href: "/data", label: "Data Terbuka", desc: "7 dataset JSON berskema" },
    ],
  },
] as const;

function isActive(pathname: string, href: string, exact = false): boolean {
  return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-cream">
      <header className="no-print sticky top-0 z-40 border-b border-white/10 bg-deep text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="menu-utama"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/20 transition hover:bg-white/10 lg:hidden"
          >
            <span aria-hidden="true" className="text-base">
              {open ? "✕" : "☰"}
            </span>
          </button>

          <Link href="/" className="flex items-center gap-2.5" aria-label="NUSAFLORA OS — Beranda">
            <span
              aria-hidden="true"
              className="grid h-9 w-9 place-items-center rounded-xl bg-leaf text-lg shadow-card"
            >
              ❧
            </span>
            <span className="leading-none">
              <span className="block text-[13px] font-extrabold tracking-[0.14em]">
                NUSAFLORA
              </span>
              <span className="mt-1 block text-[9px] font-semibold tracking-[0.28em] text-gold uppercase">
                Kitab Obat Nusantara
              </span>
            </span>
          </Link>

          <nav aria-label="Navigasi utama" className="ml-auto hidden items-center gap-0.5 lg:flex">
            {DESKTOP_NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-pill px-3 py-1.5 text-[13px] font-semibold transition hover:bg-white/10 ${
                    active ? "bg-white/15 text-gold" : "text-white/75"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <Link
            href="/profil#aksesibilitas"
            className="ml-auto shrink-0 rounded-pill border border-white/25 px-3 py-1.5 text-[11px] font-bold text-white/90 transition hover:bg-white/10 lg:ml-3"
          >
            A‑
          </Link>
        </div>

        {open ? (
          <div
            id="menu-utama"
            className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-white/10 bg-deep lg:hidden"
          >
            <div className="mx-auto max-w-6xl px-4 py-4">
              {DRAWER_SECTIONS.map((section) => (
                <div key={section.title} className="mb-5 last:mb-0">
                  <p className="mb-2 text-[10px] font-extrabold tracking-[0.2em] text-gold uppercase">
                    {section.title}
                  </p>
                  <ul className="space-y-0.5">
                    {section.items.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setOpen(false)}
                          className="block rounded-xl px-3 py-2.5 transition hover:bg-white/10"
                        >
                          <span className="block text-sm font-bold text-white">{item.label}</span>
                          <span className="block text-[11px] text-white/55">{item.desc}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <Link
                href="/profil"
                onClick={() => setOpen(false)}
                className="block rounded-xl border border-white/20 px-3 py-2.5 text-sm font-bold text-white"
              >
                Profil & Aksesibilitas
              </Link>
            </div>
          </div>
        ) : null}
      </header>

      <main id="konten-utama" className="mx-auto w-full max-w-6xl pb-nav px-4 pt-5 md:pb-24">
        {children}
      </main>

      <PustakaTaru />

      <nav
        aria-label="Navigasi bawah"
        className="no-print safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur lg:hidden"
      >
        <ul className="mx-auto flex max-w-md items-stretch justify-around px-1 pt-1.5">
          {PRIMARY_NAV.map((item) => {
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
                    aria-hidden="true"
                    className={
                      "center" in item && item.center
                        ? "-mt-6 grid h-14 w-14 place-items-center rounded-full border-4 border-cream bg-leaf text-2xl text-white shadow-float"
                        : "grid h-8 w-8 place-items-center rounded-full text-base"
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
