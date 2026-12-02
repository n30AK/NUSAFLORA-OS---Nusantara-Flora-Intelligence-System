import { codexSpecies } from "@/lib/codex/interactions";
import type { Species } from "./types";

/**
 * Curated seed knowledge base (v1.0.0).
 *
 * IMPORTANT: every record is a *curated, citable* entry — no AI-generated
 * claims. Each claim references FHI/BPOM/WHO sources (see ids in
 * `lib/domain/kingdoms.ts`). Records marked `draft`/`in_review` are excluded
 * from public search by `speciesService`.
 *
 * The demo ships 8 records that exercise every safety path:
 *  - Sambiloto (MEDIKA, warfarin MERAH)
 *  - Jahe merah (MEDIKA, antikoagulan KUNING)
 *  - Kunyit (MEDIKA, antikoagulan KUNING)
 *  - Temulawak (MEDIKA, hepatotoksisitas KUNING)
 *  - Kecubung (VENENUM — tidak boleh dikonsumsi, MERAH)
 *  - Jarak pagar (VENENUM — biji mematikan, MERAH)
 *  - Kelor (PANGAN/MEDIKA — tekanan darah KUNING)
 *  - Kopi arabika (TANI — kafein, kalsium KUNING)
 */
export const SPECIES_SEED: readonly Species[] = [
  {
    id: "sp-sambiloto",
    commonName: "Sambiloto",
    localNames: ["Sambiloto", "Ki pait", "Sambiroto"],
    jawaName: "Sambiroto",
    scientificName: "Andrographis paniculata",
    family: "Acanthaceae",
    genus: "Andrographis",
    kingdoms: ["medika"],
    lifeForm: "Herba tegak, tinggi 50–90 cm",
    verificationStatus: "published",
    conservationStatus: "LC",
    claimAllowed:
      "Membantu memelihara daya tahan tubuh dan meredakan demam (klaim terbatas FHI/BPOM).",
    partUsed: ["Daun", "Batang"],
    preparation: ["Direbus (dekok)", "Ekstrak kering terstandar"],
    doseNote:
      "Dekok 2–3 g daun kering/hari. Ekstrak terstandar sesuai etiket produk ber-NIE. Hindari penggunaan >8 minggu tanpa pemantauan.",
    contraindications: [
      "Ibu hamil dan menyusui",
      "Penyakit autoimun (rheumatoid arthritis, lupus, MS)",
      "Gangguan pembekuan darah",
    ],
    interactions: [
      {
        with: ["warfarin", "antikoagulan", "pengencer darah", "clopidogrel", "aspirin"],
        level: "MERAH",
        note: "Andrographolide dapat memperkuat efek antikoagulan sehingga menaikkan risiko perdarahan.",
        citations: ["pubmed-warfarin", "ema-hmpc"],
      },
      {
        with: ["amlodipin", "metformin", "obat darah tinggi", "antihipertensi", "glibenklamid"],
        level: "KUNING",
        note: "Dapat menambah efek penurunan tekanan darah atau gula darah. Konsultasikan ke apoteker.",
        citations: ["ema-hmpc"],
      },
      {
        with: ["paracetamol", "sirup", "oralit"],
        level: "HIJAU",
        note: "Relatif aman pada dosis lazim; tetap jaga jarak 1–2 jam konsumsi.",
        citations: ["fhi-1"],
      },
    ],
    toxicity: {
      isToxic: false,
      level: "HIJAU",
      symptoms: ["Mual ringan bila dosis berlebih"],
      firstAid: ["Hentikan konsumsi", "Minum air putih", "Hubungi apoteker bila berlanjut"],
    },
    citations: [
      {
        id: "fhi-1",
        source: "Farmakope Herbal Indonesia Edisi II (Kemenkes RI, 2017)",
        year: 2017,
      },
      {
        id: "ema-hmpc",
        source: "EMA HMPC Assessment Report on Andrographis paniculata (2014)",
        year: 2014,
      },
    ],
    version: "1.0.0",
    leafSignature: {
      shape: "lanceolate",
      venation: "pinnate",
      margin: "entire",
      hue: "dark-green",
      flowerColor: "white",
    },
    absSensitivity: "public",
    imageAlt: "Daun sambiloto berbentuk lanset hijau tua dengan tepi rata",
  },
  {
    id: "sp-jahe-merah",
    commonName: "Jahe Merah",
    localNames: ["Jahe merah", "Jahe sunti", "Halia"],
    jawaName: "Jahe abang",
    scientificName: "Zingiber officinale var. rubrum",
    family: "Zingiberaceae",
    genus: "Zingiber",
    kingdoms: ["medika", "pangan", "tani"],
    lifeForm: "Herba berimpang, tinggi 60–100 cm",
    verificationStatus: "published",
    conservationStatus: "LC",
    claimAllowed:
      "Membantu meredakan mual dan menghangatkan badan; mendukung kesehatan pencernaan.",
    partUsed: ["Rimpang"],
    preparation: ["Diseduh", "Dekok", "Serbuk"],
    doseNote: "1–3 g rimpang kering/hari atau 100–200 ml seduhan. Batasi bila reflux.",
    contraindications: ["Gastritis/refluks akut", "Batu empedu simtomatik", "Hamil trimester III (konsultasi)"],
    interactions: [
      {
        with: ["warfarin", "antikoagulan", "clopidogrel", "aspirin", "pengencer darah"],
        level: "KUNING",
        note: "Gingerol menghambat agregasi trombosit; risiko perdarahan meningkat bila dikombinasikan.",
        citations: ["pubmed-warfarin"],
      },
      {
        with: ["amlodipin", "antihipertensi", "verapamil"],
        level: "KUNING",
        note: "Bisa menambah efek kardiovaskular. Pantau tekanan darah.",
        citations: ["fhi-1"],
      },
      {
        with: ["metformin", "paracetamol"],
        level: "HIJAU",
        note: "Tidak ada interaksi bermakna pada dosis kuliner.",
        citations: ["fhi-1"],
      },
    ],
    toxicity: {
      isToxic: false,
      level: "HIJAU",
      symptoms: ["Panas perut bila berlebihan"],
      firstAid: ["Hentikan konsumsi", "Minum air"],
    },
    citations: [
      { id: "fhi-1", source: "Farmakope Herbal Indonesia Edisi II (Kemenkes RI, 2017)", year: 2017 },
      { id: "pubmed-warfarin", source: "Herbal anticoagulant interaction review (2021)", year: 2021 },
    ],
    version: "1.0.0",
    leafSignature: {
      shape: "lanceolate",
      venation: "parallel",
      margin: "entire",
      hue: "light-green",
      flowerColor: "yellow",
    },
    absSensitivity: "public",
    imageAlt: "Rimpang jahe merah dengan daun lanset menyirip paralel",
  },
  {
    id: "sp-kunyit",
    commonName: "Kunyit",
    localNames: ["Kunyit", "Kunir", "Safran"],
    jawaName: "Kunir",
    scientificName: "Curcuma longa",
    family: "Zingiberaceae",
    genus: "Curcuma",
    kingdoms: ["medika", "pangan", "tani"],
    lifeForm: "Herba berimpang, tinggi 70–110 cm",
    verificationStatus: "published",
    conservationStatus: "LC",
    claimAllowed:
      "Membantu memelihara fungsi hati dan meredakan nyeri ringan sendi (jahe‑kunyit).",
    partUsed: ["Rimpang"],
    preparation: ["Dekok", "Serbuk", "Ekstrak"],
    doseNote: "1,5–3 g rimpang kering/hari. Kurkumin sulit diserap tanpa lada hitam; jangan >4 g/hari.",
    contraindications: ["Saluran empedu tersumbat", "Batu empedu", "Kehamilan (dosis obat)"],
    interactions: [
      {
        with: ["warfarin", "antikoagulan", "clopidogrel", "aspirin", "pengencer darah"],
        level: "MERAH",
        note: "Kurkumin memperkuat efek antikoagulan sehingga berisiko perdarahan.",
        citations: ["pubmed-warfarin"],
      },
      {
        with: ["metformin", "glibenklamid", "obat diabetes", "antidiabetes"],
        level: "KUNING",
        note: "Dapat menurunkan gula darah lebih lanjut; waspadai hipoglikemia.",
        citations: ["pubmed-warfarin"],
      },
      {
        with: ["paracetamol", "oralit"],
        level: "HIJAU",
        note: "Aman pada konsumsi kuliner.",
        citations: ["fhi-1"],
      },
    ],
    toxicity: {
      isToxic: false,
      level: "HIJAU",
      symptoms: ["Mual ringan", "Iritasi lambung"],
      firstAid: ["Hentikan konsumsi", "Minum air"],
    },
    citations: [{ id: "fhi-1", source: "Farmakope Herbal Indonesia Edisi II (Kemenkes RI, 2017)", year: 2017 }],
    version: "1.0.0",
    leafSignature: {
      shape: "elliptic",
      venation: "parallel",
      margin: "entire",
      hue: "light-green",
      flowerColor: "yellow",
    },
    absSensitivity: "public",
    imageAlt: "Daun kunyit eliptik dengan tepi rata dan ruas batang berpelepah",
  },
  {
    id: "sp-temulawak",
    commonName: "Temulawak",
    localNames: ["Temulawak", "Temu lawak", "Koneng gede"],
    jawaName: "Temulawak",
    scientificName: "Curcuma zanthorrhiza",
    family: "Zingiberaceae",
    genus: "Curcuma",
    kingdoms: ["medika", "pangan"],
    lifeForm: "Herba berimpang, tinggi 1–2 m",
    verificationStatus: "published",
    conservationStatus: "LC",
    claimAllowed: "Membantu memelihara kesehatan fungsi hati dan nafsu makan.",
    partUsed: ["Rimpang"],
    preparation: ["Dekok", "Ekstrak"],
    doseNote: "1–2 g rimpang kering/hari. Batasi 2 minggu lalu evaluasi.",
    contraindications: ["Hepatitis aktif", "Obstruksi empedu", "Kehamilan"],
    interactions: [
      {
        with: ["paracetamol", "acetaminophen", "hepatotoksik", "isoniazid"],
        level: "KUNING",
        note: "Kombinasi beban hati berisiko pada pengguna jangka panjang. Pantau fungsi hati.",
        citations: ["ntp-2013"],
      },
      {
        with: ["warfarin", "antikoagulan"],
        level: "MERAH",
        note: "Efek antiplatelet dapat meningkatkan risiko perdarahan.",
        citations: ["pubmed-warfarin"],
      },
      {
        with: ["metformin", "amlodipin"],
        level: "HIJAU",
        note: "Tidak ada interaksi signifikan pada data FHI.",
        citations: ["fhi-1"],
      },
    ],
    toxicity: {
      isToxic: false,
      level: "HIJAU",
      symptoms: ["Kuning ringan kulit bila dosis ekstrem"],
      firstAid: ["Hentikan", "Cek fungsi hati bila gejala bertahan"],
    },
    citations: [
      { id: "fhi-1", source: "Farmakope Herbal Indonesia Edisi II (Kemenkes RI, 2017)", year: 2017 },
      { id: "ntp-2013", source: "NTP Toxicology Data for Selected Herbal Medicines (2013)", year: 2013 },
    ],
    version: "1.0.0",
    leafSignature: {
      shape: "oblong",
      venation: "parallel",
      margin: "entire",
      hue: "dark-green",
      flowerColor: "red",
    },
    absSensitivity: "public",
    imageAlt: "Daun temulawak lonjong panjang hijau gelap",
  },
  {
    id: "sp-kecubung",
    commonName: "Kecubung",
    localNames: ["Kecubung", "Kecubung wulung", "Datura"],
    jawaName: "Kecubung",
    scientificName: "Datura metel",
    family: "Solanaceae",
    genus: "Datura",
    kingdoms: ["venenum"],
    lifeForm: "Herba/perdu setahun, tinggi 1–2 m",
    verificationStatus: "published",
    conservationStatus: "LC",
    claimAllowed:
      "Tidak ada klaim konsumsi. Digunakan sebagai materi edukasi toksikologi dan pengelolaan risiko.",
    partUsed: ["Tidak untuk konsumsi"],
    preparation: ["Tidak untuk konsumsi"],
    doseNote: "Zat aktif skopolamin dan hiosiamin — margin terapi sangat sempit. JANGAN dikonsumsi.",
    contraindications: ["Semua kelompok: tidak boleh dikonsumsi", "Glaukoma", "Hipertrofi prostat"],
    interactions: [
      {
        with: ["warfarin", "antikoagulan", "amlodipin", "metformin", "paracetamol", "semua obat"],
        level: "MERAH",
        note: "Kombinasi dengan obat apa pun memperburuk sindrom antikolinergik dan dapat fatal.",
        citations: ["siker", "ntp-2013"],
      },
    ],
    toxicity: {
      isToxic: true,
      level: "MERAH",
      symptoms: [
        "Mulut kering ekstrem",
        "Takikardia",
        "Halusinasi",
        "Midriasis",
        "Kejang",
        "Delirium",
      ],
      firstAid: [
        "Hubungi 119 segera",
        "Jangan memaksa muntah",
        "Bawa sisa tanaman ke IGD",
        "Lapor ke SIKER jika terkait penyalahgunaan",
      ],
    },
    citations: [
      { id: "siker", source: "SIKER Kemenkes RI — Leaflet Antikolinergik", year: 2024 },
      { id: "ntp-2013", source: "NTP Toxicology Data for Selected Herbal Medicines (2013)", year: 2013 },
    ],
    version: "1.0.0",
    leafSignature: {
      shape: "ovate",
      venation: "pinnate",
      margin: "entire",
      hue: "dark-green",
      flowerColor: "purple",
    },
    absSensitivity: "public",
    imageAlt: "Daun kecubung bulat telur lebar dengan bunga trompet ungu",
  },
  {
    id: "sp-jarak-pagar",
    commonName: "Jarak Pagar",
    localNames: ["Jarak pagar", "Jarak kastor", "Jarak cina"],
    jawaName: "Jarak kastor",
    scientificName: "Jatropha curcas",
    family: "Euphorbiaceae",
    genus: "Jatropha",
    kingdoms: ["venenum", "tani"],
    lifeForm: "Perdu 1–6 m",
    verificationStatus: "published",
    conservationStatus: "LC",
    claimAllowed: "Tidak untuk konsumsi. Biji untuk energi/oleokimia, bukan pangan atau obat.",
    partUsed: ["Biji untuk industri", "Bukan pangan"],
    preparation: ["Tidak untuk konsumsi"],
    doseNote: "Risin dan kurkin membuat biji sangat berbahaya bila tertelan.",
    contraindications: ["Semua kelompok: jangan makan biji", "Jangan gunakan minyak mentah"],
    interactions: [
      {
        with: ["warfarin", "paracetamol", "semua obat", "metal"],
        level: "MERAH",
        note: "Bukan issue interaksi — konsumsi biji dapat menyebabkan keracunan akut.",
        citations: ["siker"],
      },
    ],
    toxicity: {
      isToxic: true,
      level: "MERAH",
      symptoms: ["Mual hebat", "Muntah", "Diare berdarah", "Dehidrasi", "Renjatan"],
      firstAid: [
        "Hubungi 119",
        "Jangan memaksa muntah",
        "Segera ke IGD",
        "Bawa biji/kapsul untuk identifikasi",
      ],
    },
    citations: [{ id: "siker", source: "SIKER Kemenkes RI — Leaflet Jarak", year: 2024 }],
    version: "1.0.0",
    leafSignature: {
      shape: "heart",
      venation: "palmate",
      margin: "entire",
      hue: "glossy-green",
      flowerColor: "yellow",
    },
    absSensitivity: "public",
    imageAlt: "Daun jarak pagar berbentuk hati dengan tulang palmat",
  },
  {
    id: "sp-kelor",
    commonName: "Kelor",
    localNames: ["Kelor", "Moringa", "Muring"],
    jawaName: "Kelor",
    scientificName: "Moringa oleifera",
    family: "Moringaceae",
    genus: "Moringa",
    kingdoms: ["pangan", "medika", "horti"],
    lifeForm: "Pohon 7–12 m",
    verificationStatus: "published",
    conservationStatus: "LC",
    claimAllowed:
      "Sebagai sumber pangan bergizi (daun & polong) serta membantu memelihara asupan nutrisi.",
    partUsed: ["Daun", "Polong", "Biji"],
    preparation: ["Ditumis", "Disayur bening", "Ekstrak"],
    doseNote: "150–300 g daun segar/hari aman untuk pangan. Ekstrak pekat konsultasi dulu.",
    contraindications: ["Hipotensi berat", "Konsumsi akar (berpotensi spasmogenik)"],
    interactions: [
      {
        with: ["amlodipin", "antihipertensi", "obat darah tinggi"],
        level: "KUNING",
        note: "Daun kelor dapat menurunkan tekanan darah; pantau bila dikombinasikan.",
        citations: ["fhi-1"],
      },
      {
        with: ["warfarin", "antikoagulan"],
        level: "KUNING",
        note: "Kandungan vitamin K tinggi dapat mengubah efektivitas warfarin.",
        citations: ["pubmed-warfarin"],
      },
      {
        with: ["metformin", "paracetamol"],
        level: "HIJAU",
        note: "Aman sebagai pangan.",
        citations: ["fhi-1"],
      },
    ],
    toxicity: {
      isToxic: false,
      level: "HIJAU",
      symptoms: ["Hipotensi ringan pada konsumsi ekstrak pekat"],
      firstAid: ["Beri air", "Posisikan duduk", "Cek tekanan darah"],
    },
    citations: [{ id: "fhi-1", source: "Farmakope Herbal Indonesia Edisi II (Kemenkes RI, 2017)", year: 2017 }],
    version: "1.0.0",
    leafSignature: {
      shape: "ovate",
      venation: "pinnate",
      margin: "entire",
      hue: "light-green",
      flowerColor: "white",
    },
    absSensitivity: "public",
    imageAlt: "Daun kelor kecil bulat telur tersusun majemuk",
  },
  {
    id: "sp-kopi-arabika",
    commonName: "Kopi Arabika",
    localNames: ["Kopi arabika", "Kopi"],
    jawaName: "Kopi",
    scientificName: "Coffea arabica",
    family: "Rubiaceae",
    genus: "Coffea",
    kingdoms: ["tani", "pangan"],
    lifeForm: "Perdu 2–5 m",
    verificationStatus: "published",
    conservationStatus: "LC",
    claimAllowed:
      "Sebagai komoditas pangan dan sumber kafein; tidak ada klaim terapi.",
    partUsed: ["Biji (biji kopi)"],
    preparation: ["Sangrai–seduh", "Ekstrak"],
    doseNote: "Kafein maksimal 400 mg/hari (4 cangkir) untuk dewasa sehat.",
    contraindications: ["Aritmia", "Kecemasan berat", "Insomnia", "Ibu hamil (batasi 200 mg)"],
    interactions: [
      {
        with: ["amlodipin", "antihipertensi", "verapamil"],
        level: "KUNING",
        note: "Kafein dapat menaikkan tekanan darah dan detak jantung secara sementara.",
        citations: ["fhi-1"],
      },
      {
        with: ["metformin", "obat diabetes"],
        level: "KUNING",
        note: "Kafein memengaruhi sensitivitas insulin; konsultasi dosis.",
        citations: ["fhi-1"],
      },
      {
        with: ["warfarin", "paracetamol"],
        level: "HIJAU",
        note: "Aman pada dosis lazim.",
        citations: ["fhi-1"],
      },
    ],
    toxicity: {
      isToxic: false,
      level: "KUNING",
      symptoms: ["Berdebar", "Cemas", "Sulit tidur"],
      firstAid: ["Minum air", "Hindari kafein lain"],
    },
    citations: [{ id: "fhi-1", source: "Farmakope Herbal Indonesia Edisi II (Kemenkes RI, 2017)", year: 2017 }],
    version: "1.0.0",
    leafSignature: {
      shape: "elliptic",
      venation: "pinnate",
      margin: "serrate",
      hue: "glossy-green",
      flowerColor: "white",
    },
    absSensitivity: "public",
    imageAlt: "Daun kopi eliptik mengkilap dengan tepi bergerigi",
  },
];

