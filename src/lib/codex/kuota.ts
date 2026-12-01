/**
 * NUSAFLORA OS — Batas penyimpanan untuk pengguna.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * FILOSOFI: KORPUS INI TIDAK MENYIMPAN SEBANYAK MUNGKIN. IA MENYIMPAN SEDIKIT
 * YANG BENAR-BENAR BISA DIPERIKSA.
 * ═══════════════════════════════════════════════════════════════════════════
 * Setiap batas di bawah punya alasan yang bisa dibaca. Tidak ada angka yang
 * dipilih karena "kelihatan wajar" — bila alasannya tidak bisa ditulis, batas
 * itu tidak boleh ada di sini.
 *
 * Angka-angka ini juga dipilih supaya TIDAK ADA yang perlu membayar:
 * seluruh korpus teks adalah beberapa megabita, dan GitHub + Vercel gratis
 * cukup untuk itu. Batas yang memaksa berlangganan bukan batas, itu pintu
 * berbayar.
 * ═══════════════════════════════════════════════════════════════════════════
 */

export interface Batas {
  readonly id: string;
  readonly nilai: string;
  readonly alasan: string;
  /** Apa yang terjadi bila dilanggar — harus spesifik, bukan "ditolak". */
  readonly bilaDilanggar: string;
}

/* ── 1 · Ukuran & bentuk masukan ──────────────────────────────────────── */

export const BATAS_TEKS = {
  /** Judul harus bisa dibaca di kartu dan di hasil pencarian. */
  judulMin: 6,
  judulMaks: 90,
  /** Deskripsi: cukup untuk menilai, cukup pendek untuk dibaca kurator. */
  deskripsiMin: 25,
  deskripsiMaks: 1_200,
  /** Satu kiriman = satu hal. */
  entriPerKiriman: 1,
  /** Wilayah disebut supaya bisa diperiksa, bukan "Indonesia". */
  wilayahMin: 3,
  wilayahMaks: 80,
} as const;

/**
 * Batas panjang bukan soal penyimpanan (teks 1.200 karakter = 1,2 KB).
 * Ia soal KETERBACAAN: kiriman yang panjangnya 10.000 karakter tidak akan
 * dibaca kurator dengan teliti, dan yang tidak dibaca teliti akan lolos.
 */
export const ALASAN_BATAS_TEKS =
  "Teks berukuran kecil — batas ini bukan soal penyimpanan, tetapi soal kurator benar-benar membacanya sampai selesai.";

/* ── 2 · Laju kiriman ─────────────────────────────────────────────────── */

export const BATAS_LAJU = {
  /**
   * Tiga kiriman per hari. Angka ini berasal dari kapasitas kurasi, bukan
   * dari kuota penyimpanan: satu kurator bisa menilai sekitar 3–5 kiriman
   * baru per hari dengan teliti. Menerima lebih banyak hanya akan membangun
   * antrean yang tidak pernah ditinjau — dan antrean itu adalah kebohongan.
   */
  kirimanPerHari: 3,
  /** Kiriman yang belum ditinjau sekaligus. Antrean menumpuk = tak tertinjau. */
  menungguMaks: 5,
  /** Satu kiriman yang ditolak boleh diperbaiki; bukan dikirim ulang sebagai baru. */
  revisiMaks: 3,
} as const;

export const ALASAN_BATAS_LAJU =
  "Batas laju mengikuti KAPASITAS KURASI, bukan kapasitas penyimpanan. Menerima kiriman lebih banyak daripada yang bisa ditinjau berarti membangun antrean yang tidak pernah selesai.";

/* ── 3 · Media ────────────────────────────────────────────────────────── */

export const BATAS_MEDIA = {
  /**
   * Nol byte tersimpan. Ini yang membuat aplikasi bertahan di Rp 0.
   * Foto dan video masuk sebagai TAUTAN, bukan berkas.
   */
  byteTersimpan: 0,
  /** Batas video sudah ada di video-slot.ts; dirujuk di sini agar satu suara. */
  videoSlot: 6,
  /**
   * Bila kelak ada penyimpanan berkas: 2 MB per foto. Bukan angka teknis —
   * angka ini memaksa orang MEMILIH satu foto yang jelas, bukan mengirim
   * dua puluh foto buram berharap salah satunya berguna.
   */
  fotoBilaKelakBerkas: 2 * 1024 * 1024,
  /** 6 foto per kiriman bila berkas kelak diizinkan. */
  fotoPerKiriman: 6,
} as const;

export const ALASAN_BATAS_MEDIA =
  "Tidak ada berkas yang disimpan. Media masuk sebagai tautan, sehingga tagihan penyimpanan dan transfer tidak pernah muncul.";

/* ── 4 · Data pribadi — yang TIDAK disimpan ───────────────────────────── */

