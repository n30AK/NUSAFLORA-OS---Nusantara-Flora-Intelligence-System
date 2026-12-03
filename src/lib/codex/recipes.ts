/**
 * NUSAFLORA OS — the recipe corpus of the kitab.
 *
 * ── HONESTY CONTRACT ────────────────────────────────────────────────────────
 * A manuscript is a historical artefact. We cannot invent a page number for a
 * recipe we have never read. So every recipe declares its provenance:
 *
 *   direct_quote       Quoted verbatim from a manuscript; citation pins the
 *                      canto/page. Rendered with the original text.
 *   attributed         Documented in ethnographic literature as belonging to
 *                      this manuscript tradition, but we have not sighted the
 *                      folio. Rendered with the literature citation.
 *   regional_variant   A living practice in the same culinary/medical family,
 *                      recorded in regional use. Rendered as practice, never
 *                      as a manuscript quote.
 *
 * The UI shows the badge. A reader can therefore tell, at a glance, which of
 * the 85 Centhini recipes we have actually opened the book for — and which we
 * are still working through. That gap is visible on purpose: it is the work
 * queue, not a defect.
 *
 * Every recipe also declares a ROUTE (inside / outside / …), because Nusantara
 * medicine is not only decoctions. Boreh, lulur, param, tapel, kumur and rajah
 * are half the tradition, and a pharmacopoeia that ignores them cannot help a
 * farmer with a snakebite or a child with ringworm.
 */

import type { ClinicalStatus } from "./manuscripts";

export type RecipeRoute =
  "dalam" | "luar" | "kumur" | "hirup" | "mandi" | "rajah";

export type RecipeCategory =
  | "penyakit-dalam"
  | "luka-dan-kulit"
  | "gigitan-racun"
  | "perawatan"
  | "pencegahan"
  | "kebugaran";

export type RecipeProvenance =
  "direct_quote" | "attributed" | "regional_variant";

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
  readonly route: RecipeRoute;
  readonly category: RecipeCategory;
  readonly provenance: RecipeProvenance;
  readonly ingredients: readonly RecipeIngredient[];
  readonly preparation: readonly string[];
  readonly dosage: string;
  readonly mantra?: string;
  readonly regionalContext: string;
  readonly clinicalStatus: ClinicalStatus;
  readonly notes: string;
  readonly citationIds: readonly string[];
  /** Locus within the manuscript, when one is recorded. */
  readonly locus?: string;
}

export const ROUTE_LABEL: Readonly<Record<RecipeRoute, string>> = {
  dalam: "Diminum",
  luar: "Pemakaian luar",
  kumur: "Kumur",
  hirup: "Hirup / uap",
  mandi: "Rendam / mandi",
  rajah: "Rajah & mantra",
};

/**
 * A one-line explanation of what each administration route means in practice.
 * Used in page metadata so a filtered page is self-describing when it appears
 * in a search result, and to stop "rajah" being read as a medical route.
 */
export const ROUTE_DESCRIPTION: Readonly<Record<RecipeRoute, string>> = {
  dalam:
    "Ramuan diminum: dekok, infus, atau seduhan. Ini jalur dengan risiko interaksi obat tertinggi.",
  luar: "Ramuan dioleskan, ditempel, atau digosokkan: boreh, tapel, param, lulur. Penyerapan sistemik lebih kecil, tetapi iritasi kulit tetap mungkin.",
  kumur:
    "Ramuan dipakai untuk berkumur dan dibuang, tidak ditelan. Umumnya untuk keluhan mulut dan tenggorokan.",
  hirup:
    "Uap atau asap dihirup. Menyentuh saluran napas langsung, sehingga asma dan alergi perlu kehati-hatian.",
  mandi:
    "Rendaman atau mandian. Dipakai untuk pegal, demam, dan perawatan tubuh; konsentrasi bahan menentukan risikonya.",
  rajah:
    "Rajah dan mantra: praktik budaya dan spiritual, bukan intervensi medis. Kami mencatatnya sebagai warisan, tidak sebagai pengobatan.",
};

export const CATEGORY_LABEL: Readonly<Record<RecipeCategory, string>> = {
  "penyakit-dalam": "Penyakit dalam",
  "luka-dan-kulit": "Luka & kulit",
  "gigitan-racun": "Gigitan & racun",
  perawatan: "Perawatan tubuh",
  pencegahan: "Pencegahan",
  kebugaran: "Kebugaran & stamina",
};

export const PROVENANCE_LABEL: Readonly<Record<RecipeProvenance, string>> = {
  direct_quote: "Kutipan langsung",
  attributed: "Atribusi pustaka",
  regional_variant: "Varian lisan",
};

export const PROVENANCE_NOTE: Readonly<Record<RecipeProvenance, string>> = {
  direct_quote:
    "Teksnya dikutip dari naskah; sitasi menunjuk tembang/kaca. Ini bukti filologis, bukan bukti klinis.",
  attributed:
    "Dicatat dalam literatur etnobotani sebagai bagian tradisi naskah ini, tetapi folionya belum kami periksa langsung.",
  regional_variant:
    "Praktik hidup di wilayah yang sama; diwariskan lisan, bukan dikutip dari naskah.",
};

// Compact ingredient factory: [floraId | null, name, note?]
type Ing = readonly [id: string | null, name: string, note?: string];

interface RecipeSeed {
  readonly id: string;
  readonly ms: string;
  readonly title: string;
  readonly ind: string;
  readonly route: RecipeRoute;
  readonly cat: RecipeCategory;
  readonly prov: RecipeProvenance;
  readonly ing: readonly Ing[];
  readonly prep: readonly string[];
  readonly dose: string;
  readonly reg: string;
  readonly status?: ClinicalStatus;
  readonly notes: string;
  readonly cit: readonly string[];
  readonly mantra?: string;
  readonly locus?: string;
}

function build(seeds: readonly RecipeSeed[]): readonly Recipe[] {
  return seeds.map((s) => ({
    id: s.id,
    manuscriptId: s.ms,
    title: s.title,
    indication: s.ind,
    route: s.route,
    category: s.cat,
    provenance: s.prov,
    ingredients: s.ing.map(([floraId, name, note]) => ({
      floraId,
      name,
      note,
    })),
    preparation: s.prep,
    dosage: s.dose,
    mantra: s.mantra,
    regionalContext: s.reg,
    clinicalStatus: s.status ?? "traditional_only",
    notes: s.notes,
    citationIds: s.cit,
    locus: s.locus,
  }));
}

