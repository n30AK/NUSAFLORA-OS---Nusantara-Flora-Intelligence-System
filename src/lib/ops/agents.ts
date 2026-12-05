/**
 * NUSAFLORA OS — agen pemantau sistem.
 *
 * ── APA YANG DIMAKSUD "AGEN" DI SINI, DAN APA YANG TIDAK ──────────────────
 * Ini BUKAN model bahasa yang mengobrol. Setiap agen adalah fungsi murni:
 * menerima potret keadaan sistem, mengembalikan temuan. Aturannya tertulis di
 * kode dan dapat dibaca siapa pun. Itu disengaja, dan bukan kekurangan:
 *
 *   · Temuan tentang keamanan dan kesehatan data harus dapat diaudit. "Model
 *     mengatakan ada masalah" bukan bukti yang bisa ditindaklanjuti.
 *   · Pemeriksaan harus jalan tanpa jaringan dan tanpa kunci API, karena
 *     justru saat sistem sedang bermasalah jaringan yang tidak ada.
 *   · Masalah yang sama harus menghasilkan temuan yang sama setiap kali —
 *     kalau tidak, operator tidak bisa tahu apakah sesuatu berubah.
 *
 * Yang boleh dilakukan model bahasa ada di lapisan lain: merangkum temuan
 * menjadi bahasa manusia bila kuncinya diisi. Deteksi tetap di sini.
 *
 * ── TUJUH AGEN, DAN PERTANYAAN YANG DIJAWAB MASING-MASING ─────────────────
 *   Kesehatan   — apakah aplikasi masih menjawab dan datanya utuh?
 *   Pemakaian   — apakah ada yang memakai, dan apakah angkanya masuk akal?
 *   Pengenal AI — apakah AI bekerja, seberapa cepat, berapa kuota tersisa?
 *   Keamanan    — apakah ada yang mencoba masuk, dan apakah ada kebocoran?
 *   Korpus      — apakah 25 monograf masih konsisten dengan naskah & sitasi?
 *   Kinerja     — apakah ada endpoint yang melambat atau macet?
 *   Rilis       — apakah versi yang berjalan sama dengan yang diharapkan?
 *
 * ── BATAS YANG DIKATAKAN TERANG ───────────────────────────────────────────
 * Agen hanya tahu apa yang ada di dalam `PotretSistem`. Ia tidak dapat
 * membaca log Cloudflare, tidak dapat melihat metrik CPU, dan tidak dapat
 * membuka dasbor penyedia. Yang tidak ia ketahui tidak ia klaim — dan
 * `cakupan` pada laporan menyebutkan apa yang tidak tersedia.
 */

export type Tingkat = "info" | "peringatan" | "kritis";

export type AgenId =
  | "kesehatan"
  | "pemakaian"
  | "pengenal-ai"
  | "keamanan"
  | "korpus"
  | "kinerja"
  | "rilis"
  | "pengumpulan"
  | "analisa"
  | "validasi";

export interface Temuan {
  /**
   * Identitas stabil sebuah masalah.
   *
   * Dua pemeriksaan terhadap masalah yang sama harus menghasilkan sidik yang
   * sama, supaya temuan tidak berganda di dashboard. Karena itu sidik dibentuk
   * dari `agent|kode|subjek` — bukan dari judul yang bisa berubah kata-katanya.
   */
  readonly fingerprint: string;
  readonly agent: AgenId;
  readonly severity: Tingkat;
  readonly title: string;
  readonly detail: string;
  /** Apa yang harus dilakukan manusia. Kosong bila tidak ada yang perlu. */
  readonly remedy: string | null;
  /**
   * Tindakan aman yang boleh dijalankan mesin tanpa persetujuan.
   *
   * Hanya tiga yang terdaftar, dan ketiganya tidak mengubah data pengguna:
   * `purge-kedaluwarsa`, `segarkan-mirror`, `catat-insiden`. Apa pun yang
   * menyentuh kode, konfigurasi, atau data orang TIDAK masuk sini.
   */
  readonly action: TindakanAman | null;
  readonly data: Readonly<Record<string, unknown>>;
}

/** Tindakan yang boleh dijalankan otomatis. Daftar TERTUTUP. */
export type TindakanAman =
  "purge-kedaluwarsa" | "segarkan-mirror" | "catat-insiden";

export const TINDAKAN_AMAN: readonly TindakanAman[] = [
  "purge-kedaluwarsa",
  "segarkan-mirror",
  "catat-insiden",
];

/**
 * Potret keadaan sistem.
 *
 * Sengaja datar dan berbentuk data, bukan fungsi: agen harus bisa diuji
 * dengan menyusun potret, tanpa menjalankan server, tanpa jaringan.
 */
