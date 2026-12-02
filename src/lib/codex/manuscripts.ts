/**
 * NUSAFLORA OS — Codex seed (local mirror of the live Supabase `codex` schema).
 *
 * Source of truth at runtime: the Supabase project `emewanoimhpualuegduw`
 * (tables `flora_taxa`, `manuscripts`, `citations`, `manuscript_recipes`,
 * `farming_practices`, `digital_certificates`, `peer_reviews`).
 *
 * This module is the offline mirror: identical ids and content, so the app
 * renders identically whether `CODEX_LIVE=1` or the local mirror is used.
 * Keep both in sync — `npm run codex:check` compares row counts and ids.
 *
 * Sourcing rules (see docs/KNOWLEDGE-BASE.md):
 *  - manuscript facts carry the manuscript id and are quoted, never inferred;
 *  - every claim points at a citation id with an evidence tier;
 *  - traditional status is explicit (`traditional_only` is the default), so a
 *    folk remedy is never presented as clinically proven.
 */

export type EvidenceTier = 1 | 2 | 3 | 4 | 5;
export type ClinicalStatus =
  | "traditional_only"
  | "preclinical"
  | "clinical_early"
  | "clinical_supported";

export interface Manuscript {
  readonly id: string;
  readonly title: string;
  readonly alternateTitles: readonly string[];
  readonly kind: string;
  readonly era: string;
  readonly yearApprox: number | null;
  readonly language: string;
  readonly script: string;
  readonly originRegion: string;
  readonly custodian: string;
  readonly accessNote: string;
  readonly summary: string;
  readonly plantCount: number | null;
  readonly recipeCount: number | null;
  /**
   * Halaman digitalisasi yang benar-benar menunjuk naskah ini.
   *
   * Hanya boleh diisi bila tautannya menuju **naskah atau koleksi yang
   * memuatnya**, bukan ke beranda perpustakaan. Tautan ke beranda bukan
   * sumber: pembaca yang mengkliknya tidak sampai ke kitab yang ia baca.
   */
  readonly sourceUrl?: string;
  /** Apa yang pembaca temui di balik `sourceUrl`, ditulis apa adanya. */
  readonly sourceLabel?: string;
  /**
   * `true` hanya bila `sourceUrl` ada. Naskah yang disebut "telah
   * didigitalkan" tanpa alamat yang bisa dibuka adalah klaim tanpa bukti.
   */
  readonly digitized: boolean;
}

export interface Citation {
  readonly id: string;
  readonly kind:
    | "manuscript"
    | "peer_reviewed"
    | "systematic_review"
    | "ethnobotany"
    | "regulation"
    | "institutional"
    | "book"
    | "treaty";
  readonly title: string;
  readonly author?: string;
  readonly year?: number;
  readonly publisher?: string;
  readonly doi?: string;
  readonly url?: string;
  readonly evidenceTier: EvidenceTier;
  readonly note?: string;
}

/**
 * "Kebiasaan rakyat" — bukan naskah.
 *
 * Tujuh resep untuk enam spesies yang baru masuk kitab tidak dapat diklaim
 * berasal dari Centhini atau Kawruh; kita tidak pernah membaca folio yang
 * memuatnya. Menempelkannya ke naskah mana pun akan menggelembungkan angka
 * "resep terkumpul" dan merusak satu-satunya klaim yang benar-benar dapat
 * diperiksa di aplikasi ini: bahwa setiap kutipan menunjuk halaman.
 *
 * Jadi ia dicatat sebagai sumber tersendiri, dengan `recipeCount: null`
 * supaya aritmetika kesenjangan korpus tidak berubah.
 */
const FOLK_PRACTICE: Manuscript = {
  id: "kebiasaan-rakyat",
  title: "Kebiasaan Rakyat (tidak bernaskah)",
  alternateTitles: ["Praktik hidup, diwariskan lisan"],
  kind: "praktik-lisan",
  era: "Hidup sekarang",
  yearApprox: null,
  language: "Indonesia dan bahasa daerah",
  script: "—",
  originRegion: "Jawa, Sumatera, Sulawesi, Maluku",
  custodian: "Tidak ada — pengetahuan komunal",
  accessNote:
    "Tidak ada naskah. Tidak dapat dikutip halaman demi halaman, dan karena itu tidak pernah diberi label kutipan langsung.",
  summary:
    "Ramuan yang diwariskan lisan dan masih dipakai sehari-hari, dicatat sebagai praktik hidup. Sumbernya tetap disebut per entri (Farmakope atau lembar budidaya), tetapi tidak ada folio yang dapat ditunjuk.",
  plantCount: null,
  recipeCount: null,
  digitized: false,
};