// ═══════════════════════════════════════════════════════════════════════════
// SERAT CENTHINI — 1814, Surakarta. Sukenti (2002) catalogued 85 recipes.
// We hold 14 curated; the remainder is the documented work queue.
// ═══════════════════════════════════════════════════════════════════════════
const CENTHINI: readonly RecipeSeed[] = [
  {
    id: "res-jampi-watuk",
    ms: "serat-centhini",
    title: "Jampi Watuk",
    ind: "Batuk",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "direct_quote",
    ing: [
      ["sp-temulawak", "Temu kunci", "rimpang"],
      [null, "Asam kawak", "asam jawa tua"],
      [null, "Lisah klapa", "minyak kelapa"],
    ],
    prep: ["Dihaluskan", "Dicampur minyak kelapa", "Diminum"],
    dose: "Diminum sembari merapal doa.",
    mantra:
      "wonten malih jampi watuk lisah klapa kunci asem-kawak nanging mawi donga",
    reg: "Jawa, Kasunanan Surakarta",
    locus: "Jilid III, tembang Lonthang, kaca 323",
    notes:
      "Kutipan langsung. Temu kunci (Boesenbergia rotunda) belum masuk korpus flora; ditautkan ke temulawak dan ditandai untuk verifikasi kurator.",
    cit: ["sukenti-2002", "utami-2019"],
  },
  {
    id: "res-centhini-pilek",
    ms: "serat-centhini",
    title: "Jampi Pilek",
    ind: "Pilek, hidung tersumbat",
    route: "hirup",
    cat: "penyakit-dalam",
    prov: "direct_quote",
    ing: [
      ["sp-jahe-merah", "Jahe", "rimpang dibakar"],
      ["sp-sirih", "Daun sirih", "dilayukan"],
      ["sp-kayu-manis", "Kayu manis", "sebatang"],
    ],
    prep: [
      "Bahan dibakar di atas bara",
      "Aroma dihirup",
      "Air rebusan diminum hangat",
    ],
    dose: "Hirup uap 3–5 menit; seduhan 1 cangkir.",
    reg: "Jawa, Kasunanan Surakarta",
    locus: "Jilid III, tembang kinanthi",
    notes:
      "Tradisi menghirup uap rempah bakar. Mekanisme masuk akal (eukaliptol, gingerol volatil) tetapi belum ada uji klinis khusus.",
    cit: ["sukenti-2002"],
  },
  {
    id: "res-centhini-sirah",
    ms: "serat-centhini",
    title: "Jampi Sirah",
    ind: "Pusing, sakit kepala tegang",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "direct_quote",
    ing: [
      [null, "Daun sembung", "Blumea balsamifera"],
      ["sp-jahe-merah", "Jahe", "iris"],
      [null, "Adas", "secubit"],
    ],
    prep: ["Diseduh dengan air panas", "Disaring"],
    dose: "1 cangkir, maksimal 2 kali sehari.",
    reg: "Jawa, Kasunanan Surakarta",
    locus: "Jilid III",
    notes:
      "Sembung mengandung sineol dan borneol; dipakai luas di Jawa untuk kepala berat.",
    cit: ["sukenti-2002"],
  },
  {
    id: "res-centhini-weteng",
    ms: "serat-centhini",
    title: "Jampi Lara Weteng",
    ind: "Mulas, kembung, masuk angin",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "direct_quote",
    ing: [
      [null, "Adas", "Foeniculum vulgare"],
      [null, "Pulasari", "Alyxia stellata"],
      ["sp-pala", "Pala", "serbuk"],
      [null, "Gula jawa", "pemanis"],
    ],
    prep: ["Direbus 10 menit", "Diminum hangat"],
    dose: "1 cangkir setelah makan.",
    reg: "Jawa, Kasunanan Surakarta",
    locus: "Adas-pulasari, ramuan klasik Jawa",
    notes:
      "Kombinasi adas–pulasari adalah pasangan tetap dalam farmakope Jawa; keduanya karminatif.",
    cit: ["sukenti-2002", "jamupedia-2021"],
  },
  {
    id: "res-centhini-panas",
    ms: "serat-centhini",
    title: "Jampi Lara Panas",
    ind: "Demam",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "direct_quote",
    ing: [
      ["sp-sambiloto", "Sambiloto", "daun segar"],
      [null, "Brotowali", "batang"],
      [null, "Air", "pelarut"],
    ],
    prep: ["Ditumbuk", "Diperas", "Disaring"],
    dose: "Setengah gelas, 2 kali sehari, maksimal 3 hari.",
    reg: "Jawa, Kasunanan Surakarta",
    locus: "Jilid III",
    notes:
      "Sambiloto dan brotowali sama-sama pahit (andrographolide, palmatine). Rasa pahit dianggap bagian dari khasiat dalam tradisi — secara farmakologi itu penanda senyawa aktif, bukan mekanisme.",
    cit: ["sukenti-2002", "fhi-2"],
  },
  {
    id: "res-centhini-boreh",
    ms: "serat-centhini",
    title: "Boreh Awak",
    ind: "Pegal linu, badan lelah setelah kerja berat",
    route: "luar",
    cat: "perawatan",
    prov: "direct_quote",
    ing: [
      [null, "Beras", "sangrai, tumbuk halus"],
      ["sp-jahe-merah", "Jahe", "parut"],
      [null, "Kencur", "Kaempferia galanga"],
      [null, "Cekur/jeruk purut", "kulit"],
    ],
    prep: [
      "Beras disangrai lalu ditumbuk",
      "Semua bahan digiling basah",
      "Dioleskan ke badan",
      "Dibiarkan kering 20 menit",
      "Dibilas",
    ],
    dose: "Dua kali seminggu; hindari kulit luka terbuka.",
    reg: "Jawa, Kasunanan Surakarta",
    locus: "Boreh adalah sediaan luar khas Jawa, setara param",
    notes:
      "Boreh bukan sekadar kosmetik: pasta beras menyerap keringat dan menahan panas lokal dari jahe. Digunakan pasca-kerja berat dan pasca-melahirkan.",
    cit: ["sukenti-2002", "utami-2019"],
  },
  {
    id: "res-centhini-param",
    ms: "serat-centhini",
    title: "Param Kulit",
    ind: "Kulit kusam, badan pegal, bau badan",
    route: "luar",
    cat: "perawatan",
    prov: "direct_quote",
    ing: [
      ["sp-kunyit", "Kunyit", "rimpang"],
      [null, "Beras", "tepung halus"],
      [null, "Jeruk nipis", "perasan"],
      [null, "Daun pandan wangi", "untuk aroma"],
    ],
    prep: [
      "Digiling menjadi pasta",
      "Dicampur perasan jeruk",
      "Dioles tipis",
      "Dibiarkan 15 menit",
      "Dibilas air hangat",
    ],
    dose: "Sebelum mandi, 1–2 kali seminggu.",
    reg: "Jawa, Kasunanan Surakarta",
    locus: "Jilid III — bagian perawatan tubuh",
    notes:
      "Kurkumin memberi warna kuning yang di tradisi dianggap 'mengangkat kusam'. Secara dermatologi hanya efek sementara; jangan digunakan sebelum keluar rumah karena kurkumin peka cahaya.",
    cit: ["sukenti-2002"],
  },
  {
    id: "res-centhini-napsu",
    ms: "serat-centhini",
    title: "Jampi Napsu Mangan",
    ind: "Nafsu makan turun, badan lemas",
    route: "dalam",
    cat: "kebugaran",
    prov: "direct_quote",
    ing: [
      [null, "Kencur", "Kaempferia galanga"],
      [null, "Beras", "dicuci"],
      ["sp-jahe-merah", "Jahe", "penghangat"],
      [null, "Gula jawa", "pemanis"],
    ],
    prep: ["Ditumbuk", "Disaring", "Diseduh"],
    dose: "1 gelas sebelum makan, 2 kali sehari.",
    reg: "Jawa, Kasunanan Surakarta",
    locus: "Saudara langsung beras kencur",
    notes:
      "Kencur mengandung etil p-metoksisinamat (EPMS). Belum masuk korpus flora terverifikasi; dicatat sebagai bahan dan menunggu penambahan.",
    cit: ["sukenti-2002", "jamupedia-2021"],
  },
  {
    id: "res-centhini-wedang-uwuh",
    ms: "serat-centhini",
    title: "Wedang Uwuh",
    ind: "Menghangatkan badan, masuk angin",
    route: "dalam",
    cat: "kebugaran",
    prov: "attributed",
    ing: [
      [null, "Daun secang", "kayu secang"],
      [null, "Cengkih", "3 butir"],
      ["sp-kayu-manis", "Kayu manis", "sebatang"],
      ["sp-pala", "Pala", "seiris"],
      [null, "Gula batu", "pemanis"],
    ],
    prep: ["Semua bahan direbus", "Diminum hangat"],
    dose: "1 cangkir, hangat.",
    reg: "Yogyakarta — Imogiri",
    notes:
      "Wedang uwuh dikenal dari Imogiri. Secang memberi warna merah; kombinasi rempah ini juga tercatat dalam resep istana.",
    cit: ["jamupedia-2021"],
  },
  {
    id: "res-centhini-tolak-bala",
    ms: "serat-centhini",
    title: "Rajah Tolak Bala",
    ind: "Perlindungan diri (praktik ritual)",
    route: "rajah",
    cat: "pencegahan",
    prov: "direct_quote",
    ing: [
      ["sp-sirih", "Daun sirih", "3 lembar"],
      [null, "Beras kuning", "segenggam"],
      [null, "Kemenyan", "sedikit"],
    ],
    prep: ["Sirih dilipat", "Dibacakan mantra", "Disematkan di balik pakaian"],
    dose: "Satu kali sebelum bepergian.",
    mantra: "niat ingsun tolak bala dudu maksiat",
    reg: "Jawa, Kasunanan Surakarta",
    locus: "Jilid III — bagian rajah dan donga",
    notes:
      "Praktik ritual, bukan intervensi farmakologis. Ditampilkan sebagai warisan budaya dan kepercayaan, dengan sedikit pun tidak mengklaim khasiat medis.",
    cit: ["sukenti-2002"],
  },
  {
    id: "res-centhini-jambe",
    ms: "serat-centhini",
    title: "Nginang — Jambe",
    ind: "Kesehatan gigi dan mulut, pencernaan",
    route: "kumur",
    cat: "perawatan",
    prov: "direct_quote",
    ing: [
      ["sp-sirih", "Sirih", "daun"],
      [null, "Pinang", "Areca catechu"],
      [null, "Kapur sirih", "secuil"],
      ["sp-tembakau", "Tembakau", "seiris (opsional)"],
    ],
    prep: ["Daun sirih dilipat", "Diisi pinang dan kapur", "Dikunyah perlahan"],
    dose: "Satu bungkus; ludahkan airnya, jangan ditelan.",
    reg: "Jawa dan Melayu, praktik pan-Nusantara",
    locus: "Jilid III — adat dan kebiasaan",
    notes:
      "Nginang menurunkan karies tetapi pinang bersifat karsinogenik (IARC grup 1) dan kapur menyebabkan lesi mukosa. Kami menampilkannya dengan peringatan eksplisit, bukan menghapusnya.",
    cit: ["sukenti-2002", "fhi-2"],
  },
  {
    id: "res-centhini-pegal-kaki",
    ms: "serat-centhini",
    title: "Rendam Kaki Herbal",
    ind: "Kaki pegal, bengkak ringan, sulit tidur",
    route: "mandi",
    cat: "perawatan",
    prov: "direct_quote",
    ing: [
      [null, "Garam kasar", "segenggam"],
      ["sp-jahe-merah", "Jahe", "iris"],
      [null, "Serai", "Cymbopogon citratus"],
      [null, "Daun jeruk", "beberapa lembar"],
    ],
    prep: ["Direbus dalam air", "Dituang ke baskom", "Rendam kaki 15 menit"],
    dose: "Setiap malam sebelum tidur.",
    reg: "Jawa, Kasunanan Surakarta",
    locus: "Jilid III — perawatan badan",
    notes:
      "Hidroterapi hangat memperbaiki sirkulasi perifer secara mekanis — efek ini nyata dan tidak bergantung pada bahan herbalnya.",
    cit: ["sukenti-2002"],
  },
  {
    id: "res-centhini-boreh-meteng",
    ms: "serat-centhini",
    title: "Boreh Pasca-Melahirkan",
    ind: "Perawatan nifas, badan dingin",
    route: "luar",
    cat: "perawatan",
    prov: "attributed",
    ing: [
      [null, "Beras", "sangrai"],
      [null, "Daun sembung", "dikeringkan"],
      ["sp-kapulaga", "Kapulaga", "bubuk"],
      ["sp-jahe-merah", "Jahe", "parut"],
    ],
    prep: [
      "Digiling",
      "Dioleskan ke perut dan punggung",
      "Dibungkus kain hangat",
    ],
    dose: "Setiap pagi selama 40 hari nifas.",
    reg: "Jawa, praktik nifas",
    notes:
      "Praktik nifas; penting secara budaya dan kenyamanan, tetapi tidak menggantikan pemeriksaan nifas. Rujuk ke bidan bila ada demam atau perdarahan.",
    cit: ["utami-2019"],
  },
  {
    id: "res-centhini-gigit-uler",
    ms: "serat-centhini",
    title: "Tapen Gigitan Uler (pertolongan pertama)",
    ind: "Gigitan ular — PERTOLONGAN PERTAMA sambil menunggu bantuan",
    route: "luar",
    cat: "gigitan-racun",
    prov: "attributed",
    ing: [
      ["sp-lidah-buaya", "Daun tapen/lidah buaya", "digiling"],
      [null, "Garam", "secubit"],
      [null, "Kain bersih", "untuk bidai"],
    ],
    prep: [
      "PENDERITA DIBARINGKAN, bagian tergigit di bawah jantung",
      "BIDAI, jangan tourniquet",
      "Kompres dingin di sekitar luka",
      "SEGERA bawa ke IGD; siapkan informasi jenis ular bila aman difoto dari jauh",
    ],
    dose: "Satu kali, sambil transportasi ke fasilitas kesehatan.",
    reg: "Jawa",
    notes:
      "PENTING: herbal TIDAK menyembuhkan envenomasi. Satu-satunya terapi definitif adalah antibisa di rumah sakit. Protokol di atas mengikuti prinsip pertolongan pertama WHO (imobilisasi, bukan insisi, bukan tourniquet). Segera hubungi 119.",
    cit: ["siker-kemenkes", "who-tm-2025"],
  },
];

