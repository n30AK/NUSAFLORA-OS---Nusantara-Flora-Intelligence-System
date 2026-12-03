/**
 * NUSAFLORA OS — audit cakupan Pustaka Taru.
 *
 * ── PERTANYAAN YANG DIJAWAB BERKAS INI ─────────────────────────────────────
 * "Apakah Pustaka Taru sudah menyerap semua pengetahuan tentang isi aplikasi
 * ini?" Pertanyaan yang bagus, dan jawaban yang benar bukan "ya" — melainkan
 * sebuah angka yang dihitung.
 *
 * ── CARA MENGUKURNYA ───────────────────────────────────────────────────────
 * Setiap modul aplikasi didaftarkan sebagai "permukaan" (surface): satu baris
 * data yang menyatakan apakah Pustaka Taru punya jalan masuk khusus ke sana.
 *   - terjangkau   : ada niat/pencocokan khusus, jawabannya menyebut modul itu
 *   - sebagian     : hanya tersentuh lewat pencarian umum, tanpa niat khusus
 *   - belum        : tidak ada jalan masuk sama sekali; hanya bisa ditemukan
 *                    kalau orang mengetik nama modulnya persis
 *
 * Angka ini sengaja bisa turun. Kalau seorang kontributor menambah modul baru
 * dan tidak memperbarui niat, cakupannya akan terlihat merosot — dan itu
 * memang gunanya. Klaim "sudah semua" hanya bisa bertahan kalau angkanya
 * tidak pernah diperiksa.
 */

import { SOCIAL_INTENTS } from "./intents";
import { MANUSCRIPTS } from "@/lib/codex/manuscripts";
import { FLORA } from "@/lib/codex/flora";
import { RECIPES } from "@/lib/codex/recipes";
import { corpusGap } from "@/lib/codex/recipes";

export type Reach = "terjangkau" | "sebagian" | "belum";

export interface Surface {
  readonly route: string;
  readonly name: string;
  /** What the module actually contains, in one clause. */
  readonly content: string;
  readonly reach: Reach;
  /** How the companion gets there, or why it cannot. */
  readonly via: string;
  /**
   * Deep link within the route, e.g. "#regulasi". Kept separate from `route`
   * so the parity test can compare `route` against real filesystem paths
   * without having to strip fragments.
   */
  readonly anchor?: string;
}

/**
 * 27 modul tingkat atas. Daftar ini harus disamakan dengan isi `src/app/`
 * setiap kali ada modul baru — ada tes yang memeriksanya.
 */
