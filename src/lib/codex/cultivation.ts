/**
 * NUSAFLORA OS — cultivation corpus.
 *
 * ── WHY THIS FILE IS STRICT ────────────────────────────────────────────────
 * A farmer who follows wrong spacing, wrong altitude, or wrong harvest age
 * loses a season. So every agronomic figure here is tied to a source we can
 * name. Where the literature disagrees (and it does — spacing for kunyit
 * ranges from 40×40 to 60×60 cm depending on the source), we record the range
 * and say so, rather than picking the most impressive single number.
 *
 * Where we could not verify a figure at all, the field is null and the UI
 * prints "belum terverifikasi". That is a deliberate design choice: a blank is
 * more useful to a farmer than a confident wrong number.
 */

import { FLORA, type FloraTaxon } from "./flora";
import { guideForLabel, type PestGuide } from "./pest-guide";

export type Difficulty = "mudah" | "sedang" | "sulit";

export interface GrowTemperature {
  readonly min: number;
  readonly max: number;
  readonly unit: "°C";
}

export interface Agronomy {
  readonly floraId: string;
  /**
   * Set when cultivation is actively discouraged (e.g. an invasive species that
   * must be controlled, not planted). Absent means "cultivable".
   */
  readonly doNotCultivate?: { readonly reason: string };
  /** Altitude band in metres above sea level. */
  readonly altitude: { readonly min: number; readonly max: number } | null;
  readonly rainfall: { readonly min: number; readonly max: number } | null;
  readonly temperature: GrowTemperature | null;
  readonly light: string;
  readonly soil: string;
  readonly ph: { readonly min: number; readonly max: number } | null;
  readonly propagation: readonly string[];
  readonly spacing: string | null;
  readonly seedRate: string | null;
  readonly plantingDepth: string | null;
  readonly fertilizer: string | null;
  readonly watering: string | null;
  /** Days from planting to first harvest. */
  readonly harvestDays: { readonly min: number; readonly max: number } | null;
  readonly harvestNote: string;
  readonly yieldNote: string | null;
  readonly postHarvest: string;
  /**
   * Nama gangguan dalam bahasa manusia. Dulu hanya tag merah tanpa isi; sejak
   * ada `pest-guide.ts`, setiap nama yang dikenali dipetakan ke literasi
   * lengkap (gejala, cara memastikan, pengendalian) lewat `pestGuidesFor`.
   */
  readonly pests: readonly string[];
  readonly rotation: string | null;
  readonly difficulty: Difficulty;
  /** What commonly goes wrong, stated plainly. */
  readonly pitfalls: readonly string[];
  readonly citationIds: readonly string[];
}