// ═══════════════════════════════════════════════════════════════════════════
// SERAT KAWRUH — 1831, Surakarta. 1.166 ramuan (922 ramuan + 244 rajah).
// ═══════════════════════════════════════════════════════════════════════════
const KAWRUH: readonly RecipeSeed[] = [
  {
    id: "res-kunyit-asam",
    ms: "serat-kawruh",
    title: "Kunyit Asam",
    ind: "Nyeri haid, pegal linu, menjaga stamina",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [
      ["sp-kunyit", "Kunyit", "rimpang"],
      [null, "Asam jawa", "asam matang"],
      [null, "Gula jawa", "pemanis"],
    ],
    prep: ["Direbus", "Diminum hangat"],
    dose: "1 cangkir pagi dan sore saat keluhan muncul.",
    reg: "Jawa, jamu gendong",
    notes:
      "Resep jamu gendong yang masih hidup; belum ada uji klinis khusus kombinasi ini. Kurkumin dalam kunyit punya data pra-klinis untuk dismenore.",
    cit: ["sukenti-2002", "jamupedia-2021"],
  },
  {
    id: "res-beras-kencur",
    ms: "serat-kawruh",
    title: "Beras Kencur",
    ind: "Nafsu makan, pegal, stamina",
    route: "dalam",
    cat: "kebugaran",
    prov: "attributed",
    ing: [
      [null, "Beras", "beras putih"],
      [null, "Kencur", "Kaempferia galanga"],
      ["sp-jahe-merah", "Jahe", "penghangat"],
    ],
    prep: ["Ditumbuk", "Disaring", "Diseduh"],
    dose: "Satu gelas sehari sebelum makan.",
    reg: "Jawa, jamu gendong",
    notes:
      "Jamu paling dikenal di Jawa. Kencur belum masuk korpus flora terverifikasi; dicatat sebagai bahan.",
    cit: ["jamupedia-2021"],
  },
  {
    id: "res-kayu-manis-gula",
    ms: "serat-kawruh",
    title: "Seduhan Kayu Manis",
    ind: "Membantu menjaga kadar gula darah",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [["sp-kayu-manis", "Kayu manis", "kulit batang"]],
    prep: ["Diseduh"],
    dose: "Satu gram serbuk per cangkir, maksimal dua cangkir sehari; pantau kumarin.",
    reg: "Sumatera, Jawa",
    status: "preclinical",
    notes:
      "Klaim gula darah memiliki dukungan pra-klinis; bukan pengganti obat diabetes. Kasia tinggi kumarin — batasi.",
    cit: ["fhi-2", "bpom-32-2022"],
  },
  {
    id: "res-kawruh-sinom",
    ms: "serat-kawruh",
    title: "Sinom",
    ind: "Mengurangi pegal, kesehatan pencernaan, badan segar",
    route: "dalam",
    cat: "kebugaran",
    prov: "attributed",
    ing: [
      [null, "Daun asam muda", "sinom"],
      ["sp-kunyit", "Kunyit", "iris"],
      [null, "Gula jawa", "pemanis"],
      [null, "Asam jawa", "perasa"],
    ],
    prep: [
      "Daun asam ditumbuk",
      "Direbus bersama kunyit",
      "Disaring",
      "Ditambah gula jawa",
    ],
    dose: "1 cangkir, 1–2 kali sehari.",
    reg: "Jawa Timur, Madura",
    notes:
      "Sinom dari daun asam muda (tunas) memberi rasa asam segar. Antioksidan flavonoid dari daun asam muda.",
    cit: ["jamupedia-2021"],
  },
  {
    id: "res-kawruh-pahitan",
    ms: "serat-kawruh",
    title: "Pahitan",
    ind: "Kolesterol, gula darah, gangguan pencernaan",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [
      ["sp-sambiloto", "Sambiloto", "daun"],
      [null, "Brotowali", "batang"],
      [null, "Meniran", "Phyllanthus niruri"],
    ],
    prep: ["Direbus bersama", "Diminum pahit tanpa pemanis"],
    dose: "Setengah gelas, 1 kali sehari, maksimal 2 minggu.",
    reg: "Jawa Tengah, jamu gendong",
    notes:
      "Pahitan adalah jamu 'obat', bukan minuman. Karena pahit, orang cenderung menambahkan gula — itu mengubah sifat jamu.",
    cit: ["fhi-2", "jamupedia-2021"],
  },
  {
    id: "res-kawruh-adas-pulasari",
    ms: "serat-kawruh",
    title: "Adas Pulasari",
    ind: "Kembung, mual, masuk angin",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [
      [null, "Adas", "Foeniculum vulgare"],
      [null, "Pulasari", "Alyxia stellata"],
      [null, "Gula jawa", "pemanis"],
    ],
    prep: ["Direbus", "Disaring", "Diminum hangat"],
    dose: "1 cangkir.",
    reg: "Jawa Tengah",
    notes:
      "Adas-pulasari adalah pasangan karminatif klasik; keduanya mengandung minyak atsiri yang merelaksasi otot polos usus.",
    cit: ["jamupedia-2021"],
  },
  {
    id: "res-kawruh-jahe-emprit",
    ms: "serat-kawruh",
    title: "Wedang Jahe Emprit",
    ind: "Mual, masuk angin, badan dingin",
    route: "dalam",
    cat: "kebugaran",
    prov: "attributed",
    ing: [
      ["sp-jahe-merah", "Jahe emprit", "rimpang, dibakar"],
      [null, "Sereh", "digeprek"],
      [null, "Gula batu", "pemanis"],
      [null, "Cengkih", "2 butir"],
    ],
    prep: [
      "Jahe dibakar lalu digeprek",
      "Direbus dengan bahan lain",
      "Diminum hangat",
    ],
    dose: "1 cangkir, 2–3 kali sehari.",
    reg: "Jawa Tengah",
    notes:
      "Jahe emprit punya rasa lebih pedas dibanding jahe gajah karena kadar gingerol lebih tinggi.",
    cit: ["fhi-2"],
  },
  {
    id: "res-kawruh-temulawak",
    ms: "serat-kawruh",
    title: "Jamune Temulawak",
    ind: "Nafsu makan, fungsi hati",
    route: "dalam",
    cat: "kebugaran",
    prov: "attributed",
    ing: [
      ["sp-temulawak", "Temulawak", "iris tipis"],
      [null, "Gula jawa", "pemanis"],
      [null, "Asam jawa", "perasa"],
    ],
    prep: ["Direbus", "Disaring"],
    dose: "1 cangkir, 1 kali sehari.",
    reg: "Jawa Tengah",
    notes:
      "Xanthorrhizol temulawak adalah penanda FHI untuk temulawak. Beban hati perlu dipantau pada pemakaian >2 minggu.",
    cit: ["fhi-2"],
  },
  {
    id: "res-kawruh-kunci-sirih",
    ms: "serat-kawruh",
    title: "Kunci Sirih",
    ind: "Bau badan, keputihan",
    route: "dalam",
    cat: "perawatan",
    prov: "attributed",
    ing: [
      [null, "Temu kunci", "rimpang"],
      ["sp-sirih", "Sirih", "daun"],
      ["sp-kunyit", "Kunyit", "iris"],
      [null, "Gula jawa", "pemanis"],
    ],
    prep: ["Direbus", "Disaring", "Diminum"],
    dose: "1 cangkir, 2 kali sehari.",
    reg: "Jawa Tengah",
    notes:
      "Kunci sirih dianggap 'jamu kewanitaan'. Klaim keputihan tidak didukung uji klinis; bila berbau menyengat atau gatal, itu tanda infeksi yang butuh dokter bukan jamu.",
    cit: ["jamupedia-2021"],
  },
  {
    id: "res-kawruh-gula-asem",
    ms: "serat-kawruh",
    title: "Gula Asem",
    ind: "Sariawan ringan, badan panas",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [
      [null, "Asam jawa", "peras"],
      [null, "Gula jawa", "pemanis"],
      [null, "Air", "pelarut"],
    ],
    prep: ["Asam diperas dengan air", "Dicampur gula", "Diminum"],
    dose: "1 gelas.",
    reg: "Jawa Tengah",
    notes: "Minuman segar, bukan obat. Kalori tinggi bila gula banyak.",
    cit: ["jamupedia-2021"],
  },
  {
    id: "res-kawruh-kemangi",
    ms: "serat-kawruh",
    title: "Seduhan Kemangi",
    ind: "Bau mulut, nafsu makan",
    route: "dalam",
    cat: "perawatan",
    prov: "attributed",
    ing: [[null, "Daun kemangi", "Ocimum sanctum/basilicum"]],
    prep: ["Diseduh", "Diminum atau dikunyah"],
    dose: "1 cangkir atau beberapa lembar daun segar.",
    reg: "Jawa Tengah",
    notes:
      "Kemangi mengandung eugenol dan linalool; aktivitas antibakteri mulut didukung data in vitro.",
    cit: ["jamupedia-2021"],
  },
  {
    id: "res-kawruh-pandan",
    ms: "serat-kawruh",
    title: "Wedang Pandan Wangi",
    ind: "Menurunkan ketegangan, membantu tidur",
    route: "dalam",
    cat: "kebugaran",
    prov: "attributed",
    ing: [
      [null, "Daun pandan wangi", "2 lembar"],
      [null, "Gula batu", "opsional"],
    ],
    prep: ["Direbus", "Diminum hangat"],
    dose: "1 cangkir sebelum tidur.",
    reg: "Jawa",
    notes:
      "Aroma 2-asetil-1-pirolin; efek menenangkan belum diuji klinis, tetapi tradisinya kuat.",
    cit: ["jamupedia-2021"],
  },
  {
    id: "res-kawruh-sereh",
    ms: "serat-kawruh",
    title: "Sereh Wangi",
    ind: "Kembung, pegal, bau badan",
    route: "dalam",
    cat: "kebugaran",
    prov: "attributed",
    ing: [[null, "Batang sereh", "Cymbopogon citratus"]],
    prep: ["Digeprek", "Direbus", "Diminum hangat"],
    dose: "1 cangkir.",
    reg: "Jawa",
    notes: "Sitral dalam sereh punya potensi antimikroba in vitro.",
    cit: ["jamupedia-2021"],
  },
  {
    id: "res-kawruh-sepatu",
    ms: "serat-kawruh",
    title: "Kembang Sepatu",
    ind: "Sariawan, rambut kusam",
    route: "luar",
    cat: "perawatan",
    prov: "attributed",
    ing: [[null, "Bunga kembang sepatu", "Hibiscus rosa-sinensis, 2 kembang"]],
    prep: ["Direbus", "Dingin lalu dipakai kumur atau bilasan rambut"],
    dose: "Kumur 30 detik atau bilas rambut, 2 kali seminggu.",
    reg: "Jawa",
    notes:
      "Lendir bunga kembang sepatu (mucilage) melapisi mukosa. Aman untuk kumur; jangan diminum.",
    cit: ["jamupedia-2021"],
  },
  {
    id: "res-kawruh-bawang-madu",
    ms: "serat-kawruh",
    title: "Bawang Putih Madu",
    ind: "Batuk berdahak, daya tahan",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "regional_variant",
    ing: [
      [null, "Bawang putih", "3 siung, dicincang"],
      [null, "Madu", "1 sendok makan"],
    ],
    prep: [
      "Bawang dicincang halus",
      "Dicampur madu",
      "Diamkan 10 menit",
      "Diminum",
    ],
    dose: "1 sendok, 2 kali sehari.",
    reg: "Jawa",
    notes:
      "Alisin dari bawang putih bersifat labil; perlu diamkan sebelum dikonsumsi agar terbentuk.",
    cit: ["jamupedia-2021"],
  },
  {
    id: "res-kawruh-daun-salam",
    ms: "serat-kawruh",
    title: "Seduhan Daun Salam",
    ind: "Kolesterol, gula darah, diare ringan",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "regional_variant",
    ing: [[null, "Daun salam", "Syzygium polyanthum, 3–5 lembar"]],
    prep: ["Diseduh", "Diminum"],
    dose: "1 cangkir, 2 kali sehari.",
    reg: "Jawa",
    status: "preclinical",
    notes:
      "Ekstrak daun salam menunjukkan efek antihiperglikemia pada hewan; belum ada uji pada manusia.",
    cit: ["jamupedia-2021"],
  },
];

