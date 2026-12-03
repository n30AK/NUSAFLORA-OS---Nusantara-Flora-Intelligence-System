import { describe, expect, it } from "vitest";
import { evaluateSubmission, type ContributionDraft } from "./contribution";

const base: ContributionDraft = {
  kind: "resep",
  title: "Jamu kunyit asam untuk nyeri haid",
  plantLocalName: "kunyit",
  floraId: "sp-kunyit",
  partUsed: "rimpang",
  preparation:
    "Rimpang kunyit sebesar ibu jari diparut, direbus dengan gula aren dan asam jawa selama 10 menit, disaring.",
  indication: "Nyeri haid ringan",
  region: "Kediri, Jawa Timur",
  consent: "sendiri",
  consentNote: "Resep keluarga ibu saya, beliau mengizinkan dibagikan.",
  sourceNote: "",
  caveats:
    "Belum diuji klinis; tidak untuk ibu hamil dan penderita batu empedu.",
};

describe("contribution — four gates before anything reaches the corpus", () => {
  it("blocks a submission carrying a national ID before any gate sees it", () => {
    const v = evaluateSubmission({
      ...base,
      preparation: `${base.preparation} NIK 3517012345678901`,
    });
    expect(v.canQueue).toBe(false);
    const batas = v.gates.find((g) => g.gate === "batas")!;
    expect(batas.passed).toBe(false);
    expect(batas.blockers.join(" ")).toMatch(/NIK|identitas/i);
  });

  it("runs the data-limit gate first, so banned content never reaches free-text notes", () => {
    const v = evaluateSubmission({ ...base, title: "x" });
    expect(v.gates[0]!.gate).toBe("batas");
  });

  it("accepts a complete, consented, safe submission into the queue", () => {
    const v = evaluateSubmission(base);
    expect(v.canQueue).toBe(true);
    expect(v.gates).toHaveLength(4);
    expect(v.gates.map((g) => g.gate)).toContain("batas");
    expect(v.summary).toMatch(/antrean|kurasi/i);
  });

  it("never says a submission is published or verified", () => {
    const v = evaluateSubmission(base);
    expect(v.summary).toMatch(/belum menjadi pengetahuan korpus/i);
  });

  it("blocks community-held knowledge and routes it to FPIC", () => {
    const v = evaluateSubmission({ ...base, consent: "komunal" });
    expect(v.canQueue).toBe(false);
    const consent = v.gates.find((g) => g.gate === "consent")!;
    expect(consent.passed).toBe(false);
    expect(consent.blockers.join(" ")).toMatch(/FPIC/);
  });

  it("blocks a remedy with no identified plant", () => {
    const v = evaluateSubmission({ ...base, floraId: null });
    expect(v.canQueue).toBe(false);
    expect(
      v.gates.find((g) => g.gate === "plausibility")!.blockers.join(" "),
    ).toMatch(/tidak akan pernah dapat diverifikasi/);
  });

  it("blocks a preparation too short to reproduce", () => {
    const v = evaluateSubmission({ ...base, preparation: "direbus" });
    expect(v.canQueue).toBe(false);
  });

  it("blocks tourniquet advice for snakebite", () => {
    const v = evaluateSubmission({
      ...base,
      title: "Pertolongan gigitan ular",
      indication: "digigit ular berbisa",
      preparation:
        "Ikat turniket tali kencang di atas luka gigitan ular lalu bawa ke rumah sakit.",
    });
    expect(v.canQueue).toBe(false);
    const safety = v.gates.find((g) => g.gate === "safety")!;
    expect(safety.blockers.join(" ")).toMatch(/WHO 2019|memperparah/);
  });

  it("blocks swallowing Datura", () => {
    const v = evaluateSubmission({
      ...base,
      title: "Kecubung untuk asma",
      preparation:
        "Daun kecubung dikeringkan lalu diseduh dan diminum untuk meredakan sesak.",
    });
    expect(v.canQueue).toBe(false);
    expect(
      v.gates.find((g) => g.gate === "safety")!.blockers.join(" "),
    ).toMatch(/tropana/);
  });

  it("blocks advice to stop prescribed medicine", () => {
    const v = evaluateSubmission({
      ...base,
      indication: "Boleh hentikan obat hipertensi bila rutin minum jamu ini",
    });
    expect(v.canQueue).toBe(false);
  });

  it("warns but does not block on a cure claim", () => {
    const v = evaluateSubmission({
      ...base,
      indication: "menyembuhkan nyeri haid sepenuhnya",
    });
    const safety = v.gates.find((g) => g.gate === "safety")!;
    expect(safety.passed).toBe(true);
    expect(safety.warnings.join(" ")).toMatch(/klaim kesembuhan/i);
  });

  it("asks for a caveat when the contributor claims none", () => {
    const v = evaluateSubmission({ ...base, caveats: "" });
    expect(
      v.gates.find((g) => g.gate === "safety")!.warnings.join(" "),
    ).toMatch(/TIDAK Anda klaim/);
  });

  it("requires a source for a library-sourced submission", () => {
    const v = evaluateSubmission({
      ...base,
      consent: "pustaka",
      sourceNote: "",
    });
    expect(v.canQueue).toBe(false);
  });

  it("requires a consent note when the contributor cites an elder", () => {
    const v = evaluateSubmission({
      ...base,
      consent: "penutur-izin",
      consentNote: "dari mbah",
    });
    expect(
      v.gates.find((g) => g.gate === "consent")!.warnings.join(" "),
    ).toMatch(/izin/);
  });

  it("reports every blocker at once rather than one at a time", () => {
    const v = evaluateSubmission({
      ...base,
      floraId: null,
      preparation: "x",
      indication: "y",
      region: "",
    });
    const total = v.gates.reduce((n, g) => n + g.blockers.length, 0);
    expect(total).toBeGreaterThan(2);
  });
});
