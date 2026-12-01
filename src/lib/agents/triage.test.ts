import { describe, expect, it } from "vitest";
import { TRIAGE_NODES, TRIAGE_SYMPTOMS, triage } from "./triage";

describe("triage — safety ordering", () => {
  it("gives every node at least two red flags", () => {
    for (const n of TRIAGE_NODES) {
      expect(n.redFlags.length).toBeGreaterThanOrEqual(2);
      expect(n.advice.length).toBeGreaterThan(20);
    }
  });

  it("always includes a universal emergency flag", () => {
    for (const n of TRIAGE_NODES) {
      const hasUniversal = n.redFlags.some((f) => /119|kejang|tidak sadar/i.test(f.action + f.sign));
      expect(hasUniversal, `${n.id} lacks an emergency flag`).toBe(true);
    }
  });

  it("cites a basis for every red flag", () => {
    for (const n of TRIAGE_NODES) {
      for (const f of n.redFlags) {
        expect(f.basis.length).toBeGreaterThan(4);
      }
    }
  });

  it("blocks infants for fever — the highest-mortality group", () => {
    const r = triage("demam", "bayi");
    expect(r.blocked).toBe(true);
    expect(r.recipes).toEqual([]);
    expect(r.advice).toMatch(/bayi|kegawatan/i);
  });

  it("blocks topical remedies for infants with rash", () => {
    const r = triage("gatal", "bayi");
    expect(r.blocked).toBe(true);
    expect(r.recipes).toEqual([]);
  });

  it("does not block adults for the same symptoms", () => {
    const r = triage("demam", "dewasa");
    expect(r.blocked).toBe(false);
  });

  it("matches a snakebite query to the bite node and lists protocols", () => {
    const r = triage("digigit ular");
    expect(r.node?.id).toBe("tri-gigitan");
    expect(r.redFlags.some((f) => /antivenom|antibisa/i.test(f.action + f.means + f.basis))).toBe(
      true,
    );
  });

  it("never offers a plant remedy as a cure for envenomation", () => {
    const r = triage("gigitan ular");
    for (const recipe of r.recipes) {
      expect(recipe.category).toBe("gigitan-racun");
      const text = (recipe.notes + recipe.preparation.join(" ")).toLowerCase();
      expect(text).toMatch(/antivenom|antibisa|119|igd/);
    }
  });

  it("warns about thunderclap headache", () => {
    const r = triage("sakit kepala");
    expect(r.redFlags.some((f) => /paling hebat/i.test(f.sign))).toBe(true);
  });

  it("warns that chest pain is not for massage", () => {
    const r = triage("nyeri otot");
    expect(r.redFlags.some((f) => /jantung|119/i.test(f.sign + f.action))).toBe(true);
  });

  it("returns an unknown-safe default for unmatched text", () => {
    const r = triage("xyz tidak dikenal");
    expect(r.node).toBeNull();
    expect(r.recipes).toEqual([]);
    expect(r.redFlags.length).toBeGreaterThan(0);
  });

  it("exposes a symptom list for the UI", () => {
    expect(TRIAGE_SYMPTOMS.length).toBe(TRIAGE_NODES.length);
    for (const s of TRIAGE_SYMPTOMS) expect(s.length).toBeGreaterThan(5);
  });

  it("carries a disclaimer on every result", () => {
    expect(triage("batuk").disclaimer).toMatch(/bukan diagnosis/i);
  });

  it("keeps recipe matching conservative for fever", () => {
    const r = triage("demam", "dewasa");
    for (const recipe of r.recipes) {
      expect(recipe.route).toBe("dalam");
    }
  });
});
