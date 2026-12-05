"use client";

/**
 * NUSAFLORA OS — isi sidebar.
 *
 * Satu komponen, dua pemakaian: kolom tetap di layar lebar, dan laci yang
 * turun dari header di layar sempit. Menyalin markup untuk dua tata letak
 * adalah cara tercepat membuat keduanya berbeda isi, jadi tidak dilakukan.
 *
 * ── KELOMPOK YANG BISA DILIPAT ────────────────────────────────────────────
 * Kelompok yang sedang memuat halaman aktif selalu terbuka; kelompok lain
 * dapat dibuka satu per satu. Tujuannya bukan menghemat ruang, melainkan
 * memberi bentuk: lima judul lebih mudah dipindai daripada tiga puluh baris.
 *
 * Semua kelompok terbuka secara bawaan pada muat pertama. Orang baru perlu
 * melihat seluruh peta aplikasi sekali; orang lama dapat melipatnya dan
 * pilihan itu diingat peramban (`nf-sidebar-terlipat`).
 */

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/brand/Icon";
import { LogoLockup } from "@/components/brand/Logo";
import { NAV_GROUPS, activeIn, type NavCounts, type NavGroup } from "@/lib/nav";

export interface SidebarProps {
  /**
   * Susunan menu yang sudah menerapkan ubahan dari dashboard.
   *
   * Tanpa prop ini, sidebar memakai `NAV_GROUPS` apa adanya — perilaku yang
   * dibutuhkan halaman pamer dan uji yang tidak punya basis data. Susunan
   * kosong juga jatuh ke `NAV_GROUPS`: menu tidak boleh hilang hanya karena
   * ubahan gagal dibaca.
   */
  readonly groups?: readonly NavGroup[];
  /** Angka korpus untuk lencana. Server mengisinya; tanpa ini lencana disembunyikan. */
  readonly counts?: NavCounts;
  /** Dipanggil setiap tautan diklik — laci memakainya untuk menutup diri. */
  readonly onNavigate?: () => void;
  /** Tampilkan logo di puncak sidebar (dipakai laci ponsel; desktop memakai header). */
  readonly withLogo?: boolean;
  readonly className?: string;
}

/** Pilihan lipat yang tersimpan, atau himpunan kosong bila tidak ada. */
function readStoredCollapse(): ReadonlySet<string> {
  if (typeof window === "undefined") return new Set<string>();
  try {
    const raw = window.localStorage.getItem("nf-sidebar-terlipat");
    if (!raw) return new Set<string>();
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? new Set(parsed.filter((v): v is string => typeof v === "string"))
      : new Set<string>();
  } catch {
    return new Set<string>();
  }
}

function itemKey(group: string, href: string) {
  return `${group}:${href}`;
}

export function SidebarMenu({
  counts,
  groups,
  onNavigate,
  withLogo = false,
  className = "",
}: SidebarProps) {
  const pathname = usePathname() ?? "/";
  const current = activeIn(pathname);
  /*
   * Pilihan lipat dibaca sekali lewat penginisialisasi state, bukan lewat
   * `useEffect`: membaca `localStorage` di dalam efek lalu memanggil
   * `setState` memicu render kedua yang tidak perlu, dan itulah pola yang
   * ditolak aturan lint `react-hooks/set-state-in-effect`.
   */
  const [collapsed, setCollapsed] =
    useState<ReadonlySet<string>>(readStoredCollapse);
  const baseId = useId();

  /* Setiap kali pilihan berubah, simpan. Ini sinkronisasi ke sistem luar —
     satu-satunya jenis efek yang memang diperlukan di sini. */
  useEffect(() => {
    try {
      window.localStorage.setItem(
        "nf-sidebar-terlipat",
        JSON.stringify([...collapsed]),
      );
    } catch {
      /* Mode privat dapat menolak penulisan; lupakan saja. */
    }
  }, [collapsed]);

  const toggle = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className={`flex h-full flex-col ${className}`}>
      {withLogo ? (
        <div className="border-b border-white/10 px-4 py-4">
          <Link href="/" onClick={onNavigate} className="block">
            <LogoLockup tone="terang" size={32} />
          </Link>
        </div>
      ) : null}

      <nav
        aria-label="Menu aplikasi"
        className="flex-1 overflow-y-auto overscroll-contain px-3 py-4"
      >
        <ul className="space-y-4">
          {(groups && groups.length > 0 ? groups : NAV_GROUPS).map((group) => (
            <GroupBlock
              key={group.id}
              group={group}
              baseId={baseId}
              open={!collapsed.has(group.id) || current?.group.id === group.id}
              onToggle={() => toggle(group.id)}
              activeHref={current?.item.href}
              counts={counts}
              onNavigate={onNavigate}
            />
          ))}
        </ul>
      </nav>

      <div className="border-t border-white/10 px-4 py-3">
        <Link
          href="/profil#aksesibilitas"
          onClick={onNavigate}
          className="flex items-center gap-2 rounded-xl px-2 py-2 text-[11px] font-bold text-white/70 transition hover:bg-white/10 hover:text-white"
        >
          <Icon name="profil" size={16} />
          Ukuran teks & kontras
        </Link>
      </div>
    </div>
  );
}

function GroupBlock({
  group,
  baseId,
  open,
  onToggle,
  activeHref,
  counts,
  onNavigate,
}: {
  group: NavGroup;
  baseId: string;
  open: boolean;
  onToggle: () => void;
  activeHref?: string;
  counts?: NavCounts;
  onNavigate?: () => void;
}) {
  const panelId = `${baseId}-${group.id}`;
  const hasActive = group.items.some((i) => i.href === activeHref);

  return (
    <li>
      <h2>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={panelId}
          className="group flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left transition hover:bg-white/10"
        >
          <Icon
            name={group.icon}
            size={15}
            className={hasActive ? "text-gold" : "text-gold/60"}
          />
          <span className="flex-1 text-[10px] font-extrabold tracking-[0.16em] text-white/60 uppercase transition group-hover:text-white">
            {group.title}
          </span>
          <svg
            viewBox="0 0 24 24"
            width={14}
            height={14}
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={`shrink-0 text-white/40 transition-transform ${open ? "" : "-rotate-90"}`}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </h2>

      <div id={panelId} hidden={!open}>
        <p className="px-2 pb-1.5 pt-1 text-[10px] leading-snug text-white/40">
          {group.hint}
        </p>
        <ul className="space-y-0.5">
          {group.items.map((item) => {
            const active = item.href === activeHref;
            const n =
              item.countKey && counts ? counts[item.countKey] : undefined;
            return (
              <li key={itemKey(group.id, item.href)}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-start gap-2.5 rounded-xl px-2.5 py-2 transition ${
                    active
                      ? "bg-white/15 text-white shadow-[inset_2px_0_0_var(--color-gold)]"
                      : "text-white/70 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon
                    name={item.icon}
                    size={17}
                    className={`mt-0.5 shrink-0 ${active ? "text-gold" : "text-white/45"}`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-1.5">
                      <span className="text-[12px] font-bold leading-snug">
                        {item.label}
                      </span>
                      {typeof n === "number" ? (
                        <span className="ml-auto shrink-0 font-mono text-[10px] tabular-nums text-white/35">
                          {n}
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-0.5 block text-[10px] leading-snug text-white/40">
                      {item.desc}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </li>
  );
}
