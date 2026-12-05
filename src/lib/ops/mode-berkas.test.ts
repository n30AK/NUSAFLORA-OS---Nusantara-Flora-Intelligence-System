import { describe, expect, it } from "vitest";
import { modeRepo, peringatanMode } from "./repo";

/*
 * Dashboard punya dua jalur penyimpanan: Supabase (produksi) dan berkas JSON
 * (pengembangan luring). Keduanya sah — tetapi hanya salah satu yang bertahan
 * setelah penerapan.
 *
 * Bahayanya bukan pada mode berkas itu sendiri. Bahayanya ada pada campuran:
 * skrip pembuat akun menulis ke Supabase, lalu server dijalankan TANPA kunci
 * dan diam-diam membaca berkas kosong. Akunnya "ada" tetapi login gagal tanpa
 * sebab yang terlihat; atau lebih buruk, akun uji lokal malah lolos masuk ke
 * dashboard yang mengaku produksi.
 *
 * `peringatanMode()` membuat keadaan itu tidak mungkin dilewati tanpa kata.
 * Uji ini menjaga agar peringatannya tidak pernah dikosongkan — peringatan
 * yang kosong sama saja dengan tidak ada peringatan.
 */
describe("peringatanMode", () => {
  it("menyebut nama variabel yang harus diisi saat tidak ada kunci", () => {
    const p = peringatanMode(null);
    expect(p).not.toBeNull();
    if (p === null) throw new Error("peringatan kosong");
    expect(p).toContain("SUPABASE_SERVICE_ROLE_KEY");
    // Harus menyebut akibatnya, bukan hanya keadaannya.
    expect(p.toLowerCase()).toContain("berkas");
  });

  it("diam saat mode Supabase", () => {
    expect(peringatanMode("supabase")).toBeNull();
  });

  it("mode ditentukan sekali saat modul dimuat, bukan per permintaan", () => {
    /*
     * `KUNCI_SB` adalah `const` tingkat modul. Artinya mengubah
     * `process.env.SUPABASE_SERVICE_ROLE_KEY` SETELAH server berjalan tidak
     * mengubah mode — dan itu memang yang diinginkan: mode yang berganti di
     * tengah jalan berarti sebagian permintaan menulis ke basis data dan
     * sebagian lain ke berkas, tanpa cara mengetahui yang mana.
     *
     * Konsekuensi yang perlu diketahui siapa pun yang menerapkan ini: kunci
     * harus sudah ada SEBELUM `next start`, bukan sesudahnya.
     */
    const pertama = modeRepo();
    process.env.SUPABASE_SERVICE_ROLE_KEY = "kunci-yang-dipasang-terlambat";
    try {
      expect(modeRepo()).toBe(pertama);
    } finally {
      delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    }
  });
});
