/**
 * NUSAFLORA OS — header kunci Supabase, untuk dua generasi kunci sekaligus.
 *
 * ── MENGAPA BERKAS INI ADA ────────────────────────────────────────────────
 * Supabase punya dua bentuk kunci yang sama-sama berlaku hari ini:
 *
 *   · LEGACY — `anon` dan `service_role`. Keduanya **JWT**: tiga bagian
 *     dipisah titik, bagian tengahnya berbunyi `{"role":"service_role",…}`.
 *   · BARU  — `sb_publishable_…` dan `sb_secret_…`. Keduanya **bukan JWT**,
 *     hanya string bertanda awalan.
 *
 * Keduanya dikirim pada header `apikey`. Perbedaannya ada pada header kedua:
 * kunci legacy juga dikirim sebagai `Authorization: Bearer`, dan banyak klien
 * Supabase memang melakukannya secara bawaan. Kunci BARU tidak: platform akan
 * mencoba mengurainya sebagai JWT, gagal, dan menolak permintaan dengan
 * `Invalid JWT`. Dokumentasi migrasi Supabase menyebutnya eksplisit —
 * "send publishable and secret keys on the `apikey` header only".
 *
 * ── AKIBATNYA BAGI KODE INI ───────────────────────────────────────────────
 * Seluruh lapisan basis data dulu mengirim kunci yang sama di dua header.
 * Itu benar untuk `service_role`, dan akan menjadi galat 401 yang membingungkan
 * begitu seseorang mengisi `sb_secret_…` — persis yang dikira "kunci salah"
 * padahal bentuk header-nya yang salah.
 *
 * Jadi: bentuk header ditentukan oleh BENTUK kuncinya, bukan oleh konfigurasi.
 * Satu variabel lingkungan (`SUPABASE_SERVICE_ROLE_KEY`) tetap dipakai untuk
 * keduanya, karena penggantiannya hanya urusan nilai — bukan urusan kode.
 */

/** Kunci legacy adalah JWT: `header.payload.signature`, ketiganya base64url. */
export function kunciJwt(kunci: string): boolean {
  const bagian = kunci.split(".");
  if (bagian.length !== 3) return false;
  /* Cukup diperiksa bentuknya; tanda tangan tidak perlu diurai di sini. */
  return bagian.every((b) => /^[A-Za-z0-9_-]+$/.test(b) && b.length > 0);
}

/**
 * Header untuk satu kunci Supabase.
 *
 * `apikey` selalu dikirim. `Authorization` hanya untuk kunci legacy, supaya
 * kunci baru tidak diperlakukan sebagai JWT.
 */
export function headerKunci(kunci: string): Record<string, string> {
  if (!kunci) return {};
  const h: Record<string, string> = { apikey: kunci };
  if (kunciJwt(kunci)) h.Authorization = `Bearer ${kunci}`;
  return h;
}
