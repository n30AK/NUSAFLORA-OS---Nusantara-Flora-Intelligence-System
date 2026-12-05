import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";

/**
 * NUSAFLORA OS — uji pernyataan privasi.
 *
 * ── APA YANG PERNAH SALAH ─────────────────────────────────────────────────
 * Pendaftaran akun warga dihapus pada 2026-12-05. Halaman `/kebijakan` tetap
 * berbunyi "Kalau Anda membuat akun: … sesi berlangsung 30 hari" — selama
 * berhari-hari setelah pendaftaran itu tidak ada lagi.
 *
 * Itu bukan kesalahan kosmetik. Halaman kebijakan privasi adalah janji tertulis
 * tentang apa yang disimpan; janji yang tidak cocok dengan kenyataan membuat
 * pembaca tidak dapat mempercayai bagian lain di halaman yang sama — termasuk
 * bagian yang masih benar. Tidak ada kompilator yang menangkapnya, jadi uji in
 * yang harus.
 */

const kebijakan = readFileSync("src/app/kebijakan/page.tsx", "utf8");

/**
 * Teks yang benar-benar TAMPIL — komentar dibuang.
 *
 * Ini penting: berkasnya sendiri menceritakan kesalahan lama di dalam komentar
 * ("dulu berbunyi 'Kalau Anda membuat akun'"). Kalau komentar ikut diperiksa,
 * uji akan gagal justru karena penjelasannya — dan satu-satunya cara
 * meloloskannya adalah menghapus penjelasan itu, yang jelas bukan tujuannya.
 */
const tampil = kebijakan
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/^\s*\/\/.*$/gm, "");

describe("kebijakan privasi sesuai kenyataan", () => {
  it("menyatakan bahwa aplikasi tidak punya akun", () => {
    expect(tampil).toContain("Aplikasi tidak punya akun");
  });

  it("tidak menjanjikan pendaftaran akun", () => {
    /*
     * Yang dilarang adalah MENJANJIKAN pendaftaran. Kata "membuat akun" sendiri
     * masih muncul — di dalam kalimat yang menyangkalnya ("Anda tidak membuat
     * akun untuk membaca aplikasi ini"). Melarang katanya akan memaksa kami
     * menghapus penyangkalan yang justru informatif. Karena itu yang diperiksa
     * adalah bentuk janjinya.
     */
    expect(tampil).not.toMatch(/kalau anda membuat akun/i);
    expect(tampil).not.toMatch(/sesi berlangsung 30 hari/i);
    /* "daftar" juga berarti *daftar publik* (kata benda), yang sah. Yang
       dilarang adalah kata kerja mengajak mendaftar. */
    expect(tampil).not.toMatch(
      /\bdaftar(lah)?\s+(akun|sekarang|gratis|di sini)\b/i,
    );
    expect(tampil).not.toMatch(/\bmendaftar\b/i);

    /* Dan penyangkalannya harus ada. */
    expect(tampil).toMatch(/tidak membuat akun/i);
  });

  it("menyebut akun pengelola dashboard sebagai-satunya akun", () => {
    expect(tampil).toMatch(/akun pengelola dashboard/);
  });

  it("tidak menyebut kuki pelacak yang tidak ada", () => {
    /* "tidak ada kuki pelacak" adalah pernyataan yang benar dan boleh tetap
       ada; yang dilarang adalah mengaku MEMASANG kuki pelacak. */
    expect(tampil).toMatch(/tidak ada kuki pelacak/i);
    expect(tampil).not.toMatch(/memasang kuki pelacak/i);
  });
});

describe("tidak ada kode akun mati yang kembali", () => {
  it("account-service tidak ada lagi", () => {
    /*
     * 486 baris kode tanpa pemakai, diuji terutama oleh tesnya sendiri —
     * termasuk klaim "sesi 30 hari" yang menjadi sumber kalimat keliru di
     * halaman kebijakan. Menghapusnya lebih jujur daripada memeliharanya.
     */
    expect(existsSync("src/lib/services/account-service.ts")).toBe(false);
    expect(existsSync("src/lib/services/account-service.test.ts")).toBe(false);
    expect(existsSync("src/lib/services/account-reset.test.ts")).toBe(false);
  });

  it("tidak ada kuki sesi warga yang dipasang", () => {
    /* Cookie dashboard (`nf_ops`) tetap dipakai — itu bukan akun warga. */
    const auth = readFileSync("src/lib/ops/auth.ts", "utf8");
    expect(auth).toContain('COOKIE_ADMIN = "nf_ops"');
    expect(auth).not.toContain("nf_sesi");
  });
});
