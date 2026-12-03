import { describe, expect, it } from "vitest";
import {
  STAGES,
  STAGE_BY_ID,
  CHAIN_CAVEAT,
  stageProgress,
} from "./trace-chain";
import { TRACE_BATCHES, listBatches } from "@/lib/services/trace-service";

describe("farm-to-bottle — seven-stage evidence chain", () => {
  it("defines exactly seven stages, in order", () => {
    expect(STAGES).toHaveLength(7);
    STAGES.forEach((s, i) => expect(s.order).toBe(i + 1));
  });

  it("uses unique ids that resolve through the lookup table", () => {
    const ids = STAGES.map((s) => s.id);
    expect(new Set(ids).size).toBe(7);
    for (const id of ids)
      expect(STAGE_BY_ID[id as keyof typeof STAGE_BY_ID]).toBeDefined();
  });

  it("states real evidence, a document, an owner and a failure mode per requirement", () => {
    for (const s of STAGES) {
      expect(s.requirements.length).toBeGreaterThan(0);
      for (const r of s.requirements) {
        expect(r.evidence.length).toBeGreaterThan(20);
        expect(r.document.length).toBeGreaterThan(5);
        expect(r.accountable.length).toBeGreaterThan(3);
        expect(r.failureMode.length).toBeGreaterThan(30);
      }
    }
  });

  it("cites a legal or standards basis for every stage", () => {
    for (const s of STAGES) {
      expect(s.basis.length).toBeGreaterThan(0);
      for (const b of s.basis) expect(b.length).toBeGreaterThan(10);
    }
  });

  it("declares its own coverage instead of implying a complete chain", () => {
    const p = stageProgress();
    expect(p.total).toBe(7);
    expect(p.tercakup + p.sebagian + p["di luar cakupan"]).toBe(7);
    // The app must not claim to cover everything it describes.
    expect(p["di luar cakupan"]).toBeGreaterThan(0);
  });

  it("never claims the lab, the factory or the regulator as its own", () => {
    const out = STAGE_BY_ID.cpotb;
    const qc = STAGE_BY_ID.qc;
    expect(out.status).toBe("di luar cakupan");
    expect(qc.status).toBe("di luar cakupan");
    expect(out.statusNote).toMatch(/tidak/i);
  });

  it("says out loud that it issues neither NIE nor halal", () => {
    expect(CHAIN_CAVEAT).toMatch(/tidak menerbitkan NIE/i);
    expect(CHAIN_CAVEAT).toMatch(/laboratorium/i);
  });
});

describe("trace batches — placeholder identifiers must never look real", () => {
  it("marks every batch as illustrative", () => {
    for (const b of listBatches()) expect(b.illustrative).toBe(true);
  });

  it("does not present a fabricated NIE or halal number as a registration", () => {
    for (const seed of TRACE_BATCHES) {
      // A real NIE looks like "TR.213654321" / "POM SD…"; ours must not.
      expect(seed.nie).not.toMatch(/\d{6,}/);
      expect(seed.halalId).not.toMatch(/\d{6,}/);
      expect(seed.nie.toLowerCase()).toMatch(/contoh|bukan/);
      expect(seed.halalId.toLowerCase()).toMatch(/contoh|bukan/);
    }
  });

  it("keeps the hash chain internally consistent", () => {
    for (const b of listBatches()) {
      expect(b.steps.length).toBeGreaterThanOrEqual(7);
      expect(b.integrity.valid).toBe(true);
    }
  });
});
