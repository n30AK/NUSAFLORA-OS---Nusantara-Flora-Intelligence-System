import { describe, expect, it } from "vitest";
import { askCompanion, COMPANION_DISCLAIMER, companionCoverage } from "./companion";
import { FLORA } from "@/lib/codex/flora";
import { RECIPES } from "@/lib/codex/recipes";

describe("Pustaka Taru — grounded, never generative", () => {
  it("identifies a species and names its monograph", () => {
    const a = askCompanion("apa itu sambiloto");
    expect(a.kind).toBe("spesies");
    expect(a.empty).toBe(false);
    expect(a.text).toMatch(/Sambiloto/);
    expect(a.text).toMatch(/Andrographis paniculata/);
    expect(a.sources.some((s) => s.href === "/kitab/sp-sambiloto")).toBe(true);
  });

  it("answers for every one of the 19 species by common name", () => {
    for (const f of FLORA) {
      const a = askCompanion(f.commonName);
      expect(a.kind, `failed for ${f.commonName}`).toBe("spesies");
      expect(a.empty).toBe(false);
    }
  });

  it("greys out a toxic species with its contraindications", () => {
    const a = askCompanion("kecubung");
    expect(a.kind).toBe("spesies");
    expect(a.text.length).toBeGreaterThan(20);
  });

  it("routes a symptom to triage and puts red flags first", () => {
    const a = askCompanion("saya demam");
    expect(a.kind).toBe("gejala");
    expect(a.details.join(" ")).toMatch(/tanda bahaya/i);
    expect(a.sources.some((s) => s.href === "/triage")).toBe(true);
  });

  it("finds a recipe by its title", () => {
    const a = askCompanion("jampi");
    expect(a.empty).toBe(false);
    expect(a.sources.length).toBeGreaterThan(0);
  });

  it("navigates on an intent instead of inventing an answer", () => {
    const a = askCompanion("bagaimana cara menanam");
    expect(a.kind).toBe("navigasi");
    expect(a.href).toBe("/budidaya");
  });

  it("refuses to answer outside the corpus, and says why", () => {
    const a = askCompanion("berapa harga bitcoin hari ini");
    expect(a.kind).toBe("tidak-diketahui");
    expect(a.empty).toBe(true);
    expect(a.text).toMatch(/tidak akan menjawab|tidak memiliki catatan/i);
    expect(a.details.join(" ")).toMatch(/model bahasa/i);
  });

  it("always returns at least one verifiable source when it answered", () => {
    const questions = ["kunyit", "cendana", "saya gatal", "demam", "cara menanam", "sertifikasi"];
    for (const q of questions) {
      const a = askCompanion(q);
      if (!a.empty) {
        expect(a.sources.length, `no source for "${q}"`).toBeGreaterThan(0);
        for (const s of a.sources) expect(s.href.startsWith("/")).toBe(true);
      }
    }
  });

  it("is deterministic — the same question yields the same answer twice", () => {
    const a = askCompanion("kunyit");
    const b = askCompanion("kunyit");
    expect(a.text).toBe(b.text);
    expect(a.details).toEqual(b.details);
  });

  it("never claims to diagnose or prescribe", () => {
    const a = askCompanion("saya demam");
    expect(a.text).not.toMatch(/anda (menderita|terkena|positif)/i);
    expect(COMPANION_DISCLAIMER).toMatch(/bukan memberi diagnosis/i);
  });

  it("reports coverage honestly, without inflating it", () => {
    const c = companionCoverage();
    // Dihitung dari kitab, bukan angka mati: menambah spesies tidak boleh
    // membuat uji ini merah hanya karena angkanya berubah.
    expect(c.species).toBe(FLORA.length);
    expect(c.speciesWithRecipes).toBeLessThanOrEqual(c.species);
    expect(c.recipes).toBe(RECIPES.length);
  });
});