export const AGRONOMY: readonly Agronomy[] = [
  {
    floraId: "sp-sambiloto",
    altitude: { min: 0, max: 900 },
    rainfall: null,
    temperature: null,
    light: "Terbuka hingga naungan ringan; tumbuh baik di bawah tegakan jati, pinus, atau glirisidia",
    soil: "Tanah sedang–masam, pH agak masam; toleran pada lahan bekas sawah asalkan drainase dibuat",
    ph: null,
    propagation: ["Biji (rendam 24 jam, semai 7 hari)", "Stek batang"],
    spacing: "25 × 25 cm (Balittro) atau 30 × 40 cm / 40 × 50 cm bila tanah sangat subur",
    seedRate: null,
    plantingDepth: "Lubang tanam 15 × 15 × 15 cm",
    fertilizer:
      "Pupuk kandang 10–20 t/ha seminggu sebelum tanam; Urea, SP-36, KCl sesuai status hara",
    watering: "Kocoran atau genangan; drainase 30–50 cm bila lahan bekas sawah",
    harvestDays: { min: 60, max: 90 },
    harvestNote:
      "Panen sebelum berbunga, dengan memangkas batang utama ± 10 cm di atas permukaan tanah. Panen berikutnya ± 2 bulan kemudian.",
    yieldNote: "± 35 t biomassa segar/ha, setara 3–3,5 t simplisia kering/ha",
    postHarvest: "Jemur 40–50 °C hingga kadar air ± 10%, simpan dalam wadah tertutup",
    pests: ["Belalang", "Ulat daun", "Penyakit layu pada drainase buruk"],
    rotation: null,
    difficulty: "mudah",
    pitfalls: [
      "Lahan bekas sawah tanpa drainase memicu busuk akar — ini kegagalan paling umum.",
      "Memanen setelah berbunga menurunkan kadar andrographolide pada daun.",
    ],
    citationIds: ["balittro-sambiloto", "kementan-pedoman-budidaya-to", "fhi-2"],
  },
  {
    floraId: "sp-jahe-merah",
    altitude: { min: 0, max: 1700 },
    rainfall: { min: 2500, max: 4000 },
    temperature: { min: 25, max: 30, unit: "°C" },
    light: "Cahaya penuh dengan naungan sedang; hasil terbaik di kaki gunung",
    soil: "Remah dan ringan, kaya bahan organik, drainase baik",
    ph: null,
    propagation: ["Rimpang bibit bermata tunas"],
    spacing: "40 × 20 cm pada bedengan; 50–70 cm antar guludan untuk panen tua",
    seedRate: null,
    plantingDepth: "Alur 3–7,5 cm, rimpang rebah dengan tunas menghadap ke atas",
    fertilizer: "Pupuk kandang saat olah tanah; N-P-K bertahap pada 1, 3, dan 5 bulan",
    watering: "Awal tanam butuh air banyak; kurangi menjelang panen",
    harvestDays: { min: 210, max: 300 },
    harvestNote:
      "Tanam awal musim hujan (September–Oktober). Panen tua 9–10 bulan untuk simplisia; panen muda 7–8 bulan untuk jahe segar.",
    yieldNote: null,
    postHarvest: "Cuci, rajang tidak terlalu tipis (minyak atsiri menguap), jemur hingga kering",
    pests: ["Layu bakteri (Ralstonia)", "Kumbang tanah", "Nematoda rimpang"],
    rotation: "Jangan menanam jahe dua kali berturut-turut di lahan yang sama",
    difficulty: "sedang",
    pitfalls: [
      "Rajangan terlalu tipis menghilangkan minyak atsiri — kesalahan pascapanen paling mahal.",
      "Tanam akhir musim hujan membuat rimpang muda membusuk sebelum berkembang.",
    ],
    citationIds: ["kementan-pedoman-budidaya-to", "umsu-budidaya-rempah", "fhi-2"],
  },
  {
    floraId: "sp-kunyit",
    altitude: { min: 0, max: 2000 },
    rainfall: { min: 1000, max: 4000 },
    temperature: null,
    light: "Cahaya penuh atau sedikit naungan",
    soil: "Gembur, berdrainase baik; produksi optimal di dataran rendah ± 45 m dpl",
    ph: null,
    propagation: ["Rimpang bibit bertunas"],
    spacing:
      "Sumber berbeda: 40 × 40 cm, 50 × 40 cm, atau 50 × 60 cm. Rentang ini nyata dan bergantung pada kesuburan tanah.",
    seedRate: null,
    plantingDepth: "Lubang 10 cm, tunas menghadap ke atas",
    fertilizer: "Pupuk kandang sebagai dasar; SP-36 100 kg/ha di larikan",
    watering: "Siram saat tanam; kurangi saat rimpang membesar",
    harvestDays: { min: 210, max: 360 },
    harvestNote:
      "Panen konsumsi 7–12 bulan setelah tanam, saat daun menguning dan gugur. Untuk bibit, minimal 9 bulan.",
    yieldNote: "± 12 t/ha pada ketinggian ± 45 m dpl (angka rujukan, bukan jaminan)",
    postHarvest: "Rebus atau kukus, rajang, jemur; kadar air target ± 10%",
    pests: ["Layu bakteri", "Penggerek rimpang", "Bercak daun"],
    rotation:
      "Maksimal dua kali berturut-turut; lahan bekas serangan layu berat perlu jeda minimal 5 tahun",
    difficulty: "sedang",
    pitfalls: [
      "Menanam di lahan bekas tanaman famili Zingiberaceae yang pernah layu hampir pasti gagal.",
      "Jarak tanam terlalu rapat pada tanah subur memicu penyakit dan menurunkan ukuran rimpang.",
    ],
    citationIds: ["kementan-sop-kunyit-2022", "umsu-budidaya-rempah", "fhi-2"],
  },
  {
    floraId: "sp-temulawak",
    altitude: { min: 5, max: 1500 },
    rainfall: { min: 1500, max: 3000 },
    temperature: { min: 19, max: 30, unit: "°C" },
    light: "Naungan maksimal 25%; tidak cocok di bawah tegakan rapat",
    soil: "Gembur, kaya organik; produksi terbaik di dataran rendah–menengah 200–800 m dpl",
    ph: null,
    propagation: ["Rimpang bibit"],
    spacing: "50 × 50 cm monokultur; 75 × 60 cm atau 75 × 50 cm pada tumpang sari",
    seedRate: null,
    plantingDepth: "Lubang 30 × 30 cm, kedalaman 60 cm",
    fertilizer: "Pupuk kandang 20 t/ha; Urea 200 kg/ha, SP-36 100 kg/ha, KCl 100 kg/ha",
    watering: "Butuh air pada fase awal; bedengan tinggi 30 cm, jarak antar bedengan 30–40 cm",
    harvestDays: { min: 240, max: 300 },
    harvestNote: "Panen 8–10 bulan; rimpang tua memberi kadar xanthorrizol lebih tinggi",
    yieldNote: "Produksi rimpang hingga ± 25 t/ha pada pemupukan lengkap (uji Balittro)",
    postHarvest: "Rajang, jemur; hindari suhu terlalu tinggi agar kurkuminoid tidak rusak",
    pests: ["Layu bakteri", "Ulat rimpang", "Kutu daun"],
    rotation: "Rotasi dengan padi gogo atau kacang tanah pada pola tumpang sari",
    difficulty: "sedang",
    pitfalls: [
      "Menanam di atas 800 m dpl menurunkan produktivitas secara nyata.",
      "Naungan lebih dari 25% menekan pertumbuhan dan kadar bahan aktif.",
    ],
    citationIds: ["balittro-temulawak-sop", "kementan-pedoman-budidaya-to", "fhi-2"],
  },
  {
    floraId: "sp-sirih",
    altitude: { min: 0, max: 1000 },
    rainfall: null,
    temperature: null,
    light: "Naungan parsial; sirih muda butuh naungan, setelah dewasa toleran cahaya",
    soil: "Gembur, organik tinggi, lembap tetapi tidak tergenang",
    ph: null,
    propagation: ["Stek batang beruas 2–3", "Cangkok"],
    spacing: "2 × 2 m atau 2,5 × 2,5 m dengan tiang panjat/rambatan",
    seedRate: null,
    plantingDepth: "Lubang 80 × 40 × 60 cm",
    fertilizer: "Pupuk kandang 0,5 kg per lubang, 1 bulan sebelum tanam",
    watering: "Rutin; sirih tidak tahan kekeringan panjang",
    harvestDays: { min: 90, max: 180 },
    harvestNote: "Pangkas daun tua dari ujung rambatan; pertumbuhan kembali cepat",
    yieldNote: null,
    postHarvest: "Gunakan segar atau kering angin; hindari sinar matahari langsung",
    pests: ["Kutu putih", "Bercak daun", "Busuk pangkal batang"],
    rotation: null,
    difficulty: "mudah",
    pitfalls: [
      "Tanpa tiang rambatan, sirih merayap di tanah dan kualitas daun turun.",
      "Tanah tergenang memicu busuk pangkal batang.",
    ],
    citationIds: ["umsu-budidaya-rempah", "kementan-pedoman-budidaya-to"],
  },
  {
    floraId: "sp-kelor",
    altitude: { min: 0, max: 1000 },
    rainfall: null,
    temperature: null,
    light: "Cahaya penuh; sangat toleran kekeringan",
    soil: "Hampir semua jenis tanah; drainase baik",
    ph: { min: 5, max: 8 },
    propagation: ["Biji langsung", "Stek batang"],
    spacing: "2,5 × 2,5 m (pohon); 1 × 1 m untuk pangkasan daun intensif",
    seedRate: null,
    plantingDepth: "2–3 cm",
    fertilizer: "Kompos saat tanam; kelor responsif terhadap pangkasan rutin",
    watering: "Minimal; kelor tahan kering tetapi produksi daun naik dengan penyiraman teratur",
    harvestDays: { min: 60, max: 90 },
    harvestNote: "Pangkas daun muda 60–90 hari setelah tanam, lalu setiap 45–60 hari",
    yieldNote: null,
    postHarvest: "Kering angin di tempat teduh; daun mudah rontok bila terlalu kering",
    pests: ["Ulat", "Belalang", "Aphid pada musim kemarau"],
    rotation: null,
    difficulty: "mudah",
    pitfalls: [
      "Pangkasan terlalu berat pada tanaman muda mematikan tunas.",
      "Daun yang dijemur langsung di bawah matahari kehilangan warna dan vitamin.",
    ],
    citationIds: ["umsu-budidaya-rempah"],
  },
  {
    floraId: "sp-kayu-manis",
    altitude: { min: 500, max: 1500 },
    rainfall: { min: 2000, max: 2500 },
    temperature: null,
    light: "Cahaya penuh; tajuk perlu terbuka agar batang lurus dan kulit tebal",
    soil: "Lempung berpasir, gembur, drainase baik; tanah vulkanis memberi kulit paling tebal",
    ph: { min: 5.0, max: 6.5 },
    propagation: ["Biji (semai 8–12 bulan sebelum tanam)", "Anakan", "Stek batang"],
    spacing:
      "4 × 4 m atau 5 × 5 m (rekomendasi); petani Sumatera Barat lazim memakai 1,5 × 1,5 sampai 3 × 3 m, yang menekan produksi dan mutu kulit",
    seedRate: null,
    plantingDepth: "Lubang tanam 60 × 60 × 60 cm, ditanam awal musim hujan",
    fertilizer: "Pupuk kandang saat tanam; urea 50 kg/ha saat tanam dan diulang umur 4 bulan; SP-36 150 kg/ha; KCl 200 kg/ha",
    watering: "Bergantung hujan; bibit muda perlu penyiraman sampai berakar",
    harvestDays: { min: 1095, max: 1825 },
    harvestNote:
      "Sumber berbeda dan ini nyata: panen pruning 3–5 tahun, panen kulit batang 5 tahun (Hariyadi & Ticktin), atau 6–12 tahun bila menginginkan mutu stick terbaik. Stripping hanya pada pohon 12–15 tahun.",
    yieldNote:
      "Satu pohon sedang ± 3 kg kulit batang + 1,5 kg kulit dahan (ICRAF). Satu siklus panen 10 tahun dengan panen ke-7 pada sistem tebang.",
    postHarvest: "Kupas saat musim hujan agar mudah lepas; keringkan hingga kadar air aman, hindari jamur",
    pests: ["Penggerek batang", "Kutu daun", "Penyakit jamur pada kulit lembap"],
    rotation: "Pangkas dan biarkan bertunas; tunas baru dapat dipakai sebagai bibit",
    difficulty: "sedang",
    pitfalls: [
      "Menanam terlalu rapat (1,5 × 1,5 m) menurunkan mutu kulit — ini praktik petani yang sudah terbukti merugikan.",
      "Memanen dengan tebang habis pada pohon muda menghilangkan sumber tunas berikutnya; pruning atau stripping sebagian lebih berkelanjutan.",
      "Panen kulit pertama baru 5 tahun, dan mutu stick terbaik 6–12 tahun. Petani butuh penghasilan antara — budidayakan sebagai agroforestri dengan tanaman sela, bukan monokultur tunggal.",
    ],
    citationIds: ["umsu-budidaya-rempah", "fhi-2"],
  },
  {
    floraId: "sp-pala",
    altitude: { min: 200, max: 700 },
    rainfall: { min: 2000, max: 3000 },
    temperature: null,
    light: "Naungan ringan saat muda; setelah dewasa cahaya penuh",
    soil: "Tanah vulkanis gembur, drainase baik; lereng maksimal 30°",
    ph: null,
    propagation: ["Biji bermutu minimal 6,5 g (M. fragrans)", "Sambung/okulasi (vegetatif)"],
    spacing: "8 × 8 m sampai 8 × 10 m; 156 batang/ha pada 8 × 8 m (Kepmentan 82/2023)",
    seedRate: "Benih 8–10 m × 8–10 m membutuhkan 125–156 batang/ha",
    plantingDepth: "Lubang tanam 60 × 60 × 60 cm",
    fertilizer: "Pupuk kandang saat tanam; pemupukan berkala N-P-K sesuai status hara",
    watering: "Bergantung hujan; drainase wajib baik",
    harvestDays: { min: 1095, max: 2555 },
    harvestNote:
      "Berbuah 3–4 tahun bila dari perbanyakan vegetatif, 5–7 tahun bila dari biji, dan menguntungkan pada umur 8–10 tahun. Pohon dapat berproduksi sampai umur puluhan tahun; 2–3 panen besar per tahun.",
    yieldNote: "Satu pohon menghasilkan 20–40 kg buah gelondongan atau 3–7 kg biji basah per panen (HKm/KPH)",
    postHarvest: "Pisahkan fuli dan biji; keringkan biji hingga kadar air aman, fuli dijemur terpisah",
    pests: ["Penggerek batang", "Penyakit busuk akar", "Kutu putih pada fuli"],
    rotation: null,
    difficulty: "sedang",
    pitfalls: [
      "Pala berumah dua (dioecious): sebelum berbunga, jantan dan betina tidak dapat dibedakan. Tanpa nisbah jantan:betina 1:24, banyak pohon tidak akan pernah berbuah.",
      "Menanam dari biji menunda panen 2–3 tahun dibanding bibit vegetatif — ini bukan detail kecil bagi petani yang butuh arus kas.",
    ],
    citationIds: ["kepmentan-82-2023-pala"],
  },
  {
    floraId: "sp-pandanwangi",
    altitude: { min: 0, max: 700 },
    rainfall: null,
    temperature: null,
    light: "Naungan ringan sampai cahaya penuh; daun lebih wangi dengan naungan parsial",
    soil: "Gembur, lembap; toleran tanah sawah asalkan tidak tergenang",
    ph: null,
    propagation: ["Anakan dari rumpun produktif (bukan biji — hampir tidak pernah berbunga)"],
    spacing: "60 × 40 cm (Subak Tegenungan, Bali) atau 50–75 cm antartanaman",
    seedRate: null,
    plantingDepth: "Lubang tanam biasa, tanam anakan sedalam 10–15 cm",
    fertilizer: "Pemupukan mulai umur 4 bulan; diulang setelah setiap panen",
    watering: "Aliiri seperti sawah tetapi jangan sampai menggenang — batang membusuk bila terendam",
    harvestDays: { min: 180, max: 730 },
    harvestNote:
      "Daun dapat dipanen mulai 4–6 bulan, tetapi petani Subak Tegenungan menunggu 2 tahun untuk panen pertama yang stabil, lalu setiap 30–35 hari.",
    yieldNote: "Pertanaman campuran di Filipina: 60 kg daun segar per panen, 2× seminggu, ± 6 t/ha/tahun",
    postHarvest: "Gunakan segar atau kering angin; aroma (2-asetil-1-pirolin) menurun bila dikeringkan terlalu cepat",
    pests: ["Kutu daun", "Ulat daun", "Busuk batang pada genangan"],
    rotation: null,
    difficulty: "mudah",
    pitfalls: [
      "Menggenangi lahan seperti sawah tanpa drainase memicu busuk batang — kesalahan paling umum di lahan basah.",
      "Menanam dari biji hampir selalu gagal: pandan wangi jarang berbunga dan harus diperbanyak dengan anakan.",
    ],
    citationIds: ["umsu-budidaya-rempah"],
  },
  {
    floraId: "sp-cendana",
    altitude: { min: 0, max: 700 },
    rainfall: null,
    temperature: null,
    light: "Cahaya penuh; tumbuh baik di daerah panas dan kering dengan tanah berkapur",
    soil: "Tanah kering berkapur; drainase sangat baik; toleran tanah dangkal dan berbatu",
    ph: null,
    propagation: ["Biji (rendam 24 jam, jemur 1 hari, dormansi ± 50–60 hari)", "Stek akar"],
    spacing: "5 × 5 m; inang ditanam 1,5–2 m dari cendana",
    seedRate: null,
    plantingDepth: "Lubang tanam 30 × 30 × 30 cm; benih sedalam 2–3 cm",
    fertilizer: "Pupuk organik; unsur hara utama datang dari inang melalui haustoria",
    watering: "Minimal; cendana tahan kekeringan dan justru rentan pada tanah tergenang",
    harvestDays: { min: 5475, max: 10950 },
    harvestNote:
      "Panen kayu teras biasanya 15–30 tahun. Ini komoditas jangka panjang — bukan tanaman yang bisa menyelamatkan arus kas petani dalam setahun.",
    yieldNote: null,
    postHarvest: "Keringkan kayu teras secara bertahap; kadar minyak tertinggi pada akar dan teras tua",
    pests: ["Penggerek batang", "Rayap", "Kekeringan ekstrem pada semai"],
    rotation: null,
    difficulty: "sulit",
    pitfalls: [
      "Menanam cendana tanpa inang hampir pasti gagal. Cendana hemiparasit — akarnya mengambil N, P, K dan asam amino dari akar inang, dan kemampuan ini wajib, bukan opsional.",
      "Pohon inang harus dipangkas agar tidak menaungi cendana; inang yang terlalu rimbun mematikan semai.",
      "Insentif ekonomi datang 15+ tahun kemudian. Menanam cendana tanpa skema bagi hasil jangka panjang adalah jebakan bagi petani kecil.",
    ],
    citationIds: ["dlhk-cendana", "hadiyan-cendana-inang", "fhi-2"],
  },
  {
    floraId: "sp-anggrek-bulan",
    altitude: { min: 0, max: 800 },
    rainfall: null,
    temperature: { min: 18, max: 28, unit: "°C" },
    light: "Naungan 65% di areal terbuka; 55% bila dikelilingi pepohonan. Tidak tahan matahari langsung.",
    soil: "Epifit — tidak ditanam di tanah. Media: pakis, arang, sphagnum, cocopeat, kulit kayu pinus",
    ph: { min: 5.0, max: 6.0 },
    propagation: ["Kultur jaringan (komersial)", "Pemisahan anakan", "Biji (hanya in vitro, biji tidak punya cadangan makanan)"],
    spacing: "Pot 8 cm untuk anakan, 15–18 cm untuk tanaman dewasa; 1 tanaman per pot setelah repotting",
    seedRate: null,
    plantingDepth: "Epifit: akar dilekatkan pada media, bukan ditimbun",
    fertilizer: "Pupuk daun lewat penyemprotan; media hanya tempat melekat, bukan sumber hara",
    watering: "Kelembapan 60–75%; jangan sampai air menggenang di titik tumbuh",
    harvestDays: { min: 540, max: 1095 },
    harvestNote:
      "Dari botolan, tanaman bunga komersial biasanya 1,5–3 tahun. Pemicu berbunga adalah selisih suhu harian ± 10 °C, bukan umur semata.",
    yieldNote: null,
    postHarvest: "Bunga dipanen segar; daya simpan beberapa hari hingga 2 minggu tergantung perlakuan",
    pests: ["Busuk akar (media terlalu basah)", "Thrips", "Kutu perisai", "Virus pada kultur"],
    rotation: null,
    difficulty: "sulit",
    pitfalls: [
      "Media terlalu halus memicu busuk akar — cincangan pakis harus kasar agar aerasi terjaga.",
      "Tidak ada selisih suhu malam–siang sekitar 10 °C, tanaman akan tumbuh sehat tetapi tidak berbunga.",
      "Anakannya tidak dapat diambil sembarang dari alam: anggrek bulan dilindungi, dan perbanyakan komersial sah dilakukan lewat kultur jaringan.",
    ],
    citationIds: ["bppsdmp-anggrek"],
  },
  {
    floraId: "sp-pule",
    altitude: { min: 50, max: 1500 },
    rainfall: { min: 1000, max: 3800 },
    temperature: null,
    light: "Cahaya penuh; tajuk melebar, cocok sebagai pohon peneduh",
    soil: "Toleran hampir semua tanah termasuk tanah dangkal dan marginal; drainase baik",
    ph: null,
    propagation: ["Biji (semai 2 bulan, sapih ke polybag)", "Stek batang", "Stek pucuk dari kebun pangkas"],
    spacing: "3 × 3 m monokultur (1.110 pohon/ha, Perhutani KPH Bogor) atau 3 × 2 m",
    seedRate: null,
    plantingDepth: "Lubang tanam sesuai ukuran bibit; tanam saat bibit ≥ 30 cm",
    fertilizer: "Kompos saat tanam; responsif terhadap pemupukan awal",
    watering: "Bergantung hujan setelah berakar; bibit perlu penyiraman sampai tegak",
    harvestDays: { min: 3650, max: 4380 },
    harvestNote:
      "Daur 10 tahun sebagai jenis cepat tumbuh; diameter 30–40 cm tercapai pada 10–12 tahun. Kulit dapat dipanen lebih awal sebagai hasil antara.",
    yieldNote: "Pertumbuhan diameter ± 3,5 cm/tahun dan tinggi ± 1,5 m/tahun pada tapak baik",
    postHarvest: "Kulit dikeringkan; getah putih (lateks) dihindari karena iritan",
    pests: ["Penggerek batang", "Ulat daun", "Getah iritan saat penyadapan"],
    rotation: null,
    difficulty: "mudah",
    pitfalls: [
      "Getah putihnya iritan — pakai sarung tangan saat menyadap atau memangkas.",
      "Kulit pule sangat pahit dan mengandung alkaloid; dosis berlebih memicu mual dan tekanan darah turun, jadi panen untuk obat harus dibatasi.",
      "Daur kayu 10 tahun. Kulit sebagai hasil antara bisa dipanen lebih awal, tetapi petani yang menunggu kayu saja akan menanggung 10 tahun tanpa pendapatan.",
    ],
    citationIds: ["perhutani-pulai", "fhi-2"],
  },
  {
    floraId: "sp-jati",
    altitude: { min: 0, max: 700 },
    rainfall: null,
    temperature: null,
    light: "Cahaya penuh; jati muda butuh naungan ringan, dewasa mutlak butuh matahari",
    soil: "Lempung, lempung berpasir, liat berpasir; kaya kapur dan fosfor; drainase baik",
    ph: { min: 6.0, max: 8.0 },
    propagation: ["Biji (dormansi perlu dipatahkan)", "Kultur jaringan", "Tunggul/stump"],
    spacing:
      "3 × 3 m untuk lahan kritis; 2 × 2,5 m untuk jati unggul dengan penjarangan bertahap; 5 × 5 m untuk pengayaan",
    seedRate: null,
    plantingDepth: "Lubang tanam sesuai ukuran bibit; jangan melipat akar",
    fertilizer: "Pupuk kandang di lubang tanam memperbaiki daya hidup pada tanah padat dan miskin hara",
    watering: "Bergantung hujan; bibit perlu penyiangan intensif 1–2 tahun pertama",
    harvestDays: { min: 5475, max: 10950 },
    harvestNote:
      "Daur tebang 15–30 tahun; kualitas kayu terbaik pada umur 80+ tahun. Penjarangan dilakukan bertahap, bukan sekali tebang.",
    yieldNote:
      "Kualitas tapak dinyatakan sebagai bonita (kelas kesuburan); bonita lebih tinggi berarti pertumbuhan lebih cepat pada umur yang sama",
    postHarvest: "Kayu dikeringkan dan diawetkan; teras jati alami tahan rayap",
    pests: ["Penggerek pucuk", "Ulat jati", "Rayap pada kayu muda"],
    rotation: null,
    difficulty: "sedang",
    pitfalls: [
      "Menanam jati rapat tanpa rencana penjarangan menghasilkan batang kurus dan tak bernilai — kerapatan awal harus disertai jadwal penjarangan.",
      "Membiarkan tajuk terbuka lebar merangsang cabang samping yang menurunkan mutu kayu pertukangan.",
      "Daur 15–30 tahun dan kayu bermutu terbaik pada umur 80+ tahun. Ini tabungan jangka panjang, bukan pendapatan tahunan; hasil antara hanya dari penjarangan.",
    ],
    citationIds: ["fhi-2"],
  },
  {
    floraId: "sp-kopi-arabika",
    altitude: { min: 800, max: 2000 },
    rainfall: { min: 1200, max: 2000 },
    temperature: null,
    light: "Butuh naungan; lamtoro, sengon, atau dadap ditanam 2 tahun sebelum kopi",
    soil: "Tanah dalam, gembur, drainase baik; kedalaman ideal ± 3 m pada daerah kering",
    ph: { min: 5.0, max: 6.5 },
    propagation: ["Biji (semai)", "Sambung batang untuk klon unggul"],
    spacing: "2,5 × 2,5 m; makin tinggi tempat makin renggang jaraknya",
    seedRate: null,
    plantingDepth: "Lubang tanam 60 × 60 × 60 cm, disiapkan 3–6 bulan sebelum tanam",
    fertilizer: "Kompos/pupuk kandang; N-P-K bertahap sesuai umur tanaman",
    watering: "Bergantung hujan; naungan menjaga kelembapan dan menekan penguapan",
    harvestDays: { min: 730, max: 1460 },
    harvestNote:
      "Berproduksi 18 bulan–2,5 tahun pada beberapa kultivar, umumnya 3–4 tahun. Puncak produksi umur 7–9 tahun.",
    yieldNote: "Kopi di atas 1.200 mdpl tergolong strictly hard bean dan umumnya lebih baik cita rasanya",
    postHarvest: "Petik merah, proses basah atau kering, fermentasi terkendali; sortasi biji cacat",
    pests: ["Penggerek buah (PBKo)", "Karat daun", "Nematoda akar"],
    rotation: "Naungan legum memperbaiki N tanah sekaligus menekan karat daun",
    difficulty: "sedang",
    pitfalls: [
      "Menanam kopi tanpa naungan di dataran rendah menghasilkan biji hard bean bermutu rendah dan tanaman stres.",
      "Menanam pada pH di bawah 5 tanpa pengapuran menekan penyerapan hara meskipun pupuk cukup.",
    ],
    citationIds: ["cybext-kopi", "fhi-2"],
  },
  {
    floraId: "sp-pisang-batu",
    altitude: { min: 0, max: 1200 },
    rainfall: { min: 1520, max: 3800 },
    temperature: null,
    light: "Cahaya penuh; hindari lokasi berangin kencang — akar serabut mudah tumbang",
    soil: "Tanah dalam, gembur, kaya kalium; toleran berbagai jenis tanah",
    ph: null,
    propagation: ["Anakan (tinggi 41–100 cm, umbi 15–20 cm)"],
    spacing: "3 × 3 m; 3,3 × 3,3 m pada tanah berat; 900 batang/ha",
    seedRate: null,
    plantingDepth: "Lubang 50 × 50 × 50 cm pada tanah berat, 30 × 30 × 30 cm pada tanah gembur",
    fertilizer: "5 kg pupuk kandang per lubang; per hektar ± 207 kg urea, 138 kg SP, 600 kg KCl (dosis situs)",
    watering: "Butuh air banyak; dua bulan kering per tahun masih ditoleransi",
    harvestDays: { min: 300, max: 390 },
    harvestNote:
      "Berbuah 12–13 bulan setelah tanam; panen 90–100 hari setelah jantung keluar; 2–3 kali panen per tahun per rumpun.",
    yieldNote: null,
    postHarvest: "Potong sisir dari tandan, seleksi, hindari gesekan; buah tidak tahan simpan lama (8–10 hari)",
    pests: ["Layu fusarium", "Buncis (Erwinia)", "Sigatoka", "Ulat daun"],
    rotation: "Jangan menanam pisang berturut-turut di lahan berpenyakit layu; rotasi dengan padi/kacang",
    difficulty: "mudah",
    pitfalls: [
      "Membiarkan semua anakan tumbuh membuat rumpun berebut hara — sisakan 3–4 anakan produktif saja.",
      "Lubang tanam tanpa pupuk kandang memperlambat panen pertama hingga berbulan-bulan.",
    ],
    citationIds: ["cybext-pisang-kepok"],
  },
  {
    floraId: "sp-tembakau",
    altitude: { min: 0, max: 900 },
    rainfall: null,
    temperature: null,
    light: "Cahaya penuh; intensitas dan jarak tanam menentukan ketebalan daun",
    soil: "Gembur, remah, drainase baik; pH 5–6",
    ph: { min: 5.0, max: 6.0 },
    propagation: ["Biji 8–10 g/ha, disemai 35–55 hari sebelum pindah tanam"],
    spacing:
      "90 × 70 cm untuk daun tipis dan halus; lebih renggang untuk daun tebal. Tembakau rakyat: 90 × 90 cm atau 120 × 50 cm",
    seedRate: "Benih 8–10 g/ha sesuai jarak tanam",
    plantingDepth: "Bedengan lebar 40 cm tinggi 40 cm, jarak antar bedeng 90–100 cm",
    fertilizer: "Pupuk kandang 10–20 t/ha; SP-36 300 kg/ha saat tanam; urea/ZA 300 kg/ha dan KCl 150 kg/ha pada 7 dan 28 HST",
    watering: "Penyiraman awal pasca tanam; drainase wajib baik",
    harvestDays: { min: 90, max: 130 },
    harvestNote:
      "Pemetikan daun dari bawah ke atas, berselang 3–5 hari, 2–4 helai per petik, hingga 5 kali petik per tanaman.",
    yieldNote: null,
    postHarvest: "Rajang atau gantung, keringkan bertahap; mutu ditentukan warna dan kadar gula daun",
    pests: ["Ulat tanah (Agrotis)", "Thrips", "Virus mosaik", "Penyakit lanas"],
    rotation: "Jangan menanam tembakau berturut-turut; rotasi dengan padi atau jagung",
    difficulty: "sedang",
    pitfalls: [
      "Jarak tanam terlalu renggang menghasilkan daun tebal berdaun kasar; terlalu rapat menghasilkan daun tipis yang mudah sobek.",
      "Bahan aktif nikotin pada tembakau sangat toksik — larutan tembakau untuk hama tidak boleh mengenai kulit terbuka atau terhirup.",
    ],
    citationIds: ["cybext-tembakau"],
  },
  {
    floraId: "sp-kecubung",
    altitude: { min: 0, max: 800 },
    rainfall: null,
    temperature: null,
    light: "Cahaya penuh; tumbuh liar di ladang dan pinggir jalan",
    soil: "Tanah agak berpasir, subur, berkapur; toleran tanah miskin",
    ph: null,
    propagation: ["Biji (perkecambahan ± 2 minggu, lengkap 1 bulan)"],
    spacing: "70–100 cm (PROTA)",
    seedRate: "Benih 7–8 kg/ha",
    plantingDepth: "Semai di persemaian, pindah tanam saat bibit 8–12 cm",
    fertilizer: "Pupuk N meningkatkan pertumbuhan dan kadar hiosiamin, tetapi menurunkan kadar skopolamin",
    watering: "Bergantung hujan; toleran kering",
    harvestDays: { min: 90, max: 120 },
    harvestNote:
      "Daun tengah batang memiliki kadar alkaloid tertinggi; buah sangat muda memiliki kadar lebih tinggi daripada buah matang. Ini bukan tanaman untuk dipanen sembarangan.",
    yieldNote: null,
    postHarvest: "Keringkan di tempat berventilasi, terpisah dari bahan pangan; beri label racun",
    pests: ["Relatif tahan hama karena sifat toksiknya", "Ulat pada daun muda"],
    rotation: null,
    difficulty: "sulit",
    pitfalls: [
      "SELURUH BAGIAN TANAMAN BERACUN. Daun 0,2–0,6% alkaloid tropana, bunga hingga 1%, biji 0,2–0,5%. Tertelan dapat memicu delirium, halusinasi, takikardia, hingga koma — dosis letal tidak dapat ditentukan dengan aman.",
      "Tidak ada indikasi rumah tangga yang aman. Penggunaan hanya sah dalam pengawasan farmasi atau sebagai insektisida/pestisida dengan alat pelindung.",
      "Menyimpan biji kecubung dekat bahan makanan adalah penyebab keracunan anak yang berulang di Indonesia.",
    ],
    citationIds: ["prota-datura"],
  },
  {
    floraId: "sp-jarak-pagar",
    altitude: { min: 0, max: 900 },
    rainfall: null,
    temperature: null,
    light: "Cahaya penuh; tumbuh dari iklim sangat kering sampai sangat basah",
    soil: "Sangat toleran tanah marginal dan kering; drainase baik",
    ph: null,
    propagation: ["Biji (pindah tanam umur 2,5 bulan)", "Stek batang"],
    spacing: "2 × 2 m untuk perkebunan (2.500 bibit/ha); 2 × 5 m untuk tumpang sari palawija",
    seedRate: "2.500–2.750 bibit/ha",
    plantingDepth: "Lubang 30 × 30 × 30 cm, dibiarkan 2–3 minggu sebelum tanam",
    fertilizer: "N-P-K dan pupuk kandang; pemangkasan tunas tidak produktif",
    watering: "Minimal — hanya mengandalkan curah hujan pada lahan kering",
    harvestDays: { min: 150, max: 180 },
    harvestNote:
      "Mulai berbuah 4 bulan dan panen pertama 5–6 bulan setelah tanam. Produktivitas penuh (± 5 tahun) 1,6–2,3 t biji/ha.",
    yieldNote: "Tahun 1 ± 750–880 kg/ha; tahun 3 ± 1,6–2,3 t/ha; kadar minyak kernel 44–47%",
    postHarvest: "Keringanginkan kapsul kuning 1 hari, kupas, keringkan biji 2 hari sebelum penyimpanan",
    pests: ["Tungau", "Ulat grayak", "Busuk akar pada drainase buruk"],
    rotation: "Tumpang sari dengan palawija pada jarak 2 × 5 m",
    difficulty: "mudah",
    pitfalls: [
      "Biji jarak pagar mengandung kurkin dan bersifat purgatif keras — tidak boleh dikonsumsi, dan anak-anak harus dijauhkan dari buahnya.",
      "Menanam tanpa pemangkasan tunas tidak produktif menurunkan hasil signifikan; ini kesalahan pemula yang paling sering.",
    ],
    citationIds: ["balittro-jarak-pagar"],
  },
  {
    floraId: "sp-kirinyuh",
    doNotCultivate: {
      reason:
        "Gulma invasif. Direkomendasikan untuk dikendalikan dan dimanfaatkan biomassanya, bukan ditanam.",
    },
    altitude: { min: 0, max: 1200 },
    rainfall: null,
    temperature: null,
    light: "Cahaya penuh sampai naungan sedang; sangat agresif di lahan terbuka dan pasca-bakar",
    soil: "Toleran hampir semua tanah, termasuk tanah miskin dan terdegradasi",
    ph: null,
    propagation: ["Tidak perlu ditanam — menyebar sendiri lewat biji berbulu terbawa angin"],
    spacing: null,
    seedRate: null,
    plantingDepth: null,
    fertilizer: null,
    watering: null,
    harvestDays: null,
    harvestNote:
      "Tidak ada jadwal panen yang dianjurkan. Kirinyuh adalah gulma invasif yang menyerbu lahan terbuka dalam satu-dua musim.",
    yieldNote: null,
    postHarvest:
      "Bila dipanen untuk mulsa atau bahan organik, pangkas sebelum berbunga dan jangan biarkan biji terbentuk",
    pests: ["Sangat sedikit — justru sifat allelopatiknya menekan tanaman lain"],
    rotation: null,
    difficulty: "mudah",
    pitfalls: [
      "JANGAN membudidayakan kirinyuh. Ia salah satu gulma invasif paling merusak di Indonesia dan dinyatakan sebagai jenis asing invasif yang perlu dikendalikan, bukan ditanam.",
      "Kirinyuh menghasilkan alelokimia yang menekan pertumbuhan tanaman lain; menumpuk biomassanya di sekitar bibit justru menghambat tanaman budidaya.",
      "Pemanenan untuk mulsa hanya sah bila dilakukan sebelum berbunga; satu tanaman dapat menghasilkan puluhan ribu biji terbang.",
    ],
    citationIds: ["fhi-2"],
  },
  {
    floraId: "sp-lidah-buaya",
    altitude: { min: 0, max: 1000 },
    rainfall: { min: 500, max: 2000 },
    temperature: null,
    light: "Cahaya penuh; toleran panas dan kering",
    soil: "Sandy loam berdrainase sangat baik; pH 5,5–7,5",
    ph: null,
    propagation: ["Anakan (sucker)", "Stek mahkota"],
    spacing: "50 × 50 cm; 60 × 60 cm bila ditanam untuk pelepah besar",
    seedRate: null,
    plantingDepth: "Pangkal pelepah 2–3 cm di atas permukaan; jangan menimbun titik tumbuh",
    fertilizer: "Pupuk kandang matang; hindari pupuk kandang mentah dan air asin",
    watering: "Siram sampai akar jadi; setelah itu jarang — kelebihan air adalah penyebab kematian utama",
    harvestDays: { min: 240, max: 365 },
    harvestNote:
      "Pelepah luar dipanen selektif setelah 8–12 bulan; tanaman tetap produktif bertahun-tahun bila titik tumbuh tidak dilukai.",
    yieldNote: null,
    postHarvest: "Pelepah dicuci, gel dipisah dari lateks kuning, lalu diolah dingin",
    pests: ["Busuk pangkal batang", "Kutu perisai", "Busuk akar pada drainase buruk"],
    rotation: null,
    difficulty: "mudah",
    pitfalls: [
      "Tanah tergenang adalah penyebab kegagalan paling sering: akar lidah buaya membusuk dalam hitungan hari, bukan minggu.",
      "Mengolah gel pada suhu tinggi merusak senyawa lendirnya; lidah buaya bukan bahan yang tahan perebusan.",
    ],
    citationIds: ["kementan-sop-lidah-buaya-2022", "umsu-budidaya-rempah", "fhi-2"],
  },
  {
    floraId: "sp-kapulaga",
    altitude: { min: 200, max: 1000 },
    rainfall: { min: 1500, max: 3000 },
    temperature: null,
    light: "Naungan 30–50%; tidak produktif di bawah naungan rapat",
    soil: "Gembur, kaya bahan organik, drainase baik; lereng maksimal 15°",
    ph: { min: 5.5, max: 6.5 },
    propagation: ["Anakan berimpang", "Bibit dari anakan bertunas 2–3"],
    spacing: "2 × 2 m pada tumpang sari; 1,5 × 1,5 m monokultur",
    seedRate: null,
    plantingDepth: "Lubang 20 × 20 × 20 cm; rimpang 3–5 cm di bawah permukaan",
    fertilizer: "Pupuk kandang 5–10 kg/tanaman/tahun; NPK berimbang dua kali setahun",
    watering: "Butuh naungan dan kelembapan stabil; mulsa sangat membantu pada musim kering",
    harvestDays: { min: 540, max: 730 },
    harvestNote:
      "Panen buah mulai 18–24 bulan setelah tanam; buah dipetik saat berwarna hijau kekuningan sebelum pecah.",
    yieldNote: null,
    postHarvest: "Jemur atau keringkan buatan sampai kadar air ± 10%; simpan dalam wadah tertutup",
    pests: ["Penggerek batang", "Busuk pangkal batang", "Kutu daun"],
    rotation: "Jangan menanam ulang kapulaga pada lubang yang sama lebih dari dua kali berturut-turut",
    difficulty: "sedang",
    pitfalls: [
      "Kapulaga muda butuh naungan: menanamnya di lahan terbuka pada tahun pertama membuat daun terbakar dan pertumbuhan terhenti.",
      "Panen terlalu awal mengurangi rendemen minyak; menunggu buah pecah membuat biji berjatuhan dan hilang.",
    ],
    citationIds: ["kementan-sop-kapulaga-2022", "umsu-budidaya-rempah", "fhi-2"],
  },
  {
    floraId: "sp-mengkudu",
    altitude: { min: 0, max: 500 },
    rainfall: { min: 1000, max: 3000 },
    temperature: null,
    light: "Cahaya penuh; toleran angin pantai dan tanah berbatu",
    soil: "Toleran hampir semua tanah, termasuk tanah pesisir miskin dan tanah kapur",
    ph: null,
    propagation: ["Biji", "Stek batang"],
    spacing: "4 × 4 m — tajuknya lebar, jarak rapat membuat buah sedikit",
    seedRate: null,
    plantingDepth: "Lubang 40 × 40 × 40 cm dengan pupuk kandang matang",
    fertilizer: "Pupuk kandang 5 kg/tanaman/tahun; NPK ringan setelah berbuah",
    watering: "Tahan kering setelah akar jadi; penyiraman hanya pada tahun pertama",
    harvestDays: { min: 450, max: 730 },
    harvestNote:
      "Berbuah 15–24 bulan setelah tanam; buah dipetik saat putih kekuningan dan mulai berbau tajam.",
    yieldNote: null,
    postHarvest:
      "Buah diperam 2–4 hari sampai lunak, kemudian diperas; jus dikemas dingin atau dikeringkan menjadi serbuk",
    pests: ["Kutu putih", "Bercak daun", "Busuk pangkal batang"],
    rotation: null,
    difficulty: "mudah",
    pitfalls: [
      "Buah dipetik sebelum matang sempurna menghasilkan jus pahit dan rendemen rendah.",
      "Bau buah yang tajam membuat pengolahan harus jauh dari rumah; ini masalah tata letak, bukan tanaman.",
    ],
    citationIds: ["kementan-pedoman-budidaya-to", "umsu-budidaya-rempah", "fhi-2"],
  },
  {
    floraId: "sp-mahkota-dewa",
    altitude: { min: 10, max: 1200 },
    rainfall: { min: 1000, max: 2500 },
    temperature: null,
    light: "Naungan 20–40%; daun terbakar di bawah matahari penuh sepanjang hari",
    soil: "Gembur, kaya organik, berdrainase baik; pH 5,5–7,0",
    ph: null,
    propagation: ["Biji", "Stek batang", "Cangkok"],
    spacing: "2 × 2 m; 1,5 × 1,5 m bila dipangkas pendek",
    seedRate: null,
    plantingDepth: "Lubang 40 × 40 × 40 cm; bibit setinggi 20–30 cm",
    fertilizer: "Pupuk kandang 2–5 kg/tanaman/tahun; NPK ringan",
    watering: "Siram teratur pada tahun pertama; tidak tahan kekeringan panjang",
    harvestDays: { min: 365, max: 730 },
    harvestNote: "Berbuah 12–24 bulan; buah merah dipetik saat tua penuh, bukan saat setengah matang.",
    yieldNote: null,
    postHarvest:
      "Buah diiris dan dikeringkan; BIJI DIBUANG karena beracun. Simplisia disimpan kering",
    pests: ["Kutu putih", "Bercak daun", "Busuk pangkal batang"],
    rotation: null,
    difficulty: "sedang",
    pitfalls: [
      "BIJI MAHKOTA DEWA BERACUN. Kesalahan paling berbahaya adalah mengeringkan buah utuh lalu menggilingnya tanpa membuang biji.",
      "Klaim penyembuhan penyakit berat untuk tanaman ini banyak beredar tanpa bukti klinis; menanamnya tidak menjadikannya obat.",
    ],
    citationIds: ["kementan-pedoman-budidaya-to", "umsu-budidaya-rempah", "fhi-2"],
  },
  {
    floraId: "sp-kayu-putih",
    altitude: { min: 0, max: 400 },
    rainfall: { min: 1200, max: 2500 },
    temperature: null,
    light: "Cahaya penuh; tahan genangan musiman",
    soil: "Lahan basah, rawa musiman, tanah masam — toleran kondisi marginal",
    ph: null,
    propagation: ["Biji", "Stump"],
    spacing: "3 × 3 m pada hutan rakyat; pohon tumbuh cepat",
    seedRate: null,
    plantingDepth: "Lubang 30 × 30 × 30 cm; stump ditanam tegak",
    fertilizer: "Sering tidak dipupuk; respon terhadap NPK hanya nyata di tanah sangat miskin",
    watering: "Tidak perlu irigasi setelah jadi; justru cocok pada lahan basah",
    harvestDays: { min: 730, max: 1095 },
    harvestNote:
      "Penyulingan daun dapat dimulai setelah 2–3 tahun; pucuk dipangkas berulang, pohon tetap hidup.",
    yieldNote: null,
    postHarvest: "Daun dilayukan di tempat teduh, disuling uap; minyak disimpan dalam wadah gelap",
    pests: ["Penggerek batang", "Rayap", "Kekeringan ekstrem pada semai"],
    rotation: null,
    difficulty: "mudah",
    pitfalls: [
      "Minyak kayu putih BUATAN RAKYAT tidak sama dengan minyak murni: kemurnian 1,8-sineol menentukan mutu dan nilainya, dan itu hanya bisa dibuktikan laboratorium.",
      "Minyak kayu putih tidak boleh diminum. Satu sendok teh pada anak dapat menyebabkan kejang saluran napas.",
    ],
    citationIds: ["kementan-pedoman-budidaya-to"],
  },
  {
    floraId: "sp-lada",
    altitude: { min: 0, max: 900 },
    rainfall: { min: 1500, max: 3000 },
    temperature: null,
    light: "Cahaya penuh sampai naungan ringan; tiang panjat wajib",
    soil: "Gembur, berlempung, drainase baik; pH 5,5–7,0",
    ph: { min: 5.5, max: 7 },
    propagation: ["Stek sulur panjat 5–7 ruas", "Bibit dari sulur"],
    spacing: "2 × 2 m dengan tiang panjat; 2,5 × 2,5 m pada lahan subur",
    seedRate: null,
    plantingDepth: "Lubang 40 × 40 × 40 cm; stek 3 ruas di bawah permukaan",
    fertilizer: "Pupuk kandang + NPK berimbang dua kali setahun; hindari nitrogen berlebih",
    watering: "Irigasi pada musim kering; cekaman air memicu bunga gugur",
    harvestDays: { min: 365, max: 540 },
    harvestNote:
      "Panen mulai 12–18 bulan. Lada hitam: buah panen saat mulai merah lalu dijemur. Lada putih: buah direndam dan kulit dibersihkan.",
    yieldNote: null,
    postHarvest: "Perontokan, pengeringan sampai kadar air ± 12%, sortasi dan pengemasan kedap",
    pests: [
      "Penggerek batang",
      "Penyakit busuk pangkal batang",
      "Kutu daun",
      "Busuk akar pada drainase buruk",
    ],
    rotation: null,
    difficulty: "sedang",
    pitfalls: [
      "Stek yang diambil dari sulur panjat berbuah cepat; stek dari sulur pendek tetap tumbuh tetapi lambat berbuah. Salah memilih sulur menunda panen setahun.",
      "Tanpa tiang panjat yang tegak dan kuat, sulur menumpuk di tanah dan penyakit busuk pangkal batang hampir pasti muncul.",
    ],
    citationIds: ["kementan-pedoman-budidaya-to", "umsu-budidaya-rempah", "fhi-2"],
  },
];

