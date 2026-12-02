/**
 * Tautan sumber yang jujur.
 *
 * ── MASALAH YANG DIPERBAIKI ───────────────────────────────────────────────
 * Tombol "Buka sumber ↗" dulu muncul untuk setiap sitasi, termasuk yang tidak
 * punya alamat sama sekali. Ketika diketuk, tidak terjadi apa-apa — dan satu
 * tombol mati cukup untuk membuat seluruh halaman rujukan terasa palsu.
 *
 * Aturan sekarang:
 *
 *   · ada alamat           → tautan biasa, dengan nama domainnya terlihat
 *                            supaya pembaca tahu akan keluar dari aplikasi
 *   · tidak ada alamat     → TIDAK ADA tombol. Diganti kalimat yang menyebut
 *                            bentuk sumbernya (cetak/tertutup) sehingga
 *                            pembaca tahu harus mencari di mana.
 *
 * Tidak ada tombol yang bisa ditekan tetapi tidak membuka apa pun.
 */

import type { Citation } from "@/lib/codex/manuscripts";

/** Domain tanpa "www." — pembaca tidak perlu mengurai URL. */
function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "tautan";
  }
}

/**
 * Alamat yang layak ditampilkan.
 *
 * Halaman depan saja ("https://www.kemenkes.go.id") bukan rujukan: pembaca
 * harus mencarinya sendiri dan tidak akan menemukannya. Kalau hanya domain
 * yang tersedia, lebih baik mengaku tidak punya tautan.
 */
export function usableUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  if (!url.startsWith("https://")) return undefined;
  try {
    const parsed = new URL(url);
    if (parsed.pathname === "/" || parsed.pathname === "") return undefined;
    return url;
  } catch {
    return undefined;
  }
}

export function SourceLink({
  citation,
  className,
}: {
  citation: Pick<Citation, "url" | "publisher" | "author" | "title">;
  className?: string;
}) {
  const href = usableUrl(citation.url);

  if (!href) {
    return (
      <p className={`text-[10px] leading-relaxed text-muted ${className ?? ""}`}>
        Sumber cetak{ citation.publisher ? ` · ${citation.publisher}` : ""} — tidak ada tautan
        resmi yang dapat kami pastikan. Cari judulnya di perpustakaan atau penerbitnya.
      </p>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1 text-[10px] font-bold text-leaf underline underline-offset-2 ${
        className ?? ""
      }`}
    >
      Buka sumber
      <span className="font-normal text-muted">({domainOf(href)})</span>
      <span aria-hidden="true">↗</span>
    </a>
  );
}
