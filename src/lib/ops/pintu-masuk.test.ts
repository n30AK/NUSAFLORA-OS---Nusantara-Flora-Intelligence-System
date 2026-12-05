import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";

/**
 * NUSAFLORA OS — uji pintu masuk.
 *
 * ── APA YANG PERNAH SALAH, DAN MENGAPA UJI INI ADA ────────────────────────
 * Dulu ada DUA pintu: `/masuk` untuk warga dan `/ops/masuk` untuk pengelola,
 * dengan cookie berbeda (`nf_sesi` vs `nf_ops`). Pemilik aplikasi mengetik
 * kredensial adminnya di pintu warga, berhasil, mendarat di `/saya` — aplikasi
 * biasa — dan menyimpulkan dashboardnya rusak. Tidak ada satu pun penunjuk di
 * layar yang menjelaskan bahwa yang salah adalah pintunya.
 *
 * Sekarang pintunya satu: `/ops/masuk`. Aplikasi tidak punya akun, tidak punya
 * pendaftaran, tidak punya tombol masuk. Uji ini menjaga agar tidak kembali.
 *
 * ── MENGAPA PEMERIKSAAN INI MENYENTUH BERKAS YANG SUDAH TIDAK ADA ────────
 * Yang paling mudah membatalkan keputusan "satu pintu" adalah menambahkan
 * kembali rute akun karena terasa praktis. Karena itu uji ini memeriksa
 * KETIADAAN-nya, bukan hanya kebenaran isi berkas yang ada.
 */

/** Kode tanpa komentar: beberapa pemeriksaan mencari kata yang justru
 *  DILARANG, dan komentar berkasnya membicarakannya. Yang diperiksa adalah
 *  kode yang benar-benar dijalankan, bukan dokumentasinya. */
const kode = (p: string) =>
  readFileSync(p, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "");

const MASUK_OPS = kode("src/app/ops/masuk/page.tsx");
const FORM_OPS = kode("src/app/ops/masuk/FormMasuk.tsx");
const LAYOUT_OPS = kode("src/app/ops/layout.tsx");

describe("satu pintu, dan hanya satu", () => {
  it("tidak ada pintu warga dan tidak ada rute akun", () => {
    /*
     * Dihapus pada 2026-12-05. Kalau salah satu kembali, ini gagal — dan itu
     * benar: halaman masuk warga tanpa alasan yang jelas adalah pintu yang
     * menipu, karena akun warga memang tidak membuka apa pun.
     */
    expect(existsSync("src/app/masuk")).toBe(false);
    expect(existsSync("src/app/api/akun")).toBe(false);
    expect(existsSync("src/app/api/masuk")).toBe(false);
    expect(existsSync("src/app/api/daftar")).toBe(false);
  });

  it("tidak ada tombol masuk di aplikasi", () => {
    // Navigasi aplikasi tidak boleh menjanjikan pintu yang tidak ada.
    const nav = readFileSync("src/lib/nav.ts", "utf8");
    expect(nav).not.toContain('"/masuk"');
    expect(nav).not.toContain('"/daftar"');
  });
});

describe("halaman masuk dashboard", () => {
  it("menyebut ia khusus pengelola", () => {
    expect(MASUK_OPS).toMatch(/khusus akun pengelola/i);
  });

  it("formulirnya tidak memakai hook pembaca URL", () => {
    /*
     * `useSearchParams()` memaksa komponen keluar dari render server. Tujuan
     * setelah masuk kini dibaca di Server Component dan dikirim sebagai prop.
     */
    expect(FORM_OPS).not.toContain("useSearchParams");
    expect(FORM_OPS).toContain("{ tujuan }");
    expect(MASUK_OPS).toContain("await searchParams");
    expect(MASUK_OPS).toContain("<FormMasuk tujuan={tujuan} />");
  });

  it("hanya menerima tujuan di dalam /ops", () => {
    // `lanjut` datang dari URL; tanpa pemeriksaan ia menjadi tempat melempar
    // orang ke situs lain setelah masuk.
    expect(MASUK_OPS).toContain('lanjut.startsWith("/ops")');
    expect(MASUK_OPS).toContain('!lanjut.startsWith("//")');
  });
});

describe("isi halaman dirender di server, bukan hanya di peramban", () => {
  it("tidak ada loading.tsx di akar", () => {
    /*
     * Ini akar masalah "halaman kosong". Satu `loading.tsx` di `app/` memasang
     * Suspense di atas SELURUH aplikasi: setiap halaman menjadi boundary yang
     * isinya baru dikirim menyusul, dan bila ada `redirect()` di dalamnya
     * tidak ada HTML bermakna yang tersisa. Skeleton tetap ada, tetapi
     * diletakkan per-segmen pada halaman yang memang memuat data berat.
     */
    expect(existsSync("src/app/loading.tsx")).toBe(false);
  });

  it("skeleton tetap tersedia di halaman berat", () => {
    for (const p of ["kitab", "spesies", "resep"]) {
      expect(existsSync(`src/app/${p}/loading.tsx`)).toBe(true);
    }
  });
});

describe("gerbang dashboard", () => {
  it("layout /ops tidak membaca cookie", () => {
    /*
     * Membaca `cookies()` di layout membuat seluruh pohon di bawahnya
     * dinamis — dan pernah membuat isi halaman berhenti terkirim. Penjagaan
     * permintaan ada di `src/proxy.ts`; pemeriksaan sesi di tiap halaman.
     */
    expect(LAYOUT_OPS).not.toContain("cookies()");
    expect(LAYOUT_OPS).not.toContain("redirect(");
  });

  it("setiap halaman dashboard memeriksa sesinya sendiri", () => {
    const halaman = [
      "page",
      "agen/page",
      "temuan/page",
      "tindakan/page",
      "peristiwa/page",
      "korpus/page",
    ];
    for (const p of halaman) {
      expect(readFileSync(`src/app/ops/${p}.tsx`, "utf8")).toContain(
        "adminSekarang",
      );
    }
  });

  it("sesi admin memakai cookie yang tidak dipakai aplikasi", () => {
    /*
     * Aplikasi tidak lagi punya sesi sama sekali. Yang penting sekarang: cookie
     * dashboard tetap satu nama, dan tidak ada cookie kedua yang bisa
     * membingungkan gerbang.
     */
    const auth = readFileSync("src/lib/ops/auth.ts", "utf8");
    expect(auth).toContain('COOKIE_ADMIN = "nf_ops"');
    expect(auth).not.toContain("nf_sesi");
  });
});
