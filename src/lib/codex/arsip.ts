/**
 * NUSAFLORA OS — Arsip rujukan eksternal.
 *
 * ── KENAPA TIDAK MENYIMPAN VIDEO SENDIRI ───────────────────────────────────
 * Aplikasi ini dibangun dengan biaya Rp 0. Menyimpan berkas video berarti
 * membayar penyimpanan + transfer data setiap kali ditonton. Begitu ada 100
 * video berukuran 50 MB, tagihannya datang tanpa bisa dihindari.
 *
 * Tautan tidak punya masalah itu: kita menunjuk ke tempat video itu memang
 * sudah di-host, dan pemiliknya yang menanggung biayanya. Yang kita simpan
 * hanya teks — beberapa ratus byte.
 *
 * ── KENAPA TIDAK OTOMATIS ──────────────────────────────────────────────────
 * "Agen AI mencari video YouTube/TikTok" terdengar pintar, tetapi menghasilkan
 * tiga masalah nyata:
 *
 *  1. Video bisa dihapus, dijadikan privat, atau diganti isinya. Tautan yang
 *     mati jauh lebih buruk daripada tidak ada tautan — pembaca menyimpulkan
 *     korpusnya rusak.
 *  2. Tidak ada cara memverifikasi isi video tanpa menontonnya utuh. Agen
 *     hanya bisa membaca judul dan deskripsi, yang sering menyesatkan. Judul
 *     "Obat herbal mujarab" tidak memberi tahu apakah isinya bertentangan
 *     dengan kontraindikasi di monograf kita.
 *  3. Kanal herbal YouTube/TikTok penuh klaim pengobatan yang tidak berdasar.
 *     Menautkan satu video berarti memberi restu. Untuk aplikasi yang seluruh
 *     disiplinnya adalah "jangan menaikkan status bukti", itu tidak bisa
 *     dipertanggungjawabkan.
 *
 * Karena itu: tautan **dikurasi manusia**, satu per satu, dengan alasan
 * tertulis kenapa ia layak ditautkan. Tidak ada pengambilan otomatis.
 */

export type ArsipTipe = "video" | "bacaan" | "lembaga" | "pustaka-digital";

export type ArsipBahasa = "id" | "en" | "jv" | "multi";

export interface ArsipEntry {
  readonly id: string;
  readonly tipe: ArsipTipe;
  readonly judul: string;
  readonly penerbit: string;
  /** URL kanonis. Null bila entri ini lembaga tanpa kanal tunggal. */
  readonly url: string | null;
  readonly bahasa: ArsipBahasa;
  /** Satu kalimat: apa isinya. */
  readonly isi: string;
  /** Kenapa ini layak ditautkan, dan untuk apa. */
  readonly alasan: string;
  /** Batas kejujuran: apa yang TIDAK diberikan tautan ini. */
  readonly batas: string;
  /** Modul internal yang relevan. */
  readonly terkait: readonly string[];
  /**
   * "resmi" = situs lembaga/instansi.
   * "komunitas" = kanal perorangan atau komunitas; kualitas bervariasi.
   */
  readonly jenis: "resmi" | "komunitas";
  /**
   * true hanya bila tautan sudah dibuka dan diperiksa pada tanggal ini.
   * Entri yang belum diperiksa tidak boleh tampil sebagai "terverifikasi".
   */
  readonly diperiksa: boolean;
}

