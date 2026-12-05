"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

/**
 * NUSAFLORA OS — kerangka dashboard admin.
 *
 * ── MENGAPA TAMPILANNYA BERBEDA DARI APLIKASI PUBLIK ──────────────────────
 * Aplikasi publik dirancang untuk pembaca yang ingin tahu tentang tumbuhan.
 * Dashboard ini dirancang untuk satu orang yang sedang memeriksa kesehatan
 * sistem: kepadatan informasi lebih penting daripada kelembutan, dan setiap
 * pixel harus menjawab "ada yang perlu saya lakukan?".
 *
 * ── MENGAPA TIDAK MEMAKAI AppShell ────────────────────────────────────────
 * `AppShell` memuat 32 tujuan untuk pembaca, lencana korpus, dan bilah bawah
 * ponsel. Di dashboard, semua itu adalah derau: operator tidak mencari
 * monograf, ia mencari masalah. Dashboard memakai kerangkanya sendiri, tetapi
 * token warna, tipografi, dan ikon yang sama — sehingga tetap terasa satu
 * aplikasi, bukan dua produk yang ditempel.
 */

const MENU = [
  { href: "/ops", label: "Ringkasan", ket: "Keadaan sistem sekarang" },
  {
    href: "/ops/pemakaian",
    label: "Pemakaian",
    ket: "Berapa orang, berapa lama",
  },
  { href: "/ops/korpus", label: "Korpus", ket: "Isi monograf aplikasi" },
  { href: "/ops/menu", label: "Menu", ket: "Susunan navigasi aplikasi" },
  { href: "/ops/pengelola", label: "Pengelola", ket: "Akun dan perannya" },
  { href: "/ops/agen", label: "Agen", ket: "Sepuluh pemeriksaan" },
  { href: "/ops/temuan", label: "Temuan", ket: "Masalah yang perlu tindakan" },
  {
    href: "/ops/tindakan",
    label: "Tindakan",
    ket: "Yang boleh dijalankan mesin",
  },
  { href: "/ops/peristiwa", label: "Peristiwa", ket: "Catatan kejadian" },
] as const;

export function AdminShell({
  children,
  admin,
  angka,
}: {
  children: ReactNode;
  admin: { name: string; role: string };
  angka?: { kritis: number; peringatan: number };
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [keluarSedang, setKeluarSedang] = useState(false);

  async function keluar() {
    setKeluarSedang(true);
    await fetch("/api/ops/keluar", { method: "POST" });
    router.push("/ops/masuk");
    router.refresh();
  }

  return (
    <div className="min-h-dvh bg-deep text-white">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-deep/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
          <Link
            href="/ops"
            className="flex items-center gap-2 font-nav text-sm font-semibold tracking-tight"
          >
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-gold text-deep">
              N
            </span>
            <span className="hidden sm:inline">NUSAFLORA OPS</span>
            <span className="sm:hidden">OPS</span>
          </Link>

          <span className="hidden h-5 w-px bg-white/15 sm:block" />

          <nav className="hidden items-center gap-1 md:flex">
            {MENU.map((m) => {
              const aktif =
                m.href === "/ops"
                  ? pathname === "/ops"
                  : pathname.startsWith(m.href);
              return (
                <Link
                  key={m.href}
                  href={m.href}
                  className={`rounded-lg px-3 py-1.5 text-sm transition ${
                    aktif
                      ? "bg-white/15 text-white"
                      : "text-white/70 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {m.label}
                  {m.href === "/ops/temuan" && angka && angka.kritis > 0 ? (
                    <span className="ml-1.5 rounded-full bg-danger px-1.5 py-0.5 text-[10px] font-semibold">
                      {angka.kritis}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <div className="text-right">
              <div className="text-xs font-semibold leading-tight">
                {admin.name}
              </div>
              <div className="text-[10px] uppercase tracking-wider text-gold">
                {admin.role}
              </div>
            </div>
            {/*
              Tautan sandi diletakkan di sini, bukan di daftar menu kiri:
              itu bukan halaman kerja, dan menaruhnya sederajat dengan
              "Korpus" membuatnya terbaca sebagai tugas rutin.
            */}
            <Link
              href="/ops/sandi"
              className="rounded-lg border border-white/20 px-3 py-1.5 text-xs text-white/80 transition hover:bg-white/10"
            >
              Sandi
            </Link>
            <button
              type="button"
              onClick={keluar}
              disabled={keluarSedang}
              className="rounded-lg border border-white/20 px-3 py-1.5 text-xs text-white/80 transition hover:bg-white/10 disabled:opacity-50"
            >
              {keluarSedang ? "Keluar…" : "Keluar"}
            </button>
          </div>
        </div>

        {/* Ponsel: menu mendatar yang dapat digulir, bukan laci tersembunyi. */}
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2 md:hidden">
          {MENU.map((m) => {
            const aktif =
              m.href === "/ops"
                ? pathname === "/ops"
                : pathname.startsWith(m.href);
            return (
              <Link
                key={m.href}
                href={m.href}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs ${
                  aktif ? "bg-white/15 text-white" : "text-white/70"
                }`}
              >
                {m.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main id="konten-utama" className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {children}
      </main>

      <footer className="mx-auto max-w-7xl px-4 pb-8 pt-2 text-[11px] text-white/40 sm:px-6">
        Angka di dashboard ini dihitung dari apa yang benar-benar tercatat.
        Bagian yang tidak dapat diperiksa disebut sebagai tidak diperiksa, bukan
        ditampilkan sebagai nol.
      </footer>
    </div>
  );
}
