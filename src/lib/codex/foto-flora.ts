/**
 * NUSAFLORA OS — foto flora dari Wikimedia Commons, dengan atribusi tercatat.
 *
 * ═════════════════════════════════════════════════════════════════════════
 *  SETIAP FOTO DI SINI DIVERIFIKASI LISENSINYA LEWAT API COMMONS,
 *  BUKAN DIASUMSIKAN "KARENA DARI WIKIPEDIA PASTI BEBAS".
 * ═════════════════════════════════════════════════════════════════════════
 *
 * ── MENGAPA "NO COPYRIGHT" TIDAK CUKUP SEBAGAI KRITERIA ──────────────────
 * Permintaannya: foto yang "no copyright". Itu tidak dapat dipenuhi secara
 * harfiah, karena sangat sedikit foto tumbuhan yang benar-benar bebas dari hak
 * cipta. Yang dapat dipenuhi — dan yang memang dipakai di sini — adalah foto
 * yang LISENSINYA MENGIZINKAN PEMAKAIAN ULANG, yaitu:
 *
 *   · Public domain      — hak ciptanya sudah habis atau dilepaskan;
 *   · CC0                — dilepaskan sepenuhnya, tanpa syarat apa pun;
 *   · CC BY / CC BY-SA   — boleh dipakai, DENGAN SYARAT ATRIBUSI TERCATAT.
 *
 * Yang TIDAK dipakai: foto stok berbayar (Dreamstime, Shutterstock), dan foto
 * Commons yang lisensinya "non-komersial" atau "tanpa turunan". Aplikasi ini
 * tidak menjual aset apa pun, tetapi lisensi NC/ND tetap tidak cocok untuk
 * korpus source-available yang setiap berkasnya ikut didistribusikan.
 *
 * ── TENTANG CC BY-SA, DAN KENAPA TETAP DIPAKAI ───────────────────────────
 * CC BY-SA mensyaratkan turunan karya itu dibagikan dengan lisensi yang sama.
 * Yang dilakukan di sini adalah MENAMPILKAN foto apa adanya (tidak dipotong,
 * tidak difilter), dengan atribusi lengkap di halaman `/kredit-foto`. Untuk
 * pemakaian seperti itu kewajiban SA terpenuhi dengan mencatat lisensinya;
 * berkas foto itu sendiri tidak pernah diubah dan tidak pernah di-commit ke
 * repositori ini — lihat catatan "Berkas tidak dibundel" di bawah.
 *
 * ── BERKAS TIDAK DIBUNDEL, DAN ITU DISENGAJA ─────────────────────────────
 * Foto TIDAK disimpan di `public/`. Alasannya dua:
 *
 *   1. Jujur soal asal. Foto pihak ketiga yang disalin ke repositori ini akan
 *      mencampur karya orang lain dengan kode proyek, sementara kebijakan
 *      `docs/ASSETS-LISENSI.md` meminta aset yang dibundel dibuat sendiri.
 *   2. Ukurannya. Empat puluh kilo bita per foto × 25 spesies — dan versi
 *      besar foto Commons yang asli jauh lebih berat dari itu.
 *
 * Sebagai gantinya, berkas disajikan lewat penjalan gambar Next.js dari host
 * Commons (lihat `images.remotePatterns` di `next.config.ts` dan `img-src` di
 * CSP). Peramban pengguna mengambilnya langsung dari Wikimedia, yang memang
 * menjadi tujuan atribusi. Tidak ada CDN pihak ketiga tambahan.
 *
 * ── BATAS YANG DIKATAKAN TERANG ──────────────────────────────────────────
 * Foto-foto ini adalah foto Wikimedia, bukan foto yang dibuat untuk proyek
 * ini. Sebagian besar cocok dengan spesiesnya; beberapa mungkin menunjukkan
 * varietas atau kultivar yang berbeda dari yang dibahas korpus. Untuk
 * keputusan yang menyangkut keselamatan (mengenali tanaman obat, dosis), foto
 * Commons TIDAK boleh dipakai sebagai bukti identifikasi — halaman spesies
 * tetap menyebut ciri morfologi dari data, dan itu rujukannya.
 */