export interface PotretSistem {
  readonly diambilPada: string;
  readonly kesehatan: {
    readonly statusHttp: number | null;
    readonly katalogPublik: number;
    readonly katalogDiharapkan: number;
    readonly auditValid: boolean;
    readonly auditEntri: number;
    readonly responsMs: number | null;
    /** Benar bila pemeriksaan kesehatan itu sendiri gagal dijalankan. */
    readonly gagal: boolean;
    readonly catatan: string | null;
  };
  readonly pemakaian: {
    readonly sumber: "supabase" | "berkas";
    readonly kunjunganHariIni: number;
    readonly pengunjungHariIni: number;
    readonly kunjunganTujuhHari: number;
    readonly hariTanpaData: number;
    readonly akunTerdaftar: number;
    readonly akunKurator: number;
  } | null;
  readonly ai: {
    readonly siap: boolean;
    readonly kuotaTerakhir: number | null;
    readonly bandingkan: number;
    readonly gagal24: number;
    readonly sukses24: number;
    readonly latensiP50: number | null;
    readonly latensiP95: number | null;
    readonly galatTerakhir: string | null;
  } | null;
  readonly keamanan: {
    readonly loginGagal24: number;
    readonly loginBerhasil24: number;
    readonly sesiAktif: number;
    readonly sidikTerdaftar: readonly string[];
    readonly alamatSitus: string;
  };
  readonly korpus: {
    readonly flora: number;
    readonly naskah: number;
    readonly resep: number;
    readonly sitasi: number;
    readonly aturanInteraksi: number;
    /** Monograf yang menyebut khasiat tanpa satu pun sitasi. */
    readonly tanpaSitasi: readonly string[];
    /** Resep yang merujuk spesies yang tidak ada di korpus. */
    readonly resepMenggantung: readonly string[];
  };
  readonly kinerja: {
    readonly endpoint: readonly {
      readonly jalur: string;
      readonly p95Ms: number | null;
      readonly galat5xx: number;
    }[];
  };
  readonly rilis: {
    readonly versiBerjalan: string;
    readonly versiDiharapkan: string;
    readonly komit: string | null;
    readonly dibangunPada: string | null;
    readonly umurHari: number | null;
  };
  /** Kesiapan pengumpulan data: apakah sumber-sumbernya hidup. */
  readonly pengumpulan: {
    readonly sumberAktif: readonly string[];
    readonly sumberGagal: readonly string[];
    readonly terakhirTerkumpul: string | null;
    /** Menit sejak pengumpulan terakhir. null = belum pernah. */
    readonly menitSejak: number | null;
    readonly jadwalMenit: number;
  };
  /** Kualitas data yang sudah terkumpul. */
  readonly analisa: {
    readonly durasiSesi: number;
    readonly rataDetik: number | null;
    readonly hariTanpaData: number;
    readonly lonjakan: { tanggal: string; kali: number } | null;
    readonly aiGagalRasio: number | null;
  };
  /** Kecocokan data dengan kenyataan kode. */
  readonly validasi: {
    readonly menuDiKode: number;
    readonly menuDiubah: number;
    readonly menuDisembunyikan: number;
    readonly tautanMati: readonly string[];
    readonly akunMenganggur: readonly string[];
    readonly akunTanpaJabatan: number;
  };
}

export interface LaporanAgen {
  readonly id: AgenId;
  readonly nama: string;
  readonly pertanyaan: string;
  readonly temuan: readonly Temuan[];
  /** Apa yang TIDAK dapat diperiksa agen ini, supaya klaim tidak melebar. */
  readonly cakupan: string;
}

const NAMA: Record<
  AgenId,
  { nama: string; pertanyaan: string; cakupan: string }
> = {
  kesehatan: {
    nama: "Kesehatan sistem",
    pertanyaan: "Apakah aplikasi masih menjawab, dan apakah datanya utuh?",
    cakupan:
      "Hanya memeriksa jawaban aplikasi sendiri. Status penyedia hosting dan jaringan tidak terlihat dari sini.",
  },
  pemakaian: {
    nama: "Pemakaian",
    pertanyaan: "Apakah ada yang memakai, dan apakah angkanya masuk akal?",
    cakupan:
      "Menghitung pembukaan aplikasi dan pengunjung unik harian. Tidak mengetahui siapa, dan tidak dapat mengetahui retensi per orang.",
  },
  "pengenal-ai": {
    nama: "Pengenal AI",
    pertanyaan: "Apakah AI bekerja, seberapa cepat, dan berapa kuota tersisa?",
    cakupan:
      "Membaca hasil panggilan terakhir. Tidak dapat menguji PlantNet tanpa menghabiskan kuota.",
  },
  keamanan: {
    nama: "Keamanan",
    pertanyaan: "Apakah ada yang mencoba masuk tanpa izin, dan ada kebocoran?",
    cakupan:
      "Hanya melihat percobaan login yang tercatat aplikasi. Serangan yang tidak sampai ke aplikasi tidak terlihat.",
  },
  korpus: {
    nama: "Korpus",
    pertanyaan: "Apakah monograf masih konsisten dengan naskah dan sitasinya?",
    cakupan:
      "Memeriksa keterkaitan di dalam korpus sendiri. Kebenaran ilmiah tiap sitasi tidak diperiksa ulang.",
  },
  kinerja: {
    nama: "Kinerja",
    pertanyaan: "Apakah ada endpoint yang melambat atau gagal?",
    cakupan:
      "Memakai waktu tanggap yang tercatat aplikasi. Metrik CPU dan memori penyedia tidak tersedia di sini.",
  },
  pengumpulan: {
    nama: "Pengumpulan data",
    pertanyaan: "Apakah data yang dibutuhkan dashboard benar-benar terkumpul?",
    cakupan:
      "Memeriksa apakah sumber data menjawab dan kapan terakhir terisi. Tidak dapat memeriksa data yang tidak pernah diminta dicatat.",
  },
  analisa: {
    nama: "Analisa data",
    pertanyaan:
      "Apakah angka yang terkumpul masuk akal, dan apa yang menonjol?",
    cakupan:
      "Membaca pola dari angka agregat. Tidak dapat menyimpulkan sebab, dan tidak melihat individu di balik angka.",
  },
  validasi: {
    nama: "Validasi",
    pertanyaan:
      "Apakah yang tercatat di dashboard cocok dengan kenyataan aplikasi?",
    cakupan:
      "Membandingkan menu dan akun terhadap kode. Tidak dapat memeriksa data yang tidak dapat dibaca ulang.",
  },
  rilis: {
    nama: "Rilis",
    pertanyaan: "Apakah versi yang berjalan adalah versi yang diharapkan?",
    cakupan:
      "Membandingkan versi yang dilaporkan aplikasi dengan yang tertulis di repositori. Isi perubahan tidak diperiksa.",
  },
};

