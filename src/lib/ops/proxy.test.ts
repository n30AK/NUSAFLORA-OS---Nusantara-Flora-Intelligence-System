import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";

/**
 * NUSAFLORA OS — uji gerbang dashboard.
 *
 * ── MENGAPA UJI INI ADA ───────────────────────────────────────────────────
 * Saat dashboard ini pertama diperiksa, `/ops` tanpa sesi menjawab HTTP 200
 * berisi markup dashboard. Data admin tidak bocor — pemeriksaan di layout
 * sudah menahannya — tetapi jawabannya tetap salah: "200 OK" untuk halaman
 * admin tanpa sesi adalah hal yang akan dikutip siapa pun yang mengaudit.
 *
 * Penyebabnya khas Next 16: `redirect()` di server components dikirim sebagai
 * payload streaming (`NEXT_REDIRECT;replace;/ops/masuk;307;`) di dalam
 * respons 200. Peramban berpindah, `curl` melihat 200.
 *
 * Uji ini menjaga gerbangnya tetap di `proxy.ts` — satu-satunya lapisan yang
 * menjawab SEBELUM routing, sehingga status HTTP-nya benar-benar 307.
 * Memindahkan logika itu kembali ke layout akan lolos semua uji fungsional
 * lain, dan hanya ketahuan saat seseorang memeriksa header.
 */

const PROXY_MENTAH = readFileSync("src/proxy.ts", "utf8");

/**
 * Kode tanpa komentar.
 *
 * Beberapa pemeriksaan di bawah mencari kata yang justru DILARANG — dan
 * komentar berkas itu memang membicarakannya (\"jangan memakai scrypt di
 * sini\"). Memeriksa teks mentah akan menuduh dokumentasi sebagai
 * pelanggaran. Yang diperiksa adalah kode yang benar-benar dijalankan.
 */
const PROXY = PROXY_MENTAH.replace(/\/\*[\s\S]*?\*\//g, "").replace(
  /^\s*\/\/.*$/gm,
  "",
);

describe("gerbang dashboard di proxy", () => {
  it("menjaga seluruh pohon /ops", () => {
    expect(PROXY).toMatch(/matcher:\s*\[\s*"\/ops\/:path\*"\s*\]/);
  });

  it("membiarkan /ops/masuk terbuka — tanpa itu halaman masuk terjebak", () => {
    expect(PROXY).toContain('TERBUKA = ["/ops/masuk"]');
    expect(PROXY).toMatch(/pathname\.startsWith\(`\$\{p\}\/`\)/);
  });

  it("membiarkan API dashboard menjawab 401 JSON, bukan redirect HTML", () => {
    // Klien API harus menerima status, bukan halaman login.
    expect(PROXY).toContain('pathname.startsWith("/api/ops")');
    expect(PROXY).toMatch(
      /if \(pathname\.startsWith\("\/api\/ops"\)\) return NextResponse\.next\(\);/,
    );
  });

  it("mengarahkan permintaan tanpa cookie ke halaman masuk", () => {
    expect(PROXY).toContain("NextResponse.redirect(url)");
    expect(PROXY).toContain('url.pathname = "/ops/masuk"');
  });

  it("menyimpan tujuan semula lewat `lanjut`, bukan membuangnya", () => {
    expect(PROXY).toContain('url.searchParams.set("lanjut"');
  });

  it("hanya memakai cookie, bukan verifikasi kripto", () => {
    /*
     * Proxy berjalan di runtime edge tanpa `node:crypto`. Memaksakan
     * verifikasi token di sini akan membuat pemeriksaan mustahil atau salah.
     * Pemeriksaan tanda tangan sesi tetap di `adminSekarang()`.
     */
    expect(PROXY).not.toMatch(/scrypt|createHash|timingSafeEqual/);
    expect(PROXY).toMatch(/req\.cookies\.get\(COOKIE\)/);
  });
});

describe("halaman masuk tidak terjebak gerbang", () => {
  it("berada di grup (publik), di luar layout yang menjaga", () => {
    // Kalau halaman ini kembali ke dalam pohon terlindungi, ia akan
    // me-redirect ke dirinya sendiri selamanya dan tidak ada yang bisa masuk.
    expect(existsSync("src/app/ops/(publik)/masuk/page.tsx")).toBe(true);
    expect(existsSync("src/app/ops/masuk/page.tsx")).toBe(false);
  });

  it("memakai `lanjut` hanya untuk jalur /ops", () => {
    // `lanjut` datang dari URL; tanpa pemeriksaan ia menjadi tempat melempar
    // orang ke situs lain sesudah masuk.
    const form = readFileSync(
      "src/app/ops/(publik)/masuk/FormMasuk.tsx",
      "utf8",
    );
    expect(form).toContain('lanjut.startsWith("/ops")');
    expect(form).toContain('!lanjut.startsWith("//")');
  });
});
