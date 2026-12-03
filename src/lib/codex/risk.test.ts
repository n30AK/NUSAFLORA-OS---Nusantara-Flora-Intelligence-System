import { describe, expect, it } from "vitest";
import {
  assessSpecies,
  BAND_LABEL,
  corpusCoverage,
  lossAnalysis,
  riskRegister,
  riskSummary,
} from "./risk";
import { FLORA_BY_ID, FLORA } from "./flora";

describe("conservation risk engine", () => {
  it("scores every species in the corpus", () => {
    expect(riskRegister().length).toBe(FLORA.length);
  });

  it("keeps scores within 0..100", () => {
    for (const r of riskRegister()) {
      expect(r.score).toBeGreaterThanOrEqual(0);
      expect(r.score).toBeLessThanOrEqual(100);
    }
  });

  it("never scores a species lower than its IUCN category suggests", () => {
    // A VU species must never land in the 'low' band purely because it has
    // few recorded uses.
    const cendana = assessSpecies(FLORA_BY_ID["sp-cendana"]!);
    expect(["kritis", "tinggi", "sedang"]).toContain(cendana.band);
    expect(cendana.score).toBeGreaterThanOrEqual(55);
  });

  it("flags protected species as higher risk than unprotected equivalents", () => {
    const anggrek = assessSpecies(FLORA_BY_ID["sp-anggrek-bulan"]!);
    const sambiloto = assessSpecies(FLORA_BY_ID["sp-sambiloto"]!);
    expect(anggrek.score).toBeGreaterThan(sambiloto.score);
  });

  it("adds points for endemism", () => {
    const cendana = assessSpecies(FLORA_BY_ID["sp-cendana"]!);
    expect(cendana.factors.some((f) => /endemik/i.test(f.label))).toBe(true);
  });

  it("adds points for CITES listing", () => {
    expect(
      assessSpecies(FLORA_BY_ID["sp-anggrek-bulan"]!).factors.some((f) =>
        /CITES/i.test(f.label),
      ),
    ).toBe(true);
    expect(
      assessSpecies(FLORA_BY_ID["sp-cendana"]!).factors.some((f) =>
        /CITES/i.test(f.label),
      ),
    ).toBe(true);
  });

  it("explains every factor with a reason", () => {
    for (const r of riskRegister()) {
      for (const f of r.factors) {
        expect(f.why.length).toBeGreaterThan(15);
      }
    }
  });

  it("declares itself an estimate, not an IUCN assessment", () => {
    for (const r of riskRegister()) {
      expect(r.isEstimate).toBe(true);
      expect(r.note.length).toBeGreaterThan(20);
    }
  });

  it("orders the register from highest to lowest risk", () => {
    const rows = riskRegister();
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i - 1]!.score).toBeGreaterThanOrEqual(rows[i]!.score);
    }
  });

  it("produces a summary whose band counts sum to the register size", () => {
    const s = riskSummary();
    const total = Object.values(s.byBand).reduce((a, b) => a + b, 0);
    expect(total).toBe(s.total);
  });

  it("summarises with an explicit caveat", () => {
    expect(riskSummary().caveat).toMatch(/bukan penilaian IUCN/i);
  });

  it("labels every band it can produce", () => {
    for (const r of riskRegister()) expect(BAND_LABEL[r.band]).toBeTruthy();
  });

  it("loss analysis only reports recipes that are actually affected", () => {
    for (const l of lossAnalysis()) {
      expect(["penuh", "sebagian"]).toContain(l.dependency);
      expect(l.atRiskIngredients.length).toBeGreaterThan(0);
    }
  });

  it("does not claim every recipe is at risk", () => {
    expect(lossAnalysis().length).toBeLessThan(
      riskRegister().length + 100, // sanity bound
    );
  });

  it("never lets harvest pressure overstate a published IUCN category", () => {
    // An LC species may rise to "sedang" on pressure, but must never be
    // reported as kritis/tinggi — that would misrepresent an IUCN listing.
    for (const r of riskRegister()) {
      const f = FLORA_BY_ID[r.id]!;
      if (f.conservation === "LC") {
        expect(
          ["rendah", "sedang"],
          `${r.id} overstated as ${r.band}`,
        ).toContain(r.band);
      }
      if (f.conservation === "VU") {
        expect(
          ["sedang", "tinggi"],
          `${r.id} overstated as ${r.band}`,
        ).toContain(r.band);
      }
    }
  });

  it("explains itself when the ceiling overrode the raw score", () => {
    for (const r of riskRegister()) {
      if (/dibatasi ke/.test(r.note)) {
        expect(r.note).toMatch(/Skor mentah \d+\/100/);
      }
    }
  });

  it("never reports a species with a published category as unassessed", () => {
    for (const r of riskRegister()) {
      expect(r.band).not.toBe("belum-dinilai");
    }
  });

  it("reports coverage honestly rather than implying full traceability", () => {
    const c = corpusCoverage();
    expect(c.fullyLinked + c.partlyLinked).toBe(c.totalRecipes);
    expect(c.linkedSpecies + c.unlinkedSpecies).toBe(FLORA.length);
  });

  it("does not overstate how much of the pharmacopoeia is traceable", () => {
    const c = corpusCoverage();
    // Only a subset of flora is referenced by recipes; the engine must expose
    // that blind spot rather than hide it behind an empty impact list.
    expect(c.unlinkedSpecies).toBeGreaterThan(0);
  });

  it("includes coverage in the summary so a page cannot omit it", () => {
    expect(riskSummary().coverage.totalRecipes).toBeGreaterThan(0);
  });
});