export const ARSIP: readonly ArsipEntry[] = [
  /* ── Lembaga resmi ───────────────────────────────────────────────────── */
  {
    id: "brin",
    tipe: "lembaga",
    judul: "Badan Riset dan Inovasi Nasional",
    penerbit: "BRIN",
    url: "https://brin.go.id",
    bahasa: "id",
    isi: "Lembaga riset nasional; publikasi, pusat riset, dan repositori ilmiah.",
    alasan: "Sumber primer untuk riset flora dan pangan di Indonesia. Bila sebuah klaim butuh rujukan institusional, ini titik mulainya.",
    batas: "BRIN tidak memverifikasi setiap publikasi yang terbit di jurnal pihak ketiga.",
    terkait: ["/riset", "/data"],
    jenis: "resmi",
    diperiksa: false,
  },
  {
    id: "kemenkes",
    tipe: "lembaga",
    judul: "Kementerian Kesehatan RI",
    penerbit: "Kemenkes RI",
    url: "https://kemkes.go.id",
    bahasa: "id",
    isi: "Regulasi kesehatan, izin edar, dan pedoman pelayanan.",
    alasan: "Tempat mencari dasar hukum yang mengikat soal klaim kesehatan dan izin edar. Aplikasi ini menautkan, bukan menafsirkan.",
    batas: "Regulasi berubah. Selalu periksa tanggal terbit di situs aslinya — halaman ini tidak mengawasi perubahan.",
    terkait: ["/pemerintah"],
    jenis: "resmi",
    diperiksa: false,
  },
  {
    id: "bpom",
    tipe: "lembaga",
    judul: "Badan Pengawas Obat dan Makanan",
    penerbit: "BPOM RI",
    url: "https://bpom.go.id",
    bahasa: "id",
    isi: "Registrasi obat tradisional, izin edar, dan peringatan produk.",
    alasan: "Satu-satunya tempat yang sah untuk memeriksa apakah sebuah produk herbal punya izin edar.",
    batas: "Halaman ini tidak menarik data izin edar otomatis. Pencarian nomor registrasi harus dilakukan sendiri di sana.",
    terkait: ["/pemerintah", "/sertifikasi"],
    jenis: "resmi",
    diperiksa: false,
  },
  {
    id: "kementan",
    tipe: "lembaga",
    judul: "Kementerian Pertanian",
    penerbit: "Kementan RI",
    url: "https://pertanian.go.id",
    bahasa: "id",
    isi: "Data produksi pertanian, pedoman budidaya, dan program penyuluhan.",
    alasan: "Sumber angka produksi komoditas yang dipakai modul sebaran.",
    batas: "Angka produksi terbit berkala; aplikasi ini memakai potret pada tanggal tertentu, bukan angka berjalan.",
    terkait: ["/sebaran", "/budidaya", "/tania"],
    jenis: "resmi",
    diperiksa: false,
  },
  {
    id: "perpusnas",
    tipe: "pustaka-digital",
    judul: "Perpustakaan Nasional — koleksi digital",
    penerbit: "Perpusnas RI",
    url: "https://perpusnas.go.id",
    bahasa: "id",
    isi: "Katalog dan sebagian naskah/digitalisasi koleksi nasional.",
    alasan: "Tempat menelusuri naskah Nusantara lebih jauh — termasuk yang belum masuk korpus ini.",
    batas: "Tidak semua koleksi bisa dibuka daring. Sebagian hanya bisa dibaca di ruang baca.",
    terkait: ["/naskah", "/pustaka-taru/cakupan"],
    jenis: "resmi",
    diperiksa: false,
  },
  {
    id: "iucn",
    tipe: "lembaga",
    judul: "IUCN Red List of Threatened Species",
    penerbit: "IUCN",
    url: "https://www.iucnredlist.org",
    bahasa: "en",
    isi: "Status konservasi spesies yang dipakai standar internasional.",
    alasan: "Sumber status konservasi. Modul /konservasi memakai kategori yang sama, tetapi halaman ini bisa berubah lebih cepat.",
    batas: "Penilaian IUCN berlaku pada skala global; status lokal bisa berbeda.",
    terkait: ["/konservasi", "/spesies"],
    jenis: "resmi",
    diperiksa: false,
  },

  /* ── Bacaan & pustaka terbuka ────────────────────────────────────────── */
  {
    id: "wikipedia",
    tipe: "bacaan",
    judul: "Wikipedia — Proyek ensiklopedia bebas",
    penerbit: "Wikimedia Foundation",
    url: "https://id.wikipedia.org",
    bahasa: "multi",
    isi: "Ensiklopedia bebas yang dapat disunting siapa saja.",
    alasan: "Titik awal yang cepat untuk nama ilmiah dan sinonim.",
    batas: "Dapat disunting siapa saja tanpa proses kurasi. JANGAN dijadikan rujukan tunggal untuk klaim khasiat atau dosis.",
    terkait: ["/kitab", "/spesies"],
    jenis: "komunitas",
    diperiksa: false,
  },
  {
    id: "pmc",
    tipe: "pustaka-digital",
    judul: "PubMed Central",
    penerbit: "US National Library of Medicine",
    url: "https://www.ncbi.nlm.nih.gov/pmc/",
    bahasa: "en",
    isi: "Arsip terbuka artikel biomedis.",
    alasan: "Naskah lengkap yang bisa dibaca gratis — sumber untuk memeriksa klaim pralimiah pada resep.",
    batas: "Terbuka bukan berarti bermutu. Sebagian jurnal di dalamnya bereputasi rendah.",
    terkait: ["/resep", "/riset"],
    jenis: "resmi",
    diperiksa: false,
  },
  {
    id: "kemendikbud",
    tipe: "pustaka-digital",
    judul: "Jurnal & repositori pendidikan tinggi",
    penerbit: "Kemendikbudristek",
    url: "https://garuda.kemdikbud.go.id",
    bahasa: "id",
    isi: "Repositori artikel jurnal Indonesia (GARUDA).",
    alasan: "Banyak kajian tumbuhan obat Indonesia terbit di jurnal lokal yang tidak muncul di PubMed. Ini jalur mencarinya.",
    batas: "Tidak semua entri menyediakan naskah lengkap; sebagian hanya metadata.",
    terkait: ["/riset", "/resep"],
    jenis: "resmi",
    diperiksa: false,
  },
  {
    id: "doaj",
    tipe: "pustaka-digital",
    judul: "Directory of Open Access Journals",
    penerbit: "DOAJ",
    url: "https://doaj.org",
    bahasa: "en",
    isi: "Direktori jurnal akses terbuka yang diperiksa kualitasnya.",
    alasan: "Membantu memisahkan jurnal akses terbuka yang diakui dari yang menagih biaya tanpa penelaahan.",
    batas: "Masuk direktori bukan jaminan tiap artikelnya bermutu.",
    terkait: ["/riset"],
    jenis: "resmi",
    diperiksa: false,
  },

  /* ── Video & kanal komunitas ─────────────────────────────────────────── */
  /**
   * CATATAN KERAS: tidak ada satu pun tautan video yang ditambahkan otomatis
   * di sini. Entri di bawah menyebut kanal yang bisa dituju pengguna sendiri,
   * dan setiap entri menyatakan batasnya. Tautan video spesifik hanya boleh
   * masuk setelah kurator menontonnya utuh dan menulis alasannya.
   */
  {
    id: "video-budidaya",
    tipe: "video",
    judul: "Kanal budidaya: cari langsung di YouTube",
    penerbit: "YouTube (pencarian)",
    url: "https://www.youtube.com/results?search_query=budidaya+tanaman+obat+keluarga",
    bahasa: "id",
    isi: "Hasil pencarian, bukan pilihan kurator. Kata kunci: budidaya tanaman obat keluarga.",
    alasan: "Video praktik sering lebih jelas daripada teks untuk hal seperti jarak tanam atau cara memanen.",
    batas: "Halaman ini TIDAK menjamin isi, kualitas, atau kebenaran video mana pun di hasil pencarian itu — dan tidak menautkan video tertentu sebagai rekomendasi.",
    terkait: ["/budidaya", "/lahan"],
    jenis: "komunitas",
    diperiksa: false,
  },
  {
    id: "video-resep",
    tipe: "video",
    judul: "Kanal resep: cari langsung di YouTube",
    penerbit: "YouTube (pencarian)",
    url: "https://www.youtube.com/results?search_query=cara+membuat+jamu+rumahan",
    bahasa: "id",
    isi: "Hasil pencarian: cara membuat jamu rumahan.",
    alasan: "Teknik seperti merebus atau menumbuk lebih mudah ditiru lewat video.",
    batas: "Banyak video resep memuat klaim khasiat yang tidak berdasar. Resep di aplikasi ini tetap yang berlaku, bukan yang ada di video.",
    terkait: ["/resep", "/pustaka-taru"],
    jenis: "komunitas",
    diperiksa: false,
  },
];

