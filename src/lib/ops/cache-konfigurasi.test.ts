import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

/**
 * NUSAFLORA OS — cache konfigurasi harus dibuang oleh penulisnya.
 *
 * ── APA YANG PERNAH SALAH ─────────────────────────────────────────────────
 * `bacaUbahanMenu()` menyimpan hasilnya satu menit di memori proses supaya
 * tata letak tidak menanyai basis data pada setiap halaman. `lupakanCacheMenu()`
 * ada untuk membuangnya. `hapusMenu()` memanggilnya. `simpanMenu()` TIDAK.
 *
 * Akibatnya: administrator mengubah judul menu, dashboard berkata "disimpan",
 * membuka aplikasi — dan melihat judul lama. Tidak ada galat, tidak ada
 * petunjuk. Satu menit kemudian semuanya benar, yang membuat gejalanya tampak
 * seperti "kadang-kadang". Itu jenis kerusakan yang paling mahal untuk
 * didiagnosis, dan paling mudah dicegah.
 *
 * Uji ini memeriksa PASANGAN: setiap fungsi yang menulis konfigurasi harus
 * membuang cache yang dibaca fungsi pembacanya. Ia tidak menjalankan kode —
 * ia membaca bentuk berkasnya, yang cukup untuk menangkap "lupa memanggil".
 */

const cms = readFileSync("src/lib/ops/cms.ts", "utf8");

/** Badan satu `export async function nama(…) { … }` (kasar, cukup di sini). */
function badan(fn: string): string {
  const i = cms.indexOf(`export async function ${fn}`);
  if (i < 0) return "";
  const j = cms.indexOf("\nexport ", i + 10);
  return cms.slice(i, j < 0 ? undefined : j);
}

describe("menu: penulis membuang cache pembacanya", () => {
  it("simpanMenu membuang cache menu", () => {
    expect(badan("simpanMenu")).toContain("lupakanCacheMenu()");
  });

  it("hapusMenu membuang cache menu", () => {
    expect(badan("hapusMenu")).toContain("lupakanCacheMenu()");
  });

  it("bacaUbahanMenu memang memakai cache — kalau tidak, uji ini sia-sia", () => {
    /* Kalau cache-nya kelak dihapus, uji di atas menjadi tidak bermakna dan
       harus ikut disesuaikan. Uji ini yang memberi tahu. */
    expect(badan("bacaUbahanMenu")).toContain("UMUR_CACHE_MS");
  });
});

describe("korpus: pembacaan tidak di-cache selamanya", () => {
  it("bacaKorpus tidak menyimpan salinan sendiri", () => {
    /*
     * Salinan korpus yang berlaku dipasang tata letak per permintaan. Bila
     * `bacaKorpus` kelak menambah cache-nya sendiri, `segarkan-mirror` dan
     * suntingan dashboard akan memerlukan pembuangan cache kedua yang mudah
     * terlupa — persis kesalahan yang dijaga uji sebelumnya.
     */
    const korpus = readFileSync("src/lib/ops/korpus.ts", "utf8");
    expect(korpus).not.toContain("globalThis");
  });
});