function buat(
  agent: AgenId,
  kode: string,
  subjek: string,
  severity: Tingkat,
  title: string,
  detail: string,
  remedy: string | null,
  action: TindakanAman | null,
  data: Record<string, unknown> = {},
): Temuan {
  return {
    fingerprint: `${agent}|${kode}|${subjek}`,
    agent,
    severity,
    title,
    detail,
    remedy,
    action,
    data,
  };
}

/* ── 1. Kesehatan ────────────────────────────────────────────────────────── */

function periksaKesehatan(p: PotretSistem): Temuan[] {
  const out: Temuan[] = [];
  const k = p.kesehatan;

  if (k.gagal || (k.statusHttp !== null && k.statusHttp >= 500)) {
    out.push(
      buat(
        "kesehatan",
        "tidak-menjawab",
        "-",
        "kritis",
        "Pemeriksaan kesehatan gagal",
        k.catatan ??
          `Endpoint kesehatan menjawab ${k.statusHttp ?? "tanpa jawaban"}. Aplikasi mungkin sedang tidak dapat melayani permintaan.`,
        "Periksa hasil penerapan terakhir dan log penyedia hosting.",
        "catat-insiden",
        { statusHttp: k.statusHttp, catatan: k.catatan },
      ),
    );
  }

  if (k.katalogPublik < k.katalogDiharapkan) {
    out.push(
      buat(
        "kesehatan",
        "katalog-kurang",
        "katalog",
        "kritis",
        "Katalog tidak utuh",
        `Yang tersaji ${k.katalogPublik} dari ${k.katalogDiharapkan} spesies yang seharusnya terbit. Pembaca kehilangan sebagian korpus tanpa pesan galat apa pun.`,
        "Pastikan berkas korpus lengkap dan proses pembangunan tidak memotong data.",
        "catat-insiden",
        { publik: k.katalogPublik, diharapkan: k.katalogDiharapkan },
      ),
    );
  }

  if (!k.auditValid) {
    out.push(
      buat(
        "kesehatan",
        "audit-rusak",
        "audit",
        "kritis",
        "Jejak audit tidak lagi utuh",
        "Rantai hash pada jejak audit tidak cocok. Ini dapat berarti catatan diubah di luar aplikasi, atau berkasnya rusak.",
        "Bandingkan dengan salinan cadangan, lalu catat penyebabnya. Jangan menghapus jejaknya.",
        "catat-insiden",
        { entri: k.auditEntri },
      ),
    );
  }

  if (k.responsMs !== null && k.responsMs > 2500) {
    out.push(
      buat(
        "kesehatan",
        "lambat",
        "kesehatan",
        "peringatan",
        "Pemeriksaan kesehatan lambat",
        `Endpoint kesehatan butuh ${Math.round(k.responsMs)} ms. Di atas 2.500 ms, pembaca mulai merasa aplikasi menggantung.`,
        "Periksa apakah ada pemeriksaan sinkron yang berat di jalur permintaan.",
        null,
        { ms: Math.round(k.responsMs) },
      ),
    );
  }

  return out;
}

/* ── 2. Pemakaian ────────────────────────────────────────────────────────── */

