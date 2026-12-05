/**
 * NUSAFLORA OS — halaman yang menampilkan ISI korpus.
 *
 * ── KENAPA DAFTAR INI ADA ─────────────────────────────────────────────────
 * Korpus bukan data biasa: ia muncul di banyak halaman, sebagian diprarender
 * (halaman detail dengan `generateStaticParams`), sebagian dirender per
 * permintaan. Ketika dashboard menyunting satu spesies, dua hal harus
 * terjadi supaya suntingan itu benar-benar terlihat:
 *
 *   1. versi prarender harus DIBUANG, karena isinya sudah basi; dan
 *   2. permintaan berikutnya harus melewati lapisan suntingan.
 *
 * Langkah (2) sudah dijamin `pasangKorpus()` di tata letak. Langkah (1) butuh
 * daftar jalur — dan daftar itu tinggal di sini, satu tempat, karena jalur
 * yang lupa didaftarkan akan tampak "tidak tersunting" selamanya tanpa galat.
 *
 * ── KENAPA TIDAK `revalidatePath("/", "layout")` ──────────────────────────
 * Itu akan membuang SELURUH 424 halaman, termasuk halaman statis yang tidak
 * menyentuh korpus sama sekali (kebijakan, arsip, peta situs). Menyunting
 * satu nama tumbuhan tidak boleh membuat seluruh situs diprarender ulang.
 */
import { revalidatePath } from "next/cache";

/** Halaman yang isinya berasal langsung dari `FLORA`/`getAllFlora()`. */
export const HALAMAN_KORPUS = [
  "/kitab",
  "/spesies",
  "/budidaya",
  "/data",
  "/sebaran",
  "/jelajah",
  "/kingdom",
  "/pamer",
  "/pusaka-taru",
  "/sertifikasi",
  "/sertifikat",
  "/statistik",
] as const;

/**
 * Buang versi prarender untuk satu spesies yang berubah.
 *
 * Dipanggil setelah suntingan tersimpan. Tidak pernah melempar: kegagalan
 * pembuangan cache tidak boleh mengubah "suntingan tersimpan" menjadi galat
 * 500 — suntingannya memang sudah tersimpan, dan halaman akan menyusul pada
 * pembaruan berikutnya.
 */
export function segarkanHalamanKorpus(id: string): void {
  try {
    for (const h of HALAMAN_KORPUS) revalidatePath(h, "page");
    revalidatePath(`/kitab/${id}`, "page");
    revalidatePath(`/spesies/${id}`, "page");
    revalidatePath(`/budidaya/${id}`, "page");
  } catch {
    /* Di luar konteks permintaan (mis. dipanggil dari skrip) ini tidak
       berguna, dan bukan alasan untuk menggagalkan penyimpanan. */
  }
}
