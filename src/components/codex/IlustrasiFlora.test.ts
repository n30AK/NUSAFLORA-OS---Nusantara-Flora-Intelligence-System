import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { bolehTampilIlustrasi } from "./IlustrasiFlora";

/**
 * NUSAFLORA OS — uji ilustrasi flora.
 *
 * Ini bukan uji tampilan. Yang dikunci di sini adalah janji keselamatan:
 * gambar flora di aplikasi ini adalah REKONSTRUKSI dari data morfologi, bukan
 * foto spesimen, dan pembaca harus selalu dapat membedakan keduanya.
 *
 * Kalau uji ini dilonggarkan, yang terjadi bukan sekadar tampilan jelek —
 * orang bisa memakai ilustrasi yang salah bentuk untuk mengenali tanaman
 * obat. Itu alasan `media.ts` menulis larangannya dengan huruf kapital.
 */

const BERKAS = "src/components/codex/IlustrasiFlora.tsx";

describe("label ilustrasi tidak dapat dilepas", () => {
  it("komponen selalu merender lencana 'Ilustrasi sintetis'", () => {
    const src = readFileSync(join(process.cwd(), BERKAS), "utf8");
    expect(src).toContain("Ilustrasi sintetis");
    // Tidak boleh ada prop yang mematikan label itu.
    expect(src).not.toMatch(/tanpaLabel|showLabel|hideLabel|label\?:/);
  });

  it("alt menyebut 'Bukan foto spesimen'", () => {
    const src = readFileSync(join(process.cwd(), BERKAS), "utf8");
    expect(src).toContain("Bukan foto spesimen");
  });

  it("berkas gambar diberi awalan ilustrasi-, bukan foto-", () => {
    const daftar = readdirSync(join(process.cwd(), "public/img/flora"));
    expect(daftar.length).toBeGreaterThan(0);
    for (const f of daftar) {
      expect(f.startsWith("ilustrasi-"), `nama berkas menyesatkan: ${f}`).toBe(true);
    }
  });

  it("setiap spesies di korpus punya ilustrasi", () => {
    const korpus = readFileSync(join(process.cwd(), "src/lib/codex/flora.ts"), "utf8");
    const id = [...korpus.matchAll(/id: "(sp-[a-z-]+)"/g)].map((m) => m[1]!);
    const ada = new Set(
      readdirSync(join(process.cwd(), "public/img/flora")).map((f) => f.replace("ilustrasi-", "").replace(".svg", "")),
    );
    const hilang = id.filter((i) => !ada.has(i));
    expect(hilang, `spesies tanpa ilustrasi: ${hilang.join(", ")}`).toEqual([]);
  });

  it("hanya boleh tampil di kartu dan hero, tidak di dosis atau keselamatan", () => {
    expect(bolehTampilIlustrasi("kartu")).toBe(true);
    expect(bolehTampilIlustrasi("hero")).toBe(true);
    expect(bolehTampilIlustrasi("dosis")).toBe(false);
    expect(bolehTampilIlustrasi("keselamatan")).toBe(false);
  });
});
