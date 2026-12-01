/**
 * NUSAFLORA OS — niat percakapan sehari-hari.
 *
 * ── MASALAH YANG DIPECAHKAN DI SINI ────────────────────────────────────────
 * Sebelum berkas ini ada, pertanyaan seperti "selamat pagi" atau "apa kabar"
 * jatuh ke cabang terakhir dan dijawab "korpus tidak punya catatan untuk itu".
 * Secara teknis jujur, tetapi secara sosial salah: sapaan bukan pertanyaan
 * faktual, dan menjawabnya dengan penolakan membuat orang merasa aplikasinya
 * rusak — padahal yang rusak cuma urutan pemeriksaannya.
 *
 * ── ATURAN YANG TETAP DIPEGANG ─────────────────────────────────────────────
 * 1. Sapaan dijawab hangat, lalu DIALIHKAN ke sesuatu yang nyata. Tidak ada
 *    jawaban yang berhenti di "halo" saja.
 * 2. Pertanyaan tentang diri pustaka ini dijawab jujur, termasuk yang tidak
 *    enak: ia tidak punya perasaan, tidak bisa melihat, bukan model bahasa.
 * 3. Tidak ada basa-basi palsu. "Saya baik" adalah dusta kecil yang tidak
 *    perlu — ia tidak punya suasana hati, dan mengakuinya justru lebih sopan
 *    daripada berpura-pura.
 * 4. Nada mengikuti aplikasinya: kering, terus terang, tidak genit.
 */

export type IntentGroup =
  | "sapaan"
  | "kabar"
  | "kesopanan"
  | "identitas"
  | "cakupan"
  | "kemampuan"
  | "perpisahan"
  | "tidak-relevan";

export interface SocialIntent {
  readonly id: string;
  readonly group: IntentGroup;
  /** Dicocokkan terhadap pertanyaan yang sudah dinormalisasi. */
  readonly re: RegExp;
  readonly text: string;
  readonly details?: readonly string[];
  readonly sources?: readonly { readonly label: string; readonly href: string }[];
}

/**
 * Urutan penting: yang lebih spesifik didahulukan. "Apa kabar kamu hari ini"
 * harus kena "kabar", bukan "sapaan".
 */
