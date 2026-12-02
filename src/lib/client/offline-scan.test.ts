import { describe, expect, it } from "vitest";
import { readPlantOffline, rankFamiliesOffline, IDENTITY_CEILING } from "./offline-scan";
import { observeLeaf } from "../services/vision";
import { readPlant } from "../services/scan-engine";

/**
 * Uji mode luring.
 *
 * Yang dijaga bukan "adanya fungsi", melainkan satu janji: hasil yang tampil
 * tanpa internet harus SAMA dengan hasil yang tampil dengan internet untuk
 * ciri daun yang sama. Kalau dua implementasi menyimpang, pengguna yang
 * kehilangan sinyal akan melihat kesimpulan berbeda untuk foto yang sama —
 * itu lebih buruk daripada tidak ada jawaban.
 */

function leaf(halfW: number, halfH: number, rgb: [number, number, number]) {
  const w = 320;
  const h = 320;
  const data = new Uint8ClampedArray(w * h * 4).fill(255);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const nx = (x - 160) / halfW;
      const ny = (y - 160) / halfH;
      if (nx * nx + ny * ny > 1) continue;
      const shade = nx * nx + ny * ny < 0.5 ? 1.25 : 1;
      const i = (y * w + x) * 4;
      data[i] = Math.min(255, rgb[0] * shade);
      data[i + 1] = Math.min(255, rgb[1] * shade);
      data[i + 2] = Math.min(255, rgb[2] * shade);
      data[i + 3] = 255;
    }
  }
  return { data, width: w, height: h };
}

describe("mode luring", () => {
  it("memberi golongan teratas dan skor yang sama dengan mesin server", () => {
    for (const [hw, hh] of [
      [46, 130],
      [100, 118],
      [130, 60],
    ] as const) {
      const obs = observeLeaf(leaf(hw, hh, [34, 96, 44]));
      const offline = readPlantOffline(obs);
      const server = readPlant(obs);
      expect(offline.families[0]!.family).toBe(server.families[0]!.family);
      /*
       * Mesin server membulatkan skor ke tiga desimal (`round3`) karena angka
       * itu ikut dikirim lewat JSON; versi luring tidak membulatkan karena
       * tidak pernah meninggalkan peramban. Jadi selisihnya paling banyak
       * setengah satuan desimal ketiga — dan golongannya harus tetap sama.
       */
      expect(Math.abs(offline.families[0]!.score - server.families[0]!.score)).toBeLessThan(
        0.0005,
      );
    }
  });

  it("percaya diri tidak pernah melewati batas yang dijanjikan", () => {
    const obs = observeLeaf(leaf(46, 130, [34, 96, 44]));
    const { confidence } = readPlantOffline(obs);
    expect(confidence).toBeLessThanOrEqual(IDENTITY_CEILING);
    expect(confidence).toBeGreaterThanOrEqual(0);
  });

  it("menyebut golongan, bukan jenis, dan menyertakan jebakannya", () => {
    const obs = observeLeaf(leaf(100, 118, [40, 110, 52]));
    const { families, basis } = readPlantOffline(obs);
    expect(families.length).toBeGreaterThan(1);
    expect(families.length).toBeLessThanOrEqual(4);
    for (const f of families) {
      expect(f.trap.length).toBeGreaterThan(10);
      expect(f.species.every((s) => s.scientificName.length > 3)).toBe(true);
    }
    expect(basis).toMatch(/golongan|jenis/i);
  });

  it("menolak foto yang memang tidak terbaca", () => {
    const blank = {
      data: new Uint8ClampedArray(320 * 320 * 4).fill(255),
      width: 320,
      height: 320,
    };
    expect(() => readPlantOffline(observeLeaf(blank))).toThrow(/daun/i);
  });

  it("tidak pernah membalas dengan daftar kosong", () => {
    const obs = observeLeaf(leaf(90, 90, [70, 120, 60]));
    const ranked = rankFamiliesOffline(obs);
    expect(ranked.length).toBeGreaterThan(0);
    expect(ranked[0]!.species.length).toBeGreaterThan(0);
  });
});