export const AGRONOMY_BY_ID: Readonly<Record<string, Agronomy>> = Object.fromEntries(
  AGRONOMY.map((a) => [a.floraId, a]),
);

export function agronomyFor(floraId: string): Agronomy | undefined {
  return AGRONOMY_BY_ID[floraId];
}

/**
 * Literasi hama untuk satu panduan budidaya.
 *
 * Mengembalikan `{ guides, unknown }` dan tidak pernah membuang yang tidak
 * dikenali diam-diam: nama yang belum punya literasi tetap ditampilkan sebagai
 * label, dan disebut `unknown` supaya dapat dilengkapi. Menyembunyikannya akan
 * membuat daftar hama terlihat lebih lengkap daripada kenyataannya.
 */
export function pestGuidesFor(a: Agronomy): {
  guides: readonly PestGuide[];
  unknown: readonly string[];
} {
  const guides: PestGuide[] = [];
  const unknown: string[] = [];
  for (const label of a.pests) {
    const guide = guideForLabel(label);
    if (guide && !guides.includes(guide)) guides.push(guide);
    else if (!guide) unknown.push(label);
  }
  return { guides, unknown };
}

/** Species that have no cultivation record yet — reported honestly, not hidden. */
export function uncultivatedFlora(flora: readonly FloraTaxon[]): readonly FloraTaxon[] {
  return flora.filter((f) => !AGRONOMY_BY_ID[f.id]);
}