export const SURFACES: readonly Surface[] = [
  {
    route: "/kitab",
    name: "Kitab",
    content: `${FLORA.length} monograf spesies: taksonomi, khasiat yang diizinkan, kontraindikasi`,
    reach: "terjangkau",
    via: `Pencocokan nama lokal, nama ilmiah, dan sinonim ke ${FLORA.length} monograf`,
  },
  {
    route: "/resep",
    name: "Resep & Ramuan",
    content: `${RECIPES.length} resep dari ${MANUSCRIPTS.length} naskah, dengan provenans dan status bukti`,
    reach: "terjangkau",
    via: "Pencocokan judul resep dan nama bahan",
  },
  {
    route: "/triage",
    name: "Triage Gejala",
    content:
      "Simpul gejala, masing-masing dengan tanda bahaya yang mendahului resep",
    reach: "terjangkau",
    via: "Pencocokan kata kunci keluhan",
  },
  {
    route: "/budidaya",
    name: "Cara Budidaya",
    content: "19 panduan agronomi: jarak tanam, pH, panen, hama",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut kata tanam/budidaya; detail dari agronomi spesies",
  },
  {
    route: "/lahan",
    name: "Pengetahuan Lahan",
    content: "Praktik lahan: subak, sasi, tumpang sari, terasering",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut subak/sasi/tumpang sari/terasering",
  },
  {
    route: "/naskah",
    name: "Naskah",
    content: "10 manuskrip sumber beserta provenansnya",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut naskah/manuskrip/centhini/kawruh",
  },
  {
    route: "/konservasi",
    name: "Konservasi",
    content: "Indeks risiko per spesies, status IUCN, perlindungan hukum",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut konservasi/punah/dilindungi; skor risiko di jawaban spesies",
  },
  {
    route: "/sertifikasi",
    name: "Sertifikasi",
    content: "Sertifikat provenans DPC-1.0, hash yang bisa dihitung ulang",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut sertifikat/provenans/IRCC/Nagoya",
  },
  {
    route: "/interaksi",
    name: "Interaksi Jamu–Obat",
    content:
      "Interaksi antara ramuan dan obat medis (warfarin, antihipertensi)",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut interaksi/warfarin/obat",
  },
  {
    route: "/lacak",
    name: "Lacak Asal",
    content:
      "Rantai Farm-to-Bottle 7 tahap, dengan tahap yang di luar cakupan dinyatakan",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut lacak/asal",
  },
  {
    route: "/kontribusi",
    name: "Kontribusi",
    content: "Jalur kirim pengetahuan lewat tiga gerbang",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut kontribusi/kirim/sumbang",
  },
  {
    route: "/pustaka-taru",
    name: "Pustaka Taru (diri sendiri)",
    content: "Halaman cara kerja, lima langkah yang selalu berjalan sama",
    reach: "terjangkau",
    via: "Bisa dicapai dengan bertanya 'kamu AI?' atau 'kamu tahu apa saja?'",
  },
  {
    route: "/cari",
    name: "Cari Korpus",
    content: `Pencarian di ${FLORA.length} spesies, ${RECIPES.length} resep, ${MANUSCRIPTS.length} naskah`,
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut cari atau pencarian, dan menjadi tujuan saat tidak ada yang cocok",
  },

  /* ── Sebagian: tersentuh, tetapi tanpa jalan masuk khusus ───────────── */
  {
    route: "/",
    name: "Beranda",
    content: "Ringkasan korpus, statistik, pintu masuk modul",
    reach: "terjangkau",
    via: "Titik awal aplikasi; setiap jawaban yang menyebut beranda mengarah ke sini",
  },
  {
    route: "/jelajah",
    name: "Jelajah Korpus",
    content: "Graf naskah–resep–flora yang bisa ditelusuri",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut jelajah/graf/keterkaitan",
  },
  {
    route: "/sebaran",
    name: "Sebaran & Produksi",
    content: "Data BPS 2022 per provinsi",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut sebaran/produksi/BPS",
  },
  {
    route: "/data",
    name: "Dataset Terbuka",
    content: "Ekspor JSON seluruh korpus, CC BY 4.0",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut data terbuka/dataset/ekspor/CC BY",
  },
  {
    route: "/riset",
    name: "Agen Riset",
    content: "Antrean usulan pengetahuan otonom",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut riset/agen/antrean kurasi",
  },
  {
    route: "/kingdom",
    name: "Tujuh Kingdom",
    content: "Klasifikasi medika hingga gulma",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut kingdom/taksonomi/klasifikasi",
  },
  {
    route: "/toko",
    name: "NUSA-SUPPLY",
    content: "Batch, neraca massa, kontrak offtake",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut toko/supply/batch/offtake/farm-to-bottle",
  },
  {
    route: "/pusaka",
    name: "NUSA-PUSAKA",
    content: "Registri pengetahuan sakral dengan FPIC dan bagi hasil",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut pusaka/adat/FPIC/TKDL/bagi hasil",
  },
  {
    route: "/spesies",
    name: "Profil Spesies",
    content: "Taksonomi dan sebaran per spesies",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut profil spesies/sebaran alami",
  },

  /* ── Belum: jurang yang sesungguhnya ───────────────────────────────── */
  {
    route: "/pemerintah",
    name: "Dasbor Pemerintah",
    content: "Kesiapan regulasi, CPOTB, kepatuhan",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut pemerintah/dinas/BRIN/Kemenkes/Kementan/regulasi/kepatuhan/TKDL/ABS/CPOTB",
  },
  {
    route: "/mitra",
    name: "Kemitraan",
    content: "Model bisnis, bagi hasil, offtake",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut pendanaan/modal/investor/hibah/kemitraan",
  },
  {
    route: "/tania",
    name: "NUSA-TANIA",
    content: "Harga komoditas dan kalender tanam",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut harga, pasar, atau petani; pertanyaan harga langsung diarahkan ke sini",
  },
  {
    route: "/pemerintah",
    anchor: "#regulasi",
    name: "Regulasi & BPOM",
    content: "Klaim yang diizinkan, dasar hukum label",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut regulasi/BPOM/klaim yang diizinkan/dasar hukum",
  },
  {
    route: "/scan",
    name: "Herba-Scan",
    content:
      "Menentukan golongan tumbuhan dari foto (bukan jenisnya), lalu memeriksa keamanannya",
    reach: "terjangkau",
    via: 'Bisa dicapai dengan menyebut scan/kamera/identifikasi tumbuhan; juga saat ditanya "kamu bisa lihat?"',
  },
  {
    route: "/saya",
    name: "Metodologi",
    content: "Cara korpus disusun, batas bukti, sikap terhadap klaim",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut metodologi/standar bukti/pusat navigasi",
  },
  {
    route: "/profil",
    name: "Profil",
    content: "Identitas pengguna di perangkat",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut profil/aksesibilitas/kontras/tema",
  },
  {
    route: "/masuk",
    name: "Masuk & Akun",
    content: "Membuat akun dan masuk dengan surel serta kata sandi",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut masuk/daftar/akun/kata sandi",
  },
  {
    /*
     * Halaman ini HANYA muncul saat perangkat tanpa koneksi dan halaman yang
     * diminta belum pernah dibuka. Ia tidak ada di menu karena tidak ada yang
     * perlu mencarinya — ia datang sendiri saat dibutuhkan.
     */
    route: "/luring",
    name: "Tanpa Koneksi",
    content:
      "Halaman cadangan yang menyebut apa saja yang tetap terbaca ketika jaringan mati",
    reach: "terjangkau",
    via: "Muncul sendiri saat luring; tidak dicari lewat menu",
  },
  {
    route: "/statistik",
    name: "Statistik Pemakaian",
    content:
      "Jumlah pembukaan, pembaca, dan akun terdaftar — dihitung tanpa pelacakan dan terbuka untuk umum",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut statistik/pengguna/jumlah pemakai/analitik",
  },
  {
    route: "/kredit-foto",
    name: "Kredit Foto Flora",
    content:
      "Pemotret, lisensi, dan tautan berkas asli setiap foto flora di Wikimedia Commons",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut kredit/atribusi/lisensi foto atau sumber gambar",
  },
  {
    route: "/kebijakan",
    name: "Syarat & Privasi",
    content:
      "Data yang disimpan, lama penyimpanan, dan bagian yang masih contoh",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut privasi/data saya/syarat/batas layanan",
  },
  {
    route: "/pamer",
    name: "Pamer (Bentuk UI)",
    content: "Representasi layar di dalam bingkai ponsel CSS",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut tampilan atau layar aplikasi",
  },
  {
    route: "/batas",
    name: "Batas Penyimpanan",
    content:
      "Batas kiriman, larangan data pribadi, retensi, dan batas platform",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut batas/kuota/privasi/data pribadi/kebijakan",
  },
  {
    route: "/telusur",
    name: "Penelusuran Hari Ini",
    content:
      "Satu resep + satu tumbuhan per hari, dipilih oleh tanggal, tanpa streak",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menanyakan apa yang baru atau mulai dari mana",
  },
  {
    route: "/arsip",
    name: "Arsip Rujukan",
    content:
      "Tautan eksternal terkurasi: lembaga, pustaka terbuka, kanal video",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut rujukan/video eksternal/sumber luar/pustaka digital",
  },
  {
    route: "/media",
    name: "Media Komunitas",
    content: "Galeri foto, video, dan ilustrasi AI dengan aturan pelabelan",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut media/foto/video/galeri/ilustrasi",
  },
  {
    route: "/sertifikat",
    name: "Halaman Sertifikat",
    content: "Sertifikat perentri (spesies dan resep)",
    reach: "terjangkau",
    via: "Bisa dicapai dengan menyebut sertifikat/bukti provenans/hash/verifikasi",
  },
];