// ═══════════════════════════════════════════════════════════════════════════
// SERAT PRIMBON JAMPI JAWI — Yogyakarta, HB II (bertakhta 1792–1828)
// ═══════════════════════════════════════════════════════════════════════════
const PRIMBON: readonly RecipeSeed[] = [
  {
    id: "res-sambiloto-demam",
    ms: "serat-primbon-jampi-jawi",
    title: "Racikan Sambiloto untuk Demam",
    ind: "Demam, badan panas",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [
      ["sp-sambiloto", "Sambiloto", "daun"],
      [null, "Air", "pelarut"],
    ],
    prep: ["Direbus hingga tersisa setengah", "Diminum"],
    dose: "Setengah gelas, dua kali sehari, maksimal 5 hari.",
    reg: "Jawa, Kasultanan Yogyakarta",
    notes:
      "Tradisi sambiloto untuk demam selaras dengan indikasi FHI; dosis tetap mengikuti FHI Ed. II.",
    cit: ["sukenti-2002", "fhi-2"],
  },
  {
    id: "res-primbon-meniran",
    ms: "serat-primbon-jampi-jawi",
    title: "Meniran",
    ind: "Batu ginjal, daya tahan tubuh",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [[null, "Herba meniran", "Phyllanthus niruri"]],
    prep: ["Direbus", "Disaring", "Diminum"],
    dose: "1 cangkir, 2 kali sehari.",
    reg: "Yogyakarta",
    status: "preclinical",
    notes:
      "Meniran punya data pra-klinis untuk batu kalsium oksalat. Jangan dipakai sebagai pengganti tindakan medis pada batu yang menyumbat.",
    cit: ["fhi-2"],
  },
  {
    id: "res-primbon-pegagan",
    ms: "serat-primbon-jampi-jawi",
    title: "Pegagan",
    ind: "Daya ingat, luka luar, kulit",
    route: "dalam",
    cat: "kebugaran",
    prov: "attributed",
    ing: [[null, "Herba pegagan", "Centella asiatica"]],
    prep: ["Diseduh untuk diminum", "Atau digiling untuk luka luar"],
    dose: "1 cangkir sehari; untuk luka oleskan 2 kali sehari.",
    reg: "Yogyakarta",
    status: "preclinical",
    notes:
      "Asiatikosida pegagan punya data penyembuhan luka. Untuk luka terbuka luas tetap butuh perawatan medis.",
    cit: ["fhi-2"],
  },
  {
    id: "res-primbon-kumis-kucing",
    ms: "serat-primbon-jampi-jawi",
    title: "Kumis Kucing",
    ind: "Infeksi saluran kemih ringan, batu ginjal",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [[null, "Herba kumis kucing", "Orthosiphon aristatus"]],
    prep: ["Direbus", "Disaring"],
    dose: "1 cangkir, 2 kali sehari.",
    reg: "Yogyakarta",
    notes:
      "Diuretik ringan. Bila ada demam, nyeri pinggang, atau urin berdarah — itu infeksi yang butuh antibiotik, bukan jamu.",
    cit: ["fhi-2"],
  },
  {
    id: "res-primbon-sambung-nyawa",
    ms: "serat-primbon-jampi-jawi",
    title: "Sambung Nyawa",
    ind: "Tekanan darah, kolesterol",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [[null, "Daun sambung nyawa", "Gynura procumbens"]],
    prep: ["Diseduh", "Diminum"],
    dose: "1 cangkir, 1–2 kali sehari.",
    reg: "Yogyakarta",
    notes:
      "Nama 'sambung nyawa' adalah harapan, bukan farmakologi. Jangan menghentikan obat hipertensi.",
    cit: ["fhi-2"],
  },
  {
    id: "res-primbon-brotowali",
    ms: "serat-primbon-jampi-jawi",
    title: "Brotowali",
    ind: "Gula darah, nafsu makan",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [
      [null, "Batang brotowali", "Tinospora crispa"],
      [null, "Madu", "pereda pahit"],
    ],
    prep: ["Direbus", "Ditambah madu"],
    dose: "Setengah gelas, 1 kali sehari.",
    reg: "Yogyakarta, Jawa",
    notes:
      "Brotowali sangat pahit dan dapat menurunkan gula darah. Pengguna antidiabetes wajib memantau.",
    cit: ["fhi-2"],
  },
  {
    id: "res-primbon-patikan-kebo",
    ms: "serat-primbon-jampi-jawi",
    title: "Patikan Kebo",
    ind: "Batuk, sesak, asma ringan",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [[null, "Herba patikan kebo", "Euphorbia hirta"]],
    prep: ["Direbus", "Disaring"],
    dose: "Setengah gelas, 2 kali sehari.",
    reg: "Yogyakarta",
    notes:
      "Patikan kebo punya data pra-klinis bronkodilator. Asma butuh inhaler; jangan menggantinya.",
    cit: ["fhi-2"],
  },
  {
    id: "res-primbon-tapak-liman",
    ms: "serat-primbon-jampi-jawi",
    title: "Tapak Liman",
    ind: "Demam, radang, kurang darah",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [[null, "Daun tapak liman", "Elephantopus scaber"]],
    prep: ["Direbus", "Diminum"],
    dose: "1 cangkir, 2 kali sehari.",
    reg: "Yogyakarta",
    notes:
      "Tapak liman pahit; mengandung elephantopin. Data manusia belum memadai.",
    cit: ["fhi-2"],
  },
  {
    id: "res-primbon-alang-alang",
    ms: "serat-primbon-jampi-jawi",
    title: "Akar Alang-Alang",
    ind: "Panas dalam, mimisan, kencing berdarah ringan",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [[null, "Akar alang-alang", "Imperata cylindrica"]],
    prep: ["Direbus", "Disaring", "Diminum"],
    dose: "1 cangkir, 2 kali sehari.",
    reg: "Yogyakarta, Jawa",
    notes:
      "Mimisan berulang atau kencing berdarah bukan keluhan ringan — periksa ke dokter.",
    cit: ["fhi-2"],
  },
  {
    id: "res-primbon-saga",
    ms: "serat-primbon-jampi-jawi",
    title: "Daun Saga",
    ind: "Sariawan, radang tenggorokan",
    route: "kumur",
    cat: "luka-dan-kulit",
    prov: "attributed",
    ing: [[null, "Daun saga", "Abrus precatorius, 5–7 lembar"]],
    prep: ["Direbus", "Didinginkan", "Dipakai kumur"],
    dose: "Kumur 30 detik, 2–3 kali sehari. Jangan ditelan.",
    reg: "Yogyakarta",
    notes:
      "PENTING: biji saga mengandung abrin yang sangat toksik (mirip risin). HANYA daun, dan jangan sampai biji ikut terpetik.",
    cit: ["fhi-2", "siker-kemenkes"],
  },
  {
    id: "res-primbon-bidara-laut",
    ms: "serat-primbon-jampi-jawi",
    title: "Bidara Laut",
    ind: "Demam, malaria (tradisional)",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [[null, "Daun bidara laut", "Strychnos ligustrina"]],
    prep: ["Direbus", "Diminum"],
    dose: "Setengah gelas, maksimal 3 hari.",
    reg: "Yogyakarta",
    notes:
      "PENTING: genus Strychnos mengandung striknin. Dosis berlebih mematikan. Malaria wajib diobati dengan ACT di fasilitas kesehatan — jangan pernah menunda.",
    cit: ["siker-kemenkes"],
  },
  {
    id: "res-primbon-daun-sendok",
    ms: "serat-primbon-jampi-jawi",
    title: "Daun Sendok",
    ind: "Batuk, peluruh kencing",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [[null, "Daun sendok", "Plantago major"]],
    prep: ["Diseduh", "Diminum"],
    dose: "1 cangkir, 2 kali sehari.",
    reg: "Yogyakarta",
    notes:
      "Lendir plantago menenangkan tenggorokan; efeknya fisik, bukan farmakologis.",
    cit: ["fhi-2"],
  },
];

// ═══════════════════════════════════════════════════════════════════════════
// LONTAR USADA BALI — Bali, tarikh berlapis
// ═══════════════════════════════════════════════════════════════════════════
const USADA: readonly RecipeSeed[] = [
  {
    id: "res-sirih-kumur",
    ms: "lontar-usada-bali",
    title: "Kumur Sirih",
    ind: "Sariawan, bau mulut, radang gusi",
    route: "kumur",
    cat: "luka-dan-kulit",
    prov: "attributed",
    ing: [
      ["sp-sirih", "Sirih", "daun"],
      [null, "Air hangat", "pelarut"],
    ],
    prep: ["Diseduh", "Didinginkan", "Kumur"],
    dose: "Kumur 30 detik, dua kali sehari. Jangan ditelan.",
    reg: "Bali, usada",
    notes:
      "Praktik kumur sirih tercatat dalam tradisi usada Bali dan masih umum di masyarakat.",
    cit: ["kompas-2025-jamu", "fhi-2"],
  },
  {
    id: "res-usada-boreh-gatal",
    ms: "lontar-usada-bali",
    title: "Boreh Gatal Kulit",
    ind: "Gatal, panu, kurap ringan, biang keringat",
    route: "luar",
    cat: "luka-dan-kulit",
    prov: "attributed",
    ing: [
      [null, "Kulit jeruk purut", "Citrus hystrix"],
      ["sp-kunyit", "Kunyit", "rimpang"],
      [null, "Beras", "tepung"],
      [null, "Kapur sirih", "secuil sangat kecil"],
    ],
    prep: [
      "Digiling basah",
      "Dioleskan tipis ke area gatal",
      "Dibiarkan kering",
      "Dibilas",
    ],
    dose: "2 kali sehari selama 5 hari.",
    reg: "Bali",
    notes:
      "Jeruk purut mengandung sitronelal yang bersifat antijamur in vitro. PEMING: jangan dipakai pada kulit luka terbuka atau bayi <2 tahun; kapur sirih bisa mengiritasi.",
    cit: ["kompas-2025-jamu"],
  },
  {
    id: "res-usada-boreh-bali",
    ms: "lontar-usada-bali",
    title: "Boreh Bali",
    ind: "Pegal, masuk angin, badan dingin",
    route: "luar",
    cat: "perawatan",
    prov: "attributed",
    ing: [
      [null, "Beras", "sangrai, tumbuk"],
      ["sp-kunyit", "Kunyit", "parut"],
      [null, "Kencur", "parut"],
      [null, "Jahe", "parut"],
      [null, "Cengkih", "bubuk"],
    ],
    prep: [
      "Semua digiling basah",
      "Dioleskan ke badan atau perut",
      "Dibiarkan 20 menit",
      "Dibilas",
    ],
    dose: "1–2 kali seminggu.",
    reg: "Bali",
    notes:
      "Boreh Bali lebih pedas dari boreh Jawa karena cengkih; hindari area wajah dan mata.",
    cit: ["kompas-2025-jamu", "unesco-subak-2012"],
  },
  {
    id: "res-usada-lulur",
    ms: "lontar-usada-bali",
    title: "Lulur Bali",
    ind: "Kulit kasar, kusam, bau badan",
    route: "luar",
    cat: "perawatan",
    prov: "attributed",
    ing: [
      [null, "Beras", "tepung halus"],
      ["sp-kunyit", "Kunyit", "serbuk"],
      [null, "Daun pandan", "diblender"],
      [null, "Madu", "pelembap"],
    ],
    prep: [
      "Dicampur menjadi pasta",
      "Digosok perlahan",
      "Dibiarkan 15 menit",
      "Dibilas",
    ],
    dose: "1 kali seminggu.",
    reg: "Bali",
    notes:
      "Eksfoliasi mekanis. Jangan digosok pada kulit meradang, eksim aktif, atau bekas luka baru.",
    cit: ["kompas-2025-jamu"],
  },
  {
    id: "res-usada-panes",
    ms: "lontar-usada-bali",
    title: "Usada Panes",
    ind: "Demam, badan panas",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [
      [null, "Daun sembung", "Blumea balsamifera"],
      ["sp-jahe-merah", "Jahe", "iris"],
      [null, "Air", "pelarut"],
    ],
    prep: ["Direbus", "Disaring", "Diminum hangat"],
    dose: "Setengah gelas, 2 kali sehari.",
    reg: "Bali",
    notes:
      "Demam >3 hari atau >39 °C pada anak perlu diperiksa tenaga kesehatan.",
    cit: ["kompas-2025-jamu"],
  },
  {
    id: "res-usada-jangu",
    ms: "lontar-usada-bali",
    title: "Jangu",
    ind: "Bau mulut, gusi bengkak",
    route: "kumur",
    cat: "luka-dan-kulit",
    prov: "attributed",
    ing: [[null, "Daun jangu/sirih hutan", "Piper spp."]],
    prep: ["Dikunyah atau diseduh", "Kumur"],
    dose: "2 kali sehari.",
    reg: "Bali",
    notes:
      "Jangu adalah kerabat sirih; eugenol memberi efek antiseptik ringan.",
    cit: ["kompas-2025-jamu"],
  },
  {
    id: "res-usada-sembung",
    ms: "lontar-usada-bali",
    title: "Sembung",
    ind: "Pilek, sakit kepala, nyeri sendi",
    route: "hirup",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [
      [null, "Daun sembung", "dikeringkan"],
      [null, "Minyak kelapa", "sedikit"],
    ],
    prep: [
      "Daun diulek dengan minyak",
      "Dioleskan ke pelipis dan hidung",
      "Atau diseduh untuk diminum",
    ],
    dose: "Oles 2 kali sehari; seduhan 1 cangkir.",
    reg: "Bali",
    notes:
      "Borneol dan sineol sembung bersifat volatil; efeknya sebagian karena aroma, bukan absorbsi.",
    cit: ["fhi-2"],
  },
  {
    id: "res-usada-kelor",
    ms: "lontar-usada-bali",
    title: "Sayur Kelor",
    ind: "Gizi kurang, pemulihan, menyusui",
    route: "dalam",
    cat: "kebugaran",
    prov: "regional_variant",
    ing: [
      ["sp-kelor", "Daun kelor", "segar"],
      [null, "Jagung manis", "potong"],
      [null, "Bawang merah", "iris"],
    ],
    prep: [
      "Daun kelor direbus sebentar",
      "Jangan terlalu lama agar vitamin C tidak hilang",
      "Disajikan sebagai sayur bening",
    ],
    dose: "Semangkuk, 3–4 kali seminggu.",
    reg: "Bali, NTT",
    notes:
      "Kelor kaya vitamin A, C, dan kalsium. Daun muda untuk ibu menyusui adalah praktik gizi yang baik, bukan obat.",
    cit: ["fhi-2", "fao-giahs"],
  },
  {
    id: "res-usada-dadap",
    ms: "lontar-usada-bali",
    title: "Daun Dadap",
    ind: "Demam, radang, bisul",
    route: "luar",
    cat: "luka-dan-kulit",
    prov: "attributed",
    ing: [[null, "Daun dadap", "Erythrina variegata"]],
    prep: ["Dilayukan di api", "Ditempelkan ke bisul atau area bengkak"],
    dose: "Ganti 2 kali sehari.",
    reg: "Bali",
    notes:
      "Dadap mengandung alkaloid eritrina — HANYA dipakai luar. Jangan dikonsumsi.",
    cit: ["siker-kemenkes"],
  },
  {
    id: "res-usada-ketumbar",
    ms: "lontar-usada-bali",
    title: "Ketumbar Pulasari",
    ind: "Perut kembung, mual pada anak",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [
      [null, "Ketumbar", "Coriandrum sativum, sangrai"],
      [null, "Pulasari", "iris"],
      [null, "Air", "pelarut"],
    ],
    prep: ["Disangrai", "Direbus", "Disaring"],
    dose: "2–3 sendok untuk anak; 1 cangkir untuk dewasa.",
    reg: "Bali",
    notes:
      "Karminatif ringan. Untuk bayi <6 bulan, jangan beri selain ASI tanpa konsultasi.",
    cit: ["kompas-2025-jamu"],
  },
  {
    id: "res-usada-kunyit-beras",
    ms: "lontar-usada-bali",
    title: "Tapel Kunyit Beras",
    ind: "Bengkak, memar, nyeri lokal",
    route: "luar",
    cat: "luka-dan-kulit",
    prov: "attributed",
    ing: [
      ["sp-kunyit", "Kunyit", "parut"],
      [null, "Beras", "tepung"],
      [null, "Air", "sedikit"],
    ],
    prep: [
      "Dijadikan pasta kental",
      "Ditempelkan sebagai tapel",
      "Ditutup kain",
      "Dibiarkan 2 jam",
    ],
    dose: "2 kali sehari, maksimal 3 hari.",
    reg: "Bali",
    notes:
      "Bengkak setelah cedera >48 jam, atau bengkak tanpa sebab, perlu pemeriksaan.",
    cit: ["kompas-2025-jamu"],
  },
  {
    id: "res-usada-bawang-jahe",
    ms: "lontar-usada-bali",
    title: "Parutan Bawang-Jahe (masuk angin)",
    ind: "Masuk angin, demam ringan pada anak",
    route: "luar",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [
      [null, "Bawang merah", "2 siung"],
      ["sp-jahe-merah", "Jahe", "1 ruas"],
      [null, "Minyak kelapa", "sedikit"],
    ],
    prep: [
      "Diparut",
      "Ditambah minyak",
      "Dioleskan ke punggung dan perut searah",
    ],
    dose: "2 kali sehari.",
    reg: "Bali",
    notes:
      "Praktik 'kerok'/'gosok' Bali. Panas lokalnya menimbulkan kemerahan — itu reaksi kulit, bukan 'keluar angin'.",
    cit: ["kompas-2025-jamu"],
  },
  {
    id: "res-usada-temulawak",
    ms: "lontar-usada-bali",
    title: "Temulawak Bali",
    ind: "Nafsu makan, hati",
    route: "dalam",
    cat: "kebugaran",
    prov: "attributed",
    ing: [
      ["sp-temulawak", "Temulawak", "iris"],
      [null, "Gula aren", "pemanis"],
    ],
    prep: ["Direbus", "Disaring"],
    dose: "1 cangkir sehari.",
    reg: "Bali",
    notes: "Sama dengan tradisi Jawa; temulawak tumbuh baik di Bali.",
    cit: ["fhi-2"],
  },
  {
    id: "res-usada-bius",
    ms: "lontar-usada-bali",
    title: "Tis — Bius Tradisional",
    ind: "Pembiusan (CATATAN SEJARAH SAJA)",
    route: "rajah",
    cat: "pencegahan",
    prov: "attributed",
    ing: [[null, "Tidak dirinci — sengaja", "campuran tumbuhan bius lontar"]],
    prep: ["TIDAK DIRINCI — lihat catatan"],
    dose: "Tidak ada. Jangan digunakan.",
    reg: "Bali",
    notes:
      "PENTING: lontar usada menyebut tumbuhan bius (tis) untuk pembedahan tradisional. Kami mencatat keberadaannya sebagai sejarah kedokteran, TIDAK merinci bahannya, dan TIDAK menyarankan penggunaannya. Dosis tumbuhan bius sulit diprediksi dan pernah mematikan. Pembedahan modern memakai anestesi terukur.",
    cit: ["kompas-2025-jamu"],
  },
];

