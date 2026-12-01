/**
 * NUSAFLORA OS — istilah pengobat Nusantara.
 *
 * ── MENGAPA DATA INI ADA ───────────────────────────────────────────────────
 * Aplikasi ini menyebut pendampingnya "Pustaka Taru" — pustaka (kitab) + taru
 * (pohon). Nama itu sendiri adalah warisan bahasa Sanskerta yang masuk lewat
 * Jawa Kuno, dan itu mengundang pertanyaan yang wajar: kalau "tabib" bukan
 * kata asli Nusantara, apa sebutan yang benar-benar dipakai di kepulauan ini?
 *
 * Jawabannya: banyak, berbeda-beda per wilayah dan per zaman, dan sebagian
 * besar justru lebih tua daripada kata "tabib" sendiri.
 *
 * ── BATAS KEJUJURAN DATA INI ───────────────────────────────────────────────
 * Ini BUKAN bagian dari registri 46 sitasi Codex. Registri itu mensyaratkan
 * tingkat bukti yang sudah diperiksa satu per satu; daftar istilah ini hanya
 * catatan literatur untuk memberi konteks nama — bukan klaim farmakologis.
 * Karena itu setiap entri menyebut sumbernya apa adanya, dan tidak ada satu
 * pun yang diberi label tingkat bukti.
 *
 * Satu peringatan yang harus dibaca sebelum tabelnya: peran-peran ini TIDAK
 * setara dengan "dokter". Sebagian besar mencampur ramuan, ritual, dan
 * kepercayaan; memisahkannya menjadi "ahli herbal murni" akan memutarbalikkan
 * apa yang sebenarnya mereka lakukan.
 */

export interface HealerTerm {
  readonly term: string;
  readonly origin: string;
  /** What the source actually says the person did. */
  readonly role: string;
  readonly note?: string;
  readonly source: string;
}

export interface HealerTermGroup {
  readonly region: string;
  readonly era: string;
  readonly intro: string;
  readonly terms: readonly HealerTerm[];
}