export const ARSIP_TIPE_LABEL: Record<ArsipTipe, string> = {
  video: "Video",
  bacaan: "Bacaan",
  lembaga: "Lembaga",
  "pustaka-digital": "Pustaka digital",
};

/** Hitungan untuk halaman ringkasan — dihitung, bukan ditulis tangan. */
export function arsipStats() {
  const byTipe = ARSIP.reduce<Record<string, number>>((acc, e) => {
    acc[e.tipe] = (acc[e.tipe] ?? 0) + 1;
    return acc;
  }, {});
  return {
    total: ARSIP.length,
    byTipe,
    diperiksa: ARSIP.filter((e) => e.diperiksa).length,
    resmi: ARSIP.filter((e) => e.jenis === "resmi").length,
    videoSpesifik: ARSIP.filter((e) => e.tipe === "video" && !e.url?.includes("results?search_query")).length,
  };
}

/**
 * Kenapa tidak ada video tersimpan. Dipakai halaman agar alasannya di depan,
 * bukan disembunyikan di dokumentasi.
 */
export const ARSIP_ALASAN_TIDAK_MENYIMPAN = [
  {
    t: "Biaya per tontonan, bukan per unggahan",
    d: "Tautan tidak menambah tagihan saat dibuka; berkas yang kita host menambah biaya setiap kali ditonton.",
  },
  {
    t: "Tautan mati lebih merusak daripada tidak ada tautan",
    d: "Video bisa dihapus atau dijadikan privat. Kegagalan itu terjadi di tempat yang tidak kita kendalikan.",
  },
  {
    t: "Kurasi manusia tidak bisa diganti otomatis",
    d: "Agen hanya membaca judul dan deskripsi; keduanya sering menyesatkan. Yang bisa dinilai hanya isinya, dan itu butuh ditonton.",
  },
  {
    t: "Restu tidak boleh diberikan tanpa pemeriksaan",
    d: "Menautkan video adalah menyatakan ia layak. Untuk aplikasi yang disiplinnya soal bukti, itu tidak bisa didelegasikan ke mesin.",
  },
] as const;