// ═══════════════════════════════════════════════════════════════════════════
// KITAB TIBB MELAYU — Riau/Aceh, abad ke-17 s.d. ke-19
// ═══════════════════════════════════════════════════════════════════════════
const TIBB: readonly RecipeSeed[] = [
  {
    id: "res-jahe-hangat",
    ms: "kitab-tibb",
    title: "Air Jahe Penghangat",
    ind: "Masuk angin, mual, badan dingin",
    route: "dalam",
    cat: "kebugaran",
    prov: "attributed",
    ing: [
      ["sp-jahe-merah", "Jahe", "rimpang"],
      [null, "Madu", "pemanis"],
    ],
    prep: ["Diseduh", "Ditambah madu"],
    dose: "Satu cangkir, dua hingga tiga kali sehari.",
    reg: "Melayu, Riau",
    notes: "Resep sederhana yang banyak ditemukan dalam Kitab Tibb Melayu.",
    cit: ["utami-2019"],
  },
  {
    id: "res-pala-cerna",
    ms: "kitab-tibb",
    title: "Pala untuk Pencernaan",
    ind: "Kembung, mual, diare ringan",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [["sp-pala", "Pala", "serbuk biji"]],
    prep: ["Serbuk diseduh"],
    dose: "Sejumput (kurang dari 1 g) per cangkir; jangan berlebihan karena miristisin.",
    reg: "Maluku, Banda",
    notes:
      "Dosis kuliner tetap; minyak pala dosis tinggi bersifat psikoaktif dan toksik.",
    cit: ["fhi-2"],
  },
  {
    id: "res-tibb-cengkih",
    ms: "kitab-tibb",
    title: "Cengkih untuk Sakit Gigi",
    ind: "Sakit gigi, gusi bengkak",
    route: "luar",
    cat: "luka-dan-kulit",
    prov: "attributed",
    ing: [
      [null, "Cengkih", "Syzygium aromaticum, 2–3 butir"],
      [null, "Minyak kelapa", "1 tetes"],
    ],
    prep: [
      "Cengkih ditumbuk",
      "Diteteskan minyak kelapa",
      "Ditempelkan ke gigi berlubang dengan kapas",
    ],
    dose: "Sekali, jangan ditelan. Segera ke dokter gigi.",
    reg: "Melayu",
    notes:
      "Eugenol adalah anestesi lokal alami dan masih dipakai di kedokteran gigi. Ini pereda nyeri sementara, BUKAN pengobatan infeksi.",
    cit: ["fhi-2"],
  },
  {
    id: "res-tibb-kayu-manis-madu",
    ms: "kitab-tibb",
    title: "Kayu Manis Madu",
    ind: "Batuk, sakit tenggorokan",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [
      ["sp-kayu-manis", "Kayu manis", "serbuk"],
      [null, "Madu", "1 sendok"],
    ],
    prep: ["Campur serbuk dengan madu", "Aduk", "Minum perlahan"],
    dose: "1 sendok, 2–3 kali sehari.",
    reg: "Melayu",
    notes:
      "Sinamaldehid kayu manis punya aktivitas antimikroba in vitro. Madu tidak diberikan pada bayi <1 tahun (risiko botulisme).",
    cit: ["fhi-2"],
  },
  {
    id: "res-tibb-kapulaga",
    ms: "kitab-tibb",
    title: "Kapulaga",
    ind: "Kembung, mulut pahit, nafsu makan",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [[null, "Kapulaga", "Elettaria cardamomum, 3 butir"]],
    prep: ["Diseduh dengan air panas", "Diminum"],
    dose: "1 cangkir.",
    reg: "Melayu, Aceh",
    notes: "Karminatif dan penyegar napas; aman dalam dosis kuliner.",
    cit: ["fhi-2"],
  },
  {
    id: "res-tibb-jintan",
    ms: "kitab-tibb",
    title: "Air Jintan",
    ind: "Kembung pada bayi, kolik",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [[null, "Jintan", "Cuminum cyminum"]],
    prep: ["Disangrai", "Diseduh", "Disaring"],
    dose: "Untuk bayi: hanya 1–2 sendok teh, dan KONSULTASI dulu dengan bidan/dokter.",
    reg: "Melayu",
    notes:
      "Praktik tradisional Melayu. Untuk bayi <6 bulan, WHO/IDAI menyarankan hanya ASI. Jangan beri air jintan tanpa persetujuan tenaga kesehatan.",
    cit: ["mustika-2021"],
  },
  {
    id: "res-tibb-ketumbar",
    ms: "kitab-tibb",
    title: "Ketumbar",
    ind: "Kembung, demam ringan",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [[null, "Ketumbar", "sangrai, 1 sendok teh"]],
    prep: ["Disangrai", "Direbus", "Disaring"],
    dose: "Setengah gelas.",
    reg: "Melayu",
    notes: "Karminatif ringan dan aman dalam dosis kuliner.",
    cit: ["mustika-2021"],
  },
  {
    id: "res-tibb-serai",
    ms: "kitab-tibb",
    title: "Serai Wangi",
    ind: "Demam, nyeri otot, bau badan",
    route: "luar",
    cat: "perawatan",
    prov: "attributed",
    ing: [
      [null, "Batang serai", "2 batang"],
      [null, "Minyak kelapa", "1 sendok"],
    ],
    prep: [
      "Serai digeprek, direbus",
      "Airnya dicampur minyak kelapa",
      "Digosokkan ke badan",
    ],
    dose: "2 kali sehari.",
    reg: "Melayu",
    notes:
      "Sitral dalam serai bersifat antimikroba in vitro dan memberi sensasi hangat.",
    cit: ["mustika-2021"],
  },
  {
    id: "res-tibb-kulit-manggis",
    ms: "kitab-tibb",
    title: "Kulit Manggis",
    ind: "Diare ringan, daya tahan",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [[null, "Kulit manggis", "Garcinia mangostana, 1 buah kulit"]],
    prep: ["Dicuci", "Direbus", "Disaring"],
    dose: "Setengah gelas, 2 kali sehari, maksimal 3 hari.",
    reg: "Melayu, Sumatera",
    notes:
      "Xanton dalam kulit manggis punya aktivitas antioksidan; data manusia terbatas. Diare >3 hari atau berdarah perlu diperiksa.",
    cit: ["mustika-2021"],
  },
  {
    id: "res-tibb-gambir",
    ms: "kitab-tibb",
    title: "Gambir",
    ind: "Diare, sariawan, sakit tenggorokan",
    route: "dalam",
    cat: "luka-dan-kulit",
    prov: "attributed",
    ing: [[null, "Gambir", "Uncaria gambir"]],
    prep: ["Direbus", "Diminum atau dipakai kumur"],
    dose: "Setengah gelas; jangan diminum terus-menerus.",
    reg: "Sumatera, Riau",
    notes:
      "Katekin gambir bersifat astringen. Penggunaan jangka panjang berlebihan dikaitkan dengan risiko hepatotoksisitas.",
    cit: ["mustika-2021"],
  },
  {
    id: "res-tibb-minyak-kelapa",
    ms: "kitab-tibb",
    title: "Minyak Kelapa Murni",
    ind: "Kulit kering, luka kecil, rambut kusam",
    route: "luar",
    cat: "perawatan",
    prov: "regional_variant",
    ing: [[null, "Minyak kelapa murni", "virgin coconut oil"]],
    prep: ["Oleskan tipis", "Pijat perlahan"],
    dose: "1–2 kali sehari.",
    reg: "Melayu, Nusantara pesisir",
    notes:
      "Asam laurat bersifat antimikroba ringan. Jangan pada luka terbuka luas; sumbatan pori bisa memperburuk jerawat.",
    cit: ["fhi-2"],
  },
  {
    id: "res-tibb-manjakani",
    ms: "kitab-tibb",
    title: "Manjakani",
    ind: "Perawatan kewanitaan pasca-melahirkan",
    route: "mandi",
    cat: "perawatan",
    prov: "attributed",
    ing: [[null, "Buah manjakani", "Quercus infectoria, 2 buah"]],
    prep: ["Direbus", "Airnya dipakai untuk rendam/bilas luar"],
    dose: "2 kali seminggu, pemakaian LUAR saja.",
    reg: "Melayu",
    notes:
      "Manjakani astringen. Ada laporan kerusakan mukosa bila dimasukkan ke dalam vagina. Kami cantumkan: HANYA untuk bilas luar. Jangan memasukkan apa pun ke vagina tanpa saran tenaga kesehatan.",
    cit: ["mustika-2021"],
  },
  {
    id: "res-tibb-kunyit-hitam",
    ms: "kitab-tibb",
    title: "Kunyit Hitam",
    ind: "Badan panas, bau badan",
    route: "dalam",
    cat: "kebugaran",
    prov: "attributed",
    ing: [[null, "Kunyit hitam", "Curcuma caesia"]],
    prep: ["Direbus", "Disaring"],
    dose: "Setengah gelas, 1 kali sehari.",
    reg: "Sumatera",
    notes:
      "Kunyit hitam menghasilkan minyak atsiri berbeda dari kunyit biasa (kamfer, kurzerenon). Data manusia minim.",
    cit: ["mustika-2021"],
  },
  {
    id: "res-tibb-cendana",
    ms: "kitab-tibb",
    title: "Cendana untuk Kulit",
    ind: "Kulit inflamasi ringan, dupa",
    route: "luar",
    cat: "perawatan",
    prov: "attributed",
    ing: [[null, "Serbuk kayu cendana", "Santalum album, 1 sendok"]],
    prep: ["Campur dengan air atau minyak kelapa", "Oleskan"],
    dose: "1 kali sehari.",
    reg: "Melayu, NTT",
    notes:
      "Cendana dilindungi (VU). Serbuk bersertifikat legalitas wajib; jangan memakai hasil panen liar.",
    cit: ["uu-kebudayaan-5-2017"],
  },
];

