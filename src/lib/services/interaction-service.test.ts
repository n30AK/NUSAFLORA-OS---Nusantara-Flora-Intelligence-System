import { describe, expect, it } from "vitest";
import {
  RISK_WEIGHT,
  evaluateByName,
  evaluateSpecies,
  ruleMatches,
  triageAll,
} from "./interaction-service";
import { getSpecies, listPublished } from "./species-service";
import type { InteractionRule } from "@/lib/domain/types";

const sambiloto = () => {
  const s = getSpecies("sp-sambiloto");
  if (!s) throw new Error("seed missing");
  return s;
};

describe("ruleMatches", () => {
  const rule: InteractionRule = {
    with: ["warfarin", "antikoagulan", "pengencer darah"],
    level: "MERAH",
    note: "x",
    citations: ["pubmed-warfarin"],
  };

  it("matches an exact drug token", () => {
    expect(ruleMatches(rule, "warfarin")).toBe(true);
  });

  it("matches inside a descriptive label", () => {
    expect(ruleMatches(rule, "Warfarin (Pengencer Darah)")).toBe(true);
  });

  it("matches multi-word Indonesian classes", () => {
    expect(ruleMatches(rule, "obat pengencer darah")).toBe(true);
  });

  it("does not match unrelated drugs", () => {
    expect(ruleMatches(rule, "paracetamol")).toBe(false);
    expect(ruleMatches(rule, "amlodipin")).toBe(false);
  });

  it("ignores empty/blank keywords", () => {
    expect(ruleMatches({ ...rule, with: ["", "  "] }, "warfarin")).toBe(false);
  });
});

describe("evaluateSpecies", () => {
  it("returns TIDAK_DIKETAHUI when no drug is selected", () => {
    const v = evaluateSpecies(sambiloto(), []);
    expect(v.level).toBe("TIDAK_DIKETAHUI");
    expect(v.detail.length).toBeGreaterThan(10);
  });

  it("flags warfarin as MERAH", () => {
    const v = evaluateSpecies(sambiloto(), ["Warfarin"]);
    expect(v.level).toBe("MERAH");
    expect(v.detail).toContain("Warfarin");
    expect(v.citations).toContain("pubmed-warfarin");
  });

  it("picks the worst risk when several drugs are given", () => {
    const v = evaluateSpecies(sambiloto(), ["Paracetamol", "Warfarin", "Amlodipin"]);
    expect(v.level).toBe("MERAH");
    expect(v.detail).toContain("Amlodipin");
  });

  it("returns KUNING for moderate interactions", () => {
    const v = evaluateSpecies(sambiloto(), ["Amlodipin"]);
    expect(v.level).toBe("KUNING");
  });

  it("returns TIDAK_DIKETAHUI (not HIJAU) for an unknown drug", () => {
    const v = evaluateSpecies(sambiloto(), ["ObatAnehBaru"]);
    expect(v.level).toBe("TIDAK_DIKETAHUI");
    expect(v.detail).toContain("bukan jaminan aman");
  });

  it("always attaches the medical disclaimer", () => {
    for (const drug of [[], ["Warfarin"], ["ObatAnehBaru"]]) {
      expect(evaluateSpecies(sambiloto(), drug).advisory).toMatch(/bukan pengganti/i);
    }
  });

  it("forces MERAH for a poisonous plant regardless of drug", () => {
    const kecubung = getSpecies("sp-kecubung")!;
    const v = evaluateSpecies(kecubung, ["Paracetamol"]);
    expect(v.level).toBe("MERAH");
    expect(v.headline).toMatch(/beracun/i);
    expect(v.detail).toMatch(/119/);
  });

  it("never crashes on whitespace/blank drug entries", () => {
    const v = evaluateSpecies(sambiloto(), ["   ", ""]);
    expect(v.level).toBe("TIDAK_DIKETAHUI");
  });
});

describe("evaluateByName", () => {
  it("throws for an unknown species id", () => {
    expect(() => evaluateByName("sp-does-not-exist", ["Warfarin"])).toThrow();
  });
});

describe("triageAll", () => {
  it("surfaces high-risk herbs first", () => {
    const results = triageAll(["Warfarin"]);
    expect(results.length).toBeGreaterThan(0);
    const levels = results.map((r) => RISK_WEIGHT[r.level]);
    expect(levels).toEqual([...levels].sort((a, b) => b - a));
    expect(results[0]!.level).toBe("MERAH");
  });

  it("excludes HIJAU and unknown entries from triage", () => {
    const results = triageAll(["Paracetamol"]);
    expect(results.every((r) => r.level === "MERAH" || r.level === "KUNING")).toBe(true);
  });

  it("is deterministic", () => {
    expect(triageAll(["Warfarin"]).map((r) => r.matchedSpecies)).toEqual(
      triageAll(["Warfarin"]).map((r) => r.matchedSpecies),
    );
  });
});

describe("catalogue safety invariants", () => {
  it("every published species carries at least one citation", () => {
    for (const s of listPublished()) {
      expect(s.citations.length, `${s.id} has no citation`).toBeGreaterThan(0);
    }
  });

  it("no published claim uses a cure-claim verb", () => {
    for (const s of listPublished()) {
      expect(s.claimAllowed).not.toMatch(/menyembuhkan|mengobati|pasti sembuh/i);
    }
  });

  it("poisonous species are always terminal (no consumption advice)", () => {
    const toxic = listPublished().filter((s) => s.toxicity.isToxic);
    expect(toxic.length).toBeGreaterThan(0);
    for (const s of toxic) {
      expect(s.toxicity.firstAid.length).toBeGreaterThan(0);
      expect(s.toxicity.level).toBe("MERAH");
    }
  });

  it("draft records are never published", () => {
    expect(listPublished().every((s) => s.verificationStatus === "published")).toBe(true);
  });
});