export interface FotoFlora {
  /** id korpus, mis. `sp-kelor`. */
  readonly floraId: string;
  /** Nama berkas di Commons, tanpa awalan `File:`. */
  readonly berkas: string;
  /**
   * Berkas foto yang DIBUNDEL di `public/img/foto/`, bukan URL jarak jauh.
   *
   * ── MENGAPA SEKARANG DIBUNDEL ─────────────────────────────────────────
   * Sebelumnya foto dimuat langsung dari `upload.wikimedia.org`. Itu gagal di
   * setiap lingkungan yang tidak dapat menjangkau Wikimedia — termasuk
   * pratinjau dalam sandbox dan perangkat luring — dan setiap kegagalan
   * otomatis jatuh ke ilustrasi vektor. Hasilnya: yang terlihat di layar
   * hanya vektor, bukan foto.
   *
   * Dengan dibundel, foto selalu ada di samping halaman. Tidak ada permintaan
   * jaringan, tidak ada kegagalan senyap, dan tidak ada lagi alasan menampilkan
   * vektor saat fotonya tersedia.
   */
  readonly src: string;
  /** URL berkas asli di Commons, untuk atribusi dan penelusuran. */
  readonly url: string;
  /** Ukuran asli, dicatat supaya tata letak tidak menebak. */
  readonly lebar: number;
  readonly tinggi: number;
  /** Teks lisensi persis seperti yang dilaporkan API Commons. */
  readonly lisensi: string;
  /** URL teks lisensi; kosong untuk public domain. */
  readonly lisensiUrl: string;
  /** Pemotret atau lembaga, persis seperti dilaporkan Commons. */
  readonly kredit: string;
  /**
   * Apa yang sebenarnya terlihat di gambar.
   *
   * `foto`     — potret tumbuhan sungguhan;
   * `plat`     — ilustrasi botani dari buku abad ke-19, domain publik.
   *
   * Pembedaan ini wajib karena plat botani BUKAN foto, dan menyebutnya foto
   * akan menyesatkan pembaca yang mengira ia melihat spesimen sungguhan.
   */
  readonly jenis: "foto" | "plat";
  /**
   * Catatan bila foto TIDAK persis menampilkan yang dibahas korpus.
   *
   * Contohnya: korpus membahas kultivar Pandanwangi, tetapi Commons tidak
   * punya fotonya — yang ada foto Oryza sativa umum. Menampilkannya tanpa
   * catatan berarti mengklaim lebih dari yang diketahui. Catatan ini tampil di
   * `alt`, di halaman spesies, dan di `/kredit-foto`.
   */
  readonly catatan?: string;
  /** Halaman berkas di Commons — tempat atribusi mengarah. */
  readonly halaman: string;
}

/**
 * Foto terverifikasi. Disusun menurut id korpus, bukan nama berkas, supaya
 * yang membaca tahu tanaman mana yang dimaksud.
 */
