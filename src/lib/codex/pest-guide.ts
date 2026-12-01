/**
 * NUSAFLORA OS — literasi hama & penyakit.
 *
 * ── MENGAPA BERKAS INI ADA ────────────────────────────────────────────────
 * Daftar "Layu bakteri, Penggerek rimpang, Bercak daun" sebagai tiga pil merah
 * tidak menolong siapa pun. Petani yang melihat daunnya menguning tidak tahu
 * apakah itu layu bakteri, kekurangan air, atau cacing menggerogoti rimpang —
 * padahal tindakannya berbeda total. Yang satu wajib dicabut dan dibakar; yang
 * lain cukup disiram.
 *
 * Jadi tiap penyakit di sini membawa lima hal, semuanya dapat diperiksa di
 * lahan sendiri:
 *
 *   1. gejala (apa yang terlihat)
 *   2. penyebab (patogennya, dengan nama ilmiah)
 *   3. cara memastikan (uji sederhana; untuk layu bakteri: potong batang,
 *      celup di air bening, lihat lendir susu)
 *   4. pengendalian (urut dari yang paling aman: kultur teknis dulu, bahan
 *      kimia paling akhir)
 *   5. jebakan diagnosis (penyakit lain yang mirip)
 *
 * ── SUMBER ────────────────────────────────────────────────────────────────
 * Semua gejala dan semua angka diambil dari SOP Budidaya Kunyit (Direktorat
 * Sayuran dan Tanaman Obat, Ditjen Hortikultura, Kementerian Pertanian, 2022,
 * cetakan ke-4) dan dari lembar budidaya Balittro/Cybex Pertanian. Tidak ada
 * satu gejala pun yang dikarang. Di mana sumber hanya memberi nama penyakit
 * dan tidak merinci gejalanya, teksnya memakai gejalanya yang tertulis di
 * sumber lain dan sumber itu tetap disebut di `citationIds`.
 *
 * ── TENTANG GAMBAR ────────────────────────────────────────────────────────
 * Setiap entri memakai satu atau lebih ikon gejala yang digambar sebagai SVG
 * di `PestFigure.tsx`. Ikon bukan foto: foto gejala yang berlisensi jelas
 * untuk kunyit praktis tidak ada di domain publik, dan foto yang salah
 * menemani teks yang benar lebih berbahaya daripada diagram yang jujur.
 * Bentuk ikonnya mengikuti gejalanya (daun layu hijau, lubang gerekan pada
 * rimpang, bercak bercincin), bukan dekorasi.
 */

export type PestKind = "penyakit" | "hama";

/**
 * Gambar gejala yang tersedia. Nama ini dipetakan ke SVG di komponen
 * `PestFigure`, jadi menambah nama di sini tanpa menggambar ikonnya akan
 * menghasilkan kotak kosong — uji `pest-guide.test.ts` menahannya.
 */
export type PestFigure =
  /** Daun masih hijau tetapi terkulai seluruhnya — ciri khas layu pembuluh. */
  | "daun-layu-hijau"
  /** Potongan batang di air bening mengeluarkan benang lendir putih susu. */
  | "lendir-susu"
  /** Rimpang berlubang, bekas gerekan, berisi kotoran larva. */
  | "rimpang-berlubang"
  /** Bercak bulat dengan cincin bintik hitam di tengahnya. */
  | "bercak-bercincin"
  /** Batang semu menguning lalu mengering dari pucuk. */
  | "pucuk-mengering"
  /** Rimpang membusuk, berair, berbau. */
  | "rimpang-busuk";