export interface LaranganData {
  readonly id: string;
  readonly apa: string;
  readonly kenapa: string;
  readonly bilaDikirim: string;
}

/**
 * Daftar ini yang paling penting di berkas ini. Batas bukan hanya soal
 * berapa banyak yang boleh masuk — yang lebih menentukan adalah apa yang
 * TIDAK boleh masuk sama sekali.
 */
export const LARANGAN_DATA: readonly LaranganData[] = [
  {
    id: "identitas",
    apa: "NIK, nomor KK, nomor paspor, nomor SIM",
    kenapa:
      "Korpus ini tidak butuh tahu siapa Anda. Nomor identitas yang tersimpan adalah tanggung jawab yang tidak bisa kami jaga.",
    bilaDikirim: "Kiriman ditolak sebelum disimpan. Pola nomor dikenali, bukan disimpan lalu dihapus.",
  },
  {
    id: "kesehatan",
    apa: "Rekam medis, hasil laboratorium, diagnosis dokter atas diri Anda atau orang lain",
    kenapa:
      "Kondisi kesehatan seseorang adalah data paling sensitif yang ada. Menyimpannya di aplikasi tanpa izin tertulis pemiliknya adalah pelanggaran, bukan kontribusi.",
    bilaDikirim: "Ditolak. Riwayat keluhan boleh disebut umum (\"sakit perut\"), bukan rekam medis.",
  },
  {
    id: "anak",
    apa: "Foto atau identitas anak di bawah 18 tahun",
    kenapa:
      "Anak tidak bisa memberi persetujuan yang sah. Tidak ada jalur persetujuan orang tua yang dibangun di sini, jadi tidak ada jalur masuk.",
    bilaDikirim: "Ditolak tanpa pengecualian.",
  },
  {
    id: "pihak-ketiga",
    apa: "Foto wajah orang lain, nama orang lain, cerita orang lain tanpa izinnya",
    kenapa:
      "Pengetahuan boleh dibagi; kehidupan orang lain bukan milik Anda untuk dibagikan.",
    bilaDikirim: "Ditolak sampai ada bukti izin yang disebutkan di kolom catatan persetujuan.",
  },
  {
    id: "lokasi-presisi",
    apa: "Koordinat GPS presisi tinggi lokasi tumbuhan dilindungi",
    kenapa:
      "Untuk spesies yang diburu, koordinat presisi adalah peta perburuan. Ini bukan kehati-hatian berlebihan — kelangkaan terjadi karena informasi seperti ini tersebar.",
    bilaDikirim: "Dibulatkan ke tingkat kecamatan, atau ditolak untuk spesies berstatus EN/CR.",
  },
  {
    id: "keuangan",
    apa: "Nomor rekening, nomor kartu, NPWP",
    kenapa:
      "Aplikasi ini tidak punya jalur pembayaran. Nomor apa pun yang masuk hanya menambah risiko tanpa memberi manfaat.",
    bilaDikirim: "Ditolak. Tidak ada fitur yang membutuhkannya.",
  },
  {
    id: "rahasia",
    apa: "Ramuan yang penuturnya minta dirahasiakan",
    kenapa:
      "Permintaan penutur mengalahkan keinginan pendokumentasi. Ini inti FPIC, bukan formalitasnya.",
    bilaDikirim: "Ditolak, dan tidak dicatat isinya — hanya dicatat bahwa ada yang ditolak.",
  },
];

/* ── 5 · Retensi: berapa lama disimpan ────────────────────────────────── */

export const RETENSI = [
  {
    id: "draf",
    apa: "Draf yang tidak pernah dikirim",
    lama: "30 hari",
    kenapa: "Cukup untuk kembali dan melanjutkan; tidak selamanya menjadi beban.",
  },
  {
    id: "ditolak",
    apa: "Kiriman yang ditolak",
    lama: "90 hari",
    kenapa:
      "Disimpan sementara agar penolakan bisa dijelaskan dan dibandingkan bila ada sanggahan. Sesudah itu, isinya dihapus dan hanya keputusannya yang tersisa.",
  },
  {
    id: "disetujui",
    apa: "Kiriman yang disetujui dan masuk korpus",
    lama: "Selama korpus ada",
    kenapa:
      "Teks yang sudah masuk korpus berlisensi CC BY 4.0 dan tidak bisa ditarik kembali. Ini dinyatakan SEBELUM mengirim, bukan sesudah.",
  },
  {
    id: "media-tautan",
    apa: "Tautan media",
    lama: "Selama videonya ada",
    kenapa: "Yang kami simpan hanya URL. Bila video dihapus pembuatnya, tautan itu jadi mati.",
  },
] as const;

/* ── 6 · Akun ─────────────────────────────────────────────────────────── */