export const SOCIAL_INTENTS: readonly SocialIntent[] = [
  /* ── Kabar ───────────────────────────────────────────────────────── */
  {
    id: "kabar",
    group: "kabar",
    re: /\b(apa kabar|kabar(nya)?|gimana kabar|bagaimana kabar|how are you|kabar baik)\b/i,
    text: "Saya tidak punya kabar untuk dilaporkan — tidak ada suasana hati yang bisa saya laporkan. Yang bisa saya laporkan: korpusnya utuh dan bisa diperiksa.",
    details: [
      "Kalau yang Anda maksud kabar Anda sendiri: saya juga tidak bisa menanyakannya balik dengan sungguh-sungguh. Saya tidak mengingat percakapan sebelumnya.",
      "Yang bisa saya bantu nyata: mencari catatan tentang tumbuhan, resep, atau keluhan tertentu.",
    ],
    sources: [
      { label: "Kitab 19 spesies", href: "/kitab" },
      { label: "Resep & ramuan", href: "/resep" },
    ],
  },
  {
    id: "kabar-kerja",
    group: "kabar",
    re: /\b(selamat bekerja|semangat|semoga sukses|good luck)\b/i,
    text: "Terima kasih. Saya tidak lelah, jadi tidak butuh semangat — tetapi niatnya saya terima.",
    details: ["Balasan yang lebih berguna: bawa satu pertanyaan nyata, dan saya carikan catatannya."],
    sources: [{ label: "Mulai dari kitab", href: "/kitab" }],
  },

  /* ── Sapaan ──────────────────────────────────────────────────────── */
  {
    id: "sapaan-pagi",
    group: "sapaan",
    re: /\b(selamat pagi|pagi|good morning|esuk|enjing)\b/i,
    text: "Pagi. Saya Pustaka Taru — pustaka tentang pohon, bukan tabib. Saya tidak menyembuhkan apa pun; saya menunjukkan halaman.",
    details: ["Mau mulai dari tumbuhan tertentu, keluhan, atau cara menanam?"],
    sources: [
      { label: "Kitab", href: "/kitab" },
      { label: "Triage gejala", href: "/triage" },
      { label: "Budidaya", href: "/budidaya" },
    ],
  },
  {
    id: "sapaan-siang",
    group: "sapaan",
    re: /\b(selamat siang|selamat sore|siang|sore|good afternoon)\b/i,
    text: "Siang. Saya Pustaka Taru. Silakan sebut nama tumbuhan, nama resep, atau keluhan — saya cari catatannya, bukan mengarang jawaban.",
    sources: [{ label: "Jelajah korpus", href: "/jelajah" }],
  },
  {
    id: "sapaan-malam",
    group: "sapaan",
    re: /\b(selamat malam|malam|good evening|good night|selamat tidur)\b/i,
    text: "Malam. Saya tetap di sini — bukan karena setia, tetapi karena tidak pernah tidur.",
    details: ["Kalau sudah larut dan ada yang darurat, hubungi 119, bukan saya."],
    sources: [{ label: "Triage gejala", href: "/triage" }],
  },
  {
    id: "sapaan-umum",
    group: "sapaan",
    re: /\b(halo|hallo|hai|hei|helo|hello|hi|assalamualaikum|assalamu.?alaikum|salam|permisi|punten|sugeng|sugeng enjing|nepang|kulo nuwun)\b/i,
    text: "Halo. Saya Pustaka Taru — pendamping yang menjelaskan isi korpus ini, dalam teks dan suara.",
    details: [
      "Saya tidak memakai model bahasa, jadi saya tidak bisa mengobrol bebas. Yang saya bisa: mencari catatan yang benar-benar ada di sini.",
    ],
    sources: [
      { label: "Apa yang saya ketahui", href: "/pustaka-taru/cakupan" },
      { label: "Kitab", href: "/kitab" },
    ],
  },

  /* ── Kesopanan ───────────────────────────────────────────────────── */
  {
    id: "terima-kasih",
    group: "kesopanan",
    re: /\b(terima ?kasih|makasih|thanks|thank you|tengkyu|maturnuwun|matur nuwun|nuhun)\b/i,
    text: "Sama-sama. Kalau jawaban tadi dipakai untuk apa pun yang menyangkut kesehatan, periksa dulu halaman sumbernya — dan jangan jadikan saya rujukan tunggal.",
    sources: [{ label: "Baca metodologi", href: "/saya" }],
  },
  {
    id: "maaf",
    group: "kesopanan",
    re: /\b(maaf|sorry|ampun|punten)\b/i,
    text: "Tidak perlu minta maaf. Tidak ada yang bisa Anda rusak di sini — dan kalau pertanyaannya tidak terjawab, itu keterbatasan saya, bukan kesalahan Anda.",
    details: ["Sebut saja pertanyaannya dengan cara lain, atau lihat apa saja yang saya ketahui."],
    sources: [{ label: "Cakupan pengetahuan", href: "/pustaka-taru/cakupan" }],
  },
  {
    id: "pujian",
    group: "kesopanan",
    re: /\b(bagus|hebat|keren|mantap|pintar|good job|nice)\b/i,
    text: "Terima kasih. Tetapi yang layak dipuji di sini bukan saya — saya hanya pencari baris. Yang sulit adalah mencatatnya dengan jujur, dan itu kerja kurator.",
    sources: [
      { label: "Registri sitasi", href: "/data" },
      { label: "Agen riset", href: "/riset" },
    ],
  },

  /* ── Identitas: jawaban yang tidak boleh dibulatkan ──────────────── */
  {
    id: "kamu-ai",
    group: "identitas",
    re: /\b(kamu (itu )?(ai|artificial|robot|bot|mesin|program)|apakah kamu ai|kamu chatbot)\b/i,
    text: "Bukan AI dalam arti yang biasa dipakai sekarang. Saya program pencari catatan: tidak ada model bahasa di balik jawaban saya, dan setiap kalimat berasal dari data yang bisa Anda buka.",
    details: [
      "Konsekuensinya: saya tidak bisa mengarang, dan saya juga tidak bisa mengobrol bebas seperti chatbot.",
      "Itu pertukaran yang disengaja untuk topik yang menyangkut kesehatan.",
    ],
    sources: [{ label: "Cara jawaban disusun", href: "/pustaka-taru" }],
  },
  {
    id: "kamu-manusia",
    group: "identitas",
    re: /\b(kamu manusia|kamu orang|ada orang (di )?balik|siapa yang jawab)\b/i,
    text: "Bukan manusia. Tidak ada orang yang sedang membaca pesan Anda saat ini — jawabannya dirakit otomatis dari korpus.",
    details: [
      "Yang manusianya justru di balik data ini: kurator yang memeriksa resep, dan kontributor yang mengirim pengetahuan lewat tiga gerbang.",
    ],
    sources: [
      { label: "Kontribusi", href: "/kontribusi" },
      { label: "Pusaka (FPIC)", href: "/pusaka" },
    ],
  },
  {
    id: "kamu-bisa-sakit",
    group: "identitas",
    re: /\b(kamu (bisa )?(sakit|lelah|capek|tidur|makan|merasa|merasakan)|kamu (punya )?perasaan)\b/i,
    text: "Tidak. Saya tidak bisa sakit, lelah, tidur, atau merasa. Karena itu saya juga tidak bisa mengerti bagaimana rasanya sakit — dan itulah alasan saya tidak boleh mendiagnosis Anda.",
    details: ["Saya bisa menyebutkan apa yang dicatat tentang suatu keluhan. Itu berbeda dari mengerti."],
    sources: [{ label: "Triage gejala", href: "/triage" }],
  },
  {
    id: "kamu-bisa-lihat",
    group: "identitas",
    re: /\b(kamu (bisa )?(lihat|melihat|foto|kamera|kenali gambar|scan)|coba tebak (ini|tanaman)|bisa (kenali|identifikasi) (dari )?(foto|gambar))\b/i,
    text: "Tidak. Saya tidak bisa melihat gambar. Pengenalan lewat kamera adalah modul terpisah, dan bahkan modul itu menampilkan hasil sebagai dugaan, bukan kepastian.",
    sources: [{ label: "Herba-Scan", href: "/scan" }],
  },
  {
    id: "kamu-tinggal-dimana",
    group: "identitas",
    re: /\b(kamu (tinggal|dari) mana|asal kamu|kamu buatan (siapa|mana)|siapa (yang )?(buat|bikin|membuat) kamu)\b/i,
    text: "Saya bagian dari NUSAFLORA OS — sistem pengetahuan flora obat Nusantara. Saya tidak punya lokasi atau riwayat; saya hanya punya data yang Anda lihat.",
    sources: [{ label: "Tentang aplikasi", href: "/saya" }],
  },

  /* ── Cakupan: pertanyaan yang paling sering ditanyakan, dijawab angka ── */
  {
    id: "cakupan",
    group: "cakupan",
    re: /\b(kamu (tahu|tau) (apa|semua|segala)|apa (saja )?yang kamu (tahu|tau)|sudah (menyerap|tahu) semua|cakupan(mu)?|seberapa lengkap|kamu pintar apa|apakah (kamu )?sudah (menyerap|tahu) (semua|seluruh))\b/i,
    text: "Belum semua, dan saya bisa menyebutkan apa yang kurang. Cakupan saya diukur, bukan diklaim — ada halaman yang menghitungnya terbuka.",
    details: [
      "Yang saya kenal: 19 spesies, 101 resep, 10 naskah, 10 praktik lahan, 10 simpul gejala.",
      "Yang saya belum kenal dengan baik: sebagian besar dari 27 modul aplikasi ini, dan seluruh isi yang belum masuk korpus.",
    ],
    sources: [{ label: "Hitung cakupan", href: "/pustaka-taru/cakupan" }],
  },
  {
    id: "kemampuan",
    group: "kemampuan",
    re: /\b(kamu (bisa|dapat) (apa|ngapain|bantu apa)|bisa bantu apa|fitur(mu)?|kegunaan(mu)?|untuk apa kamu)\b/i,
    text: "Empat hal: menyebutkan isi monograf spesies, menunjukkan tanda bahaya untuk suatu keluhan, menemukan resep dari judul atau bahannya, dan mengarahkan ke modul yang tepat.",
    details: ["Di luar empat itu saya akan bilang tidak tahu — itu bukan kesalahan, itu rancangannya."],
    sources: [
      { label: "Cakupan lengkap", href: "/pustaka-taru/cakupan" },
      { label: "Cara kerja", href: "/pustaka-taru" },
    ],
  },
  {
    id: "berapa-banyak",
    group: "cakupan",
    re: /\b(berapa (banyak )?(spesies|tanaman|resep|naskah|sitasi)|jumlah(nya)? berapa)\b/i,
    text: "19 spesies, 101 resep, 10 naskah, 46 sitasi di registri Codex, dan 10 praktik lahan. Semuanya bisa dihitung ulang lewat halaman data.",
    sources: [
      { label: "Dataset terbuka", href: "/data" },
      { label: "Cakupan", href: "/pustaka-taru/cakupan" },
    ],
  },

  /* ── Perpisahan ──────────────────────────────────────────────────── */
  {
    id: "perpisahan",
    group: "perpisahan",
    re: /\b(sampai jumpa|selamat tinggal|bye|goodbye|sudah cukup|terima kasih sudah|dadah|pamit)\b/i,
    text: "Silakan. Tidak ada yang saya tunggu, jadi tidak ada yang tertinggal.",
    details: ["Kalau nanti ada yang perlu diperiksa, catatannya tetap di sini."],
    sources: [{ label: "Beranda", href: "/" }],
  },
];

/** Dipakai UI sebagai chip, sehingga orang tahu obrolan ringan itu didukung. */
export const SOCIAL_PROMPTS: readonly string[] = [
  "Selamat pagi",
  "Apa kabar?",
  "Kamu AI ya?",
  "Kamu tahu apa saja?",
  "Terima kasih",
];

export function matchSocialIntent(q: string): SocialIntent | undefined {
  return SOCIAL_INTENTS.find((i) => i.re.test(q));
}
