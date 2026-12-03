import { describe, expect, it } from "vitest";
import { evaluateMedia, MEDIA_EXAMPLES, type MediaSubmission } from "./media";

const base: MediaSubmission = {
  kind: "foto",
  origin: "foto-sendiri",
  title: "Rimpang kunyit",
  description: "Kebun rumah, pagi hari",
  floraId: "sp-kunyit",
  region: "Kediri",
  credit: "Partisipan",
  toolCredit: "",
  ownWork: true,
  consentToPublish: true,
  intendedUse: "galeri",
};

describe("media komunitas — gambar tidak boleh menjadi bukti palsu", () => {
  it("accepts an own-work photo for the gallery", () => {
    const v = evaluateMedia(base);
    expect(v.publishable).toBe(true);
    expect(v.label).toBe("Foto partisipan");
  });

  it("never grades media above 'ilustratif'", () => {
    for (const origin of [
      "foto-sendiri",
      "ilustrasi-manual",
      "ai-generatif",
    ] as const) {
      const v = evaluateMedia({ ...base, origin, toolCredit: "Model X" });
      expect(v.evidenceTier).toBe("ilustratif");
    }
  });

  it("blocks AI imagery from species identification", () => {
    const v = evaluateMedia({
      ...base,
      origin: "ai-generatif",
      toolCredit: "Model X",
      intendedUse: "identifikasi",
    });
    expect(v.publishable).toBe(false);
    const rule = v.rules.find((r) => r.id === "ai-bukan-bukti")!;
    expect(rule.passed).toBe(false);
    expect(rule.reason).toMatch(/salah tanpa satu pun tanda/i);
  });

  it("blocks AI imagery from dosing and safety pages", () => {
    const v = evaluateMedia({
      ...base,
      origin: "ai-generatif",
      toolCredit: "Model X",
      intendedUse: "keselamatan",
    });
    expect(v.publishable).toBe(false);
  });

  it("allows AI imagery as plain illustration", () => {
    const v = evaluateMedia({
      ...base,
      origin: "ai-generatif",
      toolCredit: "Model X",
      intendedUse: "ilustrasi",
    });
    expect(v.publishable).toBe(true);
    expect(v.label).toMatch(/Ilustrasi AI/);
  });

  it("requires naming the model behind an AI image", () => {
    const v = evaluateMedia({
      ...base,
      origin: "ai-generatif",
      toolCredit: "",
    });
    expect(v.publishable).toBe(false);
    const rule = v.rules.find((r) => r.id === "kredit-alat")!;
    expect(rule.passed).toBe(false);
  });

  it("refuses work that is not the contributor's own", () => {
    const v = evaluateMedia({ ...base, ownWork: false });
    expect(v.publishable).toBe(false);
    expect(v.rules.find((r) => r.id === "karya-sendiri")!.reason).toMatch(
      /karya sendiri/i,
    );
  });

  it("refuses publication without consent", () => {
    const v = evaluateMedia({ ...base, consentToPublish: false });
    expect(v.publishable).toBe(false);
  });

  it("requires a species for gallery entries so they can be checked", () => {
    const v = evaluateMedia({ ...base, floraId: null });
    expect(v.publishable).toBe(false);
  });

  it("labels every example honestly", () => {
    for (const c of MEDIA_EXAMPLES) {
      expect(c.label.length).toBeGreaterThan(3);
      expect(c.note.length).toBeGreaterThan(20);
    }
  });

  it("reports how many rules failed, and never says 'verified'", () => {
    const v = evaluateMedia({
      ...base,
      ownWork: false,
      consentToPublish: false,
    });
    expect(v.summary).toMatch(/2 aturan/);
    expect(v.summary).not.toMatch(/terverifikasi|verified|terbukti/i);
  });
});
