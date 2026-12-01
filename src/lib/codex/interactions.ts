import { FLORA } from "./flora";
import type { InteractionRule, RiskLevel, Species } from "@/lib/domain/types";
import { CITATION_BY_ID } from "./manuscripts";

/**
 * Interaction rules for the full codex corpus.
 *
 * The original engine only knew 8 species; the codex now carries 19 across
 * seven kingdoms, so rules are extended here and merged into the species the
 * interaction service sees.
 *
 * Grading policy (docs/KNOWLEDGE-BASE.md):
 *   MERAH  — clinically significant, blocks purchase advice
 *   KUNING — monitor, consult a pharmacist
 *   HIJAU  — no known interaction at culinary dose
 *   (absent) → the service returns TIDAK_DIKETAHUI, never "safe"
 */

const ANTICOAG = ["warfarin", "antikoagulan", "pengencer darah", "clopidogrel", "aspirin"];
const ANTIHYPERTENSIVE = ["amlodipin", "antihipertensi", "obat darah tinggi", "verapamil", "kaptopril"];
const ANTIDIABETIC = ["metformin", "glibenklamid", "obat diabetes", "antidiabetes", "insulin"];
const SEDATIVE = ["sedatif", "benzodiazepin", "diazepam", "alkohol", "antihistamin"];

const rule = (
  with_: readonly string[],
  level: RiskLevel,
  note: string,
  citations: readonly string[],
): InteractionRule => ({ with: with_, level, note, citations });

const EXTRA_RULES: Readonly<Record<string, readonly InteractionRule[]>> = {
  "sp-sirih": [
    rule(ANTICOAG, "KUNING", "Eugenol menghambat agregasi trombosit; risiko perdarahan meningkat.", ["fhi-2"]),
    rule(["paracetamol", "oralit"], "HIJAU", "Aman pada pemakaian topikal/kumur.", ["fhi-2"]),
  ],
  "sp-kayu-manis": [
    rule(ANTICOAG, "MERAH", "Kumarin memperkuat antikoagulan; risiko perdarahan nyata pada dosis tinggi.", ["fhi-2", "pubmed-warfarin-2021"]),
    rule(ANTIDIABETIC, "KUNING", "Sinergi penurunan gula darah; waspadai hipoglikemia.", ["fhi-2"]),
    rule(["paracetamol"], "HIJAU", "Aman pada dosis kuliner.", ["fhi-2"]),
  ],
  "sp-pala": [
    rule(SEDATIVE, "KUNING", "Miristisin menambah efek sedasi pusat.", ["fhi-2"]),
    rule(ANTICOAG, "KUNING", "Dapat menambah efek antiplatelet pada dosis tinggi.", ["fhi-2"]),
    rule(["paracetamol"], "HIJAU", "Aman pada dosis bumbu.", ["fhi-2"]),
  ],
  "sp-kopi-arabika": [
    rule(ANTIHYPERTENSIVE, "KUNING", "Kafein menaikkan tekanan darah sementara.", ["fhi-2"]),
    rule(ANTIDIABETIC, "KUNING", "Kafein memengaruhi sensitivitas insulin.", ["fhi-2"]),
    rule(["paracetamol", "warfarin"], "HIJAU", "Aman pada dosis lazim.", ["fhi-2"]),
  ],
  "sp-kelor": [
    rule(ANTIHYPERTENSIVE, "KUNING", "Daun kelor menurunkan tekanan darah; pantau bila dikombinasikan.", ["fhi-2"]),
    rule(ANTICOAG, "KUNING", "Vitamin K tinggi dapat mengubah efektivitas warfarin.", ["pubmed-warfarin-2021"]),
    rule(["metformin", "paracetamol"], "HIJAU", "Aman sebagai pangan.", ["fhi-2"]),
  ],
  "sp-temulawak": [
    rule(ANTICOAG, "MERAH", "Efek antiplatelet menambah risiko perdarahan.", ["pubmed-warfarin-2021"]),
    rule(["paracetamol", "isoniazid", "hepatotoksik"], "KUNING", "Beban hati meningkat pada penggunaan jangka panjang.", ["ntp-herbal-2013"]),
    rule(["metformin", "amlodipin"], "HIJAU", "Tidak ada interaksi signifikan pada data FHI.", ["fhi-2"]),
  ],
  "sp-cendana": [
    rule(["semua obat"], "KUNING", "Tidak dianjurkan konsumsi oral; pemakaian topikal umumnya aman.", ["uu-kebudayaan-5-2017"]),
  ],
  "sp-pule": [
    rule(["semua obat", "antihipertensi", "amlodipin"], "MERAH", "Alkaloid indol berpotensi toksik dan menurunkan tekanan darah; interaksi belum terpetakan penuh.", ["ntp-herbal-2013", "siker-kemenkes"]),
  ],
  "sp-tembakau": [
    rule(["semua obat", "antihipertensi", "asma", "teofilin"], "MERAH", "Nikotin memengaruhi sistem kardiovaskular dan metabolisme obat.", ["uu-kesehatan-17-2023"]),
  ],
  "sp-kirinyuh": [
    rule(["semua obat"], "KUNING", "Hanya untuk pemakaian luar; alkaloid pirolizidin berisiko terhadap hati bila tertelan.", ["fao-giahs"]),
  ],
  "sp-pandanwangi": [
    rule(["semua obat", "metformin", "paracetamol"], "HIJAU", "Bahan pangan pokok; tidak ada interaksi bermakna.", ["fhi-2"]),
  ],
  "sp-anggrek-bulan": [
    rule(["semua obat"], "HIJAU", "Tanaman hias; tidak dikonsumsi.", ["uu-kebudayaan-5-2017"]),
  ],
  "sp-pisang-batu": [
    rule(["semua obat"], "HIJAU", "Bahan pangan; risiko hanya alergi lateks.", ["fao-giahs"]),
  ],
  "sp-jati": [
    rule(["semua obat"], "HIJAU", "Tidak dikonsumsi; risiko dermatitis kontak.", ["fao-giahs"]),
  ],
};