function periksaPemakaian(p: PotretSistem): Temuan[] {
  const out: Temuan[] = [];
  const u = p.pemakaian;

  if (!u) {
    out.push(
      buat(
        "pemakaian",
        "tanpa-data",
        "-",
        "peringatan",
        "Angka pemakaian tidak terbaca",
        "Ringkasan pemakaian tidak dapat diambil. Tanpa angka ini, pertanyaan 'berapa pengguna' tidak dapat dijawab sama sekali.",
        "Periksa sambungan ke basis data dan kunci yang dipakai aplikasi.",
        "catat-insiden",
      ),
    );
    return out;
  }

  if (u.sumber === "berkas") {
    out.push(
      buat(
        "pemakaian",
        "sumber-berkas",
        "sumber",
        "peringatan",
        "Angka pemakaian hanya dari mesin ini",
        "Telemetri sedang dibaca dari berkas lokal, bukan dari basis data bersama. Angka yang tampil tidak mencakup pengguna di mesin lain, dan akan hilang saat aplikasi diterapkan ulang.",
        "Periksa apakah basis data terjangkau. Bila aplikasi berjalan di hosting tanpa disk tetap, jalur berkas tidak boleh dipakai.",
        null,
        { sumber: u.sumber },
      ),
    );
  }

  /*
   * Nol kunjungan pada hari yang sudah berjalan lebih dari enam jam bukan
   * kejadian normal untuk aplikasi yang sudah dibagikan — biasanya berarti
   * pencatatan berhenti, bukan bahwa tidak ada yang datang.
   */
  const jam = new Date(p.diambilPada).getUTCHours();
  if (u.kunjunganHariIni === 0 && jam >= 6) {
    out.push(
      buat(
        "pemakaian",
        "senyap",
        "hari-ini",
        "peringatan",
        "Belum ada kunjungan tercatat hari ini",
        `Sudah pukul ${jam}:00 UTC dan belum ada satu pun kunjungan tercatat. Bila aplikasi memang dibagikan, ini lebih sering berarti pencatatan berhenti daripada tidak ada pengunjung.`,
        "Buka aplikasi sekali, lalu periksa apakah angka bertambah.",
        "catat-insiden",
      ),
    );
  }

  if (u.pengunjungHariIni > 0 && u.pengunjungHariIni > u.kunjunganHariIni) {
    out.push(
      buat(
        "pemakaian",
        "mustahil",
        "hari-ini",
        "kritis",
        "Angka pemakaian tidak masuk akal",
        `${u.pengunjungHariIni} pengunjung unik dari ${u.kunjunganHariIni} kunjungan. Pengunjung tidak mungkin melebihi kunjungan; ada pencatatan ganda atau data rusak.`,
        "Periksa fungsi pencatatan kunjungan. Jangan mengambil keputusan dari angka ini sebelum diperbaiki.",
        null,
        { pengunjung: u.pengunjungHariIni, kunjungan: u.kunjunganHariIni },
      ),
    );
  }

  return out;
}

/* ── 3. Pengenal AI ──────────────────────────────────────────────────────── */

function periksaAi(p: PotretSistem): Temuan[] {
  const out: Temuan[] = [];
  const a = p.ai;

  if (!a) {
    out.push(
      buat(
        "pengenal-ai",
        "tanpa-data",
        "-",
        "peringatan",
        "Status pengenal AI tidak terbaca",
        "Aplikasi tidak melaporkan status pengenal tanaman. Pengguna mungkin melihat tombol yang tidak bekerja.",
        "Periksa endpoint status pengenal dan kunci layanan yang dipakai.",
        "catat-insiden",
      ),
    );
    return out;
  }

  if (!a.siap) {
    out.push(
      buat(
        "pengenal-ai",
        "tidak-siap",
        "status",
        "kritis",
        "Pengenal AI tidak siap",
        "Aplikasi menyatakan pengenal tanaman belum siap. Pengguna akan mendapat galat saat menekan tombol pindai dengan AI.",
        "Pastikan kunci layanan pengenal terpasang pada worker/aplikasi yang benar — bukan pada nama yang mirip.",
        "catat-insiden",
      ),
    );
  }

  if (a.kuotaTerakhir !== null && a.kuotaTerakhir <= 0) {
    out.push(
      buat(
        "pengenal-ai",
        "kuota-habis",
        "kuota",
        "kritis",
        "Kuota pengenal AI habis",
        "Sisa kuota hari ini nol. Semua permintaan berikutnya akan ditolak sampai kuota terisi lagi.",
        "Tunggu kuota harian pulih, atau naikkan paket layanan. Pertimbangkan memberi tahu pengguna lebih dulu.",
        "catat-insiden",
        { sisa: a.kuotaTerakhir },
      ),
    );
  } else if (
    a.kuotaTerakhir !== null &&
    a.bandingkan > 0 &&
    a.kuotaTerakhir < a.bandingkan * 0.1
  ) {
    out.push(
      buat(
        "pengenal-ai",
        "kuota-menipis",
        "kuota",
        "peringatan",
        "Kuota pengenal AI menipis",
        `Tersisa ${a.kuotaTerakhir} dari sekitar ${a.bandingkan} identifikasi. Bila pemakaian hari ini berlanjut, kuota habis sebelum hari berganti.`,
        "Pantau pemakaian, atau siapkan pesan yang jelas untuk pengguna saat kuota habis.",
        null,
        { sisa: a.kuotaTerakhir, batas: a.bandingkan },
      ),
    );
  }

  const total = a.sukses24 + a.gagal24;
  if (total >= 5 && a.gagal24 / total > 0.3) {
    out.push(
      buat(
        "pengenal-ai",
        "banyak-gagal",
        "24-jam",
        "peringatan",
        "Banyak panggilan AI gagal",
        `${a.gagal24} dari ${total} panggilan gagal dalam 24 jam terakhir. Galat terakhir: ${a.galatTerakhir ?? "tidak tercatat"}.`,
        "Periksa kode galat terakhir: kunci salah, kuota habis, atau layanan sedang bermasalah.",
        "catat-insiden",
        { gagal: a.gagal24, total },
      ),
    );
  }

  if (a.latensiP95 !== null && a.latensiP95 > 12_000) {
    out.push(
      buat(
        "pengenal-ai",
        "lambat",
        "latensi",
        "peringatan",
        "Pengenal AI lambat",
        `P95 waktu tunggu ${Math.round(a.latensiP95)} ms. Di atas 12 detik, orang mengira tombolnya tidak bekerja dan menekannya berulang — yang justru menghabiskan kuota.`,
        "Periksa ukuran foto yang dikirim dan status layanan pengenal.",
        null,
        { p95: Math.round(a.latensiP95) },
      ),
    );
  }

  return out;
}