export interface PestGuide {
  /** Kunci stabil; dipakai `Agronomy.pestIds` dan tautan halaman. */
  readonly id: string;
  readonly commonName: string;
  /** Nama ilmiah patogen/hama. `null` bila sumber hanya menyebut kelompoknya. */
  readonly scientificName: string | null;
  readonly kind: PestKind;
  /** Tanaman inang lain — penting untuk perencanaan rotasi. */
  readonly hosts: readonly string[];
  readonly symptoms: readonly string[];
  readonly cause: string;
  /** Uji lapangan yang dapat dilakukan tanpa alat laboratorium. */
  readonly checkYourself: string;
  readonly control: {
    /** Urut dari paling aman ke paling akhir. */
    readonly cultural: readonly string[];
    readonly biological: readonly string[];
    readonly chemical: readonly string[];
  };
  /** Penyakit/hama lain yang gejalanya mirip — supaya tidak salah tangani. */
  readonly lookAlike: string;
  readonly figures: readonly PestFigure[];
  /** Bahaya bagi manusia bila tanaman tetap dikonsumsi. */
  readonly humanRisk: string | null;
  readonly citationIds: readonly string[];
}

/**
 * Enam gangguan yang benar-benar tercatat pada kunyit dan kerabat
 * Zingiberaceae di Indonesia. Tiga yang pertama adalah yang muncul di panduan
 * budidaya kunyit; tiga sisanya ditambahkan karena gejalanya mudah tertukar
 * dengan tiga yang pertama dan salah menanganinya mahal.
 */
