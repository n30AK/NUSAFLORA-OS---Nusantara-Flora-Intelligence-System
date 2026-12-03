import { describe, expect, it } from "vitest";
import {
  AGRONOMY,
  AGRONOMY_BY_ID,
  CULTIVATION_STATS,
  uncultivatedFlora,
} from "./cultivation";
import { FLORA_BY_ID, FLORA } from "./flora";
import { CITATION_BY_ID } from "./manuscripts";

describe("cultivation corpus — agronomy that a farmer can act on", () => {
  it("only documents species that exist in the flora register", () => {
    for (const a of AGRONOMY) {
      expect(
        FLORA_BY_ID[a.floraId],
        `${a.floraId} is not a real species`,
      ).toBeDefined();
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
        expect(
          CITATION_BY_ID[cid],
          `${a.floraId} cites unknown ${cid}`,
        ).toBeDefined();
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
    // Annuals must fruit within ~13 months. Perennial trees and shrubs take
    // years — but nothing in this corpus is a multi-decade crop EXCEPT the
    // timber/essential-oil species, whose windows are stated deliberately.
    const LONG_CYCLE = new Set([
      "sp-cendana",
      "sp-jati",
      "sp-kayu-manis",
      "sp-pule",
      "sp-pala",
    ]);
    for (const a of AGRONOMY) {
      if (!a.harvestDays) continue;
      expect(a.harvestDays.min).toBeLessThanOrEqual(a.harvestDays.max);
      if (LONG_CYCLE.has(a.floraId)) {
        expect(a.harvestDays.max).toBeLessThanOrEqual(10950); // < 30 years
      } else {
        expect(a.harvestDays.max).toBeLessThanOrEqual(1460); // < 4 years
      }
    }
  });

  it("never hides a long payback period from the farmer", () => {
    // A 15-year crop presented without warning is an economic hazard.
    for (const a of AGRONOMY) {
      if (!a.harvestDays || a.harvestDays.max < 1825) continue;
      const disclosed = a.pitfalls.some((p) =>
        /tahun|jangka panjang|arus kas|insentif/i.test(p),
      );
      expect(
        disclosed,
        `${a.floraId} has a long cycle with no payback warning`,
      ).toBe(true);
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
    // spacing may be null, but if present it must name a real measurement.
    // An explicit do-not-cultivate record is exempt: there is no spacing for a
    // plant you are being told not to plant.
    for (const a of AGRONOMY) {
      if (a.spacing === null) continue;
      expect(a.spacing).toMatch(/\d/);
    }
    for (const a of AGRONOMY) {
      if (a.doNotCultivate) expect(a.spacing).toBeNull();
    }
  });

  it("states why a species must not be cultivated", () => {
    const discouraged = AGRONOMY.filter((a) => a.doNotCultivate);
    for (const a of discouraged) {
      expect(a.doNotCultivate!.reason.length).toBeGreaterThan(40);
      expect(a.pitfalls.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("reports which species still lack a guide instead of hiding them", () => {
    // The invariant is arithmetic, not "there must be gaps": any species
    // without a record must be reported, and coverage must be exact.
    const missing = uncultivatedFlora(FLORA);
    expect(missing.length).toBe(FLORA.length - AGRONOMY.length);
    expect(missing.every((f) => !AGRONOMY_BY_ID[f.id])).toBe(true);
  });

  it("reports its own coverage honestly", () => {
    expect(CULTIVATION_STATS.documented).toBe(AGRONOMY.length);
    expect(CULTIVATION_STATS.total).toBe(FLORA.length);
    expect(CULTIVATION_STATS.documented).toBeLessThanOrEqual(
      CULTIVATION_STATS.total,
    );
  });

  it("surfaces do-not-cultivate species instead of burying them", () => {
    expect(CULTIVATION_STATS.discouraged.length).toBeGreaterThan(0);
    for (const id of CULTIVATION_STATS.discouraged) {
      expect(AGRONOMY_BY_ID[id]?.doNotCultivate).toBeDefined();
    }
  });

  it("separates short-cycle crops from timber so the headline stat is meaningful", () => {
    const s = CULTIVATION_STATS;
    expect(s.shortCycleRangeDays).not.toBeNull();
    // A 30-year tree must not be allowed to define the "seasons" range.
    expect(s.shortCycleRangeDays!.max).toBeLessThanOrEqual(730);
    expect(s.shortCycleRangeDays!.max).toBeLessThan(s.harvestRangeDays!.max);
  });

  it("tallies difficulty consistently", () => {
    const sum = Object.values(CULTIVATION_STATS.byDifficulty).reduce(
      (a, b) => a + b,
      0,
    );
    expect(sum).toBe(AGRONOMY.length);
  });

  it("keeps the lookup table in sync with the array", () => {
    expect(Object.keys(AGRONOMY_BY_ID).length).toBe(AGRONOMY.length);
  });
});
