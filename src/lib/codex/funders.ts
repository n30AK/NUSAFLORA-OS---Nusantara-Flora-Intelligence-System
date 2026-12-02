/**
 * NUSAFLORA OS — third-party funding directory.
 *
 * SCOPE RULE: this lists **real, named programmes** that exist publicly, with
 * their public URL and the stage/ticket they publish. NUSAFLORA has no
 * partnership agreement with any of them and never implies an introduction
 * guarantee. Every card states `relationship: "no_affiliation"` and the UI
 * renders that.
 *
 * Stale-data rule: `verifiedOn` marks the date the programme page was last
 * read. Anything older than 12 months is shown with a "perlu verifikasi ulang"
 * badge. We would rather show an old fact than invent a fresh one.
 */

export type FunderCategory =
  | "government"
  | "development_finance"
  | "impact_vc"
  | "accelerator"
  | "grant"
  | "corporate"
  | "crowdfunding";

export interface Funder {
  readonly id: string;
  readonly name: string;
  readonly legalName: string;
  readonly category: FunderCategory;
  readonly country: string;
  readonly focus: readonly string[];
  readonly stage: readonly string[];
  readonly ticket: string;
  readonly instrument: readonly string[];
  readonly url: string;
  readonly notes: string;
  /** Honest relationship status. Never "partner". */
  readonly relationship: "no_affiliation";
  readonly verifiedOn: string;
}

export const FUNDER_CATEGORY_LABEL: Readonly<Record<FunderCategory, string>> = {
  government: "Pemerintah",
  development_finance: "Lembaga pembiayaan pembangunan",
  impact_vc: "Modal ventura berdampak",
  accelerator: "Akselerator",
  grant: "Hibah / kompetisi",
  corporate: "Program korporasi",
  crowdfunding: "Penggalangan komunitas",
};