/* ── 4. Keamanan ─────────────────────────────────────────────────────────── */

function periksaKeamanan(p: PotretSistem): Temuan[] {
  const out: Temuan[] = [];
  const k = p.keamanan;

  /*
   * Ambang 10 percobaan gagal per 24 jam dipilih dari pola serangan kata
   * sandi yang paling umum: percobaan otomatis biasanya ratusan, sedangkan
   * orang yang lupa sandi paling banyak tiga sampai lima kali.
   */
  if (k.loginGagal24 >= 10) {
    out.push(
      buat(
        "keamanan",
        "login-gagal-tinggi",
        "dashboard",
        k.loginGagal24 >= 50 ? "kritis" : "peringatan",
        "Banyak percobaan masuk yang gagal",
        `${k.loginGagal24} percobaan masuk gagal dalam 24 jam terakhir, dari ${k.loginBerhasil24} yang berhasil. Pola ini lebih sering berupa percobaan otomatis daripada orang yang lupa sandi.`,
        "Periksa alamat asal di log penyedia. Bila berpola, blokir di tingkat jaringan dan ganti kata sandi admin.",
        "catat-insiden",
        { gagal: k.loginGagal24, berhasil: k.loginBerhasil24 },
      ),
    );
  }

  if (k.sidikTerdaftar.length === 0) {
    out.push(
      buat(
        "keamanan",
        "tanpa-sidik",
        "assetlinks",
        "peringatan",
        "APK belum terverifikasi sebagai milik situs",
        "Daftar sidik sertifikat kosong. APK tetap terpasang, tetapi terbuka di dalam peramban dengan bilah alamat — bukan layar penuh.",
        "Jalankan alur APK; sidik sertifikat akan terdaftar sendiri.",
        null,
      ),
    );
  }

  if (!k.alamatSitus.startsWith("https://")) {
    out.push(
      buat(
        "keamanan",
        "tanpa-https",
        "alamat",
        "kritis",
        "Alamat situs bukan HTTPS",
        `Alamat yang dipakai aplikasi: ${k.alamatSitus}. Tanpa HTTPS, kata sandi dan sesi dapat dibaca di jaringan mana pun yang dilewati.`,
        "Perbaiki konfigurasi alamat. Jangan mengizinkan masuk lewat HTTP.",
        "catat-insiden",
        { alamat: k.alamatSitus },
      ),
    );
  }

  if (k.sesiAktif > 50) {
    out.push(
      buat(
        "keamanan",
        "sesi-menumpuk",
        "sesi",
        "info",
        "Banyak sesi admin aktif",
        `${k.sesiAktif} sesi admin masih berlaku. Sesi yang tidak pernah ditutup memperpanjang masa berlaku token yang bocor.`,
        "Tutup sesi yang tidak dipakai, atau jalankan pembersihan sesi kedaluwarsa.",
        "purge-kedaluwarsa",
        { sesi: k.sesiAktif },
      ),
    );
  }

  return out;
}

/* ── 5. Korpus ───────────────────────────────────────────────────────────── */

function periksaKorpus(p: PotretSistem): Temuan[] {
  const out: Temuan[] = [];
  const k = p.korpus;

  if (k.tanpaSitasi.length > 0) {
    out.push(
      buat(
        "korpus",
        "tanpa-sitasi",
        "monograf",
        "peringatan",
        "Monograf menyebut khasiat tanpa sitasi",
        `${k.tanpaSitasi.length} monograf menyebut khasiat tanpa satu pun sitasi: ${k.tanpaSitasi.slice(0, 5).join(", ")}. Halaman batas menjanjikan setiap klaim menyebut sumbernya.`,
        "Tambahkan sitasi, atau turunkan klaimnya menjadi pengetahuan tradisional tanpa label klinis.",
        null,
        { jumlah: k.tanpaSitasi.length, contoh: k.tanpaSitasi.slice(0, 10) },
      ),
    );
  }

  if (k.resepMenggantung.length > 0) {
    out.push(
      buat(
        "korpus",
        "resep-menggantung",
        "resep",
        "peringatan",
        "Resep merujuk spesies di luar korpus",
        `${k.resepMenggantung.length} resep menyebut spesies yang tidak ada: ${k.resepMenggantung.slice(0, 5).join(", ")}. Pembaca akan menekan tautan yang berakhir di halaman kosong.`,
        "Lengkapi monografnya, atau perbaiki nama spesies pada resep itu.",
        null,
        {
          jumlah: k.resepMenggantung.length,
          contoh: k.resepMenggantung.slice(0, 10),
        },
      ),
    );
  }

  if (k.flora === 0) {
    out.push(
      buat(
        "korpus",
        "kosong",
        "flora",
        "kritis",
        "Korpus kosong",
        "Tidak ada satu pun monograf yang termuat. Aplikasi akan tampil utuh tetapi tidak berisi apa pun.",
        "Periksa proses pembangunan dan berkas korpus.",
        "catat-insiden",
      ),
    );
  }

  return out;
}