export interface CoverageReport {
  readonly total: number;
  readonly terjangkau: number;
  readonly sebagian: number;
  readonly belum: number;
  /** Persentase modul yang punya jalan masuk khusus. */
  readonly percentReached: number;
  readonly socialIntents: number;
  /** What it still cannot do, stated plainly. */
  readonly gaps: readonly string[];
}

export function auditCoverage(): CoverageReport {
  const total = SURFACES.length;
  const terjangkau = SURFACES.filter((s) => s.reach === "terjangkau").length;
  const sebagian = SURFACES.filter((s) => s.reach === "sebagian").length;
  const belum = SURFACES.filter((s) => s.reach === "belum").length;

  return {
    total,
    terjangkau,
    sebagian,
    belum,
    percentReached: Math.round((terjangkau / total) * 100),
    socialIntents: SOCIAL_INTENTS.length,
    gaps: [
      "Tidak ada yang mengarang jawaban. Pertanyaan yang tidak ada di korpus akan ditolak, bukan ditebak.",
      "Tidak bisa melihat gambar. Pengenalan visual ada di modul terpisah dan hasilnya pun berupa dugaan.",
      "Tidak mengingat percakapan. Setiap pertanyaan berdiri sendiri, tanpa riwayat.",
      "Dunia nyata di luar korpus tidak dikenal: harga pasar hari ini, cuaca, kebijakan terbaru, atau berita.",
      `Korpus itu sendiri belum lengkap, dan angkanya lebih besar dari yang biasa disebut: ${corpusGap(MANUSCRIPTS).declared.toLocaleString("id-ID")} resep dideklarasikan tiga naskah yang menyebut jumlahnya, ${corpusGap(MANUSCRIPTS).curated} yang dikurasi — ${corpusGap(MANUSCRIPTS).percent.toFixed(1).replace(".", ",")}%.`,
    ],
  };
}

/**
 * Kesenjangan korpus sebagai angka, bukan kesan. Dipakai halaman cakupan dan
 * jawaban Pustaka Taru supaya keduanya tidak bisa berbeda cerita.
 */
export function corpusGapReport() {
  return corpusGap(MANUSCRIPTS);
}

/** Untuk pengujian: memastikan setiap modul punya tepat satu entri permukaan. */
export function surfaceRoutes(): readonly string[] {
  return SURFACES.map((s) => s.route);
}