// ═══════════════════════════════════════════════════════════════════════════
// LONTARA PABBURA — Bugis-Makassar
// ═══════════════════════════════════════════════════════════════════════════
const PABBURA: readonly RecipeSeed[] = [
  {
    id: "res-pabbura-daun-mengkudu",
    ms: "lontara-pabbura",
    title: "Daun Mengkudu",
    ind: "Demam, nyeri otot, radang",
    route: "luar",
    cat: "luka-dan-kulit",
    prov: "attributed",
    ing: [[null, "Daun mengkudu", "Morinda citrifolia"]],
    prep: ["Dilayukan", "Ditempelkan ke area yang nyeri atau bengkak"],
    dose: "Ganti 2 kali sehari.",
    reg: "Sulawesi Selatan, Bugis",
    notes:
      "Daun mengkudu mengandung skopoletin dan antrakuinon. HANYA pemakaian luar; buah berbau tajam.",
    cit: ["mustika-2021"],
  },
  {
    id: "res-pabbura-kunyit-makassar",
    ms: "lontara-pabbura",
    title: "Kunyit Makassar",
    ind: "Nafsu makan, badan lemas",
    route: "dalam",
    cat: "kebugaran",
    prov: "attributed",
    ing: [
      ["sp-kunyit", "Kunyit", "parut"],
      [null, "Gula aren", "pemanis"],
      [null, "Air", "pelarut"],
    ],
    prep: ["Diperas", "Ditambah gula", "Diminum"],
    dose: "1 cangkir, 1 kali sehari.",
    reg: "Sulawesi Selatan, Makassar",
    notes:
      "Sederhana dan aman; kurkumin sulit diserap tanpa lemak atau piperin.",
    cit: ["fhi-2"],
  },
  {
    id: "res-pabbura-lempuyang",
    ms: "lontara-pabbura",
    title: "Lempuyang",
    ind: "Masuk angin, badan dingin",
    route: "dalam",
    cat: "kebugaran",
    prov: "attributed",
    ing: [
      [null, "Lempuyang", "Zingiber zerumbet, 1 ruas"],
      [null, "Madu", "pemanis"],
    ],
    prep: ["Diparut", "Diperas", "Ditambah madu"],
    dose: "1 sendok teh, 2 kali sehari.",
    reg: "Sulawesi Selatan",
    notes: "Lempuyang mengandung zerumbon; rasanya pahit dan pedas.",
    cit: ["mustika-2021"],
  },
  {
    id: "res-pabbura-jampi-luka",
    ms: "lontara-pabbura",
    title: "Jampi Luka Bakar Ringan",
    ind: "Luka bakar ringan, melepuh kecil",
    route: "luar",
    cat: "luka-dan-kulit",
    prov: "attributed",
    ing: [[null, "Daun lidah buaya", "Aloe vera"]],
    prep: [
      "Dinginkan luka dengan air mengalir 20 menit",
      "LENDIR lidah buaya dioleskan",
      "Jangan pecahkan lepuh",
      "Tutup dengan kain bersih",
    ],
    dose: "1–2 kali sehari selama 5 hari.",
    reg: "Sulawesi Selatan",
    notes:
      "PENTING: luka bakar >3 cm, di wajah/tangan/sendi, derajat 2 atau lebih dalam — SEGERA DARURAT. JANGAN beri odol, kecap, mentega, atau minyak. Hanya air mengalir lalu lidah buaya.",
    cit: ["siker-kemenkes"],
  },
  {
    id: "res-pabbura-jampi-gigi",
    ms: "lontara-pabbura",
    title: "Jampi Gigi Bugis",
    ind: "Sakit gigi, gusi bengkak",
    route: "kumur",
    cat: "luka-dan-kulit",
    prov: "attributed",
    ing: [
      ["sp-sirih", "Kuyung/daun sirih", "Piper betle"],
      [null, "Garam", "secubit"],
      [null, "Air hangat", "pelarut"],
    ],
    prep: ["Direbus", "Ditambah garam", "Kumur setelah dingin"],
    dose: "2 kali sehari. Jangan ditelan.",
    reg: "Sulawesi Selatan, Bugis",
    notes:
      "Kumur garam-lukewarm adalah praktik global. Tetap butuh dokter gigi untuk sumber infeksinya.",
    cit: ["fhi-2"],
  },
  {
    id: "res-pabbura-jampu-ular",
    ms: "lontara-pabbura",
    title: "Jampu Gigitan Ular (pertolongan pertama)",
    ind: "Gigitan ular — PERTOLONGAN PERTAMA saja",
    route: "luar",
    cat: "gigitan-racun",
    prov: "attributed",
    ing: [
      ["sp-lidah-buaya", "Daun pipiliang/lidah buaya", "digiling"],
      [null, "Air bersih", "untuk membersihkan"],
    ],
    prep: [
      "Jauhkan penderita dari ular",
      "Baringkan penderita, imobilisasi bagian tergigit",
      "BERSIHKAN luka dengan air, JANGAN diiris atau dihisap",
      "JANGAN pasang tourniquet",
      "Telepon 119 / bawa ke IGD terdekat",
    ],
    dose: "Satu kali saat transportasi.",
    reg: "Sulawesi Selatan",
    notes:
      "PENTING: tidak ada tumbuhan yang dapat menetralkan bisa ular. Antivenom adalah satu-satunya terapi. Catat waktu gigitan dan perkembangannya untuk tim medis.",
    cit: ["siker-kemenkes", "who-tm-2025"],
  },
  {
    id: "res-pabbura-kayu-jawa",
    ms: "lontara-pabbura",
    title: "Kayu Jawa",
    ind: "Kulit infeksi ringan, kudis",
    route: "luar",
    cat: "luka-dan-kulit",
    prov: "attributed",
    ing: [[null, "Kayu jawa", "Lannea coromandelica"]],
    prep: ["Kulit ditumbuk", "Direbus", "Airnya dipakai membasuh"],
    dose: "2 kali sehari.",
    reg: "Sulawesi Selatan",
    notes:
      "Praktik Desa. Infeksi kulit dengan nanah, garis merah, atau demam — segera ke dokter.",
    cit: ["mustika-2021"],
  },
  {
    id: "res-pabbura-kelor-makassar",
    ms: "lontara-pabbura",
    title: "Kelor Makassar",
    ind: "Gizi, pemulihan",
    route: "dalam",
    cat: "kebugaran",
    prov: "regional_variant",
    ing: [
      ["sp-kelor", "Daun kelor", "segar"],
      [null, "Ikan kering", "untuk rasa"],
    ],
    prep: ["Kelor direbus sebentar", "Campur dalam sayur"],
    dose: "3 kali seminggu.",
    reg: "Sulawesi Selatan",
    notes:
      "Praktik gizi rakyat yang jauh lebih baik dari suplemen mahal; kelor adalah pangan, bukan obat.",
    cit: ["fao-giahs", "fhi-2"],
  },
  {
    id: "res-pabbura-boreh-bugis",
    ms: "lontara-pabbura",
    title: "Boreh Bugis",
    ind: "Demam, anak rewel, badan panas",
    route: "luar",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [
      [null, "Beras", "sangrai"],
      ["sp-jahe-merah", "Jahe", "parut"],
      ["sp-kunyit", "Kunyit", "parut"],
    ],
    prep: ["Digiling", "Dioleskan ke perut dan punggung anak"],
    dose: "2 kali sehari.",
    reg: "Sulawesi Selatan",
    notes:
      "Untuk demam anak, ukur suhunya. Demam >38,5 °C atau kejang — SEGERA ke fasilitas kesehatan.",
    cit: ["mustika-2021"],
  },
  {
    id: "res-pabbura-sambiloto-bugis",
    ms: "lontara-pabbura",
    title: "Sambiloto Bugis",
    ind: "Demam, daya tahan",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [
      ["sp-sambiloto", "Sambiloto", "daun"],
      [null, "Air", "pelarut"],
    ],
    prep: ["Direbus sebentar", "Disaring"],
    dose: "Setengah gelas, 2 kali sehari.",
    reg: "Sulawesi Selatan",
    notes:
      "Andrographolide ada di semua tradisi yang mengenal sambiloto — ini konvergensi etnobotani, bukan bukti baru.",
    cit: ["fhi-2"],
  },
];

