import { describe, expect, it } from "vitest";
import { RECIPES } from "./recipes";
import { FLORA } from "./flora";

/*
 * Bahan resep yang sebenarnya ada di korpus tidak boleh dibiarkan tanpa
 * `floraId`.
 *
 * Ini pernah terjadi: tujuh entri "Kunyit" ditulis `[null, "Kunyit", ...]`
 * padahal `sp-kunyit` ada dan berfoto. Halaman resep lalu tampil tanpa gambar
 * apa pun — dan tidak ada yang gagal, jadi tidak ada yang tahu.
 *
 * Uji ini menangkap kebocoran itu pada tingkat data, bukan tampilan.
 */
describe("keterkaitan bahan resep ke korpus flora", () => {
  it("setiap bahan yang namanya cocok dengan flora korpus punya floraId", () => {
    const peta = new Map<string, string>();
    for (const f of FLORA) {
      peta.set(f.commonName.toLowerCase(), f.id);
      for (const n of f.localNames ?? []) {
        const kunci = String(n).toLowerCase();
        if (!peta.has(kunci)) peta.set(kunci, f.id);
      }
    }

    /*
     * Pengecualian yang disengaja, bukan yang terlupa.
     *
     * `res-tibb-kapulaga` menyebut "Kapulaga — Elettaria cardamomum". Korpus
     * memuat `sp-kapulaga` = Amomum compactum, spesies berbeda. Menautkannya
     * akan menampilkan foto tanaman lain di bawah nama ini.
     */
    const dikecualikan = new Set(["res-tibb-kapulaga: Kapulaga"]);

    const bocor: string[] = [];
    for (const r of RECIPES) {
      for (const i of r.ingredients) {
        if (i.floraId) continue;
        const cocok = peta.get(i.name.toLowerCase().trim());
        if (!cocok) continue;
        if (dikecualikan.has(`${r.id}: ${i.name}`)) continue;
        bocor.push(`${r.id}: "${i.name}" seharusnya ${cocok}`);
      }
    }
    expect(bocor).toEqual([]);
  });

  it("floraId yang dipakai benar-benar ada di korpus", () => {
    const id = new Set(FLORA.map((f) => f.id));
    const asing: string[] = [];
    for (const r of RECIPES) {
      for (const i of r.ingredients) {
        if (i.floraId && !id.has(i.floraId)) {
          asing.push(`${r.id}: ${i.floraId}`);
        }
      }
    }
    expect(asing).toEqual([]);
  });
});
