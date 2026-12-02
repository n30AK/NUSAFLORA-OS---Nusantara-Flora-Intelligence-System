/**
 * NUSAFLORA OS — pertanyaan di luar korpus, dijawab dengan batas yang jelas.
 *
 * ── MASALAH ────────────────────────────────────────────────────────────────
 * "Berapa harga kunyit hari ini?" mengandung nama spesies yang sah, jadi
 * pencocokan entitas akan menjawab tentang kunyit dan **mengabaikan** inti
 * pertanyaannya. Itu lebih buruk daripada menolak: orang mengira harganya
 * sudah dijawab padahal yang dibahas khasiatnya.
 *
 * ── URUTAN YANG BENAR ──────────────────────────────────────────────────────
 * Jenis pertanyaan diperiksa SEBELUM entitas, lalu entitas dipakai untuk
 * memperkaya jawaban. Jadi "harga kunyit" menjawab: (a) saya tidak tahu harga
 * hari ini, dan ini alasannya, (b) ini yang saya tahu tentang kunyit,
 * (c) ini modul yang benar untuk harga.
 *
 * ── ATURAN ─────────────────────────────────────────────────────────────────
 * Tidak ada satu pun jawaban di berkas ini yang mengarang data. Kalau datanya
 * hanya contoh, disebut contoh. Kalau datanya tidak ada, disebut tidak ada.
 */

export type OutOfDomainKind = "harga" | "cuaca" | "kebijakan" | "berita" | "ramalan";

export interface OutOfDomain {
  readonly kind: OutOfDomainKind;
  readonly re: RegExp;
  readonly text: string;
  readonly details: readonly string[];
  readonly href: string;
  readonly hrefLabel: string;
}

export const OUT_OF_DOMAIN: readonly OutOfDomain[] = [
  {
    kind: "harga",
    // Harus benar-benar menanyakan harga yang berlaku SEKARANG. "Harga
    // kontrak petani" adalah pertanyaan navigasi, bukan permintaan harga
    // langsung — dan menjawabnya dengan "saya tidak tahu harga hari ini"
    // akan menyembunyikan modul yang justru berisi jawabannya.
    re: /\b(harga (hari ini|sekarang|terbaru|pasar (hari ini|sekarang))|berapa (harga|rupiah)(nya)? (hari ini|sekarang|sekarang ini)?\s*\?|harga\s+(kunyit|jahe|sambiloto|temulawak|kopi|kelor|pala|cendana)\s+(hari ini|sekarang))\b/i,
    text: "Saya tidak tahu harga hari ini, dan saya tidak akan menebaknya.",
    details: [
      "Harga di modul NUSA-TANIA adalah harga acuan contoh (synthetic seed), bukan siaran harga langsung — itu dinyatakan di layarnya sendiri.",
      "Untuk harga nyata, sumbernya adalah siaran Bapanas atau Bank Indonesia, dan Pustaka Taru tidak terhubung ke sana.",
      "Yang bisa saya lakukan: menyebutkan komoditas apa saja yang punya panel harga, lalu Anda buka sendiri untuk melihat tanggal data terakhirnya.",
    ],
    href: "/tania",
    hrefLabel: "Buka NUSA-TANIA (data contoh, bertanggal)",
  },
  {
    kind: "cuaca",
    re: /\b(cuaca|hujan|prakiraan|bmkg|suhu hari ini|besok hujan|musim hujan|musim kemarau|kemarau)\b/i,
    text: "Saya tidak punya akses cuaca. Tidak ada prakiraan, tidak ada data BMKG.",
    details: [
      "Yang ada di korpus justru sebaliknya: pengetahuan musim lama, yaitu pranata mangsa — kalender tanam yang diwariskan, bukan prakiraan.",
      "Pranata mangsa berguna sebagai pola jangka panjang, tetapi tidak bisa menggantikan prakiraan cuaca hari ini.",
    ],
    href: "/lahan/kategori/pengetahuan-musim",
    hrefLabel: "Pranata mangsa (pengetahuan musim)",
  },
  {
    kind: "kebijakan",
    re: /\b(kebijakan (baru|terbaru)|aturan (baru|terbaru)|regulasi (baru|terbaru)|permenkes (baru|terbaru)|bpom (baru|terbaru)|uu (baru|terbaru)|diumumkan|berlaku (tahun|mulai))\b/i,
    text: "Saya tidak mengikuti perubahan kebijakan. Data regulasi di aplikasi ini statis dan bertanggal.",
    details: [
      "Naik-turunnya status registrasi, izin edar, atau nomor keputusan tidak saya ketahui. Data di aplikasi ini statis dan hanya bergerak bila diperbarui manual.",
      "Kalau yang Anda butuhkan adalah dasar hukum yang dipakai aplikasi ini, itu tercatat di halaman pemerintah dan di setiap klaim yang dibatasi.",
    ],
    href: "/pemerintah",
    hrefLabel: "Dashboard Pemerintah (dasar hukum, statis)",
  },
  {
    kind: "berita",
    re: /\b(berita|kabar terbaru|yang terjadi|viral|hoax|isu terbaru|baru-baru ini)\b/i,
    text: "Saya tidak punya akses berita. Apa pun yang terjadi setelah korpus ini disusun tidak saya ketahui.",
    details: [
      "Termasuk klaim viral tentang tumbuhan. Justru untuk klaim seperti itu saya tidak berguna — saya hanya bisa memeriksa apa yang tercatat, bukan apa yang sedang ramai.",
    ],
    href: "/kitab",
    hrefLabel: "Periksa catatannya di kitab",
  },
  {
    kind: "ramalan",
    re: /\b(ramalan|prediksi (saya|saya akan|masa depan)|apakah saya akan (sembuh|sakit)|berapa lama lagi (sembuh|hidup))\b/i,
    text: "Saya tidak meramal, dan itu bukan karena tidak bisa — meramal bukan sesuatu yang boleh dilakukan alat seperti ini.",
    details: [
      "Pertanyaan tentang prognosis adalah pertanyaan untuk dokter yang memeriksa Anda, bukan untuk pustaka.",
      "Kalau ada tanda bahaya, hubungi 119.",
    ],
    href: "/triage",
    hrefLabel: "Triage tanda bahaya",
  },
];

export function detectOutOfDomain(q: string): OutOfDomain | undefined {
  return OUT_OF_DOMAIN.find((o) => o.re.test(q));
}
