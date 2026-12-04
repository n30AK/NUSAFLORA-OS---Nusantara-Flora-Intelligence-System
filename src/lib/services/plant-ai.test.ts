import { describe, expect, it } from "vitest";

import { SPECIES_CATALOGUE } from "@/lib/domain/species";
import {
  AiError,
  matchCorpus,
  normalizeScientific,
  parseIdentification,
} from "./plant-ai";

describe("normalizeScientific", () => {
  it("membuang otoritas dalam kurung", () => {
    expect(normalizeScientific("Andrographis paniculata (Burm.f.) Nees")).toBe(
      "andrographis paniculata",
    );
  });

  it("mengambil dua kata pertama saja (buang subspesies)", () => {
    expect(normalizeScientific("Curcuma longa var. domestica")).toBe(
      "curcuma longa",
    );
  });

  it("tahan terhadap tanda baca dan spasi berlebih", () => {
    expect(normalizeScientific("  Kaempferia   galanga  L.  ")).toBe(
      "kaempferia galanga",
    );
  });

  it("mengembalikan string kosong untuk masukan kosong", () => {
    expect(normalizeScientific("")).toBe("");
    expect(normalizeScientific("   ")).toBe("");
  });
});

describe("matchCorpus", () => {
  it("menemukan setiap spesies korpus dari nama ilmiahnya", () => {
    for (const s of SPECIES_CATALOGUE) {
      expect(matchCorpus(s.scientificName), s.commonName).toBe(s.id);
    }
  });

  it("menemukan meski Pl@ntNet menyertakan otoritas", () => {
    const kunyit = SPECIES_CATALOGUE.find((s) => s.scientificName === "Curcuma longa");
    if (!kunyit) throw new Error("korpus berubah: Curcuma longa tidak ada");
    expect(matchCorpus("Curcuma longa L.")).toBe(kunyit.id);
  });

  it("TIDAK menebak genus yang mirip", () => {
    // Jahe, kunyit, dan temulawak sama-sama Zingiberaceae. Salah petakan
    // berarti salah dosis — lebih baik tidak dipetakan.
    expect(matchCorpus("Curcuma zanthorrhiza")).not.toBe(
      matchCorpus("Curcuma longa"),
    );
  });

  it("mengembalikan null untuk tanaman di luar korpus", () => {
    // Oryza sativa JUSTRU ada di korpus (padi pandanwangi) — pelajaran:
    // jangan menebak isi korpus saat menulis uji.
    expect(matchCorpus("Helianthus annuus")).toBeNull();
    expect(matchCorpus("Ficus benjamina")).toBeNull();
    expect(matchCorpus("")).toBeNull();
  });
});

describe("parseIdentification", () => {
  const jawaban = {
    results: [
      {
        score: 0.93,
        species: {
          scientificNameWithoutAuthor: "Curcuma longa",
          commonNames: ["Kunyit", "Turmeric"],
          family: { scientificNameWithoutAuthor: "Zingiberaceae" },
        },
      },
      {
        score: 0.04,
        species: {
          scientificNameWithoutAuthor: "Zingiber officinale",
          commonNames: [],
          family: { scientificNameWithoutAuthor: "Zingiberaceae" },
        },
      },
    ],
    remainingIdentificationRequests: 42,
    model: { name: "k-world-flora" },
  };

  it("mengurutkan kandidat menurun dan memetakan korpus", () => {
    const hasil = parseIdentification(jawaban);
    expect(hasil.candidates).toHaveLength(2);
    expect(hasil.candidates[0]!.score).toBeCloseTo(0.93);
    expect(hasil.candidates[0]!.commonName).toBe("Kunyit");
    expect(hasil.candidates[0]!.family).toBe("Zingiberaceae");
    expect(hasil.candidates[0]!.speciesId).toBe(
      SPECIES_CATALOGUE.find((s) => s.scientificName === "Curcuma longa")!.id,
    );
    expect(hasil.remaining).toBe(42);
    expect(hasil.model).toBe("k-world-flora");
  });

  it("kandidat di luar korpus tetap dilaporkan, tanpa speciesId", () => {
    const hasil = parseIdentification({
      results: [
        {
          score: 0.7,
          species: {
            scientificNameWithoutAuthor: "Ficus benjamina",
            commonNames: ["Beringin"],
          },
        },
      ],
    });
    expect(hasil.candidates[0]!.speciesId).toBeNull();
    expect(hasil.candidates[0]!.scientificName).toBe("Ficus benjamina");
    expect(hasil.candidates[0]!.family).toBeNull();
  });

  it("membuang kandidat tanpa nama ilmiah", () => {
    const hasil = parseIdentification({
      results: [{ score: 0.9, species: {} }, { score: 0.1 }],
    });
    expect(hasil.candidates).toHaveLength(0);
  });

  it("merapatkan skor ke 0..1", () => {
    const hasil = parseIdentification({
      results: [
        {
          score: 5,
          species: { scientificNameWithoutAuthor: "Curcuma longa", scientificName: "x" } as never,
        },
      ],
    });
    expect(hasil.candidates[0]!.score).toBe(1);
  });

  it("melempar AiError untuk jawaban yang bukan objek", () => {
    expect(() => parseIdentification(null)).toThrow(AiError);
    expect(() => parseIdentification("bukan json")).toThrow(AiError);
  });

  it("tanpa results tetap menghasilkan daftar kosong, bukan galat", () => {
    const hasil = parseIdentification({});
    expect(hasil.candidates).toEqual([]);
    expect(hasil.remaining).toBeNull();
  });
});
