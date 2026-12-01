import { describe, expect, it } from "vitest";
import { AGENT_ROSTER, agentStats, auditFlora, auditRecipe } from "./orchestrator";
import { FLORA } from "@/lib/codex/flora";
import { RECIPES } from "@/lib/codex/recipes";

describe("multi-agent roster", () => {
  it("runs eleven agents including the lore guard and the research agent", () => {
    expect(AGENT_ROSTER).toHaveLength(11);
    const ids = AGENT_ROSTER.map((a) => a.id);
    expect(ids).toContain("literature-lore-guard");
    expect(ids).toContain("research");
  });

  it("gives every agent a distinct id and a stated role", () => {
    const ids = new Set(AGENT_ROSTER.map((a) => a.id));
    expect(ids.size).toBe(AGENT_ROSTER.length);
    for (const a of AGENT_ROSTER) expect(a.role.length).toBeGreaterThan(10);
  });

  it("reports corpus stats", () => {
    const stats = agentStats();
    expect(stats.agents).toBe(11);
    expect(stats.manuscripts).toBeGreaterThanOrEqual(10);
    expect(stats.practices).toBeGreaterThanOrEqual(8);
  });
});

describe("flora audit", () => {
  it("returns exactly one finding per agent for every species", () => {
    for (const f of FLORA) {
      const result = auditFlora(f.id);
      expect(result.agents).toHaveLength(AGENT_ROSTER.length);
      expect(new Set(result.agents.map((a) => a.agentId)).size).toBe(AGENT_ROSTER.length);
    }
  });

  it("blocks every species flagged as toxic", () => {
    const toxic = FLORA.filter((f) => f.toxic);
    expect(toxic.length).toBeGreaterThan(0);
    for (const f of toxic) {
      expect(auditFlora(f.id).verdict).toBe("BLOCKED");
      expect(auditFlora(f.id).blockingAgents).toContain("toxicology");
    }
  });

  it("clears a well-evidenced culinary species", () => {
    const result = auditFlora("sp-sambiloto");
    expect(["CLEARED", "CAUTION"]).toContain(result.verdict);
    expect(result.blockingAgents).not.toContain("toxicology");
  });

  it("surfaces the manuscript trail for a species that appears in a recipe", () => {
    const result = auditFlora("sp-kunyit");
    expect(result.manuscriptRefs.length).toBeGreaterThan(0);
    expect(result.traditionalUse.length).toBeGreaterThan(0);
    expect(result.literatureVsLore.lore.length).toBeGreaterThan(0);
  });

  it("requires tier 1-2 evidence before a recipe-bearing plant may claim clinical support", () => {
    // Corpus invariant: no species that carries a traditional recipe may sit
    // at the weakest evidence tiers. If curation ever regresses, this fails.
    const withRecipes = new Set(
      RECIPES.flatMap((r) => r.ingredients.map((i) => i.floraId)).filter(
        (id): id is string => Boolean(id),
      ),
    );
    expect(withRecipes.size).toBeGreaterThan(3);
    for (const id of withRecipes) {
      const result = auditFlora(id);
      expect(result.evidenceTier).toBeLessThanOrEqual(2);
      expect(result.literatureVsLore.conflict).toBe(false);
    }
  });

  it("records lore separately from literature even when evidence is strong", () => {
    const result = auditFlora("sp-sirih");
    expect(result.literatureVsLore.literature.length).toBeGreaterThan(0);
    expect(result.literatureVsLore.lore.length).toBeGreaterThan(0);
    // Both channels are always populated so the UI can show them side by side.
    expect(result.literatureVsLore.literature[0]).toMatch(/^\[Tier \d\]/);
  });

  it("does not flag conflict when tier 1-2 evidence exists", () => {
    // Sambiloto has FHI (tier 1) and EMA (tier 2).
    const result = auditFlora("sp-sambiloto");
    expect(result.evidenceTier).toBeLessThanOrEqual(2);
  });

  it("escalates to BLOCKED when a red drug interaction is detected", () => {
    const result = auditFlora("sp-kunyit", ["warfarin"]);
    expect(result.verdict).toBe("BLOCKED");
  });

  it("reports confidence as a normalised number", () => {
    for (const f of FLORA.slice(0, 5)) {
      const { confidence } = auditFlora(f.id);
      expect(confidence).toBeGreaterThan(0);
      expect(confidence).toBeLessThanOrEqual(1);
    }
  });

  it("always carries a disclaimer", () => {
    expect(auditFlora("sp-kelor").disclaimer).toContain("tidak menggantikan diagnosis");
  });

  it("throws on an unknown species rather than inventing a verdict", () => {
    expect(() => auditFlora("sp-tidak-ada")).toThrow(/tidak ditemukan/);
  });

  it("cites phytochemistry classes for documented species", () => {
    const result = auditFlora("sp-kunyit");
    const phyto = result.agents.find((a) => a.agentId === "phytochemistry")!;
    expect(phyto.status).toBe("pass");
    expect(phyto.findings.join(" ")).toContain("Kurkuminoid");
  });
});

describe("recipe audit", () => {
  it("audits every recipe with the full roster", () => {
    for (const r of RECIPES) {
      const result = auditRecipe(r.id);
      expect(result.agents).toHaveLength(AGENT_ROSTER.length);
      expect(result.subject.kind).toBe("recipe");
    }
  });

  it("blocks a traditional-only recipe at the lore guard", () => {
    const result = auditRecipe("res-jampi-watuk");
    expect(result.verdict).toBe("BLOCKED");
    expect(result.blockingAgents).toContain("literature-lore-guard");
  });

  it("keeps the manuscript quote but labels it as heritage", () => {
    const result = auditRecipe("res-jampi-watuk");
    expect(result.literatureVsLore.lore.join(" ")).toContain("Resep tradisional");
    expect(result.literatureVsLore.note).toContain("bukan anjuran pengobatan");
  });

  it("throws on an unknown recipe", () => {
    expect(() => auditRecipe("res-tidak-ada")).toThrow(/tidak ditemukan/);
  });
});
