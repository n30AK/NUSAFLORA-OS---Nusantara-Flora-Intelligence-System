import { type ReactNode } from "react";
import { Icon } from "@/components/brand/Icon";
import { PRIMARY_NAV } from "@/lib/nav";

/**
 * Bingkai ponsel yang digambar dengan CSS — bukan aset berlisensi.
 *
 * ── KENAPA INI ADA ─────────────────────────────────────────────────────────
 * Ada permintaan untuk memakai mockup kit Instagram dari Behance. Berkas itu
 * ditolak karena tiga alasan (lihat docs/ASSETS-LISENSI.md): lisensi platform
 * melarang redistribusi berkas sumber, galerinya sendiri bukan unduhan, dan
 * PSD statis tidak bisa menjadi komponen. Yang diambil hanyalah *bentuk
 * presentasinya* — bingkai ponsel dengan layar di dalamnya — dan itu digambar
 * dari nol di sini.
 *
 * Tidak ada satu pun bitmap, font, atau PSD di berkas ini. Hanya border,
 * radius, dan warna dari token NUSAFLORA.
 */

export interface DeviceFrameProps {
  readonly children: ReactNode;
  /** Label di bawah bingkai, mis. "Beranda". */
  readonly caption?: string;
  /** Lebar bingkai; 260–320 terlihat wajar di grid. */
  readonly width?: number;
  readonly tone?: "light" | "dark";
}

export function DeviceFrame({ children, caption, width = 280, tone = "light" }: DeviceFrameProps) {
  const shell =
    tone === "dark"
      ? "border-neutral-800 bg-neutral-900"
      : "border-neutral-300 bg-neutral-100";

  return (
    <figure className="flex flex-col items-center gap-2.5">
      <div
        className={`relative rounded-[2.4rem] border-[6px] p-[5px] shadow-xl ${shell}`}
        style={{ width }}
      >
        {/* Notch */}
        <div
          aria-hidden="true"
          className="absolute top-[9px] left-1/2 z-10 h-[18px] w-[86px] -translate-x-1/2 rounded-full bg-neutral-900"
        />
        {/* Screen */}
        <div className="relative min-h-[420px] overflow-hidden rounded-[2rem] bg-cream">
          <div className="h-full overflow-hidden">{children}</div>
        </div>
      </div>
      {caption ? (
        <figcaption className="text-[11px] font-bold tracking-wide text-muted uppercase">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

/**
 * Bilah status palsu. Sengaja TIDAK menampilkan jam atau sinyal sungguhan —
 * angka palsu di layar presentasi adalah jenis kebohongan kecil yang membuat
 * seluruh halaman ini tidak layak dipercaya.
 */
export function FakeStatusBar() {
  return (
    <div className="flex items-center justify-between px-4 pt-2.5 pb-1">
      <span className="text-[9px] font-extrabold text-deep">NUSAFLORA</span>
      <span aria-hidden="true" className="flex gap-1">
        <span className="h-1.5 w-1.5 rounded-full bg-deep/30" />
        <span className="h-1.5 w-1.5 rounded-full bg-deep/30" />
        <span className="h-1.5 w-1.5 rounded-full bg-leaf" />
      </span>
    </div>
  );
}

/**
 * Navigasi bawah di dalam layar — mencerminkan lima menu yang sebenarnya.
 *
 * Ikonnya dibaca dari `PRIMARY_NAV`, bukan ditulis ulang: pratinjau ponsel
 * pernah terus menampilkan emoji lama (🏠 📖 ◎ ✒️ ◍) berbulan-bulan setelah
 * aplikasi memakai ikon garis, sehingga halaman "pamer" justru memamerkan
 * versi yang tidak ada.
 */
export function ScreenTabBar({ active }: { readonly active: string }) {
  return (
    <div className="mt-auto flex items-stretch justify-around border-t border-line bg-white pt-1">
      {PRIMARY_NAV.map((t) => (
        <span
          key={t.href}
          className={`flex flex-1 flex-col items-center gap-0.5 py-1.5 text-[8px] font-bold ${
            t.label === active ? "text-leaf" : "text-muted"
          }`}
        >
          <span
            className={
              "center" in t && t.center
                ? "-mt-5 grid h-9 w-9 place-items-center rounded-full border-[3px] border-cream bg-leaf text-white shadow"
                : "grid h-6 w-6 place-items-center rounded-full"
            }
          >
            <Icon name={t.icon} size={"center" in t && t.center ? 17 : 14} strokeWidth={1.8} />
          </span>
          {t.label}
        </span>
      ))}
    </div>
  );
}