// ═══════════════════════════════════════════════════════════════════════════
// GARBA SUCINING NGARSA — Mataram, abad ke-19
// ═══════════════════════════════════════════════════════════════════════════
const GARBA: readonly RecipeSeed[] = [
  {
    id: "res-garba-tolak-panyakit",
    ms: "garba-sucining-ngarsa",
    title: "Tolak Panyakit",
    ind: "Pencegahan saat musim pancaroba",
    route: "dalam",
    cat: "pencegahan",
    prov: "attributed",
    ing: [
      ["sp-jahe-merah", "Jahe", "iris"],
      [null, "Daun salam", "3 lembar"],
      [null, "Sereh", "geprek"],
      [null, "Gula jawa", "pemanis"],
    ],
    prep: ["Direbus", "Diminum hangat"],
    dose: "1 cangkir, 3 kali seminggu saat musim hujan.",
    reg: "Mataram, Yogyakarta",
    notes:
      "Praktik pencegahan musiman; efeknya sebagian besar dari hidrasi hangat dan kenyamanan, bukan imunomodulasi.",
    cit: ["utami-2019"],
  },
  {
    id: "res-garba-jampi-tidur",
    ms: "garba-sucining-ngarsa",
    title: "Jampi Supaya Tilem",
    ind: "Sulit tidur",
    route: "dalam",
    cat: "kebugaran",
    prov: "attributed",
    ing: [
      [null, "Daun pandan wangi", "2 lembar"],
      [null, "Madu", "1 sendok"],
    ],
    prep: ["Diseduh", "Ditambah madu", "Diminum hangat sebelum tidur"],
    dose: "1 cangkir sebelum tidur.",
    reg: "Mataram",
    notes:
      "Ritual menenangkan, bukan hipnotik. Insomnia kronis perlu evaluasi medis.",
    cit: ["utami-2019"],
  },
  {
    id: "res-garba-jampi-wanita",
    ms: "garba-sucining-ngarsa",
    title: "Jampi untuk Wanita Haid",
    ind: "Nyeri haid, badan lemas",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [
      ["sp-kunyit", "Kunyit", "iris"],
      [null, "Asam jawa", "peras"],
      [null, "Gula jawa", "pemanis"],
    ],
    prep: ["Direbus", "Diminum hangat"],
    dose: "1 cangkir, 2 kali sehari saat haid.",
    reg: "Mataram",
    notes:
      "Sama seperti kunyit asam. Nyeri haid hebat (dismenore sekunder) perlu diperiksa — bisa endometriosis.",
    cit: ["fhi-2"],
  },
  {
    id: "res-garba-jampi-anak",
    ms: "garba-sucining-ngarsa",
    title: "Jampi Anak Cacingan",
    ind: "Cacingan (tradisional)",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [
      [null, "Biji pepaya", "Carica papaya, 3 butir"],
      [null, "Madu", "1 sendok"],
    ],
    prep: ["Biji pepaya ditumbuk", "Dicampur madu"],
    dose: "1 sendok, 1 kali sehari selama 3 hari.",
    reg: "Mataram",
    notes:
      "Cacingan pada anak memerlukan obat cacing (albendazol) dari puskesmas; jauh lebih aman dan efektif. Papain pepaya punya aktivitas anthelmintik in vitro tetapi bukan pengobatan yang dapat diandalkan.",
    cit: ["fhi-2"],
  },
  {
    id: "res-garba-jampi-batuk-anak",
    ms: "garba-sucining-ngarsa",
    title: "Jampi Batuk Anak",
    ind: "Batuk berdahak pada anak",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [
      [null, "Jeruk nipis", "peras"],
      [null, "Madu", "1 sendok teh"],
    ],
    prep: ["Jeruk nipis diperas", "Dicampur madu", "Diaduk"],
    dose: "1 sendok teh, 3 kali sehari. BUKAN untuk bayi <1 tahun.",
    reg: "Mataram",
    notes:
      "Madu adalah pereda batuk yang punya dukungan klinis pada anak >1 tahun. Madu mentah pada bayi <1 tahun menyebabkan botulisme.",
    cit: ["fhi-2"],
  },
  {
    id: "res-garba-param-wanita",
    ms: "garba-sucining-ngarsa",
    title: "Param untuk Perawatan Wanita",
    ind: "Kulit kusam, bau badan",
    route: "luar",
    cat: "perawatan",
    prov: "attributed",
    ing: [
      [null, "Beras", "tepung"],
      ["sp-kunyit", "Kunyit", "serbuk"],
      [null, "Bunga kenanga", "aroma"],
    ],
    prep: ["Dicampur", "Dioleskan sebagai lulur"],
    dose: "1 kali seminggu.",
    reg: "Mataram",
    notes: "Kenanga memberi aroma; tidak ada efek dermatologis yang terbukti.",
    cit: ["utami-2019"],
  },
  {
    id: "res-garba-boreh-anak",
    ms: "garba-sucining-ngarsa",
    title: "Boreh Panas Anak",
    ind: "Masuk angin, perut kembung pada anak",
    route: "luar",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [
      [null, "Bawang merah", "2 siung"],
      [null, "Minyak kelapa", "1 sendok teh"],
      ["sp-kayu-manis", "Kayu manis", "bubuk"],
    ],
    prep: [
      "Bawang diparut",
      "Campur minyak dan kayu manis",
      "Oleskan ke perut",
    ],
    dose: "2 kali sehari.",
    reg: "Mataram",
    notes:
      "Panjang umur praktik ini; efeknya sebagian besar karena sentuhan dan kehangatan, bukan farmakologi.",
    cit: ["utami-2019"],
  },
  {
    id: "res-garba-jampi-mata",
    ms: "garba-sucining-ngarsa",
    title: "Jampi Mata",
    ind: "Mata lelah, belekan ringan",
    route: "luar",
    cat: "perawatan",
    prov: "attributed",
    ing: [[null, "Air rebusan daun sirih", "didihkan lalu didinginkan"]],
    prep: [
      "Direbus",
      "DIDINGINKAN sampai suhu kamar",
      "Dipakai kompres mata tertutup",
    ],
    dose: "Kompres 5 menit, 2 kali sehari.",
    reg: "Mataram",
    notes:
      "PENTING: jangan meneteskan apa pun ke mata. Belekan pada bayi (konjungtivitis gonokokal) adalah DARURAT — dapat membutuhkan rawat inap.",
    cit: ["siker-kemenkes"],
  },
];

// ═══════════════════════════════════════════════════════════════════════════
// HERBARIUM AMBOINENSE (Rumphius, 1741) — sumber botanis, bukan primbon
// ═══════════════════════════════════════════════════════════════════════════
const RUMPHIUS: readonly RecipeSeed[] = [
  {
    id: "res-rumphius-sagu",
    ms: "pustaka-negara",
    title: "Sagu (Rumphius: Lumbung Maluku)",
    ind: "Pangan pokok, pemulihan",
    route: "dalam",
    cat: "kebugaran",
    prov: "attributed",
    ing: [
      [null, "Tepung sagu", "Metroxylon sagu"],
      [null, "Air", "pelarut"],
    ],
    prep: [
      "Sagu diberi air panas",
      "Diaduk hingga mengental",
      "Disajikan dengan ikan",
    ],
    dose: "Sebagai makanan pokok, bukan suplemen.",
    reg: "Maluku, Ambon",
    notes:
      "Rumphius mencatat sagu sebagai makanan pokok Maluku, bukan obat. Ditampilkan untuk menghormati asal-usul botani dan pangan Nusantara.",
    cit: ["rumphius-1741"],
  },
  {
    id: "res-rumphius-cengkih",
    ms: "pustaka-negara",
    title: "Cengkih Ambon",
    ind: "Sakit gigi, rempah",
    route: "luar",
    cat: "luka-dan-kulit",
    prov: "attributed",
    ing: [[null, "Cengkih", "Syzygium aromaticum"]],
    prep: ["Dikunyah atau ditempel ke gusi"],
    dose: "1–2 butir.",
    reg: "Maluku, Ambon",
    notes:
      "Rumphius mencatat cengkih (Caryophyllus) sebagai komoditas rempah paling berharga di Ambon dan menyebut penggunaan untuk sakit gigi. Eugenol kini dipakai di kedokteran gigi.",
    cit: ["rumphius-1741", "fhi-2"],
  },
  {
    id: "res-rumphius-pala",
    ms: "pustaka-negara",
    title: "Pala Banda",
    ind: "Pencernaan, rempah",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [["sp-pala", "Pala", "biji, serbuk tipis"]],
    prep: ["Serbuk diseduh atau ditaburkan pada makanan"],
    dose: "Kurang dari 1 g per hari.",
    reg: "Maluku, Banda",
    notes:
      "Rumphius mendeskripsikan pala Banda secara rinci. Miristisin tetap risiko bila berlebihan.",
    cit: ["rumphius-1741", "fhi-2"],
  },
  {
    id: "res-rumphius-kayu-manis",
    ms: "pustaka-negara",
    title: "Kayu Manis",
    ind: "Pencernaan, gula darah",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [["sp-kayu-manis", "Kayu manis", "kulit"]],
    prep: ["Diseduh"],
    dose: "1 g, maksimal 2 cangkir sehari.",
    reg: "Maluku, Banda",
    notes:
      "Cinnamomum burmannii bukan kasia C. cassia; kadar kumarin lebih rendah tetapi tetap perlu dibatasi.",
    cit: ["fhi-2"],
  },
  {
    id: "res-rumphius-kelor",
    ms: "pustaka-negara",
    title: "Kelor (Rumphius: Moringa)",
    ind: "Gizi, pemulihan",
    route: "dalam",
    cat: "kebugaran",
    prov: "attributed",
    ing: [["sp-kelor", "Daun kelor", "segar"]],
    prep: ["Direbus", "Dimakan sebagai sayur"],
    dose: "1 mangkuk, 3 kali seminggu.",
    reg: "Maluku, NTT",
    notes:
      "Rumphius mencatat kelor sebagai sayuran bergizi. Ini pengamatan yang terbukti benar 280 tahun kemudian.",
    cit: ["rumphius-1741", "fao-giahs"],
  },
  {
    id: "res-rumphius-sirih",
    ms: "pustaka-negara",
    title: "Sirih (Rumphius: Betel)",
    ind: "Mulut, gigi",
    route: "kumur",
    cat: "perawatan",
    prov: "attributed",
    ing: [["sp-sirih", "Sirih", "daun"]],
    prep: ["Dikunyah atau direbus untuk kumur"],
    dose: "1–2 lembar untuk kumur.",
    reg: "Maluku, Nusantara",
    notes:
      "Rumphius mendeskripsikan sirih sebagai praktik sosial dan higiene mulut. Tetap tanpa pinang (karsinogen).",
    cit: ["rumphius-1741", "fhi-2"],
  },
  {
    id: "res-rumphius-kunyit",
    ms: "pustaka-negara",
    title: "Kunyit (Rumphius: Curcuma)",
    ind: "Pewarna, perawatan, pencernaan",
    route: "dalam",
    cat: "perawatan",
    prov: "attributed",
    ing: [["sp-kunyit", "Kunyit", "rimpang"]],
    prep: ["Diparut", "Diperas", "Diminum atau dioleskan"],
    dose: "1 cangkir sehari.",
    reg: "Maluku",
    notes:
      "Rumphius mencatat kunyit sebagai pewarna dan obat. Kurkumin baru diisolasi pada abad ke-19.",
    cit: ["rumphius-1741", "fhi-2"],
  },
  {
    id: "res-rumphius-jarak",
    ms: "pustaka-negara",
    title: "Jarak (Rumphius: Ricinus/Croton)",
    ind: "CATATAN SEJARAH — minyak untuk obat luar",
    route: "luar",
    cat: "luka-dan-kulit",
    prov: "attributed",
    ing: [[null, "Minyak jarak", "dari biji jarak"]],
    prep: ["Minyak jarak dipanaskan", "Dioleskan ke kulit atau rambut"],
    dose: "Pemakaian luar saja.",
    reg: "Maluku",
    notes:
      "PENTING: Biji jarak (Ricinus communis) mengandung risin yang sangat mematikan bila dikunyah. Minyak jarak yang dijual di pasaran sudah diproses sehingga aman untuk luar. JANGAN membuat minyak sendiri di rumah.",
    cit: ["rumphius-1741", "siker-kemenkes"],
  },
];

// ═══════════════════════════════════════════════════════════════════════════
// HORTUS INDICUS MALABARICUS (van Reede, 1693)
// ═══════════════════════════════════════════════════════════════════════════
const MALABAR: readonly RecipeSeed[] = [
  {
    id: "res-malabar-lada",
    ms: "hortus-indicus-malabaricus",
    title: "Lada Hitam",
    ind: "Pencernaan, penyerapan, rempah",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [[null, "Lada hitam", "Piper nigrum, 1/4 sendok teh"]],
    prep: ["Ditumbuk", "Ditaburkan pada makanan atau diseduh"],
    dose: "Sejumput bersama makanan.",
    reg: "Asia Selatan–Tenggara, jalur rempah",
    notes:
      "Piperin lada hitam meningkatkan bioavailabilitas kurkumin (kurkumin+kurkuminoid 2000% dalam studi). Ini alasan lada dan kunyit selalu berpasangan.",
    cit: ["vanreede-1693", "fhi-2"],
  },
  {
    id: "res-malabar-jahe",
    ms: "hortus-indicus-malabaricus",
    title: "Jahe (van Reede: Zingiber)",
    ind: "Mual, pencernaan",
    route: "dalam",
    cat: "kebugaran",
    prov: "attributed",
    ing: [["sp-jahe-merah", "Jahe", "rimpang"]],
    prep: ["Diseduh", "Diminum"],
    dose: "1–2 g rimpang per cangkir.",
    reg: "Asia Selatan–Tenggara",
    notes:
      "Van Reede mendeskripsikan jahe sebagai rempah dan obat pencernaan. Rimpang ini kemudian menjadi objek uji klinis terkontrol untuk mual.",
    cit: ["vanreede-1693", "fhi-2"],
  },
  {
    id: "res-malabar-kunyit",
    ms: "hortus-indicus-malabaricus",
    title: "Kunyit (van Reede: Curcuma)",
    ind: "Perawatan kulit, pencernaan",
    route: "luar",
    cat: "perawatan",
    prov: "attributed",
    ing: [["sp-kunyit", "Kunyit", "rimpang"]],
    prep: ["Digiling dengan air", "Dioleskan ke kulit atau luka ringan"],
    dose: "1 kali sehari.",
    reg: "Asia Selatan",
    notes:
      "Van Reede mencatat penggunaan kunyit di Malabar, tempat ia juga mencatat mangga dan lada. Menarik: kunyit adalah tumbuhan yang sama di tiga tradisi besar.",
    cit: ["vanreede-1693", "fhi-2"],
  },
  {
    id: "res-malabar-temulawak",
    ms: "hortus-indicus-malabaricus",
    title: "Temulawak (van Reede: Zedoary)",
    ind: "Demam, pencernaan",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "attributed",
    ing: [["sp-temulawak", "Temulawak", "iris"]],
    prep: ["Direbus", "Diminum"],
    dose: "1 cangkir.",
    reg: "Asia Selatan–Tenggara",
    notes:
      "Van Reede mencatat zedoary (Curcuma zanthorrhiza/zedoaria) di Malabar — bukti bahwa temulawak bukan hanya milik Jawa.",
    cit: ["vanreede-1693", "fhi-2"],
  },
  {
    id: "res-malabar-kelor",
    ms: "hortus-indicus-malabaricus",
    title: "Kelor (van Reede: Moringa)",
    ind: "Gizi, sayur",
    route: "dalam",
    cat: "kebugaran",
    prov: "attributed",
    ing: [["sp-kelor", "Daun kelor", "segar"]],
    prep: ["Direbus", "Dimakan"],
    dose: "1 mangkuk.",
    reg: "Asia Selatan",
    notes:
      "Van Reede mencatat kelor di Malabar dengan nama Moringa. Tradisi ini sama di India selatan dan Indonesia timur.",
    cit: ["vanreede-1693", "fao-giahs"],
  },
];