/* ── 6. Kinerja ──────────────────────────────────────────────────────────── */

function periksaKinerja(p: PotretSistem): Temuan[] {
  const out: Temuan[] = [];

  for (const e of p.kinerja.endpoint) {
    if (e.galat5xx > 0) {
      out.push(
        buat(
          "kinerja",
          "galat-5xx",
          e.jalur,
          "kritis",
          `Endpoint ${e.jalur} mengembalikan galat server`,
          `${e.galat5xx} jawaban 5xx tercatat untuk ${e.jalur}. Galat server berarti bug, bukan kesalahan pengguna.`,
          "Buka log untuk jalur itu dan cari galat pertama, bukan yang terakhir — galat berikutnya biasanya akibat.",
          "catat-insiden",
          { jalur: e.jalur, galat: e.galat5xx },
        ),
      );
    }

    if (e.p95Ms !== null && e.p95Ms > 3000) {
      out.push(
        buat(
          "kinerja",
          "lambat",
          e.jalur,
          "peringatan",
          `Endpoint ${e.jalur} lambat`,
          `P95 ${Math.round(e.p95Ms)} ms. Di atas 3 detik, orang mulai menekan ulang dan menggandakan beban.`,
          "Cari pemeriksaan sinkron yang dapat dipindahkan keluar jalur permintaan.",
          null,
          { jalur: e.jalur, p95: Math.round(e.p95Ms) },
        ),
      );
    }
  }

  return out;
}

/* ── 7. Rilis ────────────────────────────────────────────────────────────── */

function periksaRilis(p: PotretSistem): Temuan[] {
  const out: Temuan[] = [];
  const r = p.rilis;

  if (r.versiBerjalan !== r.versiDiharapkan) {
    out.push(
      buat(
        "rilis",
        "versi-beda",
        "versi",
        "peringatan",
        "Versi yang berjalan berbeda dari yang diharapkan",
        `Aplikasi melaporkan versi ${r.versiBerjalan}, sedangkan repositori menyebut ${r.versiDiharapkan}. Bisa berarti penerapan tertinggal, atau penerapan gagal tanpa terlihat.`,
        "Periksa hasil penerapan terakhir. Jangan menganggap perbaikan sudah sampai sebelum versinya cocok.",
        "catat-insiden",
        { berjalan: r.versiBerjalan, diharapkan: r.versiDiharapkan },
      ),
    );
  }

  if (r.umurHari !== null && r.umurHari > 45) {
    out.push(
      buat(
        "rilis",
        "usang",
        "umur",
        "info",
        "Rilis sudah lama tidak diperbarui",
        `Versi yang berjalan berumur ${Math.round(r.umurHari)} hari. Ketergantungan yang tidak diperbarui adalah tempat kerentanan paling sering muncul.`,
        "Periksa pembaruan ketergantungan dan terapkan ulang.",
        null,
        { umurHari: Math.round(r.umurHari) },
      ),
    );
  }

  if (r.komit === null) {
    out.push(
      buat(
        "rilis",
        "tanpa-komit",
        "komit",
        "info",
        "Versi yang berjalan tidak menyebut komit",
        "Aplikasi tidak melaporkan komit mana yang sedang berjalan. Saat ada masalah, tidak ada cara memastikan kode mana yang terpasang selain menebak dari tanggal.",
        "Teruskan SHA komit saat membangun, lalu tampilkan di endpoint kesehatan.",
        null,
      ),
    );
  }

  return out;
}

/* ── Agen 8–10: pengumpulan, analisa, validasi ───────────────────────────── */

/**
 * AGEN 8 — PENGUMPULAN DATA.
 *
 * Pertanyaannya bukan "apakah aplikasi sehat" (itu agen 1) melainkan "apakah
 * data yang dibutuhkan dashboard benar-benar sampai". Dashboard yang indah
 * dengan data kosong adalah dashboard yang berbohong dengan rapi.
 */
