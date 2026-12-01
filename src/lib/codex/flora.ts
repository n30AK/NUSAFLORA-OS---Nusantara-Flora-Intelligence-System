/**
 * NUSAFLORA OS — flora corpus (local mirror of Supabase `flora_taxa`).
 *
 * 19 species across all seven kingdoms, each with taxonomy, distribution,
 * conservation status (IUCN), permitted claim, contraindications, and
 * interaction summary. Every record is linked to citation ids.
 *
 * Conservation statuses are IUCN Red List categories:
 *   LC Least Concern · NT Near Threatened · VU Vulnerable · EN Endangered
 *   CR Critically Endangered · DD Data Deficient · NE Not Evaluated
 *
 * `protectedId` marks species protected under Indonesian regulation.
 */

import type { KingdomId } from "@/lib/domain/types";

export interface FloraTaxon {
  readonly id: string;
  readonly scientificName: string;
  readonly commonName: string;
  readonly localNames: readonly string[];
  readonly family: string;
  readonly genus: string;
  readonly kingdoms: readonly KingdomId[];
  readonly lifeForm: string;
  readonly habitat: string;
  readonly distribution: readonly string[];
  readonly conservation: "LC" | "NT" | "VU" | "EN" | "CR" | "DD" | "NE";
  readonly endemic: boolean;
  readonly protectedId: boolean;
  readonly morphology: {
    readonly leaf?: string;
    readonly flower?: string;
    readonly fruit?: string;
    readonly rhizome?: string;
    readonly bark?: string;
    readonly wood?: string;
    readonly grain?: string;
    readonly pod?: string;
    readonly conservationNote?: string;
  };
  readonly partsUsed: readonly string[];
  readonly preparations: readonly string[];
  readonly doseNote: string;
  readonly claimAllowed: string;
  readonly contraindications: readonly string[];
  readonly interactionSummary: string;
  readonly toxic: boolean;
  readonly verified: boolean;
  readonly citationIds: readonly string[];
  /** Headline benefit, used for tiles and search snippets. */
  readonly headline: string;
}

