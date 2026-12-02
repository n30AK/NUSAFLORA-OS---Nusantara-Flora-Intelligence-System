import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DRUG_GROUPS, DRUG_PRESETS } from "./drug-groups";

/**
 * NUSAFLORA OS — uji daftar golongan obat.
 *
 * Daftar ini pernah bercabang dua: halaman Cek Interaksi punya enam obat,
 * halaman Herba-Scan punya empat, dan isinya berbeda. Uji ini menjaga agar
 * hal itu tidak terulang, dan menjaga agar daftar tidak diam-diam berisi
 * nasihat medis yang bukan urusannya.
 */
describe("golongan obat", () => {
  it("tidak punya obat ganda antarkelompok", () => {
    expect(new Set(DRUG_PRESETS).size).toBe(DRUG_PRESETS.length);
  });

  it("setiap kelompok berisi dan bernama", () => {
    for (const g of DRUG_GROUPS) {
      expect(g.grup.length).toBeGreaterThan(3);
      expect(g.obat.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("cukup banyak untuk menutup obat yang paling sering ditanyakan", () => {
    // Enam terlalu sedikit: pengguna pengencer darah sering tidak menemukan
    // obatnya lalu berhenti memeriksa.
    expect(DRUG_PRESETS.length).toBeGreaterThanOrEqual(24);
  });

  it("tidak memuat dosis atau angka miligram", () => {
    // Daftar ini hanya nama. Begitu ada "500 mg" di sini, ia berubah menjadi
    // nasihat medis yang tidak diperiksa siapa pun.
    for (const d of DRUG_PRESETS) {
      expect(d, `dosis bocor ke daftar: ${d}`).not.toMatch(/\d+\s*(mg|ml|gram|g)\b/i);
    }
  });

  it("halaman scan dan interaksi memakai daftar yang sama, bukan salinan", () => {
    // Kedua halaman harus mengimpor dari satu berkas. Salinan lokal dengan
    // nama DRUG_PRESETS di dalam halaman berarti pemisahan diam-diam.
    for (const berkas of ["src/app/scan/ScanClient.tsx", "src/app/interaksi/InteraksiClient.tsx"]) {
      const src = readFileSync(join(process.cwd(), berkas), "utf8");
      expect(src, `${berkas} menyalin daftar obat`).not.toMatch(/const\s+DRUG_PRESETS\s*=/);
      expect(src, `${berkas} tidak memakai sumber tunggal`).toContain("@/lib/domain/drug-groups");
    }
  });
});