function periksaPengumpulan(p: PotretSistem): Temuan[] {
  const out: Temuan[] = [];
  const g = p.pengumpulan;

  if (g.sumberGagal.length > 0) {
    out.push(
      buat(
        "pengumpulan",
        "sumber-gagal",
        "sumber",
        "kritis",
        "Ada sumber data yang tidak menjawab",
        `${g.sumberGagal.length} sumber tidak dapat dibaca: ${g.sumberGagal.join(", ")}. Angka di dashboard untuk sumber itu tidak dapat dipercaya.`,
        "Periksa koneksi basis data dan kunci server. Selama sumber ini gagal, dashboard menampilkan angka lama atau nol.",
        "catat-insiden",
        { gagal: g.sumberGagal },
      ),
    );
  }

  if (g.terakhirTerkumpul === null) {
    out.push(
      buat(
        "pengumpulan",
        "belum-pernah",
        "riwayat",
        "peringatan",
        "Belum ada data terkumpul",
        "Dashboard belum menerima satu pun data. Bisa berarti aplikasi belum dipakai, atau pencatatnya belum tersambung.",
        "Buka aplikasi sekali dari perangkat lain untuk memastikan pencatat berjalan. Bila tetap kosong, periksa sambungan basis data.",
        null,
        { jadwalMenit: g.jadwalMenit },
      ),
    );
  } else if (g.menitSejak !== null && g.menitSejak > g.jadwalMenit * 3) {
    out.push(
      buat(
        "pengumpulan",
        "terlambat",
        "riwayat",
        "peringatan",
        "Data berhenti masuk",
        `Data terakhir terkumpul ${Math.round(g.menitSejak)} menit lalu, padahal jadwalnya setiap ${g.jadwalMenit} menit.`,
        "Periksa apakah aplikasi masih menerima kunjungan, lalu periksa sambungan pencatat ke basis data.",
        null,
        { menit: Math.round(g.menitSejak), jadwal: g.jadwalMenit },
      ),
    );
  }

  return out;
}

/**
 * AGEN 9 — ANALISA DATA.
 *
 * Mencari yang tidak wajar pada angka yang sudah terkumpul: lonjakan,
 * kemacetan, dan rasio yang terlalu buruk untuk diabaikan. Setiap temuan
 * menyebut angkanya — analisa tanpa angka adalah opini.
 *
 * Agen ini SENGAJA tidak menyimpulkan sebab. Ia dapat mengatakan "kunjungan
 * hari Kamis tiga kali rata-rata"; ia tidak dapat mengatakan kenapa, dan
 * tidak berpura-pura bisa.
 */
function periksaAnalisa(p: PotretSistem): Temuan[] {
  const out: Temuan[] = [];
  const a = p.analisa;

  if (a.lonjakan && a.lonjakan.kali >= 3) {
    out.push(
      buat(
        "analisa",
        "lonjakan",
        a.lonjakan.tanggal,
        "info",
        "Ada lonjakan kunjungan yang mencolok",
        `Kunjungan pada ${a.lonjakan.tanggal} mencapai ${a.lonjakan.kali.toFixed(1)} kali rata-rata hari lain. Bisa berarti liputan, bisa juga berarti ada yang mengirim permintaan berulang.`,
        "Bandingkan dengan agenda publikasi. Bila tidak ada, periksa pembatasan laju pencatat kunjungan.",
        null,
        { tanggal: a.lonjakan.tanggal, kali: a.lonjakan.kali },
      ),
    );
  }

  if (a.durasiSesi > 0 && a.rataDetik !== null && a.rataDetik < 8) {
    out.push(
      buat(
        "analisa",
        "durasi-pendek",
        "durasi",
        "info",
        "Kunjungan rata-rata sangat singkat",
        `Rata-rata ${Math.round(a.rataDetik)} detik dari ${a.durasiSesi} kunjungan terukur. Kunjungan di bawah delapan detik biasanya berarti orang membuka lalu langsung pergi — atau durasinya tidak sempat terkirim.`,
        "Bandingkan dengan sebaran durasi. Bila mayoritas di bawah 10 detik, periksa apakah pengiriman durasi berjalan saat tab ditutup.",
        null,
        { rata: Math.round(a.rataDetik), sesi: a.durasiSesi },
      ),
    );
  }

  if (a.hariTanpaData >= 3) {
    out.push(
      buat(
        "analisa",
        "hari-kosong",
        "pemakaian",
        "peringatan",
        "Beberapa hari tanpa data sama sekali",
        `${a.hariTanpaData} hari dalam rentang ini tidak memiliki data kunjungan. Rata-rata yang dihitung dari sisa hari akan tampak lebih baik daripada kenyataan.`,
        "Periksa apakah aplikasi diakses pada hari-hari itu. Hari kosong karena tidak ada kunjungan berbeda artinya dengan hari kosong karena pencatat mati.",
        null,
        { hari: a.hariTanpaData },
      ),
    );
  }

  if (a.aiGagalRasio !== null && a.aiGagalRasio > 0.3) {
    out.push(
      buat(
        "analisa",
        "ai-gagal",
        "pengenal",
        "peringatan",
        "Sebagian besar panggilan pengenal gagal",
        `${Math.round(a.aiGagalRasio * 100)}% panggilan pengenal AI berakhir gagal. Bila penyebabnya kuota, masalahnya akan berulang setiap bulan.`,
        "Periksa alasan kegagalan di riwayat panggilan sebelum menambah kuota.",
        null,
        { rasio: a.aiGagalRasio },
      ),
    );
  }

  return out;
}

/**
 * AGEN 10 — VALIDASI.
 *
 * Membandingkan yang TERCATAT dengan yang NYATA. Dashboard dapat menyimpan
 * menu yang menunjuk halaman tidak ada, atau akun yang tidak pernah datang
 * sama sekali — dan keduanya hanya kelihatan bila ada yang sengaja mencari.
 */
