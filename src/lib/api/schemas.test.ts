import { describe, expect, it } from "vitest";
import { MAX_SOURCE_IMAGE_BYTES, fpicSchema, interactionSchema, scanSchema } from "./schemas";
import { parseLimit, rateLimit } from "./respond";

describe("scanSchema", () => {
  it("accepts image mode", () => {
    expect(scanSchema.safeParse({ imageBase64: "A".repeat(64) }).success).toBe(true);
  });

  it("accepts assisted mode", () => {
    expect(scanSchema.safeParse({ speciesId: "sp-sambiloto" }).success).toBe(true);
  });

  it("rejects when both image and speciesId are present", () => {
    const res = scanSchema.safeParse({ imageBase64: "A".repeat(64), speciesId: "sp-kelor" });
    expect(res.success).toBe(false);
  });

  it("rejects when neither is present", () => {
    expect(scanSchema.safeParse({}).success).toBe(false);
  });

  it("rejects malformed species ids", () => {
    expect(scanSchema.safeParse({ speciesId: "DROP TABLE" }).success).toBe(false);
    expect(scanSchema.safeParse({ speciesId: "sp-" }).success).toBe(false);
  });

  it("rejects unsupported mime types", () => {
    expect(
      scanSchema.safeParse({ imageBase64: "A".repeat(64), mimeType: "image/gif" }).success,
    ).toBe(false);
  });

  it("caps the drug list at 8", () => {
    const drugs = Array.from({ length: 9 }, (_, i) => `drug${i}`);
    expect(scanSchema.safeParse({ speciesId: "sp-kelor", drugs }).success).toBe(false);
  });
});

describe("interactionSchema", () => {
  it("requires at least one drug", () => {
    expect(interactionSchema.safeParse({ drugs: [] }).success).toBe(false);
  });

  it("trims and accepts real drug names", () => {
    const parsed = interactionSchema.parse({ drugs: ["  Warfarin  "] });
    expect(parsed.drugs[0]).toBe("Warfarin");
  });

  it("accepts catalogue-wide triage without speciesId", () => {
    expect(interactionSchema.safeParse({ drugs: ["Warfarin"] }).success).toBe(true);
  });
});

describe("fpicSchema", () => {
  const base = {
    title: "Ramuan Kunyit Asam",
    community: "KWT Sari Tani",
    region: "Kediri",
    lat: -7.8167,
    lng: 112.0167,
    knowledgeKeeper: "Mbah Sri",
    fpicDoc: "FPIC-2026-KEDIRI-014",
    communityPercent: 40,
    researchPercent: 35,
    statePercent: 25,
    sensitivity: "customary",
  };

  it("accepts a complete submission", () => {
    expect(fpicSchema.safeParse(base).success).toBe(true);
  });

  it("rejects out-of-range GPS", () => {
    expect(fpicSchema.safeParse({ ...base, lat: 91 }).success).toBe(false);
    expect(fpicSchema.safeParse({ ...base, lng: -181 }).success).toBe(false);
  });

  it("rejects a short FPIC document reference", () => {
    expect(fpicSchema.safeParse({ ...base, fpicDoc: "x" }).success).toBe(false);
  });

  it("rejects unknown sensitivity values", () => {
    expect(fpicSchema.safeParse({ ...base, sensitivity: "secret" }).success).toBe(false);
  });
});

describe("scanSchema — ciri dari perangkat", () => {
  const ciri = {
    leafFraction: 0.42,
    brownFraction: 0.1,
    flowerFraction: 0.03,
    flowerHue: "purple" as const,
    leafHue: "dark-green" as const,
    aspect: 2.4,
    shape: "elliptic" as const,
    shapeCertain: true,
    bladeSolidity: 0.8,
    marginSmoothness: 0.8,
    veinContrast: 0.2,
    veinAlong: 0.08,
    veinAcross: 0.12,
    venation: "pinnate" as const,
    symmetry: 0.7,
    smoothness: 0.6,
    subjectClarity: 0.72,
    usableFeatures: 5,
    qualityNote: "Foto terbaca dengan baik.",
  };

  it("accepts a complete observation", () => {
    expect(scanSchema.safeParse({ observation: ciri }).success).toBe(true);
  });

  it("rejects an observation with a missing field instead of silently scoring without it", () => {
    const { veinContrast: _drop, ...partial } = ciri;
    expect(scanSchema.safeParse({ observation: partial }).success).toBe(false);
  });

  it("rejects out-of-range numbers", () => {
    expect(scanSchema.safeParse({ observation: { ...ciri, leafFraction: 1.4 } }).success).toBe(false);
    expect(scanSchema.safeParse({ observation: { ...ciri, usableFeatures: 9 } }).success).toBe(false);
  });

  it("rejects an unknown shape label", () => {
    expect(scanSchema.safeParse({ observation: { ...ciri, shape: "segitiga" } }).success).toBe(false);
  });

  it("accepts a name hint alone", () => {
    expect(scanSchema.safeParse({ hint: "kunyit" }).success).toBe(true);
  });

  it("refuses two competing sources of truth", () => {
    expect(scanSchema.safeParse({ observation: ciri, speciesId: "sp-kunyit" }).success).toBe(false);
    expect(
      scanSchema.safeParse({ observation: ciri, hint: "kunyit" }).success,
    ).toBe(true); // a name may accompany a photo — it sharpens, not competes
  });

  it("keeps the source image size limit documented for the client", () => {
    expect(MAX_SOURCE_IMAGE_BYTES).toBeGreaterThan(1024 * 1024);
  });
});

describe("parseLimit", () => {
  it("falls back for garbage input", () => {
    expect(parseLimit(null)).toBe(20);
    expect(parseLimit("abc")).toBe(20);
    expect(parseLimit("-4")).toBe(20);
  });

  it("clamps values above the max", () => {
    expect(parseLimit("9999")).toBe(50);
  });

  it("passes through valid values", () => {
    expect(parseLimit("5")).toBe(5);
  });
});

describe("rateLimit", () => {
  it("allows up to the limit then blocks", () => {
    const key = `test-${Math.random()}`;
    for (let i = 0; i < 3; i += 1) expect(rateLimit(key, { limit: 3 })).toBe(true);
    expect(rateLimit(key, { limit: 3 })).toBe(false);
  });

  it("isolates keys", () => {
    const a = `a-${Math.random()}`;
    const b = `b-${Math.random()}`;
    rateLimit(a, { limit: 1 });
    expect(rateLimit(a, { limit: 1 })).toBe(false);
    expect(rateLimit(b, { limit: 1 })).toBe(true);
  });
});