export const PEST_GUIDE: readonly PestGuide[] = [
  {
    id: "layu-bakteri",
    commonName: "Layu bakteri (Ralstonia)",
    scientificName: "Ralstonia solanacearum",
    kind: "penyakit",
    hosts: [
      "Kunyit, jahe, temulawak, kencur",
      "Cabai, tomat, kentang, terong",
      "Pisang",
      "Tembakau",
    ],
    symptoms: [
      "Pada tanaman muda layu dimulai dari pucuk; pada tanaman tua dari daun bawah, lalu seluruh daun layu permanen.",
      "Daun yang layu TETAP HIJAU — kadang sedikit kekuningan. Inilah bedanya dengan kekeringan, yang menguningkan daun lebih dulu.",
      "Batang bagian bawah dan akar berubah kecokelatan; pangkal batang tampak cekung dan basah dengan garis hitam atau abu-abu.",
      "Bila pangkal batang dipijit, keluar lendir putih seperti air susu.",
      "Penyakit meledak pada musim hujan dan di lahan yang tergenang; di musim kemarau dengan drainase baik, serangannya jauh berkurang.",
    ],
    cause:
      "Bakteri tular tanah yang masuk lewat luka akar dan rimpang, lalu menyumbat pembuluh air. Bakteri ini dapat bertahan bertahun-tahun di dalam tanah dalam keadaan tidak aktif, dan bertahan pada sisa tanaman serta inang liar.",
    checkYourself:
      "Potong pangkal batang atau rimpang yang layu, celupkan potongannya ke gelas air bening. Bila dalam beberapa menit keluar cairan keruh seperti asap atau benang putih susu, itu Ralstonia. Bila tidak keluar apa pun, cari sebab lain — bisa busuk rimpang oleh jamur atau kekurangan air.",
    control: {
      cultural: [
        "Cabut dan musnahkan tanaman sakit beserta rimpangnya; jangan ditimbun di pinggir lahan, karena bakteri bertahan di tanah.",
        "Pergiliran tanaman dengan tanaman yang bukan inang Ralstonia; jangan menanam Zingiberaceae berturut-turut di petak yang sama.",
        "Perbaiki drainase dan buat bedengan tinggi supaya tidak ada genangan.",
        "Gunakan bibit dari tanaman induk sehat; sortasi rimpang sebelum tanam dan buang yang berbau atau berair.",
        "Bersihkan gulma dan tanaman inang liar di sekitar petak.",
      ],
      biological: [
        "Aplikasikan Trichoderma spp. dan Gliocladium spp. bersamaan dengan pemupukan dasar, sebagai agens antagonis.",
        "Perendaman bibit dalam larutan mikroba antagonis Pseudomonas fluorescens sebelum tanam, sesuai dosis anjuran.",
      ],
      chemical: [
        "Bakterisida sesuai anjuran sebagai alternatif terakhir — bukan langkah pertama.",
        "Karena penyakit ini sulit disembuhkan setelah gejala muncul, pencegahan lebih murah daripada pengobatan.",
      ],
    },
    lookAlike:
      "Mirip busuk rimpang oleh jamur, tetapi busuk rimpang berbau dan berair sedangkan layu bakteri mengeluarkan lendir susu tanpa bau menyengat. Juga mirip kekeringan — namun kekeringan menguningkan daun lebih dahulu dan pulih setelah disiram.",
    figures: ["daun-layu-hijau", "lendir-susu"],
    humanRisk:
      "Jangan mengonsumsi rimpang dari tanaman yang pernah layu. Rimpang yang terinfeksi pembusukan sekunder dan dapat mengandung jamur penghasil toksin.",
    citationIds: ["kementan-sop-kunyit-2022", "kementan-pedoman-budidaya-to"],
  },
  {
    id: "penggerek-rimpang",
    commonName: "Penggerek rimpang dan batang (Conogethes)",
    scientificName: "Conogethes punctiferalis",
    kind: "hama",
    hosts: [
      "Kunyit, jahe, temulawak, lempuyang, temukunci, kapulaga",
      "Jarak, mangga, kakao, kapas, rambutan, jagung",
    ],
    symptoms: [
      "Larva menggerek batang semu sampai ke rimpang; pada batang tampak lubang gerekan dan kotoran larva di sekitarnya.",
      "Pucuk menguning sedangkan bagian bawah masih hijau, lalu pucuk dan daun bawah mengering dan mati.",
      "Dalam satu rumpun, serangan dapat mencapai tiga sampai empat batang, sementara batang lain masih tampak sehat.",
      "Saat tanaman dibongkar, rimpang tampak seperti dikerat atau keropos berlubang — inilah tanda paling pasti.",
      "Serangan berat membuat tanaman layu dan kering, dengan rimpang keropos yang tidak layak panen.",
    ],
    cause:
      "Ngengat Crambidae yang larvanya hidup di dalam jaringan. Ia bisa bertahan pada banyak tanaman inang, sehingga lahan sekitar ikut menentukan.",
    checkYourself:
      "Bongkar satu rumpun yang pucuknya mengering. Bila rimpang berlubang dan di dalam lubang ada kotoran larva atau ulat, penggereklah penyebabnya. Bila rimpang utuh tetapi pangkal batang cekung basah dan berbau, itu busuk rimpang.",
    control: {
      cultural: [
        "Jangan menanam kunyit tumpang sari dengan kunyit atau Zingiberaceae lain — itu menumpuk inang hama ini.",
        "Sortasi rimpang sebelum tanam; buang rimpang yang berlubang atau berisi kotoran.",
        "Bongkar dan musnahkan rimpang yang terserang; jangan dibiarkan membusuk di petak.",
        "Sanitasi lahan secara rutin dan pergiliran tanaman.",
      ],
      biological: [
        "Jaga musuh alami tetap ada: penggunaan insektisida spektrum lebar justru membunuh musuh alami penggerek.",
      ],
      chemical: [
        "Insektisida sesuai dosis anjuran hanya bila serangan meluas; aplikasi pada permukaan tanah tidak menjangkau larva di dalam rimpang.",
      ],
    },
    lookAlike:
      "Mirip busuk rimpang oleh jamur. Bedanya: penggerek meninggalkan lubang dan kotoran larva, sedangkan busuk rimpang membuat jaringan berair dan berbau tanpa lubang.",
    figures: ["rimpang-berlubang", "pucuk-mengering"],
    humanRisk:
      "Rimpang yang sudah berlubang dan berisi kotoran larva jangan dijual atau dikonsumsi — pembusukan sekunder cepat menyusul.",
    citationIds: ["kementan-sop-kunyit-2022", "balittro-sambiloto"],
  },
  {
    id: "bercak-daun",
    commonName: "Bercak daun (Colletotrichum)",
    scientificName: "Colletotrichum capsici",
    kind: "penyakit",
    hosts: ["Kunyit, temulawak, jahe", "Kentang", "Cabai — jamur yang sama menyerang banyak tanaman"],
    symptoms: [
      "Bercak bulat berukuran 4–5 cm dengan tepi tidak beraturan, dikelilingi garis kekuningan; bagian tengahnya kering.",
      "Pada permukaan bercak terdapat bintik-bintik hitam tersusun melingkar menyerupai cincin — ini ciri paling khas.",
      "Bercak membesar sampai seluruh permukaan daun mengering dan layu; serangan berat membuat hampir semua daun rontok.",
      "Mulai menyerang tanaman pada umur 40–50 hari setelah tanam.",
      "Serangan berat terjadi pada musim hujan; di lahan dengan drainase baik penyakit kurang berkembang.",
    ],
    cause:
      "Jamur yang terbawa rimpang bibit dan menjadi sumber infeksi primer; penyebaran sekunder lewat angin, percikan air hujan, dan tanah. Jamur dapat bertahan pada sisa tanaman yang terinfeksi.",
    checkYourself:
      "Lihat bercak dari dekat. Bila ada bintik hitam tersusun cincin di tengah bercak, itu Colletotrichum. Bila bercaknya kecil-kecil tanpa cincin dan terjadi pada daun yang selalu basah, kemungkinan bercak bakteri.",
    control: {
      cultural: [
        "Gunakan bibit sehat dari daerah yang bebas penyakit; periksa rimpang benar-benar bersih.",
        "Jangan menanam kunyit berturut-turut pada lahan yang sama.",
        "Buang dan musnahkan daun yang terinfeksi; jangan biarkan sebagai sumber spora.",
        "Perbaiki drainase dan atur jarak tanam agar sirkulasi udara baik.",
        "Pergiliran tanaman dan tumpangsari dengan tanaman bukan inang.",
      ],
      biological: [
        "Trichoderma harzianum dan Trichoderma viride telah terbukti menekan kejadian penyakit.",
        "Ekstrak daun asoka atau ekstrak umbi bawang bombay dapat menekan infestasi pada tekanan penyakit rendah.",
      ],
      chemical: [
        "Perlakuan rimpang: rendam dalam larutan fungisida 30 menit, keringkan di tempat teduh sebelum tanam.",
        "Penyemprotan fungisida atau cairan kapur Bordo setiap satu-dua minggu bila gejala berlanjut.",
      ],
    },
    lookAlike:
      "Mirip karat daun (Puccinia) — karat muncul sebagai bintik bulat 1–6 mm berwarna cokelat kehitaman dengan serbuk kuning di permukaan bawah daun. Bercak Colletotrichum jauh lebih besar dan bercincin.",
    figures: ["bercak-bercincin"],
    humanRisk: null,
    citationIds: ["kementan-sop-kunyit-2022", "balittro-sambiloto"],
  },
  {
    id: "busuk-rimpang",
    commonName: "Busuk rimpang (Pythium dan Fusarium)",
    scientificName: "Pythium spp. dan Fusarium spp.",
    kind: "penyakit",
    hosts: ["Kunyit, jahe, temulawak", "Kencur"],
    symptoms: [
      "Rimpang membusuk, berair, dan berbau tidak sedap; warna berubah menjadi cokelat kehitaman.",
      "Tunas muda membusuk dan mengering; kulit rimpang keriput.",
      "Pertumbuhan tanaman kerdil dan tidak tegar, karena rimpang sudah rusak sebelum tunas berkembang.",
      "Sering muncul setelah tanah tergenang atau ditanami terlalu dalam.",
    ],
    cause:
      "Jamur tular tanah yang menyerang rimpang pada kondisi tanah terlalu lembap atau tergenang. Bahan tanam yang sudah terinfeksi menyimpan penyakit dari kebun sebelumnya.",
    checkYourself:
      "Bongkar rimpang yang pertumbuhannya kerdil. Bila jaringan lunak, berair, dan berbau tajam, itu busuk rimpang. Bila jaringan padat tetapi berlubang dengan kotoran larva, itu penggerek.",
    control: {
      cultural: [
        "Jaga drainase; jangan menanam di tanah yang tergenang.",
        "Jangan menanam terlalu dalam.",
        "Gunakan bibit sehat; rendam rimpang dalam larutan fungisida sebelum tanam dan keringkan di tempat teduh.",
        "Cabut dan musnahkan tanaman yang terserang, jangan dibiarkan di petak.",
        "Rotasi dengan tanaman bukan inang.",
      ],
      biological: ["Aplikasikan Trichoderma spp. pada media tanam dan bahan organik."],
      chemical: ["Fungisida sesuai anjuran bila serangan meluas; bahan tanam yang berbau dibuang lebih dulu."],
    },
    lookAlike:
      "Mirip layu bakteri tetapi tanpa lendir susu saat batang dipotong. Juga mirip serangan penggerek, yang meninggalkan lubang dan kotoran larva.",
    figures: ["rimpang-busuk"],
    humanRisk:
      "Rimpang berbau dan berair tidak boleh dipakai — baik segar maupun sebagai simplisia. Bau tajam menandakan pembusukan mikroba, bukan aroma khas kunyit.",
    citationIds: ["kementan-sop-kunyit-2022"],
  },
  {
    id: "karat-daun",
    commonName: "Karat daun",
    scientificName: "Puccinia sp.",
    kind: "penyakit",
    hosts: ["Kunyit, temulawak, jahe"],
    symptoms: [
      "Bintik bulat berukuran 1–6 mm berwarna cokelat kehitaman.",
      "Di sekeliling bintik terdapat jaringan berwarna cokelat kekuningan.",
      "Pada permukaan bawah daun ditemukan butir-butir halus berwarna kuning — itu uredospora cendawan.",
      "Serangan besar dapat menyebabkan kematian tanaman dan menggagalkan panen.",
    ],
    cause:
      "Jamur karat yang menyebar lewat spora terbawa angin dan percikan air. Kelembapan lingkungan yang tinggi mempercepat penyebaran.",
    checkYourself:
      "Balik daun. Bila ada serbuk kuning yang mudah tersapu di bagian bawah bintik, itu spora karat. Bercak Colletotrichum tidak bertepung dan jauh lebih besar.",
    control: {
      cultural: [
        "Atur kelembapan lingkungan tanam dan jaga jarak tanam agar daun cepat kering setelah hujan.",
        "Buang daun yang bergejala berat.",
      ],
      biological: ["Jaga sanitasi dan sirkulasi; karat sulit ditekan tanpa itu, apa pun bahan semprotnya."],
      chemical: ["Fungisida sesuai anjuran bila serangan meluas; bintik yang sudah berbutir tidak bisa dipulihkan."],
    },
    lookAlike:
      "Mirip bercak daun Colletotrichum, tetapi karat berukuran jauh lebih kecil dan berbutir, sedangkan bercak berukuran sentimeter dan bercincin.",
    figures: ["bercak-bercincin"],
    humanRisk: null,
    citationIds: ["kementan-sop-kunyit-2022"],
  },
];