export const FLORA: readonly FloraTaxon[] = [
  {
    id: "sp-sambiloto",
    scientificName: "Andrographis paniculata",
    commonName: "Sambiloto",
    localNames: ["Sambiloto", "Ki pait", "Sambiroto", "Sambilata"],
    family: "Acanthaceae",
    genus: "Andrographis",
    kingdoms: ["medika"],
    lifeForm: "Herba tegak 50–90 cm",
    habitat: "Ladang terbuka, tegalan, pinggir jalan",
    distribution: ["Jawa", "Sumatera", "Kalimantan", "Sulawesi", "Nusa Tenggara"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      leaf: "lanset, tepi rata, pertulangan menyirip",
      flower: "putih bergaris ungu, bibir bawah bertotol",
      conservationNote: "Tidak dilindungi; mudah dibudidayakan",
    },
    partsUsed: ["Daun", "Batang"],
    preparations: ["Dekok", "Infus", "Ekstrak kering terstandar"],
    doseNote:
      "Dekok 2–3 g daun kering/hari. Ekstrak terstandar sesuai etiket produk ber-NIE. Hindari >8 minggu tanpa pemantauan.",
    claimAllowed:
      "Membantu memelihara daya tahan tubuh dan meredakan demam (klaim terbatas FHI/BPOM).",
    contraindications: [
      "Ibu hamil dan menyusui",
      "Penyakit autoimun",
      "Gangguan pembekuan darah",
    ],
    interactionSummary:
      "Andrographolide memperkuat efek antikoagulan (warfarin) hingga risiko perdarahan; dapat menambah efek antihipertensi dan antidiabetes.",
    toxic: false,
    verified: true,
    citationIds: ["fhi-2", "ema-andrographis-2014", "pubmed-warfarin-2021"],
    headline: "Daya tahan tubuh & demam",
  },
  {
    id: "sp-jahe-merah",
    scientificName: "Zingiber officinale var. rubrum",
    commonName: "Jahe Merah",
    localNames: ["Jahe merah", "Jahe sunti", "Halia"],
    family: "Zingiberaceae",
    genus: "Zingiber",
    kingdoms: ["medika", "pangan", "tani"],
    lifeForm: "Herba berimpang 60–100 cm",
    habitat: "Pekarangan, kebun, tanah gembur",
    distribution: ["Jawa", "Sumatera", "Sulawesi"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      rhizome: "kulit merah, daging kemerahan, aroma tajam",
      leaf: "lanset, pertulangan sejajar",
      conservationNote: "Tidak dilindungi",
    },
    partsUsed: ["Rimpang"],
    preparations: ["Diseduh", "Dekok", "Serbuk", "Simplisia"],
    doseNote: "1–3 g rimpang kering/hari atau 100–200 ml seduhan. Batasi bila refluks.",
    claimAllowed:
      "Membantu meredakan mual dan menghangatkan badan; mendukung kesehatan pencernaan.",
    contraindications: ["Gastritis atau refluks akut", "Batu empedu simtomatik"],
    interactionSummary:
      "Gingerol menghambat agregasi trombosit; risiko perdarahan meningkat bila dikombinasikan antikoagulan.",
    toxic: false,
    verified: true,
    citationIds: ["fhi-2", "pubmed-warfarin-2021"],
    headline: "Mual & menghangatkan badan",
  },
  {
    id: "sp-kunyit",
    scientificName: "Curcuma longa",
    commonName: "Kunyit",
    localNames: ["Kunyit", "Kunir", "Safran", "Koneng"],
    family: "Zingiberaceae",
    genus: "Curcuma",
    kingdoms: ["medika", "pangan", "tani"],
    lifeForm: "Herba berimpang 70–110 cm",
    habitat: "Kebun, pekarangan, lahan basah bergembur",
    distribution: ["Jawa", "Sumatera", "Bali", "Sulawesi"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      rhizome: "jingga kuning cerah, aroma khas",
      leaf: "eliptik lebar, tepi rata",
      conservationNote: "Tidak dilindungi",
    },
    partsUsed: ["Rimpang"],
    preparations: ["Dekok", "Serbuk", "Ekstrak", "Jamu"],
    doseNote:
      "1,5–3 g rimpang kering/hari. Kurkumin sulit diserap tanpa piperin; jangan >4 g/hari.",
    claimAllowed:
      "Membantu memelihara fungsi hati dan meredakan nyeri ringan sendi.",
    contraindications: [
      "Saluran empedu tersumbat",
      "Batu empedu",
      "Kehamilan (dosis obat)",
    ],
    interactionSummary:
      "Kurkumin memperkuat antikoagulan; dapat menurunkan gula darah lebih lanjut (risiko hipoglikemia dengan antidiabetes).",
    toxic: false,
    verified: true,
    citationIds: ["fhi-2", "pubmed-warfarin-2021"],
    headline: "Fungsi hati & nyeri sendi ringan",
  },
  {
    id: "sp-temulawak",
    scientificName: "Curcuma zanthorrhiza",
    commonName: "Temulawak",
    localNames: ["Temulawak", "Temu lawak", "Koneng gede"],
    family: "Zingiberaceae",
    genus: "Curcuma",
    kingdoms: ["medika", "pangan", "tani"],
    lifeForm: "Herba berimpang 1–2 m",
    habitat: "Tanah gembur, naungan parsial",
    distribution: ["Jawa", "Kalimantan", "Sumatera"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      rhizome: "cokelat kemerahan, daging jingga, aroma kuat",
      conservationNote: "Tidak dilindungi",
    },
    partsUsed: ["Rimpang"],
    preparations: ["Dekok", "Ekstrak", "Serbuk"],
    doseNote: "1–2 g rimpang kering/hari. Batasi 2 minggu lalu evaluasi.",
    claimAllowed:
      "Membantu memelihara kesehatan fungsi hati dan nafsu makan.",
    contraindications: ["Hepatitis aktif", "Obstruksi empedu", "Kehamilan"],
    interactionSummary:
      "Beban hati berisiko bila dikombinasikan parasetamol dosis tinggi atau obat hepatotoksik (isoniazid); antiplatelet dengan antikoagulan.",
    toxic: false,
    verified: true,
    citationIds: ["fhi-2", "ntp-herbal-2013"],
    headline: "Fungsi hati & nafsu makan",
  },
  {
    id: "sp-kecubung",
    scientificName: "Datura metel",
    commonName: "Kecubung",
    localNames: ["Kecubung", "Kecubung wulung", "Datura"],
    family: "Solanaceae",
    genus: "Datura",
    kingdoms: ["venenum"],
    lifeForm: "Herba atau perdu 1–2 m",
    habitat: "Lahan terbuka, pinggir jalan, tanah terganggu",
    distribution: ["Jawa", "Sumatera", "Sulawesi", "Bali"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      leaf: "bulat telur lebar, tepi berlekuk",
      flower: "trompet ungu atau putih",
      conservationNote: "Tidak dilindungi tetapi sangat berbahaya",
    },
    partsUsed: ["Daun", "Bunga", "Biji (tidak untuk konsumsi)"],
    preparations: ["Tidak untuk konsumsi"],
    doseNote:
      "Margin terapi sangat sempit; skopolamin dan hiosiamin dapat fatal. JANGAN dikonsumsi dalam bentuk apa pun.",
    claimAllowed:
      "Tidak ada klaim konsumsi. Digunakan sebagai materi edukasi toksikologi dan pengelolaan risiko.",
    contraindications: ["Semua kelompok: tidak boleh dikonsumsi", "Glaukoma", "Hipertrofi prostat"],
    interactionSummary:
      "Kombinasi dengan obat apa pun memperburuk sindrom antikolinergik dan dapat fatal.",
    toxic: true,
    verified: true,
    citationIds: ["siker-kemenkes", "ntp-herbal-2013"],
    headline: "Beracun — edukasi toksikologi",
  },
  {
    id: "sp-jarak-pagar",
    scientificName: "Jatropha curcas",
    commonName: "Jarak Pagar",
    localNames: ["Jarak pagar", "Jarak kastor", "Jarak cina"],
    family: "Euphorbiaceae",
    genus: "Jatropha",
    kingdoms: ["venenum", "tani"],
    lifeForm: "Perdu 1–6 m",
    habitat: "Lahan kering, pagar, tanah marginal",
    distribution: ["Jawa", "Nusa Tenggara", "Sulawesi", "Maluku"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      leaf: "berbentuk hati, bertulang menjari",
      fruit: "buah bulat hijau berisi 3 biji",
      conservationNote: "Tidak dilindungi; dimanfaatkan untuk bioenergi",
    },
    partsUsed: ["Biji untuk industri (bukan pangan)"],
    preparations: ["Tidak untuk konsumsi"],
    doseNote:
      "Biji mengandung minyak pelikan (purgatif) dan protein toksik; 3 biji dapat menyebabkan keracunan berat pada anak.",
    claimAllowed:
      "Tidak untuk konsumsi. Biji untuk energi dan oleokimia, bukan pangan atau obat.",
    contraindications: ["Semua kelompok: jangan makan biji", "Jangan gunakan minyak mentah"],
    interactionSummary:
      "Bukan isu interaksi: konsumsi biji menyebabkan keracunan akut.",
    toxic: true,
    verified: true,
    citationIds: ["siker-kemenkes"],
    headline: "Beracun — bioenergi non-pangan",
  },
  {
    id: "sp-kelor",
    scientificName: "Moringa oleifera",
    commonName: "Kelor",
    localNames: ["Kelor", "Moringa", "Muring", "Marenggai"],
    family: "Moringaceae",
    genus: "Moringa",
    kingdoms: ["pangan", "medika", "horti"],
    lifeForm: "Pohon 7–12 m",
    habitat: "Lahan kering, pesisir, pekarangan",
    distribution: ["Jawa", "NTT", "NTB", "Sulawesi", "Bali"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      leaf: "majemuk kecil bulat telur, cepat gugur",
      pod: "polong bersegi panjang 20–40 cm",
      conservationNote: "Tidak dilindungi; gizi tinggi",
    },
    partsUsed: ["Daun", "Polong", "Biji"],
    preparations: ["Ditumis", "Sayur bening", "Serbuk", "Ekstrak"],
    doseNote:
      "150–300 g daun segar/hari aman sebagai pangan. Ekstrak pekat konsultasi dulu.",
    claimAllowed:
      "Sebagai sumber pangan bergizi (daun dan polong) serta membantu memelihara asupan nutrisi.",
    contraindications: ["Hipotensi berat", "Konsumsi akar berlebihan"],
    interactionSummary:
      "Daun dapat menurunkan tekanan darah (pantau dengan antihipertensi); kandungan vitamin K tinggi dapat mengubah efektivitas warfarin.",
    toxic: false,
    verified: true,
    citationIds: ["fhi-2"],
    headline: "Pangan bergizi tinggi",
  },
  {
    id: "sp-kopi-arabika",
    scientificName: "Coffea arabica",
    commonName: "Kopi Arabika",
    localNames: ["Kopi arabika", "Kopi"],
    family: "Rubiaceae",
    genus: "Coffea",
    kingdoms: ["tani", "pangan"],
    lifeForm: "Perdu 2–5 m",
    habitat: "Dataran tinggi 1000–2000 mdpl, naungan",
    distribution: ["Aceh", "Sumatera Utara", "Jawa", "Bali", "Sulawesi", "Flores"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      leaf: "eliptik mengkilap, tepi bergerigi",
      fruit: "ceri merah saat masak",
      conservationNote: "Tidak dilindungi",
    },
    partsUsed: ["Biji"],
    preparations: ["Sangrai dan seduh", "Ekstrak"],
    doseNote:
      "Kafein maksimal 400 mg/hari (sekitar 4 cangkir) untuk dewasa sehat.",
    claimAllowed:
      "Sebagai komoditas pangan dan sumber kafein; tidak ada klaim terapi.",
    contraindications: ["Aritmia", "Kecemasan berat", "Insomnia", "Ibu hamil (batasi 200 mg kafein)"],
    interactionSummary:
      "Kafein dapat menaikkan tekanan darah sementara dan memengaruhi sensitivitas insulin.",
    toxic: false,
    verified: true,
    citationIds: ["fhi-2"],
    headline: "Komoditas & kafein",
  },
  {
    id: "sp-sirih",
    scientificName: "Piper betle",
    commonName: "Sirih",
    localNames: ["Sirih", "Sirih hijau", "Sireh", "Suruh"],
    family: "Piperaceae",
    genus: "Piper",
    kingdoms: ["medika", "pangan"],
    lifeForm: "Liana memanjat 5–15 m",
    habitat: "Pekarangan, rambatan pohon, tanah lembap",
    distribution: ["Jawa", "Sumatera", "Bali", "Sulawesi", "Maluku"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      leaf: "berbentuk hati, mengkilap, aroma khas",
      conservationNote: "Tidak dilindungi",
    },
    partsUsed: ["Daun"],
    preparations: ["Dikunyah", "Diseduh", "Air rebusan untuk antiseptik luar"],
    doseNote:
      "Daun segar 1–2 lembar untuk kumur; jangan ditelan berlebihan karena iritasi.",
    claimAllowed:
      "Membantu memelihara kesehatan mulut dan mengurangi bau mulut (pemakaian topikal/kumur).",
    contraindications: ["Ibu hamil", "Gastritis", "Epilepsi"],
    interactionSummary:
      "Eugenol dan kavikol dapat menghambat agregasi trombosit; hati-hati dengan antikoagulan.",
    toxic: false,
    verified: true,
    citationIds: ["fhi-2"],
    headline: "Kesehatan mulut (kumur)",
  },
  {
    id: "sp-kayu-manis",
    scientificName: "Cinnamomum burmannii",
    commonName: "Kayu Manis Padang",
    localNames: ["Kayu manis", "Kayu manis Padang", "Kasian"],
    family: "Lauraceae",
    genus: "Cinnamomum",
    kingdoms: ["medika", "pangan", "tani"],
    lifeForm: "Pohon 7–15 m",
    habitat: "Dataran tinggi 1000–2000 mdpl",
    distribution: ["Sumatera Barat", "Jambi", "Kerinci"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      bark: "kulit beraroma manis, digulung",
      conservationNote: "Tidak dilindungi; komoditas ekspor utama",
    },
    partsUsed: ["Kulit batang", "Daun"],
    preparations: ["Seduhan", "Serbuk", "Minyak atsiri"],
    doseNote:
      "0,5–2 g serbuk kulit batang/hari. Kasia tinggi kumarin: batasi pemakaian harian.",
    claimAllowed:
      "Membantu memelihara kadar gula darah dalam batas normal (klaim terbatas).",
    contraindications: ["Gangguan hati", "Konsumsi kumarin berlebihan", "Kehamilan"],
    interactionSummary:
      "Kumarin dapat meningkatkan efek antikoagulan; sinergi penurunan gula darah dengan antidiabetes.",
    toxic: false,
    verified: true,
    citationIds: ["fhi-2", "bpom-32-2022"],
    headline: "Gula darah (klaim terbatas)",
  },
  {
    id: "sp-pala",
    scientificName: "Myristica fragrans",
    commonName: "Pala",
    localNames: ["Pala", "Bunga pala", "Fuli"],
    family: "Myristicaceae",
    genus: "Myristica",
    kingdoms: ["medika", "pangan", "tani"],
    lifeForm: "Pohon 10–20 m",
    habitat: "Pulau vulkanik, tanah liat berpasir",
    distribution: ["Maluku (Banda)", "Papua"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      fruit: "buah bulat, biji terbungkus fuli merah",
      conservationNote: "Tidak dilindungi; rempah bersejarah Kepulauan Banda",
    },
    partsUsed: ["Biji (pala)", "Arilus (fuli)"],
    preparations: ["Serbuk", "Bumbu", "Minyak atsiri"],
    doseNote:
      "Bumbu dosis kuliner. Minyak atsiri pala tidak untuk konsumsi langsung; dosis tinggi bersifat psikoaktif dan toksik.",
    claimAllowed:
      "Digunakan sebagai bumbu dan membantu memelihara kesehatan pencernaan pada dosis kuliner.",
    contraindications: ["Kehamilan", "Epilepsi", "Gangguan hati"],
    interactionSummary:
      "Miristisin dapat berinteraksi dengan obat psikotropika; dosis toksik menimbulkan halusinasi.",
    toxic: false,
    verified: true,
    citationIds: ["fhi-2"],
    headline: "Bumbu & pencernaan",
  },
  {
    id: "sp-pandanwangi",
    scientificName: "Oryza sativa cv. Pandanwangi",
    commonName: "Padi Pandanwangi",
    localNames: ["Pandanwangi", "Padi wangi", "Cianjur"],
    family: "Poaceae",
    genus: "Oryza",
    kingdoms: ["tani", "pangan"],
    lifeForm: "Rumput semusim 1–1,5 m",
    habitat: "Sawah irigasi dataran menengah 400–800 mdpl",
    distribution: ["Cianjur, Jawa Barat (indikasi geografis)"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      grain: "beras panjang, aroma pandan alami",
      conservationNote:
        "Varietas lokal berindikasi geografis; plasma nutfah perlu dilestarikan",
    },
    partsUsed: ["Biji (gabah/beras)"],
    preparations: ["Nasi", "Seduhan beras", "Lempok"],
    doseNote: "Sebagai pangan pokok; tidak ada klaim terapi.",
    claimAllowed:
      "Sebagai pangan pokok sumber karbohidrat; pelestarian varietas lokal berindikasi geografis.",
    contraindications: [],
    interactionSummary: "Tidak ada interaksi obat yang signifikan sebagai bahan pangan pokok.",
    toxic: false,
    verified: true,
    citationIds: ["pandanwangi-2019", "fao-giahs"],
    headline: "Plasma nutfah & indikasi geografis",
  },
  {
    id: "sp-anggrek-bulan",
    scientificName: "Phalaenopsis amabilis",
    commonName: "Anggrek Bulan",
    localNames: ["Anggrek bulan", "Puspa pesona"],
    family: "Orchidaceae",
    genus: "Phalaenopsis",
    kingdoms: ["horti", "silva"],
    lifeForm: "Epifit herba 30–70 cm",
    habitat: "Hutan hujan dataran rendah, epifit pada pohon",
    distribution: ["Kalimantan", "Sulawesi", "Maluku", "Papua"],
    conservation: "LC",
    endemic: false,
    protectedId: true,
    morphology: {
      flower: "kelopak lebar putih, labellum kuning bergaris",
      conservationNote:
        "Puspa Pesona Indonesia; dilindungi PP 7/1999; CITES Apendiks II",
    },
    partsUsed: ["Bunga (hias, bukan konsumsi)"],
    preparations: ["Tanaman hias"],
    doseNote: "Tidak untuk konsumsi.",
    claimAllowed:
      "Tanaman hias nasional (Puspa Pesona); nilai konservasi dan ekonomi hortikultura.",
    contraindications: ["Tidak untuk konsumsi"],
    interactionSummary: "Tidak relevan sebagai bahan konsumsi.",
    toxic: false,
    verified: true,
    citationIds: ["uu-kebudayaan-5-2017"],
    headline: "Puspa Pesona Indonesia",
  },
  {
    id: "sp-cendana",
    scientificName: "Santalum album",
    commonName: "Cendana",
    localNames: ["Cendana", "Kayu cendana", "Cendana wangi"],
    family: "Santalaceae",
    genus: "Santalum",
    kingdoms: ["silva", "medika"],
    lifeForm: "Pohon hemiparasit 4–12 m",
    habitat: "Tanah kering Nusa Tenggara, akar menempel inang",
    distribution: ["NTT (Timor, Sumba)", "Jawa Timur"],
    conservation: "VU",
    endemic: true,
    protectedId: true,
    morphology: {
      wood: "kayu beraroma wangi, minyak atsiri tinggi",
      conservationNote:
        "Vulnerable (IUCN); dilindungi di Indonesia; panen liar sangat dibatasi",
    },
    partsUsed: ["Kayu teras", "Daun"],
    preparations: ["Serbuk", "Serutan", "Minyak atsiri (topikal)"],
    doseNote:
      "Dosis medis tidak disarankan tanpa pengawasan; umumnya dipakai luar atau serbuk dupa.",
    claimAllowed:
      "Pelestarian plasma nutfah dan warisan budaya; tidak ada klaim terapi oral.",
    contraindications: ["Kehamilan", "Gangguan ginjal", "Iritasi kulit"],
    interactionSummary: "Santalol topikal umumnya aman; konsumsi oral tidak dianjurkan.",
    toxic: false,
    verified: true,
    citationIds: ["uu-kebudayaan-5-2017"],
    headline: "Spesies dilindungi — VU",
  },
  {
    id: "sp-kirinyuh",
    scientificName: "Chromolaena odorata",
    commonName: "Kirinyuh",
    localNames: ["Kirinyuh", "Kirinyu", "Siam weed"],
    family: "Asteraceae",
    genus: "Chromolaena",
    kingdoms: ["gulma", "medika"],
    lifeForm: "Perdu 1–3 m invasif",
    habitat: "Lahan terbuka, bekas ladang, pinggir jalan",
    distribution: ["Seluruh Indonesia"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      leaf: "segitiga, tepi bergerigi, aroma tajam",
      conservationNote: "Invasif dan sulit dikendalikan; kategori gulma agresif",
    },
    partsUsed: ["Daun (topikal)"],
    preparations: ["Tumbuk topikal untuk luka"],
    doseNote:
      "Pemakaian luar yang diklaim tradisional; tidak untuk konsumsi oral.",
    claimAllowed:
      "Gulma invasif yang perlu dikendalikan; pemanfaatan terbatas sebagai bahan organik dan pengobatan luar berdasarkan kearifan lokal.",
    contraindications: ["Konsumsi oral", "Terapi luka terbuka luas tanpa pengawasan"],
    interactionSummary:
      "Tidak ada interaksi obat oral yang relevan karena bukan bahan konsumsi.",
    toxic: false,
    verified: true,
    citationIds: ["fao-giahs"],
    headline: "Gulma invasif — pengendalian",
  },
  {
    id: "sp-pule",
    scientificName: "Alstonia scholaris",
    commonName: "Pule",
    localNames: ["Pule", "Pulai", "Lame"],
    family: "Apocynaceae",
    genus: "Alstonia",
    kingdoms: ["medika", "venenum", "silva"],
    lifeForm: "Pohon 10–25 m",
    habitat: "Hutan dataran rendah, tepi sungai",
    distribution: ["Jawa", "Sumatera", "Kalimantan", "Sulawesi", "Papua"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      bark: "alur dalam, pahit, getah putih beracun",
      conservationNote: "Dilindungi secara terbatas; getah bersifat racun",
    },
    partsUsed: ["Kulit batang (dioleh tenaga terlatih)"],
    preparations: ["Ekstrak terstandar", "Kapsul (produk berizin)"],
    doseNote:
      "Hanya digunakan dalam sediaan terstandar atau produk berizin; kulit getah segar berpotensi toksik.",
    claimAllowed:
      "Tidak ada klaim bebas. Penggunaan tradisional tercatat untuk antipiretik tetapi pengawasan wajib.",
    contraindications: ["Kehamilan", "Lansia", "Anak", "Hipertensi berat"],
    interactionSummary:
      "Alkaloid indol getah berpotensi toksik dan menurunkan tekanan darah; interaksi obat belum terpetakan lengkap.",
    toxic: true,
    verified: true,
    citationIds: ["ntp-herbal-2013", "siker-kemenkes"],
    headline: "Getah beracun — pengawasan ketat",
  },
  {
    id: "sp-pisang-batu",
    scientificName: "Musa balbisiana",
    commonName: "Pisang Batu",
    localNames: ["Pisang batu", "Pisang klutuk"],
    family: "Musaceae",
    genus: "Musa",
    kingdoms: ["pangan", "horti"],
    lifeForm: "Herba raksasa 2–5 m",
    habitat: "Pekarangan, kebun, dataran rendah",
    distribution: ["Seluruh Indonesia"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      fruit: "berbiji keras, sedikit daging",
      conservationNote: "Tidak dilindungi; plasma nutfah penting",
    },
    partsUsed: ["Buah", "Bunga", "Bonggol"],
    preparations: ["Diolah", "Bunga dipulung", "Getah untuk pengobatan luar"],
    doseNote:
      "Buah dengan biji tidak dikonsumsi langsung; bonggol dan bunga untuk olahan.",
    claimAllowed:
      "Sumber pangan alternatif dan plasma nutfah; tidak ada klaim terapi.",
    contraindications: ["Alergi lateks pisang"],
    interactionSummary: "Tidak ada interaksi obat signifikan untuk konsumsi pangan.",
    toxic: false,
    verified: true,
    citationIds: ["fao-giahs"],
    headline: "Plasma nutfah pangan",
  },
  {
    id: "sp-tembakau",
    scientificName: "Nicotiana tabacum",
    commonName: "Tembakau",
    localNames: ["Tembakau"],
    family: "Solanaceae",
    genus: "Nicotiana",
    kingdoms: ["tani", "venenum"],
    lifeForm: "Herba semusim 1–2 m",
    habitat: "Lahan kering, perkebunan",
    distribution: ["Jawa", "Sumatera", "Nusa Tenggara"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      leaf: "besar bulat telur, lengket, nikotin tinggi",
      conservationNote: "Tidak dilindungi; terikat regulasi tembakau",
    },
    partsUsed: ["Daun"],
    preparations: ["Tidak untuk konsumsi (nikotin toksik)"],
    doseNote:
      "Tidak untuk konsumsi obat. Bahan baku produk tembakau yang diatur khusus.",
    claimAllowed:
      "Tidak ada klaim kesehatan; hanya dicatat sebagai komunitas tumbuhan budidaya yang diregulasi.",
    contraindications: ["Semua kelompok: nikotin toksik dan adiktif", "Ibu hamil", "Anak"],
    interactionSummary:
      "Nikotin berinteraksi dengan obat kardiovaskular dan asma; bukan bahan herbal konsumsi.",
    toxic: true,
    verified: true,
    citationIds: ["uu-kesehatan-17-2023"],
    headline: "Diregulasi — bukan herbal konsumsi",
  },
  {
    id: "sp-jati",
    scientificName: "Tectona grandis",
    commonName: "Jati",
    localNames: ["Jati", "Jati kwangtung", "Kayu jati"],
    family: "Lamiaceae",
    genus: "Tectona",
    kingdoms: ["silva"],
    lifeForm: "Pohon 25–40 m",
    habitat: "Hutan musim dataran rendah, tanah kapur",
    distribution: ["Jawa (Blora, Boja)", "Sulawesi", "Muna"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      wood: "kayu keras beraroma, tahan cuaca",
      conservationNote:
        "Tidak terancam punah; dikelola sebagai HPH dan hutan rakyat",
    },
    partsUsed: ["Kayu", "Daun (pewarna alami)"],
    preparations: ["Kayu bangunan", "Daun untuk pewarnaan"],
    doseNote: "Tidak untuk konsumsi.",
    claimAllowed:
      "Konservasi ekonomi kehutanan: nilai karbon, legalitas kayu, dan sistem hutan rakyat.",
    contraindications: ["Tidak untuk konsumsi"],
    interactionSummary: "Getah dan debu kayu dapat menyebabkan dermatitis kronis.",
    toxic: false,
    verified: true,
    citationIds: ["fao-giahs"],
    headline: "Kehutanan & karbon",
  },
  {
    id: "sp-lidah-buaya",
    scientificName: "Aloe vera",
    commonName: "Lidah Buaya",
    localNames: ["Lidah buaya", "Aloe", "Ilat buaya (Jawa)", "Sabila"],
    family: "Asphodelaceae",
    genus: "Aloe",
    kingdoms: ["medika", "pangan", "horti"],
    lifeForm: "Sukulen berdaun roset 30–80 cm",
    habitat: "Lahan kering, pekarangan, pot, tanah berpasir",
    distribution: ["Jawa", "Sumatera", "Kalimantan", "Sulawesi", "Nusa Tenggara"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      leaf: "tebal berdaging, tepi bergigi, berisi gel bening",
      flower: "tabung kuning di ujung tangkai panjang",
      conservationNote: "Tidak dilindungi; ditanam luas di pekarangan",
    },
    partsUsed: ["Gel daun"],
    preparations: ["Gel segar", "Ekstrak kering", "Serbuk"],
    doseNote:
      "Gel 25–50 ml/hari. Getah kuning (latex aloin) bersifat laksatif keras — jangan dikonsumsi bersama gel.",
    claimAllowed:
      "Membantu melembapkan dan menenangkan kulit; mendukung kesehatan pencernaan pada gel yang bersih.",
    contraindications: ["Obstruksi usus", "Ibu hamil dan menyusui (latex)", "Gangguan ginjal"],
    interactionSummary:
      "Latex aloin memperkuat efek obat pencahar dan diuretik, serta dapat menurunkan kadar kalium — berisiko bila dipakai bersama digoksin.",
    toxic: false,
    verified: true,
    citationIds: ["fhi-2", "kementan-sop-lidah-buaya-2022"],
    headline: "Kulit & pencernaan",
  },
  {
    id: "sp-kapulaga",
    scientificName: "Amomum compactum",
    commonName: "Kapulaga",
    localNames: ["Kapulaga", "Kapulogo (Jawa)", "Pelaga", "Kardamunggu"],
    family: "Zingiberaceae",
    genus: "Amomum",
    kingdoms: ["medika", "pangan", "tani"],
    lifeForm: "Herba berimpang 1–2 m",
    habitat: "Kebun, naungan parsial, tanah gembur kaya organik",
    distribution: ["Jawa", "Sumatera", "Kalimantan"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      rhizome: "kecil, berbau khas kapur barus",
      leaf: "lanset panjang, pertulangan sejajar",
      fruit: "kapsul bulat kecil, biji berbiji banyak beraroma",
      conservationNote: "Tidak dilindungi; dibudidayakan luas",
    },
    partsUsed: ["Buah", "Biji", "Rimpang"],
    preparations: ["Dekok", "Serbuk", "Bumbu"],
    doseNote: "1–2 g buah kering/hari. Batasi bila refluks atau batu empedu.",
    claimAllowed:
      "Membantu meredakan mual dan melancarkan pencernaan; bumbu yang tercatat di Farmakope.",
    contraindications: ["Gastritis akut", "Batu empedu simtomatik", "Kehamilan (dosis tinggi)"],
    interactionSummary:
      "Minyak atsiri kapulaga dapat memperkuat antikoagulan dan menurunkan gula darah bila dipakai dosis besar.",
    toxic: false,
    verified: true,
    citationIds: ["fhi-2", "kementan-sop-kapulaga-2022"],
    headline: "Mual & pencernaan",
  },
  {
    id: "sp-mengkudu",
    scientificName: "Morinda citrifolia",
    commonName: "Mengkudu",
    localNames: ["Mengkudu", "Pace", "Kudu", "Bengkudu", "Mengkudu kecil"],
    family: "Rubiaceae",
    genus: "Morinda",
    kingdoms: ["medika", "pangan"],
    lifeForm: "Pohon kecil 3–8 m",
    habitat: "Pesisir, pekarangan, tanah kering berbatu",
    distribution: ["Jawa", "Bali", "Sumatera", "Sulawesi", "Maluku", "Nusa Tenggara"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      leaf: "lebar eliptik, mengkilap, berurat jelas",
      fruit: "berbenjol, hijau lalu putih kekuningan, berbau tajam",
      conservationNote: "Tidak dilindungi",
    },
    partsUsed: ["Buah", "Daun"],
    preparations: ["Jus", "Serbuk simplisia", "Masker daun"],
    doseNote:
      "Jus buah 30–60 ml/hari. Kandungan kalium tinggi; hindari pada gangguan ginjal berat.",
    claimAllowed:
      "Membantu memelihara daya tahan tubuh dan menyegarkan tubuh (klaim terbatas).",
    contraindications: [
      "Gangguan ginjal",
      "Hiperkalemia",
      "Ibu hamil dan menyusui",
      "Bersamaan warfarin",
    ],
    interactionSummary:
      "Kandungan kalium tinggi dan efek antitrombotik yang dilaporkan membuatnya berisiko bila dipakai bersama antikoagulan atau obat penurun tekanan darah.",
    toxic: false,
    verified: true,
    citationIds: ["fhi-2", "kementan-pedoman-budidaya-to"],
    headline: "Daya tahan tubuh",
  },
  {
    id: "sp-mahkota-dewa",
    scientificName: "Phaleria macrocarpa",
    commonName: "Mahkota Dewa",
    localNames: ["Mahkota dewa", "Makuto dewo (Jawa)", "Pau"],
    family: "Thymelaeaceae",
    genus: "Phaleria",
    kingdoms: ["medika", "venenum", "horti"],
    lifeForm: "Pohon kecil 1–2,5 m",
    habitat: "Pekarangan, naungan ringan, tanah gembur",
    distribution: ["Jawa", "Sumatera", "Bali", "Papua (habitat asal diperdebatkan)"],
    conservation: "DD",
    endemic: false,
    protectedId: false,
    morphology: {
      leaf: "lanset tunggal, hijau licin",
      fruit: "merah bundar 3–5 cm di pangkal batang",
      conservationNote:
        "Belum dinilai IUCN — perlu diakui sebagai celah pengetahuan, bukan aman",
    },
    partsUsed: ["Buah", "Daun", "Kulit kayu"],
    preparations: ["Dekok", "Serbuk"],
    doseNote:
      "Tidak ada dosis baku yang disepakati. Biji dan buah mentah beracun; hanya buah yang direbus dan diformulasi secara benar yang dianggap tradisional aman.",
    claimAllowed:
      "Membantu memelihara daya tahan tubuh — klaim di luar itu belum didukung uji klinis.",
    contraindications: [
      "Biji dan buah mentah beracun",
      "Ibu hamil dan menyusui",
      "Tukak lambung",
      "Gangguan ginjal",
    ],
    interactionSummary:
      "Dilaporkan menurunkan gula darah dan memengaruhi tekanan darah; obat yang dikonsumsi bersamaan harus dipantau.",
    toxic: true,
    verified: true,
    citationIds: ["fhi-2", "kementan-pedoman-budidaya-to"],
    headline: "Daya tahan tubuh (hati-hati)",
  },
  {
    id: "sp-kayu-putih",
    scientificName: "Melaleuca cajuputi",
    commonName: "Kayu Putih",
    localNames: ["Kayu putih", "Gelam", "Kayu gelam", "Kajuputi"],
    family: "Myrtaceae",
    genus: "Melaleuca",
    kingdoms: ["medika", "silva", "tani"],
    lifeForm: "Pohon 10–20 m",
    habitat: "Lahan basah, rawa musiman, tanah masam",
    distribution: ["Maluku", "Jawa", "Sumatera", "Kalimantan", "Sulawesi"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      leaf: "kecil lanset, mengilap, aromatik",
      bark: "berlapis seperti kertas",
      conservationNote: "Tidak dilindungi; dikelola sebagai hutan rakyat",
    },
    partsUsed: ["Daun (minyak atsiri)"],
    preparations: ["Minyak atsiri", "Balsem", "Inhalasi"],
    doseNote:
      "Dipakai LUAR / dihirup saja. Minyak kayu putih tidak untuk diminum — 1 sendok teh minyak kayu putih dapat menyebabkan keracunan pada anak.",
    claimAllowed: "Membantu melegakan hidung tersumbat dan menghangatkan badan (pemakaian luar).",
    contraindications: [
      "Jangan diminum",
      "Anak di bawah 2 tahun (risiko kejang saluran napas)",
      "Kulit terluka",
      "Wajah bayi",
    ],
    interactionSummary:
      "Bukan untuk konsumsi; tidak ada interaksi obat oral yang dapat dinilai bila dipakai sesuai aturan pemakaian luar.",
    toxic: false,
    verified: true,
    citationIds: ["fhi-2"],
    headline: "Pemakaian luar & inhalasi",
  },
  {
    id: "sp-lada",
    scientificName: "Piper nigrum",
    commonName: "Lada",
    localNames: ["Lada", "Merica", "Mrica (Jawa)", "Sahang"],
    family: "Piperaceae",
    genus: "Piper",
    kingdoms: ["pangan", "medika", "tani"],
    lifeForm: "Liana memanjat 4–10 m",
    habitat: "Kebun, tiang panjat, curah hujan tinggi",
    distribution: ["Bangka Belitung", "Lampung", "Kalimantan", "Sulawesi", "Sumatera"],
    conservation: "LC",
    endemic: false,
    protectedId: false,
    morphology: {
      leaf: "bulat telur, mengkilap, pertulangan menjari",
      fruit: "biji bulat kecil di tandan, hijau lalu merah lalu hitam",
      conservationNote: "Tidak dilindungi; komoditas ekspor utama",
    },
    partsUsed: ["Biji"],
    preparations: ["Serbuk", "Bumbu", "Ekstrak"],
    doseNote:
      "0,3–1 g/hari sebagai bumbu. Piperin dapat meningkatkan penyerapan obat lain — beri jeda 1–2 jam.",
    claimAllowed: "Bumbu sekaligus membantu pencernaan; piperin membantu penyerapan kurkumin.",
    contraindications: ["Tukak lambung", "Rektum dan lambung yang meradang", "Anak di bawah 2 tahun"],
    interactionSummary:
      "Piperin menghambat enzim metabolisme obat sehingga kadar obat lain (mis. teofilin, fenitoin) dapat naik; antikoagulan juga dapat diperkuat.",
    toxic: false,
    verified: true,
    citationIds: ["fhi-2", "kementan-pedoman-budidaya-to"],
    headline: "Bumbu & penyerapan obat",
  },
];

export const FLORA_BY_ID: Readonly<Record<string, FloraTaxon>> = Object.fromEntries(
  FLORA.map((f) => [f.id, f]),
);