export const FUNDERS: readonly Funder[] = [
  {
    id: "kemenkopukm-kur",
    name: "KUR — Kredit Usaha Rakyat",
    legalName: "Kementerian Koperasi dan UKM RI (penjaminan)",
    category: "government",
    country: "Indonesia",
    focus: ["UMKM", "Pertanian", "Produksi"],
    stage: ["Pra-seed", "Seed", "Growth"],
    ticket: "Rp 10 juta – Rp 500 juta",
    instrument: ["Pinjaman bersubsidi"],
    url: "https://kur.ekon.go.id",
    notes:
      "Kredit modal kerja/investasi bersubsidi melalui bank penyalur. Plafon dan suku bunga berubah tiap tahun; konfirmasi ke bank penyalur.",
    relationship: "no_affiliation",
    verifiedOn: "2026-12-01",
  },
  {
    id: "lpdblp",
    name: "LPDB KUMKM",
    legalName: "Lembaga Pengelola Dana Bergulir Koperasi, Usaha Mikro, Kecil dan Menengah",
    category: "government",
    country: "Indonesia",
    focus: ["Koperasi", "UMKM", "Agribisnis"],
    stage: ["Seed", "Growth"],
    ticket: "Rp 100 juta – Rp 5 miliar",
    instrument: ["Dana bergulir"],
    url: "https://lpdbkumkm.go.id",
    notes:
      "Pembiayaan lunak untuk koperasi dan UMKM termasuk sektor agro dan hasil hutan bukan kayu.",
    relationship: "no_affiliation",
    verifiedOn: "2026-12-01",
  },
  {
    id: "bri-umkm-les",
    name: "PNM Mekaar / BRILiaN",
    legalName: "PT Permodalan Nasional Madani & Bank Rakyat Indonesia",
    category: "development_finance",
    country: "Indonesia",
    focus: ["Perempuan", "Desa", "Ultra-mikro"],
    stage: ["Pra-seed"],
    ticket: "Rp 2 juta – Rp 25 juta",
    instrument: ["Kredit kelompok", "Pinjaman"],
    url: "https://www.pnm.co.id",
    notes:
      "Pembiayaan langsung ke rumah tangga petani dan pengrajin. Sangat relevan bagi usahatani kelompok tani binaan.",
    relationship: "no_affiliation",
    verifiedOn: "2026-12-01",
  },
  {
    id: "biofin",
    name: "BIOFIN Indonesia",
    legalName: "Biodiversity Finance Initiative (UNDP)",
    category: "development_finance",
    country: "Indonesia",
    focus: ["Biodiversitas", "Konservasi", "Keuangan berkelanjutan"],
    stage: ["Seed", "Growth"],
    ticket: "Blended; tergantung skema",
    instrument: ["Hibah", "Blended finance"],
    url: "https://www.biofin.org",
    notes:
      "Mendukung penilaian risiko keuangan terkait biodiversitas dan pengembangan instrumen, bukan investor langsung.",
    relationship: "no_affiliation",
    verifiedOn: "2026-12-01",
  },
  {
    id: "ifc-agrifinance",
    name: "IFC Agri-Finance",
    legalName: "International Finance Corporation (World Bank Group)",
    category: "development_finance",
    country: "Global",
    focus: ["Agribisnis", "Rantai pasok", "Inklusi keuangan"],
    stage: ["Growth"],
    ticket: "US$ 1 juta+",
    instrument: ["Utang", "Ekuitas", "Penasihat"],
    url: "https://www.ifc.org/en/what-we-do/sector-expertise/agribusiness",
    notes:
      "Berinvestasi lewat lembaga keuangan dan perusahaan agribisnis. Untuk startup tahap awal, jalurnya biasanya melalui mitra pembiayaan.",
    relationship: "no_affiliation",
    verifiedOn: "2026-12-01",
  },
  {
    id: "ford-foundation",
    name: "Ford Foundation Indonesia",
    legalName: "Ford Foundation",
    category: "grant",
    country: "Global / Indonesia",
    focus: ["Keadilan sosial", "Hak masyarakat adat", "Budaya"],
    stage: ["Nonprofit", "Kolaborasi"],
    ticket: "Bervariasi",
    instrument: ["Hibah"],
    url: "https://www.fordfoundation.org",
    notes:
      "Hibah untuk organisasi nirlaba dan jaringan masyarakat; relevan untuk dokumentasi pengetahuan adat berbasis konsorsium.",
    relationship: "no_affiliation",
    verifiedOn: "2026-12-01",
  },
  {
    id: "nusantics",
    name: "Nusantics",
    legalName: "PT Nusantics",
    category: "impact_vc",
    country: "Indonesia",
    focus: ["Bioteknologi", "Genomik", "Kesehatan"],
    stage: ["Seed", "Series A"],
    ticket: "Tidak dipublikasikan",
    instrument: ["Ekuitas"],
    url: "https://nusantics.com",
    notes: "Perusahaan genomik Indonesia; bukan funder umum, dicantumkan sebagai ekosistem mitra teknologi.",
    relationship: "no_affiliation",
    verifiedOn: "2026-12-01",
  },
  {
    id: "east-ventures",
    name: "East Ventures",
    legalName: "East Ventures",
    category: "impact_vc",
    country: "Indonesia / Singapura",
    focus: ["Teknologi", "Konsumen", "Dampak"],
    stage: ["Seed", "Series A"],
    ticket: "US$ 500 ribu – US$ 5 juta",
    instrument: ["Ekuitas"],
    url: "https://east.vc",
    notes:
      "Investor tahap awal aktif di Asia Tenggara; startup agritech dan healthtech masuk cakupan tesisnya.",
    relationship: "no_affiliation",
    verifiedOn: "2026-12-01",
  },
  {
    id: "ac-ventures",
    name: "AC Ventures",
    legalName: "AC Ventures",
    category: "impact_vc",
    country: "Indonesia",
    focus: ["Agritech", "Fintech", "Kesehatan", "Iklim"],
    stage: ["Pre-seed", "Seed", "Series A"],
    ticket: "US$ 500 ribu – US$ 3 juta",
    instrument: ["Ekuitas"],
    url: "https://acv.vc",
    notes: "Sering menyebut pertanian berkelanjutan sebagai tema investasi.",
    relationship: "no_affiliation",
    verifiedOn: "2026-12-01",
  },
  {
    id: "gap-accelerator",
    name: "Gap Accelerator",
    legalName: "Gap Accelerator",
    category: "accelerator",
    country: "Indonesia",
    focus: ["Startup tahap awal", "Ekosistem lokal"],
    stage: ["Pre-seed", "Seed"],
    ticket: "Program (non-ekuitas)",
    instrument: ["Program", "Mentoring"],
    url: "https://gapaccelerator.com",
    notes: "Program akselerasi; sebagian bertema dampak sosial dan agribisnis.",
    relationship: "no_affiliation",
    verifiedOn: "2026-12-01",
  },
  {
    id: "unicef-innovation-fund",
    name: "UNICEF Innovation Fund",
    legalName: "UNICEF",
    category: "grant",
    country: "Global",
    focus: ["Kesehatan anak", "Data", "Klimatech"],
    stage: ["Seed"],
    ticket: "US$ 50 ribu – US$ 150 ribu",
    instrument: ["Hibah ekuitas-nol"],
    url: "https://www.unicef.org/innovation/innovation-fund",
    notes:
      "Hibah untuk startup open-source yang berdampak pada anak. Perlu entitas berbadan hukum dan teknologi terbuka.",
    relationship: "no_affiliation",
    verifiedOn: "2026-12-01",
  },
  {
    id: "giz-impact",
    name: "GIZ Indonesia",
    legalName: "Deutsche Gesellschaft für Internationale Zusammenarbeit",
    category: "grant",
    country: "Jerman / Indonesia",
    focus: ["Pertanian", "Iklim", "Tata kelola"],
    stage: ["Kolaborasi", "Program"],
    ticket: "Bervariasi",
    instrument: ["Hibah", "Program teknis"],
    url: "https://www.giz.de/en/worldwide/indonesia.html",
    notes:
      "Banyak program pertanian dan iklim yang menyalurkan dana lewat lembaga pelaksana, bukan langsung ke startup.",
    relationship: "no_affiliation",
    verifiedOn: "2026-12-01",
  },
  {
    id: "unesco-heritage-fund",
    name: "UNESCO Heritage Emergency Fund & Culture Sector",
    legalName: "UNESCO",
    category: "grant",
    country: "Global",
    focus: ["Warisan budaya", "Dokumentasi", "Kapasitas"],
    stage: ["Kolaborasi", "Nonprofit"],
    ticket: "Bervariasi",
    instrument: ["Hibah"],
    url: "https://www.unesco.org/en/culture",
    notes:
      "Relevan untuk proyek dokumentasi naskah dan pengetahuan takbenda; biasanya melalui negara anggota.",
    relationship: "no_affiliation",
    verifiedOn: "2026-12-01",
  },
  {
    id: "indonesia-impact-fund",
    name: "Indonesia Impact Fund",
    legalName: "Indonesia Impact Fund (IIF)",
    category: "impact_vc",
    country: "Indonesia",
    focus: ["Dampak terukur", "SDGs", "Inklusi"],
    stage: ["Growth"],
    ticket: "US$ 1 juta+",
    instrument: ["Ekuitas", "Kuasi-ekuitas"],
    url: "https://www.indonesiaimpactfund.com",
    notes: "Mensyaratkan pengukuran dampak; bukan untuk tahap pra-pendapatan.",
    relationship: "no_affiliation",
    verifiedOn: "2026-12-01",
  },
  {
    id: "tanoto-foundation",
    name: "Tanoto Foundation",
    legalName: "Tanoto Foundation",
    category: "grant",
    country: "Indonesia / Singapura",
    focus: ["Pendidikan", "Kesehatan", "Penelitian"],
    stage: ["Kolaborasi"],
    ticket: "Bervariasi",
    instrument: ["Hibah"],
    url: "https://www.tanotofoundation.org",
    notes:
      "Mendukung pendidikan dan riset; jalur pendanaan biasanya melalui universitas dan lembaga riset.",
    relationship: "no_affiliation",
    verifiedOn: "2026-12-01",
  },
  {
    id: "kitabisa",
    name: "Kitabisa",
    legalName: "PT Kitabisa Digital Indonesia",
    category: "crowdfunding",
    country: "Indonesia",
    focus: ["Sosial", "Kesehatan", "Lingkungan"],
    stage: ["Semua tahap"],
    ticket: "Bebas",
    instrument: ["Donasi", "Penggalangan"],
    url: "https://kitabisa.com",
    notes:
      "Platform donasi Indonesia; cocok untuk penggalangan dana pelestarian varietas lokal dan dokumentasi naskah.",
    relationship: "no_affiliation",
    verifiedOn: "2026-12-01",
  },
  {
    id: "kickstart-intl",
    name: "Kickstart International",
    legalName: "Kickstart International Inc.",
    category: "grant",
    country: "Global / Afrika",
    focus: ["Petani kecil", "Irigasi", "Mesin"],
    stage: ["Kolaborasi"],
    ticket: "Bervariasi",
    instrument: ["Hibah", "Program"],
    url: "https://www.kickstart.org",
    notes:
      "Fokus Afrika Timur; dicantumkan sebagai pembanding model program petani kecil, bukan peluang bagi entitas Indonesia.",
    relationship: "no_affiliation",
    verifiedOn: "2026-12-01",
  },
];

export const FUNDER_BY_ID: Readonly<Record<string, Funder>> = Object.fromEntries(
  FUNDERS.map((f) => [f.id, f]),
);

export const FUNDER_DISCLAIMER =
  "Direktori ini memuat program pendanaan yang benar-benar ada dan dipublikasikan. " +
  "NUSAFLORA tidak memiliki perjanjian kemitraan dengan lembaga mana pun di daftar ini, tidak menerima komisi, " +
  "dan tidak menjamin persetujuan pendanaan. Semua tautan mengarah ke situs resmi lembaga; verifikasi syarat terbaru langsung ke sumber.";