export const HEALER_TERMS: readonly HealerTermGroup[] = [
  {
    region: "Jawa Kuno & Majapahit",
    era: "abad XIII–XIV M",
    intro:
      "Prasasti-prasasti Majapahit menyebut profesi pengobatan dengan nama yang sangat spesifik — bukti bahwa kerja meracik obat sudah terlembaga, bukan sekadar praktik rumahan.",
    terms: [
      {
        term: "walyan",
        origin: "Jawa Kuno",
        role: "Tabib / pengobat",
        note: "Sering diterjemahkan langsung sebagai 'tabib' dalam kajian epigrafi.",
        source: "Prasasti Balawi (1305 M), dikutip Ullen Sentalu",
      },
      {
        term: "kdi",
        origin: "Jawa Kuno",
        role: "Dukun wanita",
        source: "Prasasti Balawi (1305 M)",
      },
      {
        term: "tuha nambi",
        origin: "Jawa Kuno",
        role: "Tukang obat — peracik pada tingkat yang lebih tinggi",
        source: "Prasasti Balawi (1305 M)",
      },
      {
        term: "wli tamba",
        origin: "Jawa Kuno",
        role: "Orang yang mengobati penyakit",
        source: "Prasasti Sidoteka (1323 M)",
      },
      {
        term: "janggan",
        origin: "Jawa Kuno",
        role: "Tabib desa",
        note: "Menarik: 'janggan' juga berarti pemimpin upacara. Peran medis dan ritual memang menyatu.",
        source: "Prasasti Bendosari (1360 M)",
      },
      {
        term: "acaraki",
        origin: "Jawa Kuno",
        role: "Peracik / penjual jamu",
        note: "Kata ini kemudian hidup terus sebagai 'juru racik' dalam tradisi jamu.",
        source: "Prasasti Madhawapura (abad XIV M)",
      },
    ],
  },
  {
    region: "Keraton Jawa",
    era: "abad XV–XIX M",
    intro:
      "Di lingkungan keraton, kosakata pengobatan dibedakan dari kosakata rakyat. Pembedaan ini bukan hiasan bahasa — ia menandai siapa yang boleh meracik untuk siapa.",
    terms: [
      {
        term: "jampi",
        origin: "Jawa Kuno",
        role: "Pengobatan dengan ramuan sekaligus doa",
        note: "Dipakai di kalangan keraton dan bangsawan; rakyat di luar istana menyebutnya 'jamu'.",
        source: "Serat Kawruh bab Jampi-Jampi Jawi, era Pakubuwana V",
      },
      {
        term: "usada / oesodo",
        origin: "Sanskerta",
        role: "Ilmu kesehatan dan pengobatan",
        note: "Kata yang lebih tua daripada 'jampi' dan 'jamu', terpakai di Jawa dan Bali.",
        source: "Gatotkacasraya (era Kediri), Serat Kawruh",
      },
      {
        term: "dukun jampi",
        origin: "Jawa",
        role: "Ahli ramuan herbal — apoteker sekaligus farmakolog istana",
        note: "Lawan dari citra 'dukun' masa kini; akar katanya bermakna 'ahli', bukan 'ahli sihir'.",
        source: "Kajian kawruh Jawa",
      },
    ],
  },
  {
    region: "Bali",
    era: "tradisi lontar, masih hidup",
    intro:
      "Bali punya klasifikasi paling rinci: jenis pengobat ditentukan oleh dari mana pengetahuannya diperoleh — bukan oleh hasilnya.",
    terms: [
      {
        term: "balian",
        origin: "Bali",
        role: "Pengobat tradisional — istilah payung",
        source: "Kajian usada Bali; Permenkes 15/2018",
      },
      {
        term: "balian usada",
        origin: "Bali",
        role: "Yang benar-benar mempelajari lontar usada",
        note: "Inilah padanan terdekat 'dokter' dalam tradisi Bali — belajar dari naskah, bukan dari taksu. Penulis Barat menyebutnya 'Dokter Bali'.",
        source: "Lontar Boda Kecapi; kajian usada",
      },
      {
        term: "balian ketakson",
        origin: "Bali",
        role: "Keahliannya diperoleh lewat taksu, bukan proses belajar",
        source: "Kajian usada Bali",
      },
      {
        term: "balian kapican",
        origin: "Bali",
        role: "Mengandalkan benda bertuah (pica) untuk menyembuhkan",
        source: "Kajian usada Bali",
      },
      {
        term: "battra",
        origin: "Bali",
        role: "Pengobat tradisional",
        source: "Permenkes 15/2018, kajian Bali",
      },
    ],
  },
  {
    region: "Kesultanan Melayu",
    era: "abad XV–XX M",
    intro:
      "Inilah wilayah asal kata 'tabib'. Ia diserap dari bahasa Arab dan bertahan sebagai istilah resmi sampai pertengahan abad XX — sebelum akhirnya digantikan 'dokter'.",
    terms: [
      {
        term: "ṭabīb → tabib",
        origin: "Arab",
        role: "Praktisi ilmu ṭibb (kedokteran)",
        note: "Bukan kata Nusantara. Bertahan sampai pertengahan abad XX, lalu digantikan 'dokter'/'doktor perubatan'.",
        source: "Kajian manuskrip perubatan Jawi-Melayu (IIUM)",
      },
      {
        term: "Tabib Diraja",
        origin: "Melayu",
        role: "Tabib resmi istana — jabatan, bukan gelar kehormatan",
        note: "Jabatan ini nyata dan meninggalkan karya. 'Sari Segala Ubat' ditulis Tabib Diraja Kesultanan Pontianak (±1890); 'Rumah Ubat' ditulis Raja Haji Ahmad, Tabib di Raja Kesultanan Riau (1894). Catatan istana menempatkan tabib dan dukun bekerja berdampingan untuk sultan yang sama — tabib dengan ramuan, dukun dengan doa.",
        source: "Sari Segala Ubat (MSS B15); Kitab Rumah Ubat; Misa Melayu (1784)",
      },
      {
        term: "bomoh / pawang",
        origin: "Melayu",
        role: "Pengobat tradisional, umumnya dengan jampi",
        note: "'Bomoh diRaja' juga tercatat sebagai jabatan istana — mis. di Kelantan.",
        source: "Kamus Dewan; kajian istana Kelantan (UiTM)",
      },
      {
        term: "ahli nujum",
        origin: "Arab–Melayu",
        role: "Peramal",
        note: "Perannya berbeda dari bomoh: ia meramal, bukan mengobati. Istana memakai keduanya untuk hal yang berbeda.",
        source: "Kajian hikayat Melayu",
      },
    ],
  },
  {
    region: "Bugis & Makassar",
    era: "tradisi lisan, masih hidup",
    intro:
      "Di Sulawesi Selatan, pengobat disebut sanro — dan sanro punya spesialisasi yang dinamai satu per satu, seperti poliklinik.",
    terms: [
      {
        term: "sanro",
        origin: "Bugis–Makassar",
        role: "Dukun / pengobat",
        note: "Lebih luas dari sekadar pengobat: dianggap cerdik pandai yang juga mengendalikan penyakit.",
        source: "Kajian pengobatan tradisional Bugis-Makassar",
      },
      {
        term: "sanro pabbura",
        origin: "Bugis–Makassar",
        role: "Ahli mengobati penyakit dengan ramuan tanaman obat",
        source: "Kajian pengobatan tradisional Bugis-Makassar",
      },
      {
        term: "sanro pajjappi",
        origin: "Bugis–Makassar",
        role: "Mengobati lewat pembacaan mantera",
        source: "Kajian pengobatan tradisional Bugis-Makassar",
      },
      {
        term: "sanro tapolo",
        origin: "Bugis–Makassar",
        role: "Ahli patah tulang — urut dan mantera",
        source: "Kajian pengobatan tradisional Bugis-Makassar",
      },
    ],
  },
];

/** Mengapa nama ini dipilih — dinyatakan terbuka, bukan disamarkan. */
export const NAME_RATIONALE = {
  name: "Pustaka Taru",
  parts: [
    { word: "pustaka", gloss: "kitab, buku, kumpulan tulisan", root: "Sanskerta pustaka → Jawa Kuno" },
    { word: "taru", gloss: "pohon", root: "Sanskerta taru → Jawa Kuno / Bali" },
  ],
  why:
    "Nama ini menyatakan mekanismenya, bukan hanya terdengar kuno. Ia pustaka — kumpulan catatan yang Anda buka — tentang taru, pohon. " +
    "Ia tidak menyebut dirinya tabib, karena kata itu justru berasal dari bahasa Arab dan menyiratkan kewenangan medis yang tidak dimilikinya. " +
    "Sebuah pustaka tidak menyembuhkan siapa pun; ia hanya menyimpan apa yang pernah dicatat, dan menunjuk halaman yang bisa Anda periksa.",
} as const;