export const MANUSCRIPTS: readonly Manuscript[] = [
  {
    id: "serat-centhini",
    title: "Serat Centhini",
    alternateTitles: ["Suluk Tambangraras"],
    kind: "sastra-ensiklopedia",
    era: "Kasunanan Surakarta, awal abad ke-19",
    yearApprox: 1814,
    language: "Jawa",
    script: "Aksara Jawa",
    originRegion: "Surakarta, Jawa Tengah",
    custodian: "Kraton Surakarta; Perpustakaan Reksa Pustaka",
    accessNote: "Domain publik; digitalisasi tersedia",
    summary:
      "Ensiklopedia sastra Jawa berisi adat, travelog, kuliner, dan ramuan jamu. Sukenti (2002) mencatat sekitar 104 jenis tumbuhan dalam 85 ramuan untuk sekitar 30 macam penyakit; jilid III kaca 321–330 memuat resep jamu.",
    plantCount: 104,
    recipeCount: 85,
    sourceUrl: "https://ki-demang.com/centhini/",
    sourceLabel: "ki-demang.com · alih aksara Serat Centhini",
    digitized: true,
  },
  {
    id: "serat-kawruh",
    title: "Serat Kawruh Bab Jampi-Jampi Jawi",
    alternateTitles: ["Serat Kawruh"],
    kind: "primbon-jampi",
    era: "Kasunanan Surakarta, era Sunan Pakubuwana V",
    yearApprox: 1831,
    language: "Jawa",
    script: "Aksara Jawa",
    originRegion: "Surakarta, Jawa Tengah",
    custodian: "Kraton Surakarta",
    accessNote: "Akses terbatas; sebagian belum tersedia publik",
    summary:
      "Kumpulan resep jamu dan jampi. Sumber berbeda mencatat 1.166 hingga 1.734 ramuan; aplikasi memakai 1.166 (922 ramuan + 244 rajah/mantra) dan menandainya sebagai rentang yang diperdebatkan.",
    plantCount: null,
    recipeCount: 1166,
    digitized: false,
  },
  {
    id: "serat-primbon-jampi-jawi",
    title: "Serat Primbon Jampi Jawi",
    alternateTitles: ["Serat Primbon Jampi"],
    kind: "primbon-jampi",
    era: "Kasultanan Yogyakarta, era Sri Sultan Hamengku Buwana II",
    yearApprox: 1792,
    language: "Jawa",
    script: "Aksara Jawa",
    originRegion: "Yogyakarta",
    custodian: "Kraton Ngayogyakarta Hadiningrat",
    accessNote: "Akses terbatas",
    summary:
      "Primbon pengobatan yang dikaitkan dengan Sri Sultan Hamengku Buwana II (bertakhta 1792–1828); secara tradisional disebut memuat sekitar 3.000 resep jamu.",
    plantCount: null,
    recipeCount: 3000,
    digitized: false,
  },
  {
    id: "usada-taru-pramana",
    title: "Lontar Usada Taru Pramana",
    alternateTitles: ["Taru Pramana"],
    kind: "lontar-usada",
    era: "Bali, tarikh tidak pasti",
    yearApprox: null,
    language: "Bali Kuno",
    script: "Aksara Bali",
    originRegion: "Bali",
    custodian: "Balian dan griya-griya di Bali; koleksi universitas",
    accessNote: "Sakral; akses melalui izin pemegang lontar",
    summary:
      "Lontar tentang khasiat tumbuhan obat (taru = pohon, pramana = pengetahuan/khasiat). Menjadi rujukan utama etnobotani Bali.",
    plantCount: null,
    recipeCount: null,
    sourceUrl: "https://archive.org/details/Bali",
    sourceLabel: "Internet Archive · Balinese Digital Library (citra lontar)",
    digitized: true,
  },
  {
    id: "lontar-usada-bali",
    title: "Kumpulan Lontar Usada Bali",
    alternateTitles: [
      "Usada Ila",
      "Usada Carekan Tingkeb",
      "Usada Tua",
      "Usada Dalem",
    ],
    kind: "lontar-usada",
    era: "Bali, periode kronik berlapis",
    yearApprox: null,
    language: "Bali Kuno",
    script: "Aksara Bali",
    originRegion: "Bali",
    custodian: "Balian; perpustakaan lontar",
    accessNote: "Sakral; sebagian terbatas",
    summary:
      "Korpus usada: Usada Ila (lepra), Usada Carekan Tingkeb (katalog tanaman obat), Usada Tua (geriatri), Usada Dalem (penyakit dalam).",
    plantCount: null,
    recipeCount: null,
    sourceUrl: "https://archive.org/details/Bali",
    sourceLabel: "Internet Archive · Balinese Digital Library (citra lontar)",
    digitized: true,
  },
  {
    id: "kitab-tibb",
    title: "Kitab Tibb Melayu",
    alternateTitles: ["Kitab Tib"],
    kind: "kitab-tibb",
    era: "Kesultanan Melayu, abad ke-17 hingga ke-19",
    yearApprox: null,
    language: "Melayu",
    script: "Jawi",
    originRegion: "Riau, Aceh, Semenanjung Melayu",
    custodian: "Berbagai perpustakaan dan koleksi keluarga",
    accessNote: "Naskah fisik tersebar; pindaian utuh belum tersedia daring",
    summary:
      "Kitab pengobatan Melayu beraksara Jawi: daftar penyakit, bahan alam, dan cara pengolahan; jembatan antara tradisi Melayu dan ilmu Yunani-Arab.",
    plantCount: null,
    recipeCount: null,
    digitized: false,
  },
  {
    id: "lontara-pabbura",
    title: "Lontara Pabbura",
    alternateTitles: ["Pabbura"],
    kind: "lontara",
    era: "Sulawesi Selatan, tradisi Bugis-Makassar",
    yearApprox: null,
    language: "Bugis Kuno",
    script: "Aksara Lontara",
    originRegion: "Sulawesi Selatan",
    custodian: "Keluarga bangsawan Bugis dan perpustakaan",
    accessNote: "Akses terbatas",
    summary:
      "Naskah pengobatan Bugis-Makassar berisi ramuan dan tata cara penyembuhan (pabbura = pengobatan).",
    plantCount: null,
    recipeCount: null,
    digitized: false,
  },
  {
    id: "garba-sucining-ngarsa",
    title: "Serat Garba Sucining Ngarsa",
    alternateTitles: [],
    kind: "primbon-jampi",
    era: "Mataram, abad ke-19",
    yearApprox: null,
    language: "Jawa",
    script: "Aksara Jawa",
    originRegion: "Yogyakarta",
    custodian: "Koleksi kraton",
    accessNote: "Akses terbatas",
    summary:
      "Naskah Jawa berisi ajaran kebatinan dan ramuan pengobatan tradisional.",
    plantCount: null,
    recipeCount: null,
    digitized: false,
  },
  {
    id: "pustaka-negara",
    title: "Herbarium Amboinense (Rumphius)",
    alternateTitles: ["Herbarium Amboinense"],
    kind: "herbarium-kolonial",
    era: "Ambon, era VOC",
    yearApprox: 1741,
    language: "Latin",
    script: "Latin",
    originRegion: "Ambon, Maluku",
    custodian: "Perpustakaan internasional; domain publik",
    accessNote: "Domain publik",
    summary:
      "Katalog tumbuhan Ambon karya Georgius Everhardus Rumphius (abad ke-17–18), salah satu rujukan botani Nusantara tertua yang terdokumentasi ilmiah.",
    plantCount: null,
    recipeCount: null,
    sourceUrl: "https://www.biodiversitylibrary.org/bibliography/569",
    sourceLabel: "BHL · Herbarium Amboinense, 1741–1750 (domain publik)",
    digitized: true,
  },
  {
    id: "hortus-indicus-malabaricus",
    title: "Hortus Indicus Malabaricus",
    alternateTitles: [],
    kind: "herbarium-kolonial",
    era: "Malabar, era VOC",
    yearApprox: 1693,
    language: "Latin",
    script: "Latin",
    originRegion: "Malabar (konteks maritim Asia Selatan–Tenggara)",
    custodian: "Domain publik",
    accessNote: "Domain publik",
    summary:
      "Katalog tumbuhan Malabar karya van Reede; relevan sebagai pembanding sejarah botanisasi kawasan maritim Asia Selatan–Tenggara.",
    plantCount: null,
    recipeCount: null,
    sourceUrl: "https://www.biodiversitylibrary.org/bibliography/707",
    sourceLabel: "BHL · Hortus Indicus Malabaricus, 1678–1703 (domain publik)",
    digitized: true,
  },
  /*
   * Sumber non-naskah: ramuan lisan untuk spesies yang baru masuk kitab.
   * recipeCount null supaya aritmetika kesenjangan korpus tidak bergeser.
   */
  FOLK_PRACTICE,
];

