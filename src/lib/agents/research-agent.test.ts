import { describe, expect, it } from "vitest";
import {
  detectGaps,
  runResearchAgent,
  reviewProposal,
  corpusCompleteness,
  type ResearchProposal,
} from "./research-agent";

describe("gap detection — deterministic curiosity", () => {
  it("finds gaps without any network access", () => {
    const gaps = detectGaps(10);
    expect(gaps.length).toBeGreaterThan(0);
  });

  it("gives every gap a concrete query string", () => {
    for (const g of detectGaps(15)) {
      expect(g.query.length).toBeGreaterThan(8);
      expect(g.why.length).toBeGreaterThan(20);
      expect(["species_without_peer_review", "recipe_without_quote", "manuscript_thin"]).toContain(
        g.kind,
      );
    }
  });

  it("flags manuscripts that are mostly uncurated", () => {
    const gaps = detectGaps(50);
    const kawruh = gaps.find((g) => g.subject === "serat-kawruh");
    expect(kawruh).toBeDefined();
    expect(kawruh!.kind).toBe("manuscript_thin");
  });

  it("respects the limit", () => {
    expect(detectGaps(3).length).toBeLessThanOrEqual(3);
  });
});

describe("research agent — never invents a citation", () => {
  it("produces offline plans, not fake results, when told to stay offline", async () => {
    const run = await runResearchAgent({ online: false, maxGaps: 3 });
    expect(run.online).toBe(false);
    expect(run.proposals.length).toBeGreaterThan(0);
    for (const p of run.proposals) {
      expect(p.source).toBe("offline_plan");
      expect(p.candidates).toEqual([]);
      expect(p.status).toBe("proposal");
    }
    expect(run.note).toMatch(/tidak ada|tidak.*koneksi/i);
  });

  it("marks every proposal as a proposal, never as applied", async () => {
    const run = await runResearchAgent({ online: false, maxGaps: 2 });
    for (const p of run.proposals) {
      expect(p.status).toBe("proposal");
      expect(p.appliedChanges).toEqual([]);
    }
  });

  it("gives every proposal a stable id and a timestamp", async () => {
    const run = await runResearchAgent({ online: false, maxGaps: 2 });
    for (const p of run.proposals) {
      expect(p.id.length).toBeGreaterThan(6);
      expect(new Date(p.createdAt).toString()).not.toBe("Invalid Date");
    }
  });
});

describe("curator gate — the only path to the corpus", () => {
  const base: ResearchProposal = {
    id: "prop-test",
    createdAt: new Date().toISOString(),
    gapKind: "manuscript_thin",
    gapSubject: "serat-kawruh",
    query: "Serat Kawruh jamu",
    status: "proposal",
    source: "offline_plan",
    candidates: [],
    curatorNote: "test",
    appliedChanges: [],
  };

  it("refuses to review without a named curator", () => {
    expect(() => reviewProposal(base, "approved", "", "alasan")).toThrow(/kurator/i);
  });

  it("refuses to review without a stated reason", () => {
    expect(() => reviewProposal(base, "approved", "Kurator A", "")).toThrow(/alasan/i);
  });

  it("records the decision and who made it", () => {
    const r = reviewProposal(base, "approved", "Kurator A", "DOI relevan dan tepercaya");
    expect(r.status).toBe("approved");
    expect(r.reviewedBy).toBe("Kurator A");
    expect(r.decisionReason).toContain("DOI");
  });

  it("describes what a migration would change instead of changing it", () => {
    const r = reviewProposal(base, "approved", "Kurator A", "ok");
    expect(r.appliedChanges.length).toBeGreaterThan(0);
    expect(r.appliedChanges[0]).toMatch(/migrasi|tambah|tautkan/i);
  });

  it("applies nothing on rejection", () => {
    const r = reviewProposal(base, "rejected", "Kurator B", "Jurnal predator");
    expect(r.status).toBe("rejected");
    expect(r.appliedChanges).toEqual([]);
  });
});

describe("completeness — honest arithmetic", () => {
  it("reports curated vs documented per manuscript", () => {
    const c = corpusCompleteness();
    expect(c.manuscripts.length).toBeGreaterThanOrEqual(10);
    for (const m of c.manuscripts) {
      expect(m.curated).toBeGreaterThanOrEqual(0);
      expect(m.documented).toBeGreaterThanOrEqual(0);
    }
  });

  it("never claims 100% completeness for a big manuscript", () => {
    const c = corpusCompleteness();
    const kawruh = c.manuscripts.find((m) => m.id === "serat-kawruh");
    expect(kawruh!.pct).toBeLessThan(10);
  });

  it("reports null pct when the manuscript has no documented count", () => {
    const c = corpusCompleteness();
    const unknown = c.manuscripts.filter((m) => m.documented === 0);
    for (const m of unknown) expect(m.pct).toBeNull();
  });

  it("totals are consistent", () => {
    const c = corpusCompleteness();
    const sumCurated = c.manuscripts.reduce((s, m) => s + m.curated, 0);
    expect(sumCurated).toBe(c.totalCurated);
  });
});
