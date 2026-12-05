"use client";

/**
 * NUSAFLORA OS — penanda akun di header.
 *
 * ── MENGAPA IA MEMBACA SENDIRI ────────────────────────────────────────────
 * Kalau `AppShell` yang mengambil status akun, seluruh aplikasi menjadi
 * dinamis: setiap halaman yang tadinya dirender di muka (412 halaman) harus
 * menunggu satu permintaan ke server setiap kali dibuka. Akun juga tidak
 * dibutuhkan untuk merender isi halaman.
 *
 * Jadi penanda ini memuat statusnya sendiri setelah halaman tampil. Sebelum
 * jawaban datang ia menampilkan bentuk netral — bukan tombol "Masuk" palsu
 * yang berkedip berganti menjadi nama orang.
 */

import Link from "next/link";
import { useEffect, useState } from "react";

interface Account {
  readonly id: string;
  readonly name: string;
  readonly role: string;
}

type State =
  { kind: "memuat" } | { kind: "tamu" } | { kind: "masuk"; akun: Account };

export function AccountBadge({
  tone = "gelap",
}: {
  tone?: "gelap" | "terang";
}) {
  const [state, setState] = useState<State>({ kind: "memuat" });

  useEffect(() => {
    let alive = true;
    fetch("/api/akun/saya")
      .then(
        (r) =>
          r.json() as Promise<{ ok: boolean; data?: { akun: Account | null } }>,
      )
      .then((json) => {
        if (!alive) return;
        const akun = json.ok ? (json.data?.akun ?? null) : null;
        setState(akun ? { kind: "masuk", akun } : { kind: "tamu" });
      })
      .catch(() => {
        if (alive) setState({ kind: "tamu" });
      });
    return () => {
      alive = false;
    };
  }, []);

  const onDark = tone === "terang";
  const base = onDark
    ? "border-white/25 text-white/90 hover:bg-white/10"
    : "border-line text-deep hover:border-leaf/50 hover:bg-cream";

  if (state.kind === "memuat") {
    // Kerangka seukuran hasil akhir, supaya header tidak melompat saat nama
    // muncul. Lebar tetap, tidak berdenyut.
    return (
      <span
        aria-hidden="true"
        className={`h-7 w-16 rounded-pill border ${base}`}
      />
    );
  }

  if (state.kind === "tamu") {
    /*
     * ── TIDAK ADA TOMBOL MASUK UNTUK PENGUNJUNG ─────────────────────────
     * Aplikasi Nusaflora dan dashboard admin kini dua aplikasi yang berbagi
     * satu basis data. Pengunjung aplikasi tidak punya akun sejak pintu
     * pendaftaran warga dihapus; menyisakan tombol "Masuk" hanya akan
     * mengantar orang ke halaman yang tidak lagi menerimanya.
     *
     * Yang tetap ada hanyalah bentuk netral — ruang kosong selebar tombol,
     * supaya header tidak melompat antara halaman. Akun pengelola masuk
     * lewat alamat dashboard, dan itu tidak ditautkan dari sini dengan
     * sengaja: halaman publik tidak perlu mengumumkan pintu admin.
     */
    return (
      <span
        aria-hidden="true"
        className={`h-7 w-16 rounded-pill border border-transparent`}
      />
    );
  }

  const initial = state.akun.name.trim().charAt(0).toUpperCase() || "?";
  return (
    <Link
      href="/saya"
      title={`Masuk sebagai ${state.akun.name}`}
      className={`flex shrink-0 items-center gap-1.5 rounded-pill border py-1 pr-2.5 pl-1 text-[11px] font-bold transition ${base}`}
    >
      <span
        aria-hidden="true"
        className={`grid h-5 w-5 place-items-center rounded-full text-[10px] font-extrabold ${
          onDark ? "bg-gold text-deep" : "bg-leaf text-white"
        }`}
      >
        {initial}
      </span>
      <span className="max-w-24 truncate">{state.akun.name}</span>
    </Link>
  );
}
