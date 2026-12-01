import { describe, expect, it } from "vitest";
import { cariKorpus } from "./cari";

const judul = (q: string) => cariKorpus(q).map((h) => h.judul);

describe("pencarian korpus", () => {
  it("finds a species by its common name", () => {
    expect(judul("kunyit")).toContain("Kunyit");
  });

  it("finds a species by scientific name", () => {
    const h = cariKorpus("Andrographis");
    expect(h.length).toBeGreaterThan(0);
    expect(h[0]!.jenis).toBe("spesies");
  });

  it("finds recipes by the complaint they treat", () => {
    expect(cariKorpus("demam").some((h) => h.jenis === "resep")).toBe(true);
  });

  it("finds manuscripts by title", () => {
    const h = cariKorpus("Centhini");
    expect(h.some((x) => x.jenis === "naskah")).toBe(true);
  });

  it("requires every word to match — no OR inflation", () => {
    const dua = cariKorpus("kunyit Centhini");
    /* Both must genuinely appear; the result must not be the union. */
    for (const h of dua) {
      expect(h.cocokDi.length).toBeGreaterThan(0);
    }
    expect(dua.length).toBeLessThanOrEqual(cariKorpus("kunyit").length);
  });

  it("returns nothing for a word outside the corpus, rather than a near-miss", () => {
    expect(cariKorpus("xyzzy")).toEqual([]);
    expect(cariKorpus("quantum")).toEqual([]);
  });

  it("ignores queries shorter than a meaningful word", () => {
    expect(cariKorpus("a")).toEqual([]);
    expect(cariKorpus("")).toEqual([]);
    expect(cariKorpus("  ?? ")).toEqual([]);
  });

  it("is case and punctuation insensitive", () => {
    expect(judul("KUNYIT,")).toEqual(judul("kunyit"));
  });

  it("ranks a name match above an incidental body mention", () => {
    const h = cariKorpus("sambiloto");
    expect(h[0]!.judul).toBe("Sambiloto");
  });

  it("explains where each hit matched, so the score is inspectable", () => {
    for (const h of cariKorpus("kunyit")) {
      expect(h.cocokDi.length).toBeGreaterThan(0);
      expect(h.skor).toBeGreaterThan(0);
    }
  });

  it("never returns a href that is not an internal corpus route", () => {
    for (const h of cariKorpus("jahe")) {
      expect(h.href).toMatch(/^\/(kitab|resep|naskah)\//);
    }
  });

  it("returns results sorted by score", () => {
    const h = cariKorpus("jahe");
    for (let i = 1; i < h.length; i++) {
      expect(h[i - 1]!.skor).toBeGreaterThanOrEqual(h[i]!.skor);
    }
  });
});