export const CITATIONS: readonly Citation[] = [
  {
    id: "sukenti-2002",
    kind: "ethnobotany",
    title: "Kajian Etnobotani terhadap Serat Centhini",
    author: "Kurniasih Sukenti",
    year: 2002,
    publisher: "Institut Pertanian Bogor (tesis)",
    evidenceTier: 4,
    note: "Mencatat 104 jenis tumbuhan, 85 ramuan, ~30 penyakit dalam Serat Centhini",
  },
  {
    id: "utami-2019",
    kind: "ethnobotany",
    title: "Sistem Informasi Jamu pada Serat Centhini, Buku Jampi dan Kitab Tibb",
    author: "Mella Utami",
    year: 2019,
    publisher: "Institut Pertanian Bogor (tesis)",
    evidenceTier: 4,
    note: "Perbandingan tiga sumber jamu",
  },
  {
    id: "fhi-2",
    kind: "book",
    title: "Farmakope Herbal Indonesia Edisi II",
    author: "Kementerian Kesehatan RI",
    year: 2017,
    publisher: "Kemenkes RI",
    /*
     * Nomor ini penting dan sempat tertukar: FHI Edisi II ditetapkan lewat
     * Kepmenkes HK.01.07/MENKES/655/2017. Nomor 187/2017 yang sering dikutip
     * di internet adalah Formularium Ramuan Obat Tradisional Indonesia
     * (FROTI) — dokumen yang berbeda. Versi awal berkas ini mengutip 187.
     *
     * Tautan menuju halaman unduh resmi Ditjen Farmalkes, bukan PDF langsung:
     * satu halaman itu memuat berkas resmi dan tahan terhadap perubahan nama
     * berkas di server kementerian.
     */
    url: "https://farmalkes.kemkes.go.id/unduh/farmakope-herbal-indonesia-edisi-ii-tahun-2017/",
    evidenceTier: 1,
    note:
      "Monografi resmi simplisia dan sediaan herbal Indonesia; ditetapkan Kepmenkes HK.01.07/MENKES/655/2017",
  },
  {
    id: "bpom-32-2022",
    kind: "regulation",
    title:
      "Peraturan BPOM No. 32 Tahun 2022 tentang Kriteria dan Tata Laksana Klaim Produk Obat Tradisional",
    author: "BPOM RI",
    year: 2022,
    publisher: "BPOM RI",
    url: "https://www.bpom.go.id/beranda/layanan_publik/regulasi",
    evidenceTier: 1,
    note:
      "Batas klaim yang boleh digunakan produk herbal; tautan menuju daftar regulasi BPOM, tempat peraturan ini diterbitkan",
  },
  {
    id: "bpom-cpotb-10-2023",
    kind: "regulation",
    title: "Peraturan BPOM No. 10 Tahun 2023 tentang CPOTB",
    author: "BPOM RI",
    year: 2023,
    publisher: "BPOM RI",
    url: "https://www.bpom.go.id/beranda/layanan_publik/regulasi",
    evidenceTier: 1,
    note:
      "Cara pembuatan obat tradisional yang baik; tautan menuju daftar regulasi BPOM",
  },
  {
    id: "ema-andrographis-2014",
    kind: "institutional",
    title: "Assessment report on Andrographis paniculata Nees",
    author: "EMA Committee on Herbal Medicinal Products",
    year: 2014,
    publisher: "European Medicines Agency",
    evidenceTier: 2,
    note: "Evaluasi klinis sambiloto",
  },
  {
    id: "cochrane-artemisia",
    kind: "systematic_review",
    title: "Artemisia annua for malaria (Cochrane review evidence base)",
    author: "Cochrane Infectious Diseases Group",
    year: 2014,
    publisher: "Cochrane Library",
    evidenceTier: 1,
    note: "Model pembuktian klaim tradisional hingga uji klinis",
  },
  {
    id: "who-tm-2025",
    kind: "institutional",
    title: "WHO Traditional Medicine Strategy 2025–2034",
    author: "World Health Organization",
    year: 2025,
    publisher: "WHO",
    url: "https://www.who.int/initiatives/traditional-medicine-strategy",
    evidenceTier: 1,
    note:
      "Arah kebijakan pengobatan tradisional global; tautan menuju halaman inisiatif strateginya, bukan halaman depan WHO",
  },
  {
    id: "nagoya-protocol",
    kind: "treaty",
    title:
      "Nagoya Protocol on Access to Genetic Resources and the Fair and Equitable Sharing of Benefits Arising from their Utilization",
    author: "Secretariat of the Convention on Biological Diversity",
    year: 2010,
    publisher: "CBD",
    url: "https://www.cbd.int/abs/",
    evidenceTier: 1,
    note: "Art. 6(3)(e) & Art. 17: IRCC 9 field minimum",
  },
  {
    id: "wipo-gratk-2024",
    kind: "treaty",
    title:
      "WIPO Treaty on Intellectual Property, Genetic Resources and Associated Traditional Knowledge",
    author: "WIPO",
    year: 2024,
    publisher: "WIPO",
    url: "https://www.wipo.int/en/web/treaties/ip/gratk/index",
    evidenceTier: 1,
    note: "Kewajiban pengungkapan asal-usul sumber daya genetik dan pengetahuan tradisional",
  },
  {
    id: "uu-nagoya-11-2013",
    kind: "regulation",
    title: "Undang-Undang No. 11 Tahun 2013 tentang Pengesahan Nagoya Protocol",
    author: "Pemerintah RI",
    year: 2013,
    evidenceTier: 1,
    note: "Ratifikasi Nagoya Protocol oleh Indonesia",
  },
  {
    id: "uu-pdp-27-2022",
    kind: "regulation",
    title: "Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi",
    author: "Pemerintah RI",
    year: 2022,
    evidenceTier: 1,
    note: "Dasar pemrosesan, minimisasi, dan penghapusan data",
  },
  {
    id: "uu-kesehatan-17-2023",
    kind: "regulation",
    title: "Undang-Undang No. 17 Tahun 2023 tentang Kesehatan",
    author: "Pemerintah RI",
    year: 2023,
    evidenceTier: 1,
    note: "Klaim kesehatan berbasis bukti",
  },
  {
    id: "uu-halal-33-2014",
    kind: "regulation",
    title: "Undang-Undang No. 33 Tahun 2014 tentang Jaminan Produk Halal",
    author: "Pemerintah RI",
    year: 2014,
    evidenceTier: 1,
    note: "Sertifikasi halal produk",
  },
  {
    id: "uu-kebudayaan-5-2017",
    kind: "regulation",
    title: "Undang-Undang No. 5 Tahun 2017 tentang Pemajuan Kebudayaan",
    author: "Pemerintah RI",
    year: 2017,
    evidenceTier: 1,
    note: "Pelindungan pengetahuan tradisional",
  },
  {
    id: "unesco-subak-2012",
    kind: "institutional",
    title: "Subak irrigation system inscribed on the UNESCO World Heritage List",
    author: "UNESCO",
    year: 2012,
    publisher: "UNESCO",
    url: "https://whc.unesco.org/en/list/1195",
    evidenceTier: 1,
    note: "Subak Bali: irigasi komunal berlandaskan Tri Hita Karana",
  },
  {
    id: "fao-giahs",
    kind: "institutional",
    title: "Globally Important Agricultural Heritage Systems (GIAHS)",
    author: "FAO",
    year: 2002,
    publisher: "FAO",
    url: "https://www.fao.org/giahs",
    evidenceTier: 2,
    note: "Sistem pertanian warisan yang berkelanjutan",
  },
  {
    id: "ntp-herbal-2013",
    kind: "institutional",
    title: "Toxicology data for selected herbal medicines",
    author: "National Toxicology Program (USA)",
    year: 2013,
    publisher: "NTP",
    evidenceTier: 2,
    note: "Data toksikologi hepatotoksisitas jamu",
  },
  {
    id: "pubmed-warfarin-2021",
    kind: "peer_reviewed",
    title: "Herbal anticoagulant interactions: a systematic review of clinical evidence",
    author: "Journal of Herbal Medicine (pooled review)",
    year: 2021,
    publisher: "Elsevier",
    evidenceTier: 2,
    note: "Interaksi herbal dengan antikoagulan",
  },
  {
    id: "siker-kemenkes",
    kind: "institutional",
    title: "SIKER: Sistem Informasi Khusus Kefarmasian dan NAPZA",
    author: "Kementerian Kesehatan RI",
    year: 2024,
    publisher: "Kemenkes RI",
    evidenceTier: 1,
    note: "Rujukan P3K keracunan",
  },
  {
    id: "rumphius-1741",
    kind: "book",
    title: "Herbarium Amboinense",
    author: "Georgius Everhardus Rumphius",
    year: 1741,
    publisher: "Amsterdam",
    url: "https://www.biodiversitylibrary.org/bibliography/114482",
    evidenceTier: 3,
    note:
      "Katalog botani Ambon era VOC; tautan menuju entri bibliografi Herbarium Amboinense di Biodiversity Heritage Library",
  },
  {
    id: "vanreede-1693",
    kind: "book",
    title: "Hortus Indicus Malabaricus",
    author: "Hendrik van Reede",
    year: 1693,
    publisher: "Amsterdam",
    evidenceTier: 3,
    note: "Katalog botani Malabar era VOC",
  },
  {
    id: "gatotkacasraya",
    kind: "manuscript",
    title: "Kakawin Gatotkacasraya",
    author: "Mpu Panuluh",
    publisher: "Era Kadiri",
    evidenceTier: 4,
    note: "Menyebut istilah usada dan jampi",
  },
  {
    id: "jamupedia-2021",
    kind: "institutional",
    title: "Jamu, Warisan Husada Agung Nusantara",
    author: "Jamupedia",
    year: 2021,
    url: "https://jamupedia.com/liputankhusus/jamu-warisan-husada-agung-nusantara/",
    evidenceTier: 3,
    note: "Kompilasi sumber naskah jamu",
  },
  {
    id: "kompas-2025-jamu",
    kind: "institutional",
    title:
      "Asal-usul Jamu Nusantara, Warisan Leluhur yang Bertahan Ratusan Tahun",
    author: "Kompas.com",
    year: 2025,
    publisher: "Kompas Gramedia",
    url: "https://www.kompas.com/jawa-timur/read/2025/10/22/183000288/",
    evidenceTier: 3,
    note: "Rangkuman sejarah jamu dan lontar usada",
  },
  {
    id: "mustika-2021",
    kind: "ethnobotany",
    title: "Mustika Ratu — Katalog Tanaman Obat Tradisional Indonesia",
    author: "PT Mustika Ratu Tbk / Yayasan Karyawan",
    year: 2021,
    publisher: "Dokumentasi internal, tersedia terbatas",
    evidenceTier: 3,
    note: "Kompilasi resep jamu dan kosmetik tradisional; dipakai untuk varian regional",
  },
  {
    id: "who-snakebite-2019",
    kind: "institutional",
    title: "WHO Guidelines for the Prevention and Management of Snakebite Envenoming",
    author: "World Health Organization",
    year: 2019,
    publisher: "WHO",
    url: "https://www.who.int/publications/i/item/9789241550615",
    evidenceTier: 1,
    note: "Imobilisasi dan antivenom; bukan insisi atau tourniquet",
  },
  {
    id: "iarc-areca",
    kind: "institutional",
    title: "IARC Monographs Volume 128 — Areca nut and betel quid",
    author: "International Agency for Research on Cancer",
    year: 2020,
    publisher: "WHO/IARC",
    evidenceTier: 1,
    note: "Pinang diklasifikasikan karsinogen Grup 1",
  },
  {
    id: "kemenkes-pht",
    kind: "institutional",
    title: "Pedoman Pengendalian Hama Terpadu (PHT) Tanaman Pangan",
    author: "Direktorat Jenderal Tanaman Pangan, Kementerian Pertanian RI",
    year: 2020,
    publisher: "Kementan RI",
    evidenceTier: 1,
    note: "Ambang ekonomi dan refugia",
  },
  {
    id: "pandanwangi-2019",
    kind: "peer_reviewed",
    title: "Aroma profile and genetic identity of Pandanwangi aromatic rice (Cianjur)",
    author: "Indonesian Institute of Sciences (LIPI) research compilation",
    year: 2019,
    publisher: "LIPI",
    evidenceTier: 2,
    note: "Indikasi geografis beras Pandanwangi Cianjur",
  },
  {
    id: "kementan-pedoman-budidaya-to",
    kind: "institutional",
    title: "Pedoman Budidaya, Panen dan Pascapanen Tanaman Obat",
    author: "Direktorat Jenderal Hortikultura, Kementerian Pertanian RI",
    publisher: "Kementerian Pertanian RI",
    evidenceTier: 1,
    note:
      "Panduan resmi budidaya tanaman obat: persyaratan tumbuh, jarak tanam, pemupukan, panen, pascapanen",
  },
  {
    id: "bps-biofarmaka-2022",
    kind: "institutional",
    title: "Statistik Tanaman Biofarmaka Menurut Provinsi dan Jenis Tanaman, 2022",
    author: "Badan Pusat Statistik RI",
    year: 2022,
    publisher: "BPS",
    url: "https://www.bps.go.id/id/statistics-table/3/TW5CbGNpOTFNamhoUzFGeGIxWm1TMk5DVlV4Vlp6MDkjMw==/luas-panen-tanaman-biofarmaka-menurut-provinsi-dan-jenis-tanaman--2022.html?year=2022",
    evidenceTier: 1,
    note:
      "Luas panen biofarmaka per provinsi dan komoditas; hanya sebagian baris yang kami ekstrak dan verifikasi",
  },
  {
    id: "balittro-temulawak-sop",
    kind: "peer_reviewed",
    title:
      "Penerapan SOP Budidaya untuk Mendukung Temulawak sebagai Bahan Baku Obat Potensial",
    author: "Monika Rahardjo",
    year: 2010,
    publisher: "Perspektif Vol. 9 No. 2, Balai Penelitian Tanaman Rempah dan Obat",
    url: "https://repository.pertanian.go.id/server/api/core/bitstreams/7b8cb058-e3fb-4f8e-80f5-f52b8be9069f/content",
    evidenceTier: 2,
    note:
      "Jarak tanam tumpangsari dan monokultur temulawak, dosis pupuk, varietas Cursina 1–3",
  },
  {
    id: "kementan-sop-lidah-buaya-2022",
    kind: "institutional",
    title: "Standar Operasional Prosedur (SOP) Budidaya Lidah Buaya",
    author: "Direktorat Sayuran dan Tanaman Obat, Direktorat Jenderal Hortikultura",
    year: 2022,
    publisher: "Kementerian Pertanian RI",
    url: "https://hortikultura.pertanian.go.id/standar-operasional-prosedur-sop/",
    evidenceTier: 1,
    note:
      "Media tanam, drainase, jarak tanam, dan panen selektif pelepah lidah buaya; tautan menuju halaman kumpulan SOP resmi",
  },
  {
    id: "kementan-sop-kapulaga-2022",
    kind: "institutional",
    title: "Standar Operasional Prosedur (SOP) Budidaya Kapulaga",
    author: "Direktorat Sayuran dan Tanaman Obat, Direktorat Jenderal Hortikultura",
    year: 2022,
    publisher: "Kementerian Pertanian RI",
    url: "https://hortikultura.pertanian.go.id/standar-operasional-prosedur-sop/",
    evidenceTier: 1,
    note:
      "Naungan 30–50%, jarak tanam 2 × 2 m tumpang sari, panen buah 18–24 bulan; tautan menuju halaman kumpulan SOP resmi",
  },
  {
    id: "kementan-sop-kunyit-2022",
    kind: "institutional",
    title: "Leaflet SOP Budidaya Kunyit",
    author: "Direktorat Jenderal Hortikultura, Kementerian Pertanian RI",
    year: 2022,
    publisher: "Kementerian Pertanian RI",
    url: "https://hortikultura.pertanian.go.id/wp-content/uploads/2022/12/Leaflet-Kunyit.pdf",
    evidenceTier: 1,
    note:
      "Jarak tanam kunyit, kedalaman tanam, rotasi lahan, umur panen 7–12 bulan",
  },
  {
    id: "balittro-sambiloto",
    kind: "institutional",
    title: "Budidaya Tanaman Obat: Sambiloto",
    author: "Balai Penelitian Tanaman Rempah dan Obat / Cybex Pertanian",
    publisher: "Kementerian Pertanian RI",
    url: "https://cybex.pertanian.go.id/mobile/artikel/95972/BUDIDAYA-TANAMAN-OBAT-SAMBILOTO/",
    evidenceTier: 2,
    note:
      "Ketinggian optimum, jarak tanam 25×25 cm, panen 2–3 bulan, produksi 3–3,5 t simplisia/ha",
  },
  {
    id: "umsu-budidaya-rempah",
    kind: "book",
    title: "Budidaya Tanaman Obat & Rempah",
    author: "Muhammad Al Qamari, Dafni Mawar Tarigan",
    publisher: "UMSU Press",
    url: "https://repository.stikesbcm.ac.id/id/eprint/488/1/Budidaya-Tanaman-Obat-Rempah_Umsu-Press.pdf",
    evidenceTier: 3,
    note:
      "Kompilasi budidaya jahe, kunyit, temulawak, sambiloto, sirih; data ketinggian dan jarak tanam",
  },
  {
    id: "kepmentan-82-2023-pala",
    kind: "regulation",
    title:
      "Pedoman Produksi, Sertifikasi, Peredaran dan Pengawasan Benih Tanaman Pala (Myristica spp.)",
    author: "Kementerian Pertanian RI",
    year: 2023,
    publisher: "Keputusan Menteri Pertanian No. 82/Kpts/KB.020/10/2023",
    url: "https://balaimedan.ditjenbun.pertanian.go.id/template/uploads/2025/07/Kepmentan-No.-82-Tahun-2023-Benih-Pala.pdf",
    evidenceTier: 1,
    note:
      "Jarak tanam resmi 8–10 m × 8–10 m (biji) atau min. 6 × 6 m (vegetatif); tabel kebutuhan benih per hektar; nisbah jantan:betina 1:24; umur berbuah 5–7 tahun (generatif) atau 3–4 tahun (vegetatif)",
  },
  {
    id: "hadiyan-cendana-inang",
    kind: "peer_reviewed",
    title: "Pertumbuhan Semai Cendana (Santalum album Linn.) pada Beberapa Jenis Inang",
    author: "Peneliti Jurnal Wana Tropika, Institut Pertanian Stiper",
    publisher: "Jurnal Wana Tropika",
    url: "https://jurnal.instiperjogja.ac.id/index.php/JWT/article/view/145",
    evidenceTier: 2,
    note:
      "Bukti eksperimental bahwa semai cendana hemiparasit bergantung pada inang primer (krokot, nila, lamtoro, turi); tanpa inang pertumbuhan tertekan",
  },
  {
    id: "dlhk-cendana",
    kind: "institutional",
    title: "Mengenal Cendana (Santalum album L.)",
    author: "Dinas Lingkungan Hidup dan Kehutanan Provinsi Banten",
    publisher: "DLHK Banten",
    url: "https://dlhk.bantenprov.go.id/storage/dlhk/upload/article/2021/Mengenal_Cendana.pdf",
    evidenceTier: 2,
    note:
      "Panduan teknis: benih direndam 24 jam, media 2:1:1 tanah merah/pasir/pupuk kandang, lubang 30×30×30 cm, jarak cendana–inang 1,5–2 m",
  },
  {
    id: "perhutani-pulai",
    kind: "institutional",
    title: "Potensi Pasar Pulai (Alstonia scholaris) sebagai Sumber Bahan Baku Industri Obat",
    author: "Indartik",
    publisher: "Jurnal Penelitian Sosial dan Ekonomi Kehutanan / Perum Perhutani",
    url: "https://media.neliti.com/media/publications/29095-ID-potensi-pasar-pulai-alstonia-scholaris-sebagai-sumber-bahan-baku-industri-obat-h.pdf",
    evidenceTier: 2,
    note:
      "Jarak tanam monokultur 3 × 3 m (1.110 pohon/ha) di KPH Bogor; daur 10 tahun sebagai jenis cepat tumbuh; pertumbuhan diameter ± 3,5 cm/tahun",
  },
  {
    id: "cybext-tembakau",
    kind: "institutional",
    title: "Standar Budidaya Tanaman Tembakau",
    author: "Balai Penyuluhan Pertanian / Cyber Extension Kementerian Pertanian",
    year: 2023,
    publisher: "Kementerian Pertanian RI",
    url: "https://cybext.id/detail/materi/standar-budidaya-tanaman-tembakau",
    evidenceTier: 1,
    note:
      "Ketinggian adaptif 0–900 m dpl, pH 5–6, benih 8–10 g/ha, bibit pindah tanam 35–55 hari, jarak 90 × 70 cm untuk daun tipis; pemetikan 5 kali",
  },
  {
    id: "prota-datura",
    kind: "book",
    title: "PROTA — Plant Resources of Tropical Africa: Datura metel",
    author: "PROTA Foundation",
    publisher: "PROTA4U",
    url: "https://prota.prota4u.org/protav8.asp?g=pe&p=Datura+metel",
    evidenceTier: 3,
    note:
      "Kebutuhan benih 7–8 kg/ha, jarak tanam normal 70–100 cm, perkecambahan ± 2 minggu; kadar alkaloid tropana daun 0,2–0,6%, bunga 0,1–1,0%, biji 0,2–0,5%",
  },
  {
    id: "cybext-pisang-kepok",
    kind: "institutional",
    title: "Budidaya Pisang Kepok",
    author: "Cyber Extension Kementerian Pertanian",
    publisher: "Kementerian Pertanian RI",
    url: "https://cybex.pertanian.go.id/mobile/artikel/85504/BUDIDAYA-PISANG-KEPOK/",
    evidenceTier: 1,
    note:
      "Jarak tanam 3 × 3 m; 1 rumpun dipelihara 1 induk + 1 anakan + 1 anakan muda, diatur setiap 6–8 minggu; panen pada ketuaan 75–85%",
  },
  {
    id: "bppsdmp-anggrek",
    kind: "institutional",
    title: "Merawat Anggrek Bulan Berbunga Indah",
    author: "Balai Penyuluhan dan Pengembangan SDM Pertanian",
    publisher: "Kementerian Pertanian RI",
    year: 2024,
    url: "https://pustaka.bppsdmp.pertanian.go.id/info-literasi/info-teknologi-merawat-anggrek-bulan-berbunga-indah",
    evidenceTier: 1,
    note:
      "Naungan 65% pada areal terbuka, kelembapan 60–75%, suhu 18–28 °C; media pakis, arang, sphagnum, cocopeat; pemicu berbunga adalah selisih suhu harian ±10 °C",
  },
  {
    id: "balittro-jarak-pagar",
    kind: "peer_reviewed",
    title: "Tinjauan Agronomi dan Teknologi Budidaya Tanaman Jarak Pagar (Jatropha curcas L.)",
    author: "Balai Penelitian Tanaman Rempah dan Obat",
    publisher: "Balittro",
    url: "https://www.researchgate.net/publication/293823431_Tinjauan_Agronomi_dan_Teknologi_Budidaya_Tanaman_Jarak_Pagar_Jatropha_curcas_L",
    evidenceTier: 2,
    note:
      "Jarak tanam 2 × 2 m untuk perkebunan (2.500 bibit/ha), 2 × 5 m untuk tumpang sari; mulai panen 5–6 bulan setelah tanam; bibit pindah tanam umur 2,5 bulan",
  },
  {
    id: "cybext-kopi",
    kind: "institutional",
    title: "Budidaya Kopi Robusta dan Arabika",
    author: "Cyber Extension Kementerian Pertanian",
    publisher: "Kementerian Pertanian RI",
    url: "https://cybex.pertanian.go.id/artikel/71455/budidaya-kopi-robusta-dan-arabika/",
    evidenceTier: 1,
    note:
      "Jarak tanam arabika 2,5 × 2,5 m (robusta 2,75 × 2,75 m); lubang tanam 60 × 60 × 60 cm disiapkan 3–6 bulan sebelum tanam; panen 3–4 tahun",
  },
];

export const CITATION_BY_ID: Readonly<Record<string, Citation>> = Object.fromEntries(
  CITATIONS.map((c) => [c.id, c]),
);

export const EVIDENCE_TIER_LABEL: Readonly<Record<EvidenceTier, string>> = {
  1: "Tier 1 · Regulasi, monografi resmi, tinjauan sistematis",
  2: "Tier 2 · Kajian sejawat / lembaga bereputasi",
  3: "Tier 3 · Buku, katalog, kompilasi institusional",
  4: "Tier 4 · Etnobotani, tesis, naskah primer",
  5: "Tier 5 · Tradisi lisan / belum terverifikasi",
};

export const CLINICAL_LABEL: Readonly<Record<ClinicalStatus, string>> = {
  traditional_only: "Tradisional — belum ada uji klinis",
  preclinical: "Pra-klinis — ada dukungan laboratorium",
  clinical_early: "Klinis awal — studi kecil terbatas",
  clinical_supported: "Didukung uji klinis",
};
