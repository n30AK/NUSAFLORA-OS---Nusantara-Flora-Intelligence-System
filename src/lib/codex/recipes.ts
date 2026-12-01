/**
 * NUSAFLORA OS — recipes from manuscripts & indigenous farming knowledge.
 * Local mirror of `manuscript_recipes` and `farming_practices`.
 */

import type { ClinicalStatus } from "./manuscripts";

export interface RecipeIngredient {
  readonly floraId: string | null;
  readonly name: string;
  readonly note?: string;
}

export interface Recipe {
  readonly id: string;
  readonly manuscriptId: string;
  readonly title: string;
  readonly indication: string;
  readonly ingredients: readonly RecipeIngredient[];
  readonly preparation: readonly string[];
  readonly dosage: string;
  readonly mantra?: string;
  readonly regionalContext: string;
  readonly clinicalStatus: ClinicalStatus;
  readonly notes: string;
  readonly citationIds: readonly string[];
}

export const RECIPES: readonly Recipe[] = [
  {
    id: "res-jampi-watuk",
    manuscriptId: "serat-centhini",
    title: "Jampi Watuk (obat batuk)",
    indication: "Batuk",
    ingredients: [
      { floraId: "sp-temulawak", name: "Temu kunci", note: "rimpang" },
      { floraId: null, name: "Asam kawak", note: "asam jawa tua" },
      { floraId: null, name: "Lisah klapa", note: "minyak kelapa" },
    ],
    preparation: ["Dihaluskan", "Dicampur minyak kelapa", "Diminum"],
    dosage:
      "Diminum sembari merapal doa (Serat Centhini jilid III tembang Lonthang kaca 323).",
    mantra:
      "wonten malih jampi watuk lisah klapa kunci asem-kawak nanging mawi donga",
    regionalContext: "Jawa, Kasunanan Surakarta",
    clinicalStatus: "traditional_only",
    notes:
      "Kutipan langsung Serat Centhini III:323. Temu kunci (Boesenbergia rotunda) belum ada di korpus flora; ditautkan ke temulawak sebagai catatan terdekat dan ditandai perlu verifikasi kurator.",
    citationIds: ["sukenti-2002", "utami-2019"],
  },
  {
    id: "res-kunyit-asam",
    manuscriptId: "serat-kawruh",
    title: "Kunyit Asam",
    indication: "Nyeri haid, pegal linu, menjaga stamina",
    ingredients: [
      { floraId: "sp-kunyit", name: "Kunyit", note: "rimpang" },
      { floraId: null, name: "Asam jawa", note: "asam matang" },
      { floraId: null, name: "Gula jawa", note: "pemanis" },
    ],
    preparation: ["Direbus", "Diminum hangat"],
    dosage: "1 cangkir pagi dan sore saat keluhan muncul.",
    regionalContext: "Jawa, jamu gendong",
    clinicalStatus: "traditional_only",
    notes:
      "Resep jamu gendong yang masih hidup; belum ada uji klinis khusus kombinasi ini.",
    citationIds: ["sukenti-2002", "jamupedia-2021"],
  },
  {
    id: "res-beras-kencur",
    manuscriptId: "serat-kawruh",
    title: "Beras Kencur",
    indication: "Menambah nafsu makan, mengurangi pegal",
    ingredients: [
      { floraId: null, name: "Beras", note: "beras putih" },
      { floraId: null, name: "Kencur", note: "Kaempferia galanga" },
      { floraId: "sp-jahe-merah", name: "Jahe", note: "penghangat" },
    ],
    preparation: ["Ditumbuk", "Disaring", "Diseduh"],
    dosage: "Satu gelas sehari sebelum makan.",
    regionalContext: "Jawa, jamu gendong",
    clinicalStatus: "traditional_only",
    notes:
      "Kencur belum masuk korpus flora terverifikasi; dicatat sebagai bahan dan menunggu penambahan.",
    citationIds: ["jamupedia-2021"],
  },
  {
    id: "res-sambiloto-demam",
    manuscriptId: "serat-primbon-jampi-jawi",
    title: "Racikan Sambiloto untuk Demam",
    indication: "Demam, badan panas",
    ingredients: [
      { floraId: "sp-sambiloto", name: "Sambiloto", note: "daun" },
      { floraId: null, name: "Air", note: "pelarut" },
    ],
    preparation: ["Direbus hingga tersisa setengah", "Diminum"],
    dosage: "Setengah gelas, dua kali sehari, maksimal 5 hari.",
    regionalContext: "Jawa, Kasultanan Yogyakarta",
    clinicalStatus: "traditional_only",
    notes:
      "Tradisi sambiloto untuk demam selaras dengan indikasi FHI; dosis tetap mengikuti FHI Ed. II.",
    citationIds: ["sukenti-2002", "fhi-2"],
  },
  {
    id: "res-sirih-kumur",
    manuscriptId: "lontar-usada-bali",
    title: "Kumur Sirih",
    indication: "Sariawan, bau mulut, radang gusi",
    ingredients: [
      { floraId: "sp-sirih", name: "Sirih", note: "daun" },
      { floraId: null, name: "Air hangat", note: "pelarut" },
    ],
    preparation: ["Diseduh", "Didinginkan", "Kumur"],
    dosage: "Kumur 30 detik, dua kali sehari. Jangan ditelan.",
    regionalContext: "Bali, usada",
    clinicalStatus: "traditional_only",
    notes:
      "Praktik kumur sirih tercatat dalam tradisi usada Bali dan masih umum di masyarakat.",
    citationIds: ["kompas-2025-jamu"],
  },
  {
    id: "res-jahe-hangat",
    manuscriptId: "kitab-tibb",
    title: "Air Jahe Penghangat",
    indication: "Masuk angin, mual, badan dingin",
    ingredients: [
      { floraId: "sp-jahe-merah", name: "Jahe", note: "rimpang" },
      { floraId: null, name: "Madu", note: "pemanis" },
    ],
    preparation: ["Diseduh", "Ditambah madu"],
    dosage: "Satu cangkir, dua hingga tiga kali sehari.",
    regionalContext: "Melayu, Riau",
    clinicalStatus: "traditional_only",
    notes: "Resep sederhana yang banyak ditemukan dalam Kitab Tibb Melayu.",
    citationIds: ["utami-2019"],
  },
  {
    id: "res-kayu-manis-gula",
    manuscriptId: "serat-kawruh",
    title: "Seduhan Kayu Manis",
    indication: "Membantu menjaga kadar gula darah",
    ingredients: [{ floraId: "sp-kayu-manis", name: "Kayu manis", note: "kulit batang" }],
    preparation: ["Diseduh"],
    dosage:
      "Satu gram serbuk per cangkir, maksimal dua cangkir sehari; pantau kumarin.",
    regionalContext: "Sumatera, Jawa",
    clinicalStatus: "preclinical",
    notes:
      "Klaim gula darah memiliki dukungan pra-klinis; bukan pengganti obat diabetes.",
    citationIds: ["fhi-2", "bpom-32-2022"],
  },
  {
    id: "res-pala-cerna",
    manuscriptId: "kitab-tibb",
    title: "Pala untuk Pencernaan",
    indication: "Kembung, mual, diare ringan",
    ingredients: [{ floraId: "sp-pala", name: "Pala", note: "serbuk biji" }],
    preparation: ["Serbuk diseduh"],
    dosage:
      "Sejumput (kurang dari 1 g) per cangkir; jangan berlebihan karena miristisin.",
    regionalContext: "Maluku, Banda",
    clinicalStatus: "traditional_only",
    notes:
      "Dosis kuliner tetap; minyak pala dosis tinggi bersifat psikoaktif dan toksik.",
    citationIds: ["fhi-2"],
  },
];