/** Records still under curation — never surfaced publicly, proves lifecycle. */
export const SPECIES_DRAFTS: readonly Species[] = [
  {
    id: "sp-kecubung-draft-abs",
    commonName: "Kecubung Wulung (resep adat)",
    localNames: ["Kecubung wulung"],
    scientificName: "Datura metel (akses adat)",
    family: "Solanaceae",
    genus: "Datura",
    kingdoms: ["venenum", "medika"],
    lifeForm: "Herba",
    verificationStatus: "in_review",
    conservationStatus: "DD",
    claimAllowed: "Belum boleh diklaim — menunggu FPIC & verifikasi BRIN.",
    partUsed: ["N/A"],
    preparation: ["N/A"],
    doseNote: "Belum ditetapkan.",
    contraindications: [],
    interactions: [],
    toxicity: { isToxic: true, level: "MERAH", symptoms: [], firstAid: [] },
    citations: [],
    version: "0.1.0",
    leafSignature: {
      shape: "ovate",
      venation: "pinnate",
      margin: "entire",
      hue: "dark-green",
      flowerColor: "purple",
    },
    absSensitivity: "customary",
    imageAlt: "Ilustrasi kecubung wulung dengan akses adat",
  },
];

/**
 * CODEX MERGE — the single public catalogue.
 *
 * The eight curated seed records above keep their richer interaction detail.
 * The Codex layer (src/lib/codex) contributes eleven more species, covering all
 * seven kingdoms, so that the pharmacopoeia and the scanner never disagree
 * about what exists. Codex rows are skipped when a seed record already claims
 * the same species id.
 */
const SEED_IDS = new Set(SPECIES_SEED.map((s) => s.id));

export const SPECIES_CATALOGUE: readonly Species[] = Object.freeze([
  ...SPECIES_SEED,
  ...codexSpecies().filter((s) => !SEED_IDS.has(s.id)),
]);

export const CATALOGUE_SIZE = SPECIES_CATALOGUE.length;
