import { describe, expect, it } from "vitest";
import { penelusuranHarian, pertanyaanPenelusuran } from "./penelusuran";
import { RECIPES } from "./recipes";
import { FLORA } from "./flora";

const at = (iso: string) => penelusuranHarian(new Date(`${iso}T00:00:00Z`));

describe("penelusuran harian", () => {
  it("gives the same answer for the same day, always", () => {
    expect(at("2026-12-01")).toEqual(at("2026-12-01"));
  });

  it("moves on across days so the page is not static", () => {
    const a = at("2026-12-01");
    const b = at("2026-12-02");
    expect(JSON.stringify(a)).not.toBe(JSON.stringify(b));
  });

  it("only points at a flora that the recipe actually uses", () => {
    for (let d = 1; d <= 28; d++) {
      const p = at(`2026-12-${String(d).padStart(2, "0")}`);
      if (!p.terhubung) {
        expect(p.floraId).toBeNull();
        continue;
      }
      const resep = RECIPES.find((r) => r.id === p.resepId)!;
      expect(
        resep.ingredients.some((b) => b.floraId === p.floraId),
        `${p.judulResep} does not use ${p.commonName}`,
      ).toBe(true);
    }
  });

  it("says plainly when the pair is not connected", () => {
    for (let d = 1; d <= 28; d++) {
      const p = at(`2026-12-${String(d).padStart(2, "0")}`);
      if (!p.terhubung) {
        expect(p.kaitan).toMatch(/tidak menyebut satu pun|menyesatkan/i);
      } else {
        expect(p.kaitan).toMatch(/salah satu bahan/i);
      }
    }
  });

  it("always names a real recipe from the corpus", () => {
    for (let d = 1; d <= 28; d++) {
      const p = at(`2026-12-${String(d).padStart(2, "0")}`);
      expect(RECIPES.some((r) => r.id === p.resepId)).toBe(true);
      expect(FLORA.some((f) => f.scientificName === p.scientificName)).toBe(
        true,
      );
    }
  });

  it("connects on most days, so the feature is not mostly noise", () => {
    let linked = 0;
    for (let d = 1; d <= 28; d++)
      if (at(`2026-12-${String(d).padStart(2, "0")}`).terhubung) linked++;
    expect(linked).toBeGreaterThanOrEqual(14);
  });

  it("asks a question whose answer is actually in the corpus", () => {
    const q = pertanyaanPenelusuran(new Date("2026-12-01T00:00:00Z"));
    expect(q.jawabanAda).toBe(true);
    expect(q.q.length).toBeGreaterThan(20);
  });

  it("has no streak, badge, or loss-aversion language", () => {
    for (let d = 1; d <= 10; d++) {
      const p = at(`2026-12-${String(d).padStart(2, "0")}`);
      const all = `${p.kaitan} ${p.judulResep}`;
      expect(all).not.toMatch(/streak|kalah|jangan sampai|beruntun|lencana/i);
    }
  });
});
