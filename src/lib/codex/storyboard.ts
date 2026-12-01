/**
 * NUSAFLORA OS — Papan cerita (storyboard) media komunitas.
 *
 * ── MASALAH YANG DISELESAIKAN BERKAS INI ───────────────────────────────────
 * "Video budidaya" bukan satu hal. Ia bisa berarti: cara menyiapkan bedengan,
 * cara memanen rimpang, cara memilih bibit. Kalau panduannya hanya berbunyi
 * "kirim video budidaya", partisipan akan mengirim apa saja — dan kurator
 * menghabiskan waktu menolak, bukan menyetujui.
 *
 * Papan cerita membalik urutannya: kami menyebutkan lebih dulu apa yang
 * dianggap berguna, dalam bidikan yang bisa direkam dengan satu ponsel.
 *
 * ── KENAPA BIDIKANNYA PENDEK ───────────────────────────────────────────────
 * Batas 60 detik bukan soal selera. Video panjang dari ponsel berukuran besar,
 * lambat diunggah, dan sulit ditonton kurator. Enam puluh detik juga memaksa
 * satu bidikan menjelaskan satu hal — bukan sepuluh hal setengah jelas.
 */

import type { MediaUse } from "./media";

export interface Bidikan {
  readonly id: string;
  readonly nomor: number;
  readonly judul: string;
  /** Satu kalimat: apa yang harus terlihat di layar. */
  readonly aksi: string;
  /** Kalimat yang bisa langsung dibaca sambil merekam. */
  readonly narasi: string;
  readonly durasiDetik: number;
  /** Alat seadanya — ponsel, tanpa lampu khusus. */
  readonly alat: readonly string[];
  /** Benda yang harus ada di dalam bingkai. */
  readonly harusTerlihat: readonly string[];
  /** Hal yang membuat bidikan ini ditolak. */
  readonly dilarang: readonly string[];
  /** Apa yang TIDAK dibuktikan oleh bidikan ini, walau terlihat meyakinkan. */
  readonly tidakMembuktikan: string;
  readonly use: MediaUse;
  /** Kunci variasi gambar pratinjau di klien. */
  readonly previewKeys: readonly string[];
}

export const BIDIKAN: readonly Bidikan[] = [
  {
    id: "siapkan-lahan",
    nomor: 1,
    judul: "Menyiapkan bedengan jahe",
    aksi: "Perekam berdiri agak jauh, memperlihatkan tangan yang menggemburkan tanah dan menata rimpang bibit di bedengan.",
    narasi:
      "Ini bedengan jahe merah saya. Tanahnya saya gemburkan sedalam dua puluh sentimeter, lalu bibit saya letakkan dengan mata tunas menghadap atas, jarak dua puluh sentimeter.",
    durasiDetik: 45,
    alat: ["ponsel", "tripod sederhana atau ditopang bambu"],
    harusTerlihat: ["tangan dan cangkul", "rimpang bibit", "permukaan bedengan"],
    dilarang: [
      "wajah orang lain tanpa izin",
      "merek produk pestisida atau pupuk yang terbaca jelas",
      "musik berhak cipta",
    ],
    tidakMembuktikan:
      "Bidikan ini memperlihatkan cara, bukan hasil. Ia tidak membuktikan panennya berhasil, dan tidak membuktikan apa pun soal khasiat.",
    use: "galeri",
    previewKeys: ["bedengan-tanah", "rimpang-bibit", "tangan-cangkul"],
  },
  {
    id: "panen-rimpang",
    nomor: 2,
    judul: "Memanen rimpang tanpa merusak serabut",
    aksi: "Kamera dekat ke tanah; rimpang dicabut perlahan, tanah dibersihkan dengan tangan, bukan digerus.",
    narasi:
      "Saya cabut perlahan supaya serabut akarnya tidak putus. Setelah terangkat, tanahnya saya bersihkan pakai tangan — jangan digerus, nanti kulitnya lecet dan cepat berjamur.",
    durasiDetik: 40,
    alat: ["ponsel"],
    harusTerlihat: ["rimpang utuh", "akar serabut", "tanah yang dibersihkan"],
    dilarang: [
      "mencabut dengan alat berat yang merusak",
      "memperlihatkan kulit terluka sebagai contoh yang baik",
    ],
    tidakMembuktikan:
      "Kerusakan yang tidak terlihat pada bidikan tetap bisa terjadi. Video bukan jaminan mutu simpan.",
    use: "galeri",
    previewKeys: ["rimpang-dicabut", "akar-serabut", "tangan-membersihkan"],
  },
  {
    id: "racik-jamu",
    nomor: 3,
    judul: "Meracik wedang jahe",
    aksi: "Meja bersih; rimpang diiris, direbus, dituang. Timbangan atau sendok ukur masuk bingkai.",
    narasi:
      "Jahe merah saya iris tipis, kira-kira sebesar ibu jari. Saya rebus dalam dua gelas air selama sepuluh menit. Ini untuk menghangatkan badan — bukan untuk menggantikan obat dari dokter.",
    durasiDetik: 60,
    alat: ["ponsel", "meja bersih", "gelas ukur atau sendok"],
    harusTerlihat: ["bahan yang ditimbang atau diukur", "proses merebus", "hasil di gelas"],
    dilarang: [
      "menyebut dosis untuk anak atau ibu hamil tanpa rujukan",
      "klaim menyembuhkan penyakit tertentu",
      "mencampur banyak bahan tanpa menyebutkan ukurannya",
    ],
    tidakMembuktikan:
      "Bidikan ini memperlihatkan cara meracik, bukan khasiatnya. Meracik dengan benar tidak membuat sebuah ramuan terbukti menyembuhkan apa pun.",
    use: "ilustrasi",
    previewKeys: ["irisan-jahe", "merebus", "gelas-hangat"],
  },
];

/** Alasan aturan ini ada — ditampilkan di halaman supaya tidak terasa sewenang-wenang. */
export const ATURAN_BIDIKAN = [
  {
    t: "Satu bidikan, satu hal",
    d: "Enam puluh detik paling banyak. Video yang mencoba menjelaskan sepuluh hal biasanya tidak menjelaskan satu pun dengan tuntas.",
  },
  {
    t: "Tangan dan alat, bukan wajah",
    d: "Fokus ke proses. Wajah orang lain hanya boleh masuk bila ada izinnya, dan itu harus disebutkan saat mengirim.",
  },
  {
    t: "Sebut angka, bukan kata 'secukupnya'",
    d: "Ukuran, jarak, dan waktu yang bisa disebut membuat video berguna. Tanpa itu, penonton tidak bisa menirunya.",
  },
  {
    t: "Jangan mengklaim menyembuhkan",
    d: "Video yang menyatakan 'sembuh total' akan ditolak. Bukan karena tidak sopan, tetapi karena bertentangan dengan status bukti di korpus.",
  },
  {
    t: "Suara asli lebih baik daripada musik",
    d: "Musik berhak cipta membuat video tidak bisa dipakai. Suara alam dan narasi Anda sendiri justru lebih informatif.",
  },
] as const;

export function bidikanByNomor(n: number): Bidikan | undefined {
  return BIDIKAN.find((b) => b.nomor === n);
}

/** Total durasi — dihitung, bukan ditulis tangan. */
export function totalDurasi(): number {
  return BIDIKAN.reduce((a, b) => a + b.durasiDetik, 0);
}
