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

describe("label sebaran durasi: berkas dan SQL harus sama", () => {
  /*
   * `ringkasanDurasi` punya dua jalur: berkas lokal dan Supabase. Label
   * sebarannya adalah teks yang ditampilkan apa adanya, dan pernah berbeda
   * hanya karena tanda hubung vs tanda pisah en ("10-60" vs "10–60"). Tidak
   * ada data yang salah — tetapi dua bentuk untuk hal yang sama membuat
   * perbandingan label apa pun gagal tanpa suara.
   */
  const LABEL = ["< 10 detik", "10–60 detik", "1–5 menit", "5–15 menit", "> 15 menit"];

  it("jalur berkas memakai kelima label", () => {
    for (const l of LABEL) expect(cms).toContain(`label: "${l}"`);
  });

  it("SQL memakai kelima label yang sama", () => {
    const sql = readFileSync(
      "supabase/migrations/008_purge_benar_dan_tertutup.sql",
      "utf8",
    );
    for (const l of LABEL) expect(sql).toContain(`label', '${l}'`);
  });

  it("tidak ada label bertanda hubung biasa di SQL", () => {
    const sql = readFileSync(
      "supabase/migrations/008_purge_benar_dan_tertutup.sql",
      "utf8",
    );
    expect(sql).not.toMatch(/'10-60 detik'/);
    expect(sql).not.toMatch(/'1-5 menit'/);
    expect(sql).not.toMatch(/'5-15 menit'/);
  });
});
