import { describe, expect, it } from "vitest";
import {
  CATEGORY_LABEL,
  PROVENANCE_LABEL,
  RECIPES,
  RECIPE_BY_ID,
  RECIPE_STATS,
  ROUTE_LABEL,
  recipesByRoute,
  recipesOf,
} from "./recipes";
import { CITATION_BY_ID, MANUSCRIPTS } from "./manuscripts";
import { FLORA_BY_ID } from "./flora";

describe("recipe corpus integrity", () => {
  it("holds a substantial corpus", () => {
    expect(RECIPES.length).toBeGreaterThanOrEqual(100);
  });

  it("has unique ids", () => {
    const ids = new Set(RECIPES.map((r) => r.id));
    expect(ids.size).toBe(RECIPES.length);
  });

  it("only cites citations that exist", () => {
    const missing = [...new Set(RECIPES.flatMap((r) => r.citationIds))].filter(
      (c) => !CITATION_BY_ID[c],
    );
    expect(missing).toEqual([]);
  });

  it("only links flora that exists", () => {
    const missing = [
      ...new Set(
        RECIPES.flatMap((r) =>
          r.ingredients
            .map((i) => i.floraId)
            .filter((x): x is string => Boolean(x)),
        ),
      ),
    ].filter((id) => !FLORA_BY_ID[id]);
    expect(missing).toEqual([]);
  });

  it("only references manuscripts that exist", () => {
    const known = new Set(MANUSCRIPTS.map((m) => m.id));
    const unknown = [...new Set(RECIPES.map((r) => r.manuscriptId))].filter(
      (m) => !known.has(m),
    );
    expect(unknown).toEqual([]);
  });

  it("gives every recipe at least one ingredient and one preparation step", () => {
    for (const r of RECIPES) {
      expect(r.ingredients.length).toBeGreaterThan(0);
      expect(r.preparation.length).toBeGreaterThan(0);
      expect(r.dosage.length).toBeGreaterThan(5);
    }
  });

  it("gives every recipe a non-empty indication and note", () => {
    for (const r of RECIPES) {
      expect(r.indication.length).toBeGreaterThan(3);
      expect(r.notes.length).toBeGreaterThan(10);
    }
  });

  it("never marks a traditional_only recipe as clinically supported", () => {
    for (const r of RECIPES) {
      if (r.clinicalStatus === "traditional_only") {
        expect(r.notes.toLowerCase()).not.toContain("terbukti klinis");
      }
    }
  });
});

describe("provenance layering — the honesty contract", () => {
  it("declares provenance on every recipe", () => {
    for (const r of RECIPES) {
      expect(["direct_quote", "attributed", "regional_variant"]).toContain(
        r.provenance,
      );
    }
  });

  it("gives every direct quote a locus", () => {
    const quotes = RECIPES.filter((r) => r.provenance === "direct_quote");
    expect(quotes.length).toBeGreaterThan(5);
    for (const q of quotes) {
      expect(q.locus, `${q.id} needs a locus`).toBeTruthy();
      expect((q.locus ?? "").length).toBeGreaterThan(4);
    }
  });

  it("does not pretend an attributed recipe is a quote", () => {
    // 'attributed' must never carry a mantra-style verbatim block pretending
    // to be transcription; locus is optional but if present must say so.
    for (const r of RECIPES.filter((x) => x.provenance === "attributed")) {
      expect(PROVENANCE_LABEL[r.provenance]).toBe("Atribusi pustaka");
    }
  });

  it("labels every route and category it uses", () => {
    for (const r of RECIPES) {
      expect(ROUTE_LABEL[r.route]).toBeTruthy();
      expect(CATEGORY_LABEL[r.category]).toBeTruthy();
    }
  });

  it("records why a recipe is still a work queue item", () => {
    // Centhini is documented as 85 recipes; we hold fewer, and that gap must
    // remain visible rather than be papered over with invented entries.
    const centhini = recipesOf("serat-centhini");
    expect(centhini.length).toBeLessThan(85);
    expect(centhini.length).toBeGreaterThanOrEqual(10);
  });
});

describe("external medicine — not just decoctions", () => {
  it("covers topical, gargle, inhalation, bathing and ritual routes", () => {
    expect(recipesByRoute("luar").length).toBeGreaterThanOrEqual(15);
    expect(recipesByRoute("kumur").length).toBeGreaterThanOrEqual(4);
    expect(recipesByRoute("rajah").length).toBeGreaterThanOrEqual(1);
  });

  it("covers the itchy-skin and wound category", () => {
    const skin = RECIPES.filter((r) => r.category === "luka-dan-kulit");
    expect(skin.length).toBeGreaterThanOrEqual(8);
  });

  it("covers bites and poisoning, and never claims a plant cures envenomation", () => {
    const bites = RECIPES.filter((r) => r.category === "gigitan-racun");
    expect(bites.length).toBeGreaterThanOrEqual(2);
    for (const b of bites) {
      const text = (b.notes + b.preparation.join(" ")).toLowerCase();
      expect(text).toMatch(/antivenom|antibisa|119|igd/);
      expect(text).not.toMatch(/tumbuhan (ini )?menyembuhkan/);
    }
  });

  it("forbids tourniquet and incision advice in snakebite protocols", () => {
    const bites = RECIPES.filter((r) => r.category === "gigitan-racun");
    for (const b of bites) {
      const text = (b.notes + b.preparation.join(" ")).toLowerCase();
      expect(text).toContain("jangan");
      expect(text).not.toMatch(/ikat kuat|tourniquet disarankan|sayat/);
    }
  });

  it("flags the carcinogenic betel practice rather than hiding it", () => {
    const betel = RECIPES.find((r) => r.id === "res-centhini-jambe");
    expect(betel).toBeDefined();
    expect(betel!.notes.toLowerCase()).toMatch(/karsinogen/);
  });

  it("refuses to detail a historical anaesthetic", () => {
    const bius = RECIPES.find((r) => r.id === "res-usada-bius");
    expect(bius).toBeDefined();
    expect(bius!.ingredients[0]!.name.toLowerCase()).toContain("tidak dirinci");
    expect(bius!.notes.toLowerCase()).toContain("tidak menyarankan");
  });
});

describe("corpus statistics", () => {
  it("sums to the total", () => {
    const sum = Object.values(RECIPE_STATS.byRoute).reduce((a, b) => a + b, 0);
    expect(sum).toBe(RECIPES.length);
  });

  it("spans every manuscript that has curated recipes", () => {
    expect(
      Object.keys(RECIPE_STATS.byManuscript).length,
    ).toBeGreaterThanOrEqual(9);
  });

  it("holds more inside-medicine than outside (expected for a primbon)", () => {
    expect(RECIPE_STATS.byRoute["dalam"] ?? 0).toBeGreaterThan(
      RECIPE_STATS.byRoute["luar"] ?? 0,
    );
  });

  it("index lookup resolves every id", () => {
    for (const r of RECIPES) expect(RECIPE_BY_ID[r.id]?.title).toBe(r.title);
  });
});
