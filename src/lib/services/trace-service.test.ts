import { describe, expect, it } from "vitest";
import {
  buildChain,
  getBatch,
  hashStep,
  listBatches,
  shortHash,
  verifyChain,
  type TraceSeed,
  type TraceStep,
} from "./trace-service";

const seed: TraceSeed = {
  batchId: "NF-TEST-001",
  productName: "Uji Batch",
  nie: "NIE TR.000",
  halalId: "ID000",
  steps: [
    {
      stage: "farmer",
      title: "Petani",
      detail: "d",
      actor: "a",
      location: "l",
      timestamp: "2026-01-01T00:00:00.000Z",
    },
    {
      stage: "qc",
      title: "QC",
      detail: "d2",
      actor: "b",
      location: "l2",
      timestamp: "2026-01-02T00:00:00.000Z",
    },
  ],
};

describe("hashStep", () => {
  it("produces a sha256 hex digest", () => {
    const { hash: _h, prevHash: _p, ...rest } = {
      ...seed.steps[0]!,
      hash: "",
      prevHash: "",
    };
    expect(hashStep(rest, "GENESIS")).toMatch(/^[0-9a-f]{64}$/);
  });

  it("depends on the previous hash (chaining)", () => {
    const step = { ...seed.steps[0]! } as Omit<TraceStep, "hash" | "prevHash">;
    expect(hashStep(step, "GENESIS")).not.toBe(hashStep(step, "a".repeat(64)));
  });

  it("depends on content", () => {
    const step = { ...seed.steps[0]! } as Omit<TraceStep, "hash" | "prevHash">;
    expect(hashStep(step, "GENESIS")).not.toBe(
      hashStep({ ...step, detail: "tampered" }, "GENESIS"),
    );
  });
});

describe("buildChain", () => {
  it("links each step to the previous hash", () => {
    const chain = buildChain(seed);
    expect(chain.steps[0]!.prevHash).toBe("GENESIS");
    expect(chain.steps[1]!.prevHash).toBe(chain.steps[0]!.hash);
    expect(chain.integrity.valid).toBe(true);
  });

  it("detects tampering at the mutated step", () => {
    const chain = buildChain(seed);
    const tampered = chain.steps.map((s, i) =>
      i === 0 ? { ...s, detail: "diubah" } : s,
    );
    const report = verifyChain(tampered);
    expect(report.valid).toBe(false);
    expect(report.brokenAt).toBe("farmer");
  });

  it("detects a deleted middle step", () => {
    const chain = buildChain(seed);
    const report = verifyChain([chain.steps[1]!]);
    expect(report.valid).toBe(false);
    expect(report.brokenAt).toBe("qc");
  });
});

describe("demo batches", () => {
  it("resolves a known batch case-insensitively", () => {
    expect(getBatch("nf-2026-001")?.batchId).toBe("NF-2026-001");
  });

  it("returns undefined for unknown batches", () => {
    expect(getBatch("NF-NOPE")).toBeUndefined();
  });

  it("all shipped batches verify", () => {
    for (const b of listBatches()) {
      expect(b.integrity.valid, b.batchId).toBe(true);
      expect(b.steps.length).toBe(7);
      expect(b.steps[0]!.stage).toBe("farmer");
      expect(b.steps.at(-1)!.stage).toBe("shelf");
    }
  });

  it("reserves the NIE and Halal fields without forging real ones", () => {
    // These fields exist because a real batch WOULD carry them. But this app
    // has no registered products, so the values must be unmistakable
    // placeholders — a made-up "NIE TR.213654321" would be a fabricated
    // regulatory identifier, which is worse than an empty field.
    for (const b of listBatches()) {
      expect(b.nie).toMatch(/^NIE /);
      expect(b.nie.toLowerCase()).toMatch(/contoh|bukan registrasi/);
      expect(b.halalId.toLowerCase()).toMatch(/contoh|bukan sertifikat/);
      expect(b.illustrative).toBe(true);
    }
  });
});

describe("shortHash", () => {
  it("abbreviates real hashes", () => {
    expect(shortHash("abcdef1234567890")).toBe("abcdef12…7890");
  });

  it("keeps GENESIS readable", () => {
    expect(shortHash("GENESIS")).toBe("GENESIS");
  });
});

describe("jumlah batch dan tahap", () => {
  it("menyediakan sekurangnya tujuh batch yang dapat dilacak", () => {
    // Tujuh, bukan dua: dua batch membuat halaman terasa seperti contoh
    // mainan, dan tidak memperlihatkan bahwa rantai hash bekerja pada
    // komoditas yang berbeda-beda.
    expect(listBatches().length).toBeGreaterThanOrEqual(7);
  });

  it("setiap batch punya tujuh tahap yang sama dan berurutan", () => {
    const urutan = ["farmer", "land", "harvest", "qc", "cpotb", "certification", "shelf"];
    for (const b of listBatches()) {
      expect(b.steps.map((s) => s.stage), b.batchId).toEqual(urutan);
    }
  });

  it("setiap batch punya identitas produk dan lokasi yang berbeda", () => {
    const nama = listBatches().map((b) => b.productName);
    expect(new Set(nama).size).toBe(nama.length);
    const id = listBatches().map((b) => b.batchId);
    expect(new Set(id).size).toBe(id.length);
  });

  it("tanggal tiap tahap maju, tidak ada yang mundur", () => {
    for (const b of listBatches()) {
      for (let i = 1; i < b.steps.length; i += 1) {
        const sebelumnya = new Date(b.steps[i - 1]!.timestamp).getTime();
        const sekarang = new Date(b.steps[i]!.timestamp).getTime();
        expect(sekarang, `${b.batchId} tahap ${i}`).toBeGreaterThan(sebelumnya);
      }
    }
  });
});