export const BATAS_AKUN = {
  /** Tanpa akun pun boleh menyumbang — identitas bukan syarat kontribusi. */
  akunDiperlukan: false,
  /** Bila akun dipakai, hanya ini yang disimpan. */
  medanDisimpan: ["nama pena", "kontak untuk balasan kurasi"],
  medanTidakDisimpan: ["kata sandi yang bisa dibaca", "NIK", "alamat rumah", "nomor telepon anak"],
  kataSandiMin: 12,
} as const;

/* ── 7 · Ringkasan untuk ditampilkan ──────────────────────────────────── */

export interface BatasRingkas {
  readonly id: string;
  readonly judul: string;
  readonly angka: string;
  readonly alasan: string;
  readonly jenis: "masukan" | "laju" | "media" | "privasi" | "retensi";
}

export const BATAS_RINGKAS: readonly BatasRingkas[] = [
  {
    id: "satu-hal",
    judul: "Satu kiriman, satu hal",
    angka: "1 entri per kiriman",
    alasan:
      "Kiriman berisi banyak hal sekaligus tidak bisa dinilai adil — satu bagian yang lemah menyeret yang lain, atau sebaliknya lolos karena menumpang yang kuat.",
    jenis: "masukan",
  },
  {
    id: "panjang",
    judul: "Batas panjang teks",
    angka: `judul ${BATAS_TEKS.judulMaks} · deskripsi ${BATAS_TEKS.deskripsiMaks.toLocaleString("id-ID")} karakter`,
    alasan: ALASAN_BATAS_TEKS,
    jenis: "masukan",
  },
  {
    id: "laju",
    judul: "Batas kiriman harian",
    angka: `${BATAS_LAJU.kirimanPerHari} kiriman / hari · maksimal ${BATAS_LAJU.menungguMaks} menunggu tinjauan`,
    alasan: ALASAN_BATAS_LAJU,
    jenis: "laju",
  },
  {
    id: "media",
    judul: "Media tanpa penyimpanan",
    angka: `0 byte disimpan · video lewat tautan (maks ${BATAS_MEDIA.videoSlot} slot)`,
    alasan: ALASAN_BATAS_MEDIA,
    jenis: "media",
  },
  {
    id: "privasi",
    judul: "Yang tidak boleh masuk sama sekali",
    angka: `${LARANGAN_DATA.length} kategori dilarang`,
    alasan:
      "Batas terpenting bukan berapa banyak yang boleh masuk, melainkan apa yang tidak boleh masuk sama sekali.",
    jenis: "privasi",
  },
  {
    id: "retensi",
    judul: "Berapa lama disimpan",
    angka: "draf 30 hari · ditolak 90 hari · disetujui selamanya",
    alasan:
      "Data yang tidak pernah dihapus adalah data yang suatu hari bocor. Setiap kategori punya umur, dan umur itu dinyatakan di depan.",
    jenis: "retensi",
  },
];

/* ── 8 · Penegakan: fungsi yang benar-benar memeriksa ─────────────────── */

export interface Pelanggaran {
  readonly aturan: string;
  readonly pesan: string;
  /** true = kiriman berhenti di sini; false = dicatat sebagai peringatan. */
  readonly memblokir: boolean;
}

/** Pola yang menandakan data pribadi yang dilarang. */
const POLA_TERLARANG: readonly { aturan: string; re: RegExp; pesan: string; memblokir: boolean }[] = [
  {
    aturan: "identitas",
    re: /\b\d{16}\b/,
    pesan: "Nomor 16 digit terdeteksi — kemungkinan NIK. Nomor identitas tidak boleh dikirim ke korpus.",
    memblokir: true,
  },
  {
    aturan: "keuangan",
    re: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/,
    pesan: "Pola nomor kartu terdeteksi. Aplikasi ini tidak punya jalur pembayaran.",
    memblokir: true,
  },
  {
    aturan: "kesehatan",
    re: /\b(diagnosis|hasil lab|rekam medis|nomor rm)\b/i,
    pesan: "Rekam medis tidak boleh dikirim. Sebut keluhan secara umum, bukan catatan medis.",
    memblokir: true,
  },
  {
    aturan: "lokasi-presisi",
    re: /-?\d{1,3}\.\d{5,}\s*,\s*-?\d{1,3}\.\d{5,}/,
    pesan: "Koordinat presisi tinggi terdeteksi. Untuk tumbuhan yang diburu, koordinat seperti ini adalah peta perburuan.",
    memblokir: true,
  },
  {
    aturan: "pihak-ketiga",
    re: /\b(foto|nama) (teman|tetangga|orang lain|warga)\b/i,
    pesan: "Ada penyebutan pihak ketiga. Butuh izin mereka, dan izin itu harus disebutkan di catatan persetujuan.",
    memblokir: false,
  },
];