export interface FarmingPractice {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly region: string;
  readonly description: string;
  readonly mechanism: string;
  readonly climateBenefit: string;
  readonly evidence: string;
  readonly citationIds: readonly string[];
  readonly unesco: boolean;
}

export const FARMING_PRACTICES: readonly FarmingPractice[] = [
  {
    id: "prak-subak",
    name: "Subak",
    category: "Irigasi komunal",
    region: "Bali",
    description:
      "Sistem irigasi komunal berbasis masyarakat yang mengatur pembagian air sawah melalui pura dan organisasi petani (subak) berlandaskan falsafah Tri Hita Karana: harmoni manusia, alam, dan Tuhan.",
    mechanism:
      "Pembagian air terjadwal dan adil melalui jaringan terowongan dan kanal; keputusan kolektif di pura subak.",
    climateBenefit:
      "Efisiensi air dan pengurangan konflik sumber daya; adaptif terhadap variabilitas musim.",
    evidence:
      "Terdaftar sebagai Warisan Dunia UNESCO sejak 2012 (Lanskap Budaya Provinsi Bali).",
    citationIds: ["unesco-subak-2012", "fao-giahs"],
    unesco: true,
  },
  {
    id: "prak-tumpang-sari",
    name: "Tumpang Sari (Pertanaman Campuran)",
    category: "Agroekologi",
    region: "Jawa, Sumatera",
    description:
      "Menanam beberapa jenis tanaman sekaligus dalam satu petak: padi–palawija–rempah, atau kopi di bawah naungan pohon pelindung (agroforestri).",
    mechanism:
      "Diversifikasi kanopi dan perakaran mengurangi erosi, memutus siklus hama, dan menjaga kelembapan tanah.",
    climateBenefit:
      "Ketahanan pangan dan iklim: pendapatan tidak bergantung pada satu komoditas.",
    evidence:
      "Praktik agroekologi yang diakui FAO sebagai model sistem pangan berkelanjutan.",
    citationIds: ["fao-giahs"],
    unesco: false,
  },
  {
    id: "prak-pupuk-kompos",
    name: "Pupuk Organik dan Kompos",
    category: "Kesuburan tanah",
    region: "Seluruh Indonesia",
    description:
      "Mengembalikan sisa tanaman dan kotoran ternak menjadi kompos untuk kesuburan tanah, menggantikan ketergantungan pupuk sintetis.",
    mechanism:
      "Dekomposisi mikroba membentuk humus, meningkatkan kapasitas tukar kation dan retensi air.",
    climateBenefit:
      "Menurunkan emisi dari pupuk sintetis dan meningkatkan sekuestrasi karbon tanah.",
    evidence: "Praktik pertanian organik yang divalidasi riset tanah tropis.",
    citationIds: ["fao-giahs"],
    unesco: false,
  },
  {
    id: "prak-pengendalian-hayati",
    name: "Pengendalian Hama Terpadu Hayati",
    category: "Perlindungan tanaman",
    region: "Jawa",
    description:
      "Memanfaatkan musuh alami (predator, parasitoid), tanaman refugia, dan pestisida nabati untuk mengendalikan hama tanpa merusak ekosistem.",
    mechanism:
      "Menjaga keseimbangan rantai makanan di sawah; refugia menyediakan habitat musuh alami.",
    climateBenefit: "Mengurangi pencemaran dan menjaga biodiversitas sawah.",
    evidence: "Selaras dengan prinsip Pengendalian Hama Terpadu (PHT) pertanian.",
    citationIds: ["fao-giahs"],
    unesco: false,
  },
  {
    id: "prak-pranata-mangsa",
    name: "Pranata Mangsa",
    category: "Pengetahuan musim",
    region: "Jawa",
    description:
      "Kalender musim Jawa yang membagi tahun menjadi 12 mangsa berdasarkan tanda alam (bintang, perilaku hewan, angin) untuk menentukan waktu tanam, panen, dan panen ikan.",
    mechanism: "Indikator fenologi dan astronomi lokal sebagai penanda iklim mikro.",
    climateBenefit:
      "Adaptasi perubahan iklim melalui pengamatan tanda alam jangka panjang.",
    evidence: "Warisan pengetahuan takbenda yang masih dipakai petani Jawa.",
    citationIds: ["uu-kebudayaan-5-2017"],
    unesco: false,
  },
  {
    id: "prak-sasi",
    name: "Sasi",
    category: "Konservasi komunal",
    region: "Maluku, Papua",
    description:
      "Larangan adat untuk memanen sumber daya tertentu pada periode tertentu, diputuskan oleh pemuka adat dan tokoh agama setempat untuk memulihkan stok.",
    mechanism:
      "Penutupan sementara kawasan atau jenis panen (laut dan darat) memberi waktu pemulihan.",
    climateBenefit: "Pengelolaan sumber daya berkelanjutan; ketahanan pangan jangka panjang.",
    evidence:
      "Praktik konservasi berbasis masyarakat yang didokumentasikan di Maluku Tenggara.",
    citationIds: ["fao-giahs"],
    unesco: false,
  },
  {
    id: "prak-terasering",
    name: "Terasering dan Sengkedan",
    category: "Konservasi tanah",
    region: "Jawa, Bali, NTT",
    description:
      "Pembuatan teras bertingkat di lahan miring dan penanaman tanaman penutup tanah untuk menahan erosi.",
    mechanism: "Memaksa air berhenti dan meresap, bukan mengalir deras membawa humus.",
    climateBenefit: "Mengurangi erosi dan longsor pada cuaca ekstrem.",
    evidence: "Praktik konservasi tanah yang diakui dalam pertanian lereng.",
    citationIds: ["fao-giahs"],
    unesco: false,
  },
  {
    id: "prak-refugia",
    name: "Tanaman Refugia dan Pagar Hidup",
    category: "Biodiversitas",
    region: "Jawa, Sumatera",
    description:
      "Menanam bunga (kenikir, marigold) dan tanaman pagar (lamtoro, gamal) di tepi sawah untuk menampung serangga baik dan mengurangi angin secara fisik.",
    mechanism: "Menyediakan makanan dan tempat berlindung bagi predator hama.",
    climateBenefit: "Mengurangi pupuk dan pestisida sintetis.",
    evidence: "Praktik PHT dan agroforestri yang terbukti menekan populasi hama.",
    citationIds: ["fao-giahs"],
    unesco: false,
  },
];

export const RECIPE_BY_ID: Readonly<Record<string, Recipe>> = Object.fromEntries(
  RECIPES.map((r) => [r.id, r]),
);
