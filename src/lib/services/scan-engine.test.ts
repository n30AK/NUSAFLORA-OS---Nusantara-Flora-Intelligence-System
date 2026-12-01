import { describe, expect, it } from "vitest";
import {
  AGENTS,
  SCAN_DISCLAIMER,
  catalogueStats,
  fingerprintImage,
  performScan,
  rankCandidates,
  runAgents,
  speciesFingerprint,
} from "./scan-engine";
import { getSpecies, listPublished } from "./species-service";

const JPEG_HEADER = new Uint8Array([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
]);

describe("fingerprintImage", () => {
  it("is deterministic for identical bytes", () => {
    const a = new Uint8Array([1, 2, 3, 4]);
    const b = new Uint8Array([1, 2, 3, 4]);
    expect(fingerprintImage(a)).toBe(fingerprintImage(b));
  });

  it("differs for different bytes", () => {
    expect(fingerprintImage(new Uint8Array([1, 2, 3]))).not.toBe(
      fingerprintImage(new Uint8Array([3, 2, 1])),
    );
  });

  it("produces a fixed-length hex string", () => {
    expect(fingerprintImage(JPEG_HEADER)).toMatch(/^[0-9a-f]{8}$/);
  });
});

describe("speciesFingerprint", () => {
  it("is stable and unique per species", () => {
    const prints = new Set(listPublished().map(speciesFingerprint));
    expect(prints.size).toBe(listPublished().length);
  });
});

describe("rankCandidates", () => {
  it("caps confidence honestly below a trained-model threshold", () => {
    const ranked = rankCandidates("abcdef01", { limit: 3 });
    expect(ranked.length).toBe(3);
    for (const r of ranked) expect(r.confidence).toBeLessThanOrEqual(0.62);
  });

  it("is order-stable for the same hash", () => {
    expect(rankCandidates("00ff00ff").map((r) => r.species.id)).toEqual(
      rankCandidates("00ff00ff").map((r) => r.species.id),
    );
  });

  it("can be biased toward a chosen seed species", () => {
    const ranked = rankCandidates("abcdef01", { seedSpeciesId: "sp-kelor", limit: 2 });
    expect(ranked[0]!.species.id).toBe("sp-kelor");
  });

  it("respects the requested limit bounds", () => {
    expect(rankCandidates("abc", { limit: 99 }).length).toBeLessThanOrEqual(6);
    expect(rankCandidates("abc", { limit: 0 }).length).toBe(1);
  });
});

describe("runAgents", () => {
  it("always runs exactly 7 named agents", () => {
    const agents = runAgents(getSpecies("sp-jahe-merah")!, []);
    expect(agents).toHaveLength(7);
    expect(agents.map((a) => a.name)).toEqual([
      "BotaniVision",
      "Farmakologi",
      "Toksikologi",
      "Regulasi BPOM",
      "Formulasi",
      "Bahasa Budaya",
      "Detektor Hoax",
    ]);
    expect(agents.map((a) => a.id)).toEqual(AGENTS.map((a) => a.id));
  });

  it("blocks a poisonous species at toxicology + formulation", () => {
    const agents = runAgents(getSpecies("sp-kecubung")!, []);
    const tox = agents.find((a) => a.id === "toksikologi")!;
    const form = agents.find((a) => a.id === "formulasi")!;
    expect(tox.status).toBe("block");
    expect(form.status).toBe("block");
    expect(tox.summary).toMatch(/TOKSIK/);
  });

  it("provides evidence lines for every agent", () => {
    for (const a of runAgents(getSpecies("sp-kunyit")!, [])) {
      expect(a.evidence.length).toBeGreaterThan(0);
      expect(a.summary.length).toBeGreaterThan(0);
      expect(a.durationMs).toBeGreaterThan(0);
    }
  });

  it("records which drugs were checked", () => {
    const agents = runAgents(getSpecies("sp-kunyit")!, ["Warfarin"]);
    const hoax = agents.find((a) => a.id === "hoax")!;
    expect(hoax.evidence.join(" ")).toContain("Warfarin");
  });
});

describe("performScan", () => {
  it("runs in vision mode from raw image bytes", () => {
    const res = performScan({ imageBytes: JPEG_HEADER });
    expect(res.mode).toBe("vision");
    expect(res.confidence).toBeLessThanOrEqual(0.62);
    expect(res.alternates.length).toBeGreaterThan(0);
    expect(res.disclaimer).toBe(SCAN_DISCLAIMER);
    expect(res.scanId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("runs in assisted mode when a species id is supplied", () => {
    const res = performScan({ speciesId: "sp-sambiloto", drugs: ["Warfarin"] });
    expect(res.mode).toBe("assisted");
    expect(res.species.id).toBe("sp-sambiloto");
    expect(res.interactionTriage.level).toBe("MERAH");
  });

  it("escalates every poisonous species to MERAH triage", () => {
    const res = performScan({ speciesId: "sp-jarak-pagar" });
    expect(res.interactionTriage.level).toBe("MERAH");
    expect(res.interactionTriage.headline).toMatch(/beracun/i);
  });

  it("declares a stringent privacy receipt", () => {
    const res = performScan({ speciesId: "sp-kelor" });
    expect(res.privacy.notStored).toContain("foto asli");
    expect(res.privacy.retention).toMatch(/tidak disimpan/i);
  });

  it("rejects empty image payloads", () => {
    expect(() => performScan({ imageBytes: new Uint8Array() })).toThrow(/kosong/i);
  });

  it("rejects unknown species ids", () => {
    expect(() => performScan({ speciesId: "sp-nope" })).toThrow(/tidak ditemukan/i);
  });

  it("never stores the image in the result", () => {
    const res = performScan({ imageBytes: JPEG_HEADER });
    expect(JSON.stringify(res)).not.toContain("imageBase64");
  });
});

describe("catalogueStats", () => {
  it("reports a coherent catalogue", () => {
    const stats = catalogueStats();
    expect(stats.published).toBeGreaterThanOrEqual(8);
    expect(stats.toxic).toBeGreaterThanOrEqual(2);
    expect(stats.redInteractions).toBeGreaterThan(0);
    expect(stats.kingdoms).toBeGreaterThanOrEqual(5);
  });
});