function periksaValidasi(p: PotretSistem): Temuan[] {
  const out: Temuan[] = [];
  const v = p.validasi;

  for (const href of v.tautanMati) {
    out.push(
      buat(
        "validasi",
        "tautan-mati",
        href,
        "peringatan",
        `Menu menunjuk halaman yang tidak ada: ${href}`,
        "Menu ini tampil di navigasi, tetapi halamannya belum dibuat. Orang yang mengkliknya akan menemukan halaman kosong.",
        `Buat halaman ${href}, atau sembunyikan menunya dari dashboard sampai halaman itu ada.`,
        null,
        { href },
      ),
    );
  }

  if (v.akunTanpaJabatan > 0) {
    out.push(
      buat(
        "validasi",
        "jabatan-kosong",
        "pengelola",
        "info",
        "Ada akun pengelola tanpa jabatan",
        `${v.akunTanpaJabatan} akun belum memiliki jabatan. Ketika ada lebih dari satu orang memegang dashboard, "siapa mengerjakan apa" hanya dapat dijawab bila jabatannya diisi.`,
        "Isi jabatan pada halaman Pengelola.",
        null,
        { jumlah: v.akunTanpaJabatan },
      ),
    );
  }

  if (v.menuDisembunyikan > 0) {
    out.push(
      buat(
        "validasi",
        "menu-tersembunyi",
        "menu",
        "info",
        "Ada menu yang disembunyikan",
        `${v.menuDisembunyikan} dari ${v.menuDiKode} menu disembunyikan dari navigasi. Halamannya tetap dapat dibuka lewat alamat langsung.`,
        "Pastikan ini disengaja. Daftar lengkapnya ada di halaman Menu.",
        null,
        { disembunyikan: v.menuDisembunyikan, total: v.menuDiKode },
      ),
    );
  }

  for (const email of v.akunMenganggur) {
    out.push(
      buat(
        "validasi",
        "akun-menganggur",
        email,
        "info",
        `Akun pengelola tidak pernah dipakai: ${email}`,
        "Akun yang tidak pernah dipakai adalah akses yang tidak diawasi. Setiap akun tambahan memperluas permukaan serangan tanpa memberi manfaat.",
        "Nonaktifkan akun ini bila orangnya sudah tidak bertugas.",
        null,
        { email },
      ),
    );
  }

  return out;
}

const PEMERIKSA: Record<AgenId, (p: PotretSistem) => Temuan[]> = {
  kesehatan: periksaKesehatan,
  pemakaian: periksaPemakaian,
  "pengenal-ai": periksaAi,
  keamanan: periksaKeamanan,
  korpus: periksaKorpus,
  kinerja: periksaKinerja,
  rilis: periksaRilis,
  pengumpulan: periksaPengumpulan,
  analisa: periksaAnalisa,
  validasi: periksaValidasi,
};

export const AGEN: readonly AgenId[] = [
  "kesehatan",
  "pemakaian",
  "pengenal-ai",
  "keamanan",
  "korpus",
  "kinerja",
  "rilis",
  "pengumpulan",
  "analisa",
  "validasi",
];

/** Jalankan satu agen. */
export function jalankanAgen(id: AgenId, potret: PotretSistem): LaporanAgen {
  const temuan = PEMERIKSA[id](potret);
  const meta = NAMA[id];
  return {
    id,
    nama: meta.nama,
    pertanyaan: meta.pertanyaan,
    temuan,
    cakupan: meta.cakupan,
  };
}

/** Jalankan semua agen. Urutan tetap, sehingga laporan dapat dibandingkan. */
export function jalankanSemuaAgen(
  potret: PotretSistem,
): readonly LaporanAgen[] {
  return AGEN.map((id) => jalankanAgen(id, potret));
}

export interface RingkasanAgen {
  readonly total: number;
  readonly kritis: number;
  readonly peringatan: number;
  readonly info: number;
  readonly agenTermeriksa: number;
  readonly semuaTemuan: readonly Temuan[];
}

export function ringkasLaporan(laporan: readonly LaporanAgen[]): RingkasanAgen {
  const semuaTemuan = laporan.flatMap((l) => l.temuan);
  return {
    total: semuaTemuan.length,
    kritis: semuaTemuan.filter((t) => t.severity === "kritis").length,
    peringatan: semuaTemuan.filter((t) => t.severity === "peringatan").length,
    info: semuaTemuan.filter((t) => t.severity === "info").length,
    agenTermeriksa: laporan.length,
    semuaTemuan,
  };
}

/**
 * Tindakan aman yang layak dijalankan untuk sekumpulan temuan.
 *
 * Deduplikasi dan urutan tetap: menjalankan agen dua kali tidak boleh
 * menjalankan tindakan yang sama dua kali.
 */
export function tindakanYangDisarankan(
  temuan: readonly Temuan[],
): readonly TindakanAman[] {
  const set = new Set<TindakanAman>();
  for (const t of temuan) if (t.action) set.add(t.action);
  return TINDAKAN_AMAN.filter((a) => set.has(a));
}