export const PEST_BY_ID: Readonly<Record<string, PestGuide>> = Object.fromEntries(
  PEST_GUIDE.map((p) => [p.id, p]),
);

/**
 * Peta nama singkat yang dipakai `Agronomy.agronomyFor()` → id literasi.
 * Nama di `Agronomy` sengaja tetap manusiawi ("Layu bakteri"), sementara
 * literatur memakai id yang stabil.
 */
export const PEST_ID_BY_LABEL: Readonly<Record<string, string>> = {
  "Layu bakteri": "layu-bakteri",
  "Layu bakteri (Ralstonia)": "layu-bakteri",
  "Penggerek rimpang": "penggerek-rimpang",
  "Ulat rimpang": "penggerek-rimpang",
  "Penggerek batang": "penggerek-rimpang",
  "Bercak daun": "bercak-daun",
  "Busuk rimpang": "busuk-rimpang",
  "Karat daun": "karat-daun",
};

/** Literasi untuk satu label hama; `undefined` bila belum ditulis. */
export function guideForLabel(label: string): PestGuide | undefined {
  const first = label.split(" (")[0]!;
  const id = PEST_ID_BY_LABEL[first] ?? PEST_ID_BY_LABEL[label];
  return id ? PEST_BY_ID[id] : undefined;
}
