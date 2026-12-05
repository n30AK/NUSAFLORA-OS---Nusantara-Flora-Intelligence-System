import { NextResponse, type NextRequest } from "next/server";

/**
 * NUSAFLORA OS — gerbang dashboard admin di tingkat permintaan.
 *
 * ── MENGAPA DI SINI, BUKAN HANYA DI LAYOUT ────────────────────────────────
 * `redirect()` di layout server sudah mencegah data dirender — dashboard yang
 * diuji tanpa sesi memang tidak lagi memuat markup-nya. Tetapi Next 16
 * mengirim redirect itu sebagai payload streaming di dalam jawaban **200**:
 *
 *     NEXT_REDIRECT;replace;/ops/masuk;307;
 *
 * Bagi peramban itu bekerja. Bagi siapa pun (atau perkakas apa pun) yang
 * memeriksa keamanan, jawabannya adalah "200 OK" untuk halaman admin tanpa
 * sesi — dan jawaban itu salah, meski tidak ada data yang bocor.
 *
 * Di sini pemeriksaan terjadi sebelum routing: permintaan tanpa cookie sesi
 * dijawab `302` sungguhan dengan `Location`, tanpa menyentuh satu halaman pun.
 *
 * ── APA YANG DIPERIKSA, DAN APA YANG TIDAK ────────────────────────────────
 * Yang diperiksa hanya ADA atau TIDAKNYA cookie. Kriptografi token tidak
 * dilakukan di sini: `proxy` berjalan di runtime edge yang tidak punya
 * `node:crypto`, dan memaksanya berarti memindahkan verifikasi scrypt ke
 * tempat yang salah. Pemeriksaan tanda tangan sesi tetap di server, di
 * `adminSekarang()`. Jadi lapisan ini adalah pintu pertama, bukan satu-satunya.
 */

const COOKIE = "nf_ops";

/** Bagian `/ops` yang memang untuk umum. */
const TERBUKA = ["/ops/masuk"];

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // API dashboard memeriksa sesinya sendiri dan menjawab JSON 401 — itu
  // jawaban yang benar untuk pemanggil API, bukan redirect ke halaman HTML.
  if (pathname.startsWith("/api/ops")) return NextResponse.next();

  if (!pathname.startsWith("/ops")) return NextResponse.next();

  if (TERBUKA.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return NextResponse.next();
  }

  if (!req.cookies.get(COOKIE)?.value) {
    const url = req.nextUrl.clone();
    url.pathname = "/ops/masuk";
    // Simpan tujuan semula supaya orang yang sudah masuk tidak mendarat di
    // halaman ringkasan setelah mengklik tautan dalam.
    if (pathname !== "/ops") url.searchParams.set("lanjut", pathname + search);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/ops/:path*"],
};
