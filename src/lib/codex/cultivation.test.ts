import { describe, expect, it } from "vitest";
import { AGRONOMY, AGRONOMY_BY_ID, CULTIVATION_STATS, uncultivatedFlora } from "./cultivation";
import { FLORA_BY_ID, FLORA } from "./flora";
import { CITATION_BY_ID } from "./manuscripts";

describe("cultivation corpus — agronomy that a farmer can act on", () => {
  it("only documents species that exist in the flora register", () => {
    for (const a of AGRONOMY) {
      expect(FLORA_BY_ID[a.floraId], `${a.floraId} is not a real species`).toBeDefined();
    }
  });

  it("has no duplicate species", () => {
    const ids = AGRONOMY.map((a) => a.floraId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("cites at least one real source for every record", () => {
    for (const a of AGRONOMY) {
      expect(a.citationIds.length).toBeGreaterThan(0);
      for (const cid of a.citationIds) {
        expect(CITATION_BY_ID[cid], `${a.floraId} cites unknown ${cid}`).toBeDefined();
      }
    }
  });

  it("never records an altitude range that is inverted or empty", () => {
    for (const a of AGRONOMY) {
      if (!a.altitude) continue;
      expect(a.altitude.max).toBeGreaterThan(a.altitude.min);
    }
  });

  it("never records an inverted harvest window", () => {
    for (const a of AGRONOMY) {
      if (!a.harvestDays) continue;
      expect(a.harvestDays.max).toBeGreaterThanOrEqual(a.harvestDays.min);
      expect(a.harvestDays.min).toBeGreaterThan(0);
    }
  });

  it("keeps every harvest window physically plausible", () => {
    for (const a of AGRONOMY) {
      if (!a.harvestDays) continue;
      expect(a.harvestDays.max).toBeLessThanOrEqual(400); // < ~13 months
    }
  });

  it("states at least two real failure modes per species", () => {
    for (const a of AGRONOMY) {
      expect(a.pitfalls.length).toBeGreaterThanOrEqual(2);
      for (const p of a.pitfalls) expect(p.length).toBeGreaterThan(25);
    }
  });

  it("always explains post-harvest handling", () => {
    for (const a of AGRONOMY) expect(a.postHarvest.length).toBeGreaterThan(15);
  });

  it("never leaves spacing blank without the UI being able to say so", () => {
    // spacing may be null, but if present it must name a real measurement
    for (const a of AGRONOMY) {
      if (a.spacing === null) continue;
      expect(a.spacing).toMatch(/\d/);
    }
  });

  it("reports which species still lack a guide instead of hiding them", () => {
    const missing = uncultivatedFlora(FLORA);
    expect(missing.length).toBe(FLORA.length - AGRONOMY.length);
    expect(missing.length).toBeGreaterThan(0);
  });

  it("does not claim to cover the whole register", () => {
    expect(CULTIVATION_STATS.documented).toBeLessThan(CULTIVATION_STATS.total);
  });

  it("tallies difficulty consistently", () => {
    const sum = Object.values(CULTIVATION_STATS.byDifficulty).reduce((a, b) => a + b, 0);
    expect(sum).toBe(AGRONOMY.length);
  });

  it("keeps the lookup table in sync with the array", () => {
    expect(Object.keys(AGRONOMY_BY_ID).length).toBe(AGRONOMY.length);
  });
});
