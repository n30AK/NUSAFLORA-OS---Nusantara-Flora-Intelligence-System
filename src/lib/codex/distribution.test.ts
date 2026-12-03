import { describe, expect, it } from "vitest";
import {
  DISTRIBUTION_CAVEAT,
  DISTRIBUTION_STATS,
  OCCURRENCE,
  PRODUCTION_BY_PROVINCE,
  productionFor,
} from "./distribution";
import { FLORA_BY_ID } from "./flora";

describe("distribution — never publish a number we do not have", () => {
  it("only names real provinces", () => {
    const real = new Set([
      "Jawa Timur",
      "Jawa Tengah",
      "Jawa Barat",
      "DI Yogyakarta",
      "DKI Jakarta",
      "Banten",
      "Sumatera Utara",
      "Sumatera Barat",
      "Kalimantan Timur",
      "Sulawesi Selatan",
      "Bali",
      "Nusa Tenggara Timur",
      "Maluku",
      "Papua",
    ]);
    for (const p of PRODUCTION_BY_PROVINCE) {
      expect(
        real.has(p.province),
        `${p.province} is not a province we verify`,
      ).toBe(true);
    }
  });

  it("attaches a year to every production figure", () => {
    for (const p of PRODUCTION_BY_PROVINCE) {
      expect(p.year).toBeGreaterThanOrEqual(2020);
      expect(p.year).toBeLessThanOrEqual(2025);
    }
  });

  it("attaches a unit to every harvested-area figure", () => {
    for (const p of PRODUCTION_BY_PROVINCE) {
      expect(p.harvestedArea).toMatch(/(ha|m²|pohon|ton)/i);
    }
  });

  it("never publishes a zero or negative area", () => {
    for (const p of PRODUCTION_BY_PROVINCE) {
      const n = Number(p.harvestedArea.replace(/[^\d.]/g, ""));
      expect(n).toBeGreaterThan(0);
    }
  });

  it("only maps occurrence to real species", () => {
    for (const o of OCCURRENCE) {
      for (const id of o.floraIds) {
        expect(
          FLORA_BY_ID[id],
          `${o.province} lists unknown ${id}`,
        ).toBeDefined();
      }
    }
  });

  it("never claims a plant population per region", () => {
    // The whole point of the module: there is no such dataset, so no record
    // may carry a plant-count field. If one is ever added, this fails.
    for (const o of OCCURRENCE) {
      expect(Object.keys(o)).not.toContain("plantCount");
      expect(Object.keys(o)).not.toContain("population");
    }
  });

  it("says out loud that per-regency plant counts do not exist", () => {
    expect(DISTRIBUTION_CAVEAT).toMatch(/tidak ada dataset/i);
    expect(DISTRIBUTION_CAVEAT).toMatch(/tidak menerbitkan/i);
  });

  it("derives stats from the data rather than hard-coding them", () => {
    expect(DISTRIBUTION_STATS.provincesWithProduction).toBe(
      new Set(PRODUCTION_BY_PROVINCE.map((p) => p.province)).size,
    );
    expect(DISTRIBUTION_STATS.latestYear).toBe(
      Math.max(...PRODUCTION_BY_PROVINCE.map((p) => p.year)),
    );
  });

  it("returns nothing rather than guessing for an unmeasured commodity", () => {
    expect(productionFor("Cendana")).toEqual([]);
    expect(productionFor("Anggrek Bulan")).toEqual([]);
  });

  it("finds real rows for a commodity we do have", () => {
    expect(productionFor("Kunyit").length).toBeGreaterThan(0);
  });

  it("marks the least-covered island honestly", () => {
    const papua = OCCURRENCE.find((o) => o.province === "Papua");
    expect(papua).toBeDefined();
    expect(papua!.note).toMatch(/keterbatasan|tipis/i);
  });
});
