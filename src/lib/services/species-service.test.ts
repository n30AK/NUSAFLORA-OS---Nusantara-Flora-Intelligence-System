import { describe, expect, it } from "vitest";
import {
  countByKingdom,
  getSpecies,
  listForCuration,
  listPublished,
  normalise,
  scoreSpecies,
  searchSpecies,
} from "./species-service";
import { SPECIES_CATALOGUE, SPECIES_DRAFTS, SPECIES_SEED } from "@/lib/domain/species";

describe("normalise", () => {
  it("strips diacritics and case", () => {
    expect(normalise("Kunýít")).toBe("kunyit");
    expect(normalise("  JAHE  ")).toBe("jahe");
  });
});

describe("listPublished", () => {
  it("returns only published records", () => {
    const published = listPublished();
    expect(published.length).toBeGreaterThanOrEqual(8);
    expect(published.every((s) => s.verificationStatus === "published")).toBe(true);
  });

  it("never leaks drafts/in-review records", () => {
    const ids = new Set(listPublished().map((s) => s.id));
    for (const draft of SPECIES_DRAFTS) expect(ids.has(draft.id)).toBe(false);
  });

  it("curation view includes every record", () => {
    expect(listForCuration().length).toBe(
      SPECIES_CATALOGUE.length + SPECIES_DRAFTS.length,
    );
  });
});

describe("getSpecies", () => {
  it("finds a published species by id", () => {
    expect(getSpecies("sp-sambiloto")?.scientificName).toBe("Andrographis paniculata");
  });

  it("returns undefined for drafts", () => {
    expect(getSpecies(SPECIES_DRAFTS[0]!.id)).toBeUndefined();
  });
});

describe("searchSpecies", () => {
  it("ranks exact common names first", () => {
    const res = searchSpecies("kunyit");
    expect(res[0]?.id).toBe("sp-kunyit");
  });

  it("matches scientific names", () => {
    expect(searchSpecies("andrographis")[0]?.id).toBe("sp-sambiloto");
  });

  it("matches local/Javanese names", () => {
    expect(searchSpecies("sambiroto")[0]?.id).toBe("sp-sambiloto");
    expect(searchSpecies("kunir")[0]?.id).toBe("sp-kunyit");
  });

  it("is case and diacritic insensitive", () => {
    expect(searchSpecies("KUNYIT")[0]?.id).toBe("sp-kunyit");
  });

  it("filters by kingdom", () => {
    const venenum = searchSpecies("", { kingdom: "venenum" });
    expect(venenum.length).toBeGreaterThan(0);
    expect(venenum.every((s) => s.kingdoms.includes("venenum"))).toBe(true);
  });

  it("returns everything (bounded) for an empty query", () => {
    expect(searchSpecies("").length).toBe(listPublished().length);
  });

  it("returns [] for gibberish", () => {
    expect(searchSpecies("zzzqqq")).toEqual([]);
  });

  it("honours and clamps the limit", () => {
    expect(searchSpecies("", { limit: 2 })).toHaveLength(2);
    expect(searchSpecies("", { limit: 10_000 }).length).toBeLessThanOrEqual(50);
  });
});

describe("scoreSpecies", () => {
  it("scores exact > prefix > contains > none", () => {
    const kunyit = getSpecies("sp-kunyit")!;
    expect(scoreSpecies(kunyit, "kunyit")).toBe(100);
    expect(scoreSpecies(kunyit, "kun")).toBe(80);
    expect(scoreSpecies(kunyit, "nyit")).toBe(60);
    expect(scoreSpecies(kunyit, "xyz")).toBe(0);
  });
});

describe("countByKingdom", () => {
  it("counts every kingdom key", () => {
    const counts = countByKingdom();
    expect(Object.keys(counts)).toHaveLength(7);
    expect(counts.medika).toBeGreaterThan(0);
    expect(counts.venenum).toBeGreaterThan(0);
  });

  it("total membership equals species-kingdom pairs (not species)", () => {
    const total = Object.values(countByKingdom()).reduce((a, b) => a + b, 0);
    const pairs = listPublished().reduce((a, s) => a + s.kingdoms.length, 0);
    expect(total).toBe(pairs);
  });
});

describe("data quality of the unified catalogue", () => {
  it("every species has a unique id and a semantic version", () => {
    const ids = new Set(SPECIES_CATALOGUE.map((s) => s.id));
    expect(ids.size).toBe(SPECIES_CATALOGUE.length);
    for (const s of SPECIES_CATALOGUE) expect(s.version).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("merges the codex into the seed without dropping seed detail", () => {
    const ids = new Set(SPECIES_CATALOGUE.map((s) => s.id));
    for (const s of SPECIES_SEED) expect(ids.has(s.id)).toBe(true);
    expect(SPECIES_CATALOGUE.length).toBeGreaterThan(SPECIES_SEED.length);
  });

  it("covers all seven kingdoms", () => {
    const kingdoms = new Set(SPECIES_CATALOGUE.flatMap((s) => s.kingdoms));
    expect(kingdoms.size).toBe(7);
  });

  it("every species declares an image alt text (a11y)", () => {
    for (const s of SPECIES_CATALOGUE) expect(s.imageAlt.length).toBeGreaterThan(10);
  });

  it("every species lists at least one part used", () => {
    for (const s of SPECIES_CATALOGUE) expect(s.partUsed.length).toBeGreaterThan(0);
  });
});