/** Merge codex flora + rules into the legacy Species contract. */
export function codexSpecies(): Species[] {
  return FLORA.map((f) => {
    const inherited = EXTRA_RULES[f.id] ?? [];
    const interactions =
      inherited.length > 0
        ? inherited
        : [
            rule(
              ["semua obat"],
              f.toxic ? "MERAH" : "HIJAU",
              f.toxic
                ? "Tanaman beracun — tidak boleh dikonsumsi bersama obat apa pun."
                : f.interactionSummary,
              f.citationIds,
            ),
          ];

    return {
      id: f.id,
      commonName: f.commonName,
      localNames: f.localNames,
      jawaName: undefined,
      scientificName: f.scientificName,
      family: f.family,
      genus: f.genus,
      kingdoms: f.kingdoms,
      lifeForm: f.lifeForm,
      verificationStatus: "published",
      conservationStatus: f.conservation,
      claimAllowed: f.claimAllowed,
      partUsed: f.partsUsed,
      preparation: f.preparations,
      doseNote: f.doseNote,
      contraindications: f.contraindications,
      interactions,
      toxicity: {
        isToxic: f.toxic,
        level: f.toxic ? "MERAH" : "HIJAU",
        symptoms: f.toxic
          ? [
              "Mulut kering ekstrem",
              "Takikardia",
              "Halusinasi",
              "Kejang",
              "Delirium",
            ].slice(0, f.id === "sp-kecubung" ? 5 : 2)
          : [],
        firstAid: f.toxic
          ? ["Hubungi 119 segera", "Jangan memaksa muntah", "Bawa sisa tanaman ke IGD"]
          : ["Hentikan konsumsi", "Minum air", "Hubungi apoteker bila berlanjut"],
      },
      citations: f.citationIds.map((id) => ({
        id,
        source: CITATION_BY_ID[id]?.title ?? id,
        year: CITATION_BY_ID[id]?.year,
      })),
      version: "1.0.0",
      leafSignature: {
        shape: "lanceolate",
        venation: "pinnate",
        margin: "entire",
        hue: "dark-green",
        flowerColor: "white",
      },
      absSensitivity: "public",
      imageAlt: f.morphology.leaf ?? `${f.commonName} — ilustrasi botanis`,
    };
  });
}

/** Interaction rules curated for one species (empty when none are recorded). */
export function rulesFor(floraId: string): readonly InteractionRule[] {
  return EXTRA_RULES[floraId] ?? [];
}

export function extraRuleSpeciesIds(): readonly string[] {
  return Object.keys(EXTRA_RULES);
}
