import { describe, expect, it } from "vitest";
import {
  MAX_IMAGE_BYTES,
  decodeBase64Image,
  fpicSchema,
  interactionSchema,
  scanSchema,
} from "./schemas";
import { parseLimit, rateLimit } from "./respond";

// 1×1 PNG, 68 bytes — a genuine raster image header for the sniffing tests.
const PNG_1PX =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==";

const b64of = (bytes: number[]) => Buffer.from(bytes).toString("base64");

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

describe("decodeBase64Image", () => {
  it("decodes a real PNG", () => {
    const bytes = decodeBase64Image(PNG_1PX);
    expect(bytes.byteLength).toBeGreaterThan(50);
  });

  it("tolerates whitespace/newlines in base64", () => {
    const wrapped = PNG_1PX.replace(/(.{20})/g, "$1\n");
    expect(decodeBase64Image(wrapped).byteLength).toBeGreaterThan(0);
  });

  it("rejects non-image payloads via magic bytes", () => {
    expect(() => decodeBase64Image(b64of([0x41, 0x42, 0x43, 0x44]))).toThrow();
  });

  it("accepts a JPEG header", () => {
    expect(decodeBase64Image(b64of([0xff, 0xd8, 0xff, 0xe0, 0, 0])).byteLength).toBe(6);
  });

  it("accepts a WebP (RIFF....WEBP) header", () => {
    const webp = [
      ...Buffer.from("RIFF"),
      0x24, 0, 0, 0,
      ...Buffer.from("WEBP"),
      0, 0, 0, 0,
    ];
    expect(decodeBase64Image(b64of(webp)).byteLength).toBe(16);
  });

  it("rejects empty payloads", () => {
    expect(() => decodeBase64Image("")).toThrow();
  });

  it(`rejects payloads above ${MAX_IMAGE_BYTES} bytes`, () => {
    const big = Buffer.alloc(MAX_IMAGE_BYTES + 10);
    big[0] = 0xff;
    big[1] = 0xd8;
    big[2] = 0xff;
    expect(() => decodeBase64Image(big.toString("base64"))).toThrow(/too large|PayloadTooLarge/i);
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