export interface CultivationStats {
  readonly documented: number;
  readonly total: number;
  readonly byDifficulty: Readonly<Record<Difficulty, number>>;
  readonly harvestRangeDays: { readonly min: number; readonly max: number } | null;
  /**
   * Range excluding long-cycle perennials (>2 years), so the headline stat
   * describes the crops most farmers actually plant this season.
   */
  readonly shortCycleRangeDays: { readonly min: number; readonly max: number } | null;
  /** Species whose guide explicitly says *do not plant this*. */
  readonly discouraged: readonly string[];
}

export const CULTIVATION_STATS: CultivationStats = (() => {
  const byDifficulty: Record<Difficulty, number> = { mudah: 0, sedang: 0, sulit: 0 };
  let min = Number.POSITIVE_INFINITY;
  let max = 0;
  let sMin = Number.POSITIVE_INFINITY;
  let sMax = 0;
  for (const a of AGRONOMY) {
    byDifficulty[a.difficulty] += 1;
    if (a.harvestDays) {
      min = Math.min(min, a.harvestDays.min);
      max = Math.max(max, a.harvestDays.max);
      if (a.harvestDays.max <= 730) {
        sMin = Math.min(sMin, a.harvestDays.min);
        sMax = Math.max(sMax, a.harvestDays.max);
      }
    }
  }
  return {
    documented: AGRONOMY.length,
    total: FLORA.length,
    byDifficulty,
    harvestRangeDays: Number.isFinite(min) ? { min, max } : null,
    shortCycleRangeDays: Number.isFinite(sMin) ? { min: sMin, max: sMax } : null,
    discouraged: AGRONOMY.filter((a) => a.doNotCultivate).map((a) => a.floraId),
  };
})();
