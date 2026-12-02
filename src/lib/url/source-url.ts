/**
 * NUSAFLORA OS — aturan satu-satunya untuk "apakah tautan ini layak dipakai".
 *
 * ── MENGAPA ATURAN INI ADA DI SATU TEMPAT ─────────────────────────────────
 * Bug yang dilaporkan: tombol **Sumber digitalisasi ↗** pada halaman naskah
 * membuka `biodiversitylibrary.org/` — beranda perpustakaan, bukan naskah
 * yang sedang dibaca. Pembaca dikirim ke halaman kosong yang tidak memuat
 * apa pun tentang kitab itu.
 *
 * Akar masalahnya bukan satu data yang salah, melainkan aturan yang hanya
 * ditegakkan di sebagian tempat: `SourceLink` sudah menolak alamat beranda
 * untuk sitasi, tetapi halaman naskah, arsip, dan mitra memakai `href`
 * mentah. Sekarang semuanya lewat fungsi yang sama.
 *
 * Yang diterima:
 *
 *   · `https://` dengan jalur yang benar-benar menunjuk isi
 *     (`/bibliography/569`, `/item/14377`, `/details/Bali`);
 *   · bukan beranda, bukan halaman galeri kosong.
 *
 * Yang ditolak: `http://`, beranda domain, dan apa pun yang tidak bisa
 * diurai. Menolak berarti aplikasi menulis "tidak ada tautan resmi" —
 * bukan menampilkan tombol yang membawa ke tempat yang salah.
 */

/**
 * Halaman yang hanya memuat galeri umum, bukan naskah tertentu.
 * Membukanya berarti pembaca masih harus mencari sendiri.
 */
const FILLER_PATHS = new Set(["/", "", "/index.html", "/home", "/beranda"]);

export function usableUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  if (!url.startsWith("https://")) return undefined;

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return undefined;
  }

  if (FILLER_PATHS.has(parsed.pathname)) return undefined;

  // Beranda yang dibungkus jalur bahasa/tema, mis. `/en/` atau `/id/`.
  if (/^\/[a-z]{2}(-[a-z]{2})?\/?$/i.test(parsed.pathname)) return undefined;

  return url;
}

/** Domain tanpa "www." — pembaca tidak perlu mengurai URL. */
export function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "tautan";
  }
}