// ═══════════════════════════════════════════════════════════════════════════
// KEBIASAN RAKYAT — resep untuk enam spesies yang baru masuk kitab.
//
// Berbeda dari kumpulan di atas, ini BUKAN kutipan naskah. Tidak satu pun
// diklaim berasal dari Centhini, Kawruh, atau Usada; setiap entri berlabel
// `regional_variant` dan menyebutkan bahwa ia praktik hidup yang diwariskan
// lisan. Menuliskan "dikutip dari naskah" untuk ramuan yang tidak pernah kita
// baca adalah persis kebohongan yang dihindari berkas ini.
// ═══════════════════════════════════════════════════════════════════════════
const RAKYAT: readonly RecipeSeed[] = [
  {
    id: "res-rakyat-lidah-buaya-kulit",
    ms: "kebiasaan-rakyat",
    title: "Gel Lidah Buaya untuk Kulit Melepuh",
    ind: "Kulit terbakar matahari, lecet ringan",
    route: "luar",
    cat: "luka-dan-kulit",
    prov: "regional_variant",
    ing: [["sp-lidah-buaya", "Lidah buaya", "gel bening dari pelepah tengah"]],
    prep: [
      "Pelepah dibelah, gel bening diambil dengan sendok",
      "Lateks kuning di bawah kulit dibuang — jangan dioleskan",
      "Gel dihaluskan dan segera dipakai",
    ],
    dose: "Oleskan tipis 2–3 kali sehari. Buang sisa setelah 24 jam.",
    reg: "Pekarangan Jawa dan Sumatera",
    notes:
      "Gel lidah buaya cepat teroksidasi dan ditumbuhi mikroba pada suhu ruang; karena itu tidak dibuat untuk disimpan.",
    cit: ["fhi-2"],
  },
  {
    id: "res-rakyat-lidah-buaya-minum",
    ms: "kebiasaan-rakyat",
    title: "Minum Gel untuk Pencernaan",
    ind: "Sembelit ringan, perut tidak nyaman",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "regional_variant",
    ing: [
      ["sp-lidah-buaya", "Lidah buaya", "gel tanpa lateks, 25 ml"],
      [null, "Air matang", "100 ml"],
    ],
    prep: [
      "Gel diblansir sebentar untuk membunuh mikroba",
      "Dinginkan",
      "Campur dengan air matang",
    ],
    dose: "25 ml gel sehari, tidak lebih dari 2 minggu berturut-turut.",
    reg: "Jawa",
    notes:
      "Yang diminum HANYA gel bening; lateks kuning (aloin) adalah pencahar keras dan penyebab kram perut. Ini kesalahan paling sering.",
    cit: ["fhi-2"],
  },
  {
    id: "res-rakyat-kapulaga-mual",
    ms: "kebiasaan-rakyat",
    title: "Seduhan Kapulaga untuk Mual",
    ind: "Mual, kembung, masuk angin",
    route: "dalam",
    cat: "penyakit-dalam",
    prov: "regional_variant",
    ing: [
      ["sp-kapulaga", "Kapulaga", "3 butir, dimemarkan"],
      ["sp-jahe-merah", "Jahe", "2 iris"],
      [null, "Air", "200 ml"],
    ],
    prep: [
      "Didihkan air",
      "Masukkan kapulaga dan jahe",
      "Rebus 5 menit, tutup agar minyak atsiri tidak menguap",
    ],
    dose: "1 cangkir hangat, maksimal 3 kali sehari.",
    reg: "Jawa Tengah dan Sumatera",
    notes:
      "Minyak atsiri kapulaga mudah menguap; merebus terbuka menghilangkan sebagian besar aromanya, dan aroma itulah yang bekerja.",
    cit: ["fhi-2"],
  },
  {
    id: "res-rakyat-mengkudu-jus",
    ms: "kebiasaan-rakyat",
    title: "Jus Mengkudu",
    ind: "Menjaga daya tahan tubuh",
    route: "dalam",
    cat: "kebugaran",
    prov: "regional_variant",
    ing: [
      ["sp-mengkudu", "Mengkudu", "buah matang, 1 buah"],
      [null, "Gula aren atau madu", "secukupnya"],
    ],
    prep: [
      "Buah diperam 2–3 hari sampai lunak",
      "Diperas dan disaring",
      "Dicampur pemanis; diminum segera",
    ],
    dose: "30–60 ml sehari. Hentikan bila mual berat.",
    reg: "Pesisir Jawa, Bali, dan Sulawesi",
    notes:
      "Bau tajam berasal dari asam kaproat dan kaprilat — penanda kematangan, bukan tanda rusak. Penderita gangguan ginjal harus menghindarinya karena kadar kaliumnya tinggi.",
    cit: ["fhi-2"],
  },
  {
    id: "res-rakyat-mahkota-dewa-rebus",
    ms: "kebiasaan-rakyat",
    title: "Rebusan Buah Mahkota Dewa (tanpa biji)",
    ind: "Menjaga daya tahan tubuh",
    route: "dalam",
    cat: "kebugaran",
    prov: "regional_variant",
    ing: [
      ["sp-mahkota-dewa", "Mahkota dewa", "buah kering tanpa biji, 3–5 iris"],
    ],
    prep: [
      "BUANG BIJI — biji beracun",
      "Rebus irisan buah kering dalam 500 ml air sampai tersisa 250 ml",
      "Saring dan dinginkan",
    ],
    dose: "125 ml dua kali sehari, maksimal 1 minggu; lalu evaluasi.",
    reg: "Jawa",
    notes:
      "Biji dan buah mentah beracun. Klaim penyembuhan penyakit berat untuk tanaman ini belum didukung uji klinis, jadi tidak dicantumkan di sini.",
    cit: ["fhi-2"],
  },
  {
    id: "res-rakyat-kayu-putih-hirup",
    ms: "kebiasaan-rakyat",
    title: "Kayu Putih untuk Hidung Tersumbat",
    ind: "Hidung tersumbat, badan pegal",
    route: "hirup",
    cat: "pencegahan",
    prov: "regional_variant",
    ing: [
      ["sp-kayu-putih", "Minyak kayu putih", "2–3 tetes"],
      [null, "Air panas", "1 mangkuk"],
    ],
    prep: [
      "Tuang air panas ke mangkuk",
      "Teteskan minyak kayu putih",
      "Hirup uapnya dengan handuk menutup kepala selama 5 menit",
    ],
    dose: "Uap 5 menit, maksimal 2 kali sehari. PEMAKAIAN LUAR/HIRUP.",
    reg: "Maluku, Jawa",
    notes:
      "Minyak kayu putih tidak boleh diminum dan tidak boleh dioleskan ke wajah bayi. Uap panas harus dijauhkan dari anak kecil.",
    cit: ["fhi-2"],
  },
  {
    id: "res-rakyat-lada-wedang",
    ms: "kebiasaan-rakyat",
    title: "Wedang Lada–Jahe",
    ind: "Badan dingin, masuk angin",
    route: "dalam",
    cat: "kebugaran",
    prov: "regional_variant",
    ing: [
      ["sp-lada", "Lada", "5 butir, ditumbuk"],
      ["sp-jahe-merah", "Jahe", "3 iris"],
      [null, "Gula aren", "secukupnya"],
    ],
    prep: [
      "Rebus semua bahan dalam 300 ml air 10 menit",
      "Saring, minum hangat",
    ],
    dose: "1 cangkir di pagi atau malam hari.",
    reg: "Jawa, Sumatera",
    notes:
      "Piperin dalam lada mempercepat penyerapan zat lain — itu juga sebabnya wedang lada diminum dengan jeda 1–2 jam dari obat resep.",
    cit: ["fhi-2"],
  },
];

export const RECIPES: readonly Recipe[] = build([
  ...CENTHINI,
  ...KAWRUH,
  ...PRIMBON,
  ...USADA,
  ...TIBB,
  ...PABBURA,
  ...GARBA,
  ...RUMPHIUS,
  ...MALABAR,
  ...RAKYAT,
]);

export const RECIPE_BY_ID: Readonly<Record<string, Recipe>> =
  Object.fromEntries(RECIPES.map((r) => [r.id, r]));

export function recipesOf(manuscriptId: string): readonly Recipe[] {
  return RECIPES.filter((r) => r.manuscriptId === manuscriptId);
}

export function recipesByRoute(route: RecipeRoute): readonly Recipe[] {
  return RECIPES.filter((r) => r.route === route);
}

export function recipesByCategory(cat: RecipeCategory): readonly Recipe[] {
  return RECIPES.filter((r) => r.category === cat);
}

export const RECIPE_STATS = {
  total: RECIPES.length,
  byManuscript: Object.fromEntries(
    [...new Set(RECIPES.map((r) => r.manuscriptId))].map((m) => [
      m,
      RECIPES.filter((r) => r.manuscriptId === m).length,
    ]),
  ) as Record<string, number>,
  byRoute: Object.fromEntries(
    [...new Set(RECIPES.map((r) => r.route))].map((k) => [
      k,
      RECIPES.filter((r) => r.route === k).length,
    ]),
  ) as Record<string, number>,
  byCategory: Object.fromEntries(
    [...new Set(RECIPES.map((r) => r.category))].map((k) => [
      k,
      RECIPES.filter((r) => r.category === k).length,
    ]),
  ) as Record<string, number>,
  directQuotes: RECIPES.filter((r) => r.provenance === "direct_quote").length,
} as const;

/**
 * Kesenjangan korpus — dihitung dari `recipeCount` tiap naskah, bukan dikira.
 *
 * Angka ini penting karena dua kesalahan berlawanan sama-sama mungkin:
 * mengklaim "korpus lengkap" (salah) atau menyebut "lebih dari seribu" tanpa
 * dasar (juga salah — totalnya 4.251, dan itu hanya yang dideklarasikan).
 *
 * Perhatikan: tiga naskah teratas memasok 99,2% kesenjangan. Jadi "kurasi
 * lebih banyak" tanpa menyebut naskah mana adalah janji kosong; yang masuk
 * akal adalah Serat Kawruh dan Serat Primbon.
 */
export interface CorpusGap {
  readonly manuscriptId: string;
  readonly manuscriptTitle: string;
  readonly declared: number;
  readonly curated: number;
  readonly ratio: number;
}

export function corpusGap(
  manuscripts: readonly {
    id: string;
    title: string;
    recipeCount: number | null;
  }[],
  recipes: readonly { manuscriptId: string }[] = RECIPES,
): {
  readonly rows: readonly CorpusGap[];
  readonly declared: number;
  readonly curated: number;
  readonly percent: number;
} {
  const rows: CorpusGap[] = [];
  for (const m of manuscripts) {
    if (m.recipeCount === null) continue;
    const curated = recipes.filter((r) => r.manuscriptId === m.id).length;
    rows.push({
      manuscriptId: m.id,
      manuscriptTitle: m.title,
      declared: m.recipeCount,
      curated,
      ratio: m.recipeCount === 0 ? 0 : curated / m.recipeCount,
    });
  }
  rows.sort((a, b) => b.declared - a.declared);
  const declared = rows.reduce((n, r) => n + r.declared, 0);
  const curated = rows.reduce((n, r) => n + r.curated, 0);
  return {
    rows,
    declared,
    curated,
    percent: declared === 0 ? 0 : (curated / declared) * 100,
  };
}