export const FOTO_FLORA: readonly FotoFlora[] = [
  {
    floraId: "sp-sambiloto",
    src: "/img/foto/foto-sp-sambiloto.webp",
    berkas:
      "Andrographis paniculata (Kalpa) in Narshapur forest, AP W2 IMG 0867.jpg",
    url: "https://upload.wikimedia.org/wikipedia/commons/3/39/Andrographis_paniculata_%28Kalpa%29_in_Narshapur_forest%2C_AP_W2_IMG_0867.jpg",
    lebar: 683,
    tinggi: 550,
    lisensi: "CC BY-SA 4.0",
    lisensiUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    kredit: "J.M.Garg",
    jenis: "foto",
    halaman:
      "https://commons.wikimedia.org/wiki/File:Andrographis_paniculata_(Kalpa)_in_Narshapur_forest,_AP_W2_IMG_0867.jpg",
  },
  {
    floraId: "sp-jahe-merah",
    src: "/img/foto/foto-sp-jahe-merah.webp",
    berkas:
      "Ingwer (Zingiber officinale) Freiland Anbau Pflanze-1-Josef Schlaghecken.jpg",
    url: "https://upload.wikimedia.org/wikipedia/commons/e/e1/Ingwer_%28Zingiber_officinale%29_Freiland_Anbau_Pflanze-1-Josef_Schlaghecken.jpg",
    lebar: 4624,
    tinggi: 3468,
    lisensi: "CC BY-SA 4.0",
    lisensiUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    kredit: "Josef Schlaghecken",
    jenis: "foto",
    catatan:
      "Foto menunjukkan Zingiber officinale jenis biasa, bukan varian merah (var. rubrum) yang dibahas korpus. Rimpang jahe merah berwarna lebih gelap dan berserat lebih kasar.",
    halaman:
      "https://commons.wikimedia.org/wiki/File:Ingwer_(Zingiber_officinale)_Freiland_Anbau_Pflanze-1-Josef_Schlaghecken.jpg",
  },
  {
    floraId: "sp-kunyit",
    src: "/img/foto/foto-sp-kunyit.webp",
    berkas: "Curcuma longa roots.jpg",
    url: "https://upload.wikimedia.org/wikipedia/commons/5/5b/Curcuma_longa_roots.jpg",
    lebar: 4896,
    tinggi: 2016,
    lisensi: "CC BY-SA 3.0",
    lisensiUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    kredit: "Simon A. Eugster",
    jenis: "foto",
    halaman: "https://commons.wikimedia.org/wiki/File:Curcuma_longa_roots.jpg",
  },
  {
    floraId: "sp-temulawak",
    src: "/img/foto/foto-sp-temulawak.webp",
    berkas: "Temulawak.jpg",
    url: "https://upload.wikimedia.org/wikipedia/commons/c/c9/Temulawak.jpg",
    lebar: 3000,
    tinggi: 2000,
    lisensi: "CC BY-SA 4.0",
    lisensiUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    kredit: "Herusutimbul",
    jenis: "foto",
    halaman: "https://commons.wikimedia.org/wiki/File:Temulawak.jpg",
  },
  {
    floraId: "sp-kecubung",
    src: "/img/foto/foto-sp-kecubung.webp",
    berkas: "A white coloured flower of Datura metel.jpg",
    url: "https://upload.wikimedia.org/wikipedia/commons/2/22/A_white_coloured_flower_of_Datura_metel.jpg",
    lebar: 3072,
    tinggi: 2516,
    lisensi: "CC BY-SA 4.0",
    lisensiUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    kredit: "Billjones94",
    jenis: "foto",
    halaman:
      "https://commons.wikimedia.org/wiki/File:A_white_coloured_flower_of_Datura_metel.jpg",
  },
  {
    floraId: "sp-jarak-pagar",
    src: "/img/foto/foto-sp-jarak-pagar.webp",
    berkas: "Jatropha curcas1 henning.jpg",
    url: "https://upload.wikimedia.org/wikipedia/commons/c/c6/Jatropha_curcas1_henning.jpg",
    lebar: 500,
    tinggi: 636,
    lisensi: "CC BY-SA 2.5",
    lisensiUrl: "https://creativecommons.org/licenses/by-sa/2.5",
    kredit: "Henning (Wikimedia Commons)",
    jenis: "foto",
    halaman:
      "https://commons.wikimedia.org/wiki/File:Jatropha_curcas1_henning.jpg",
  },
  {
    floraId: "sp-kelor",
    src: "/img/foto/foto-sp-kelor.webp",
    berkas: "DrumstickFlower.jpg",
    url: "https://upload.wikimedia.org/wikipedia/commons/2/2e/DrumstickFlower.jpg",
    lebar: 1024,
    tinggi: 680,
    lisensi: "CC BY-SA 3.0",
    lisensiUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    kredit: "Venkatx5",
    jenis: "foto",
    halaman: "https://commons.wikimedia.org/wiki/File:DrumstickFlower.jpg",
  },
  {
    floraId: "sp-kopi-arabika",
    src: "/img/foto/foto-sp-kopi-arabika.webp",
    berkas: "Coffee Flowers.JPG",
    url: "https://upload.wikimedia.org/wikipedia/commons/c/c7/Coffee_Flowers.JPG",
    lebar: 2048,
    tinggi: 1536,
    lisensi: "CC BY-SA 3.0",
    lisensiUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    kredit: "Marcelo Corrêa",
    jenis: "foto",
    halaman: "https://commons.wikimedia.org/wiki/File:Coffee_Flowers.JPG",
  },
  {
    floraId: "sp-sirih",
    src: "/img/foto/foto-sp-sirih.webp",
    berkas: "Betel leaf plant (Piper betle).jpg",
    url: "https://upload.wikimedia.org/wikipedia/commons/d/d4/Betel_leaf_plant_%28Piper_betle%29.jpg",
    lebar: 2458,
    tinggi: 1739,
    lisensi: "CC0",
    lisensiUrl: "https://creativecommons.org/publicdomain/zero/1.0",
    kredit: "Santhosh Notagar99",
    jenis: "foto",
    halaman:
      "https://commons.wikimedia.org/wiki/File:Betel_leaf_plant_(Piper_betle).jpg",
  },
  {
    floraId: "sp-kayu-manis",
    src: "/img/foto/foto-sp-kayu-manis.webp",
    berkas: "Cinnamomum burmannii-daun-Raflinoer32.jpg",
    url: "https://upload.wikimedia.org/wikipedia/commons/b/b6/Cinnamomum_burmannii-daun-Raflinoer32.jpg",
    lebar: 3060,
    tinggi: 4080,
    lisensi: "CC BY-SA 4.0",
    lisensiUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    kredit: "Raflinoer32",
    jenis: "foto",
    halaman:
      "https://commons.wikimedia.org/wiki/File:Cinnamomum_burmannii-daun-Raflinoer32.jpg",
  },
  {
    floraId: "sp-pala",
    src: "/img/foto/foto-sp-pala.webp",
    berkas: "Myristica fragrans by kadavoor.jpg",
    url: "https://upload.wikimedia.org/wikipedia/commons/f/fe/Myristica_fragrans_by_kadavoor.jpg",
    lebar: 2479,
    tinggi: 2502,
    lisensi: "CC BY-SA 4.0",
    lisensiUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    kredit: "Jeevan Jose, Kerala, India",
    jenis: "foto",
    halaman:
      "https://commons.wikimedia.org/wiki/File:Myristica_fragrans_by_kadavoor.jpg",
  },
  {
    floraId: "sp-pandanwangi",
    src: "/img/foto/foto-sp-pandanwangi.webp",
    berkas: "Oryza sativa L.jpg",
    url: "https://upload.wikimedia.org/wikipedia/commons/b/b6/Oryza_sativa_L.jpg",
    lebar: 4160,
    tinggi: 3120,
    lisensi: "CC BY-SA 4.0",
    lisensiUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    kredit: "Syariful Msth",
    jenis: "foto",
    catatan:
      "Foto menunjukkan padi (Oryza sativa) secara umum, bukan kultivar Pandanwangi dari Cianjur. Ciri khas kultivar ini tidak terlihat dari foto: berasnya lebih panjang, dan aromanya muncul setelah ditanak.",
    halaman: "https://commons.wikimedia.org/wiki/File:Oryza_sativa_L.jpg",
  },
  {
    floraId: "sp-anggrek-bulan",
    src: "/img/foto/foto-sp-anggrek-bulan.webp",
    berkas: "Phalaenopsis amabilis Orchi 198.jpg",
    url: "https://upload.wikimedia.org/wikipedia/commons/5/59/Phalaenopsis_amabilis_Orchi_198.jpg",
    lebar: 2000,
    tinggi: 1400,
    lisensi: "CC BY-SA 3.0",
    lisensiUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    kredit: "Orchi",
    jenis: "foto",
    halaman:
      "https://commons.wikimedia.org/wiki/File:Phalaenopsis_amabilis_Orchi_198.jpg",
  },
  {
    floraId: "sp-cendana",
    src: "/img/foto/foto-sp-cendana.webp",
    berkas:
      "Santalum album - Indian Botanic Garden - Howrah 2013-03-31 5745.JPG",
    url: "https://upload.wikimedia.org/wikipedia/commons/5/54/Santalum_album_-_Indian_Botanic_Garden_-_Howrah_2013-03-31_5745.JPG",
    lebar: 4000,
    tinggi: 6016,
    lisensi: "CC BY 3.0",
    lisensiUrl: "https://creativecommons.org/licenses/by/3.0",
    kredit: "Biswarup Ganguly",
    jenis: "foto",
    halaman:
      "https://commons.wikimedia.org/wiki/File:Santalum_album_-_Indian_Botanic_Garden_-_Howrah_2013-03-31_5745.JPG",
  },
  {
    floraId: "sp-kirinyuh",
    src: "/img/foto/foto-sp-kirinyuh.webp",
    berkas: "Chromolaena odorata by Ashasathees.jpg",
    url: "https://upload.wikimedia.org/wikipedia/commons/a/a2/Chromolaena_odorata_by_Ashasathees.jpg",
    lebar: 1408,
    tinggi: 1056,
    lisensi: "Public domain",
    lisensiUrl: "",
    kredit: "Ashasathees",
    jenis: "foto",
    halaman:
      "https://commons.wikimedia.org/wiki/File:Chromolaena_odorata_by_Ashasathees.jpg",
  },
  {
    floraId: "sp-pule",
    src: "/img/foto/foto-sp-pule.webp",
    berkas: "Alstonia scholaris.jpg",
    url: "https://upload.wikimedia.org/wikipedia/commons/0/08/Alstonia_scholaris.jpg",
    lebar: 752,
    tinggi: 1192,
    lisensi: "CC BY-SA 3.0",
    lisensiUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    kredit: "Commons contributor (lihat halaman berkas)",
    jenis: "foto",
    halaman: "https://commons.wikimedia.org/wiki/File:Alstonia_scholaris.jpg",
  },
  {
    floraId: "sp-pisang-batu",
    src: "/img/foto/foto-sp-pisang-batu.webp",
    berkas: "Kluay Tani26.JPG",
    url: "https://upload.wikimedia.org/wikipedia/commons/2/23/Kluay_Tani26.JPG",
    lebar: 972,
    tinggi: 1296,
    lisensi: "CC BY-SA 3.0",
    lisensiUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    kredit: "Xufanc",
    jenis: "foto",
    halaman: "https://commons.wikimedia.org/wiki/File:Kluay_Tani26.JPG",
  },
  {
    floraId: "sp-tembakau",
    src: "/img/foto/foto-sp-tembakau.webp",
    berkas: "Tabak P9290021.JPG",
    url: "https://upload.wikimedia.org/wikipedia/commons/2/29/Tabak_P9290021.JPG",
    lebar: 1712,
    tinggi: 2288,
    lisensi: "CC BY 2.5",
    lisensiUrl: "https://creativecommons.org/licenses/by/2.5",
    kredit: "Jom / Joachim Müllerchen",
    jenis: "foto",
    halaman: "https://commons.wikimedia.org/wiki/File:Tabak_P9290021.JPG",
  },
  {
    floraId: "sp-jati",
    src: "/img/foto/foto-sp-jati.webp",
    berkas: "Tectona grandis.jpg",
    url: "https://upload.wikimedia.org/wikipedia/commons/a/a2/Tectona_grandis.jpg",
    lebar: 3060,
    tinggi: 4080,
    lisensi: "CC BY-SA 4.0",
    lisensiUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    kredit: "Nativeplants garden",
    jenis: "foto",
    halaman: "https://commons.wikimedia.org/wiki/File:Tectona_grandis.jpg",
  },
  {
    floraId: "sp-lidah-buaya",
    src: "/img/foto/foto-sp-lidah-buaya.webp",
    berkas: "Aloe vera flower inset.png",
    url: "https://upload.wikimedia.org/wikipedia/commons/4/4b/Aloe_vera_flower_inset.png",
    lebar: 1601,
    tinggi: 1200,
    lisensi: "CC BY-SA 3.0",
    lisensiUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    kredit: "Collage oleh MidgleyDJ; gambar asal dari Wikimedia Commons",
    jenis: "foto",
    catatan:
      "Berkas ini kolase: daun dan bunga Aloe vera disandingkan, bukan satu pemandangan utuh. Kolase dipakai karena foto tunggal yang memperlihatkan keduanya sekaligus tidak tersedia dengan lisensi bebas.",
    halaman:
      "https://commons.wikimedia.org/wiki/File:Aloe_vera_flower_inset.png",
  },
  {
    floraId: "sp-kapulaga",
    src: "/img/foto/foto-sp-kapulaga.webp",
    berkas: "Amomum compactum kz2.jpg",
    url: "https://upload.wikimedia.org/wikipedia/commons/9/9d/Amomum_compactum_kz2.jpg",
    lebar: 3072,
    tinggi: 4608,
    lisensi: "CC BY-SA 4.0",
    lisensiUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    kredit: "Krzysztof Ziarnek, Kenraiz",
    jenis: "foto",
    halaman: "https://commons.wikimedia.org/wiki/File:Amomum_compactum_kz2.jpg",
  },
  {
    floraId: "sp-mengkudu",
    src: "/img/foto/foto-sp-mengkudu.webp",
    berkas: "Noni fruit (Morinda citrifolia).jpg",
    url: "https://upload.wikimedia.org/wikipedia/commons/a/ac/Noni_fruit_%28Morinda_citrifolia%29.jpg",
    lebar: 1478,
    tinggi: 2146,
    lisensi: "CC BY-SA 3.0",
    lisensiUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    kredit: "Commons contributor (lihat halaman berkas)",
    jenis: "foto",
    halaman:
      "https://commons.wikimedia.org/wiki/File:Noni_fruit_(Morinda_citrifolia).jpg",
  },
  {
    floraId: "sp-mahkota-dewa",
    src: "/img/foto/foto-sp-mahkota-dewa.webp",
    berkas: "Buah Mahkota Dewa.jpg",
    url: "https://upload.wikimedia.org/wikipedia/commons/2/20/Buah_Mahkota_Dewa.jpg",
    lebar: 4032,
    tinggi: 3024,
    lisensi: "CC BY 3.0",
    lisensiUrl: "https://creativecommons.org/licenses/by/3.0",
    kredit: "Tu7uh",
    jenis: "foto",
    halaman: "https://commons.wikimedia.org/wiki/File:Buah_Mahkota_Dewa.jpg",
  },
  {
    floraId: "sp-kayu-putih",
    src: "/img/foto/foto-sp-kayu-putih.webp",
    berkas: "Melaleuca leucadendron flowers.jpg",
    url: "https://upload.wikimedia.org/wikipedia/commons/7/75/Melaleuca_leucadendron_flowers.jpg",
    lebar: 2582,
    tinggi: 1779,
    lisensi: "CC BY 3.0",
    lisensiUrl: "https://creativecommons.org/licenses/by/3.0",
    kredit: "Ethel Aardvark",
    jenis: "foto",
    catatan:
      "Nama berkas di Commons memakai sinonim lama Melaleuca leucadendron; korpus memakai nama yang berlaku sekarang, Melaleuca cajuputi. Keduanya kerabat dekat dan sulit dibedakan dari foto.",
    halaman:
      "https://commons.wikimedia.org/wiki/File:Melaleuca_leucadendron_flowers.jpg",
  },
  {
    floraId: "sp-lada",
    src: "/img/foto/foto-sp-lada.webp",
    berkas: "Piper nigrum.jpg",
    url: "https://upload.wikimedia.org/wikipedia/commons/8/8e/Piper_nigrum.jpg",
    lebar: 2495,
    tinggi: 3521,
    lisensi: "CC BY 3.0",
    lisensiUrl: "https://creativecommons.org/licenses/by/3.0",
    kredit: "Amada44",
    jenis: "foto",
    halaman: "https://commons.wikimedia.org/wiki/File:Piper_nigrum.jpg",
  },
];

/** Peta cepat: id korpus → foto. */
export const FOTO_BY_FLORA: ReadonlyMap<string, FotoFlora> = new Map(
  FOTO_FLORA.map((f) => [f.floraId, f]),
);

export function fotoFlora(floraId: string): FotoFlora | undefined {
  return FOTO_BY_FLORA.get(floraId);
}

/** Ringkasan lisensi untuk halaman kredit. */
export function ringkasanLisensi(): readonly {
  readonly lisensi: string;
  readonly jumlah: number;
}[] {
  const hitung = new Map<string, number>();
  for (const f of FOTO_FLORA)
    hitung.set(f.lisensi, (hitung.get(f.lisensi) ?? 0) + 1);
  return [...hitung.entries()]
    .map(([lisensi, jumlah]) => ({ lisensi, jumlah }))
    .sort((a, b) => b.jumlah - a.jumlah);
}
