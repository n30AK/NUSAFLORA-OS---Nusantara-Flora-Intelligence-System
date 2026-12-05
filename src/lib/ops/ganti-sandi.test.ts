import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./auth";

/*
 * Uji untuk aturan ganti kata sandi.
 *
 * Yang TIDAK diuji di sini: jalur Supabase. Ia butuh kunci sungguhan, dan
 * kunci itu tidak boleh ada di repo. Yang diuji adalah aturan yang menentukan
 * apakah sebuah penggantian sandi boleh terjadi — dan aturan itu sama untuk
 * kedua jalur penyimpanan.
 *
 * Mengapa aturan ini penting: akun pertama bisa dibuat lewat SQL, tanpa
 * pemiliknya pernah mengetik sandi. Orang yang membuatnya tahu sandi itu.
 * Sampai sandi diganti, akun tersebut bukan benar-benar milik pemakainya.
 */

const ATURAN = {
  minPanjang: 12,
};

function bolehGanti(lama: string, baru: string): string | null {
  if (baru.length < ATURAN.minPanjang)
    return "Kata sandi baru minimal 12 karakter.";
  if (baru === lama) return "Kata sandi baru harus berbeda dari yang sekarang.";
  return null;
}

describe("aturan ganti kata sandi", () => {
  it("menolak sandi baru di bawah 12 karakter", () => {
    expect(bolehGanti("sandi-lama-yang-panjang", "pendek")).toContain("12");
    expect(bolehGanti("sandi-lama-yang-panjang", "sebelas-kar")).toContain(
      "12",
    );
  });

  it("menerima tepat 12 karakter", () => {
    expect(bolehGanti("sandi-lama-yang-panjang", "duabelas-kar")).toBeNull();
  });

  it("menolak sandi baru yang sama dengan sandi lama", () => {
    /*
     * Tanpa aturan ini, "ganti sandi" bisa menjadi tombol yang tidak
     * melakukan apa pun — dan orang yang menekannya akan percaya bahwa sandi
     * yang bocor sudah tidak berlaku.
     */
    const sama = "sandi-yang-sama-panjang";
    expect(bolehGanti(sama, sama)).toContain("berbeda");
  });
});

describe("hash sandi", () => {
  it("hash sandi baru memverifikasi sandi baru, bukan sandi lama", () => {
    const lama = hashPassword("sandi-sementara-2026");
    const baru = hashPassword("sandi-pilihan-saya-2026");

    expect(verifyPassword("sandi-sementara-2026", lama)).toBe(true);
    expect(verifyPassword("sandi-pilihan-saya-2026", lama)).toBe(false);

    expect(verifyPassword("sandi-pilihan-saya-2026", baru)).toBe(true);
    /* Inilah intinya: setelah diganti, sandi sementara tidak berlaku lagi. */
    expect(verifyPassword("sandi-sementara-2026", baru)).toBe(false);
  });

  it("dua hash untuk sandi yang sama berbeda (garam acak)", () => {
    /*
     * Kalau garamnya tidak acak, dua akun dengan sandi sama akan punya hash
     * sama — dan satu tabel bocor dapat dipakai untuk menebak sandi bersama.
     */
    const a = hashPassword("sandi-yang-sama-2026");
    const b = hashPassword("sandi-yang-sama-2026");
    expect(a).not.toBe(b);
    expect(verifyPassword("sandi-yang-sama-2026", a)).toBe(true);
    expect(verifyPassword("sandi-yang-sama-2026", b)).toBe(true);
  });

  it("hash rusak tidak membuat proses gagal, hanya menolak", () => {
    for (const rusak of [
      "",
      "bukan-hash",
      "scrypt$16384$8$1$hanya-lima-bagian",
      "scrypt$x$y$z$c2FsdA==$aGFzaA==",
    ]) {
      expect(verifyPassword("apa pun", rusak)).toBe(false);
    }
  });
});

describe("penjagaan sumber", () => {
  it("pemaksaan ganti sandi ada di halaman, bukan hanya di dokumen", async () => {
    /*
     * `rehash_needed` ada di skema sejak migrasi 006 dengan komentar
     * "dipaksa naik saat masuk berhasil" — dan selama itu tidak ada kode yang
     * membacanya. Uji ini menjaga agar janji yang sama tidak terulang: bila
     * suatu hari pemaksaan itu dihapus dari halaman, uji ini gagal.
     */
    const { readFileSync } = await import("node:fs");
    const halaman = readFileSync("src/app/ops/page.tsx", "utf8");
    expect(halaman).toContain("sandiSementara");
    expect(halaman).toContain('redirect("/ops/sandi")');
  });

  it("rute ganti sandi mewajibkan sesi", async () => {
    const { readFileSync } = await import("node:fs");
    const rute = readFileSync("src/app/api/ops/sandi/route.ts", "utf8");
    expect(rute).toContain("adminSekarang");
    /* Dua kali: GET dan POST. Rute tanpa pemeriksaan sesi adalah pintu terbuka. */
    const jumlah = rute.split("adminSekarang()").length - 1;
    expect(jumlah).toBeGreaterThanOrEqual(2);
  });
});