export function periksaBatas(data: {
  readonly judul: string;
  readonly deskripsi: string;
  readonly wilayah: string;
  readonly sudahKirimHariIni?: number;
  readonly sedangMenunggu?: number;
}): readonly Pelanggaran[] {
  const v: Pelanggaran[] = [];

  /* — Panjang — */
  if (data.judul.trim().length < BATAS_TEKS.judulMin) {
    v.push({
      aturan: "panjang-judul",
      pesan: `Judul minimal ${BATAS_TEKS.judulMin} karakter — cukup untuk menjelaskan isinya di kartu dan hasil pencarian.`,
      memblokir: true,
    });
  }
  if (data.judul.length > BATAS_TEKS.judulMaks) {
    v.push({
      aturan: "panjang-judul",
      pesan: `Judul maksimal ${BATAS_TEKS.judulMaks} karakter. Yang lebih panjang akan terpotong di kartu, dan yang terpotong kehilangan maknanya.`,
      memblokir: true,
    });
  }
  if (data.deskripsi.trim().length < BATAS_TEKS.deskripsiMin) {
    v.push({
      aturan: "panjang-deskripsi",
      pesan: `Deskripsi minimal ${BATAS_TEKS.deskripsiMin} karakter. Tanpa itu, kurator tidak tahu apa yang harus diperiksa.`,
      memblokir: true,
    });
  }
  if (data.deskripsi.length > BATAS_TEKS.deskripsiMaks) {
    v.push({
      aturan: "panjang-deskripsi",
      pesan: `Deskripsi maksimal ${BATAS_TEKS.deskripsiMaks} karakter. Bukan soal penyimpanan — kiriman sepanjang ini tidak akan dibaca teliti, dan yang tidak dibaca teliti akan lolos.`,
      memblokir: true,
    });
  }

  /* — Wilayah — */
  if (data.wilayah.trim().length < BATAS_TEKS.wilayahMin) {
    v.push({
      aturan: "wilayah",
      pesan: "Sebutkan wilayahnya (minimal tingkat kecamatan). \"Indonesia\" terlalu luas untuk bisa diperiksa.",
      memblokir: true,
    });
  }

  /* — Data pribadi — */
  const gabung = `${data.judul}\n${data.deskripsi}`;
  for (const p of POLA_TERLARANG) {
    if (p.re.test(gabung)) v.push({ aturan: p.aturan, pesan: p.pesan, memblokir: p.memblokir });
  }

  /* — Laju — */
  if ((data.sudahKirimHariIni ?? 0) >= BATAS_LAJU.kirimanPerHari) {
    v.push({
      aturan: "laju-harian",
      pesan: `Batas ${BATAS_LAJU.kirimanPerHari} kiriman per hari sudah tercapai. Batas ini mengikuti kapasitas kurasi, bukan kuota penyimpanan.`,
      memblokir: true,
    });
  }
  if ((data.sedangMenunggu ?? 0) >= BATAS_LAJU.menungguMaks) {
    v.push({
      aturan: "antrean",
      pesan: `Sudah ada ${BATAS_LAJU.menungguMaks} kiriman Anda yang menunggu tinjauan. Tunggu hingga salah satunya diputuskan — antrean yang menumpuk tidak pernah ditinjau dengan adil.`,
      memblokir: true,
    });
  }

  return v;
}

/** Ringkasan satu baris untuk ditampilkan di UI. */
export function ringkasPelanggaran(v: readonly Pelanggaran[]): string {
  const blok = v.filter((x) => x.memblokir).length;
  const peringatan = v.length - blok;
  if (blok === 0 && peringatan === 0) return "Semua batas terpenuhi.";
  if (blok === 0) return `${peringatan} catatan untuk kurator, tidak memblokir.`;
  return `${blok} hal memblokir kiriman${peringatan > 0 ? `, ${peringatan} catatan lain` : ""}.`;
}

/* ── 9 · Batas platform keseluruhan (bukan per pengguna) ──────────────── */

export const BATAS_PLATFORM = [
  {
    apa: "Ukuran repositori",
    angka: "< 50 MB tanpa riwayat",
    kenapa: "Di atas itu, klon pertama menjadi lambat dan orang berhenti melihat kodenya.",
  },
  {
    apa: "Jumlah media tersimpan",
    angka: "0 berkas",
    kenapa: "Seluruh media adalah tautan. Satu foto yang di-host membuka pintu tagihan bulanan.",
  },
  {
    apa: "Ketergantungan layanan berbayar",
    angka: "0",
    kenapa:
      "Setiap layanan berbayar membuat aplikasi berhenti berfungsi ketika uang berhenti. Untuk alat yang dipakai komunitas, itu bukan risiko yang pantas diambil.",
  },
  {
    apa: "Antrean kurasi",
    angka: "maks 5 per kontributor",
    kenapa: "Antrean yang tumbuh lebih cepat daripada kemampuan meninjau adalah utang yang menyamar sebagai pertumbuhan.",
  },
] as const;
