/**
 * NUSAFLORA OS — Penilai media multi-agen.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * KEJUJURAN SOAL KATA "AI"
 * ═══════════════════════════════════════════════════════════════════════════
 * Berkas ini berisi LIMA penilai independen. Mereka bukan model bahasa besar,
 * bukan jaringan saraf, dan TIDAK sedang "melihat" video.
 *
 * Yang mereka lakukan: menerapkan aturan tertulis yang sama, setiap kali,
 * terhadap data yang sudah ada — tautan, judul, durasi, tanda centang izin.
 * Perilakunya bisa diprediksi, bisa dibaca, dan bisa diuji.
 *
 * Kenapa bukan LLM sungguhan? Tiga alasan yang tidak bisa dihindari:
 *
 *  1. BIAYA. Aplikasi ini dibangun dengan Rp 0. Setiap panggilan model
 *     berbayar memutus itu pada unggahan pertama.
 *
 *  2. KEBOHONGAN YANG HALUS. Model bahasa menilai dari judul dan deskripsi.
 *     Ia akan bilang "sesuai konteks" untuk video yang judulnya bagus tetapi
 *     isinya omong kosong. Penilai deterministik bisa salah, tetapi salahnya
 *     bisa ditemukan dan diperbaiki — dan ia menyatakan "saya tidak tahu"
 *     ketika memang tidak tahu.
 *
 *  3. PENGAWASAN. Untuk aplikasi yang disiplinnya soal bukti, gerbang yang
 *     tidak bisa diperiksa ulang adalah gerbang yang tidak bisa dipercaya.
 *
 * Jadi istilah yang benar: **penilai berbasis aturan, berlapis lima.** Bila
 * kelak ada anggaran untuk model sungguhan, tempatnya adalah tepat setelah
 * lapisan ini — bukan menggantikannya.
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { periksaTautanVideo, periksaKelengkapan, type VideoCandidate } from "./video-slot";

export type AgenId =
  | "konteks"
  | "keselamatan"
  | "izin"
  | "bahasa"
  | "kurasi";

export interface AgenTemuan {
  readonly agen: AgenId;
  readonly nama: string;
  readonly lolos: boolean;
  /** Tingkat keyakinan. Penilai deterministik selalu yakin soal aturannya,
   *  tetapi tidak yakin soal ISI video — karena ia tidak menontonnya. */
  readonly keyakinan: "pasti" | "perlu-ditonton";
  readonly pesan: string;
  readonly bukti: readonly string[];
}

export interface VerdictMedia {
  readonly lulus: boolean;
  readonly temuan: readonly AgenTemuan[];
  /** Selalu "perlu-ditonton" selama belum ada manusia yang menonton utuh. */
  readonly statusAkhir: "ditolak" | "perlu-ditonton" | "disetujui-manusia";
  readonly ringkasan: string;
}

const NAMA: Record<AgenId, string> = {
  konteks: "Agen Konteks",
  keselamatan: "Agen Keselamatan",
  izin: "Agen Izin & Kredit",
  bahasa: "Agen Bahasa",
  kurasi: "Agen Kurasi",
};

/**
 * Frasa yang menandakan klaim pengobatan. Daftar ini sengaja pendek dan
 * konservatif: ia menandai untuk DITINJAU, bukan memvonis.
 */
const KLIM_OBAT = [
  /\bsembuh( total| tuntas)?\b/i,
  /\bmengobati\b/i,
  /\bobat (pasti|herbal paling|nomor satu)\b/i,
  /\bmenyembuhkan (kanker|diabetes|tumor|ginjal|jantung)\b/i,
  /\btanpa (efek samping|bahan kimia)\b/i,
  /\b100 ?% (ampuh|manjur|aman)\b/i,
];

/** Kata kunci yang menunjukkan video memang tentang proses, bukan sekadar vlog. */
const KONTEKS_PROSES = [
  /budidaya|menanam|semai|pindah tanam|panen|pupuk|bedengan|bibit/i,
  /meracik|merebus|menumbuk|menjemur|mengeringkan|menyaring|jamu|ramuan|wedang/i,
  /mengolah|mengiris|memotong|menyimpan|mengemas|mengeringkan/i,
];

function agenKonteks(v: VideoCandidate): AgenTemuan {
  const teks = `${v.judul} ${v.isi}`;
  const cocok = KONTEKS_PROSES.filter((re) => re.test(teks));
  return {
    agen: "konteks",
    nama: NAMA.konteks,
    lolos: cocok.length > 0,
    keyakinan: "pasti",
    pesan:
      cocok.length > 0
        ? "Judul/deskripsi menyebut proses budidaya, pengolahan, atau peracikan — sesuai domain aplikasi."
        : "Tidak ada kata yang menunjuk ke budidaya, pengolahan, atau peracikan. Video di luar tiga hal itu tidak masuk cakupan — galeri ini bukan media sosial umum.",
    bukti: cocok.map((re) => re.source),
  };
}

function agenKeselamatan(v: VideoCandidate): AgenTemuan {
  const teks = `${v.judul} ${v.isi}`;
  const kena = KLIM_OBAT.filter((re) => re.test(teks));
  return {
    agen: "keselamatan",
    nama: NAMA.keselamatan,
    lolos: kena.length === 0,
    keyakinan: "pasti",
    pesan:
      kena.length === 0
        ? "Tidak ada klaim pengobatan yang terdeteksi di judul/deskripsi."
        : `Terdeteksi ${kena.length} frasa klaim pengobatan. Ini bertentangan dengan status bukti korpus: resep di sini mayoritas berstatus tradisional, bukan klinis.`,
    bukti: kena.map((re) => re.source),
  };
}

function agenIzin(v: VideoCandidate): AgenTemuan {
  const tautan = periksaTautanVideo(v);
  const kurang = periksaKelengkapan(v);
  const masalah = [
    ...(tautan.ok ? [] : [tautan.reason]),
    ...(kurang ? [kurang] : []),
  ];
  return {
    agen: "izin",
    nama: NAMA.izin,
    lolos: masalah.length === 0,
    keyakinan: "pasti",
    pesan:
      masalah.length === 0
        ? "Tautan sah menuju satu video, dan nama pembuatnya tercantum sehingga kredit mengikuti karya."
        : `Ada ${masalah.length} hal yang belum lengkap.`,
    bukti: masalah,
  };
}

function agenBahasa(v: VideoCandidate): AgenTemuan {
  const kalimat = v.isi.split(/[.!?]/).filter((s) => s.trim().length > 0);
  const terlaluPanjang = kalimat.some((s) => s.trim().split(/\s+/).length > 45);
  const terlaluPendek = v.isi.trim().length < 20;
  return {
    agen: "bahasa",
    nama: NAMA.bahasa,
    lolos: !terlaluPanjang && !terlaluPendek,
    keyakinan: "pasti",
    pesan: terlaluPendek
      ? "Deskripsi terlalu pendek untuk ditinjau kurator."
      : terlaluPanjang
        ? "Ada kalimat sangat panjang; ringkas supaya kurator bisa cepat memutuskan."
        : "Deskripsi cukup jelas untuk ditinjau.",
    bukti: [],
  };
}

function agenKurasi(v: VideoCandidate): AgenTemuan {
  return {
    agen: "kurasi",
    nama: NAMA.kurasi,
    /* Agen ini TIDAK PERNAH meloloskan sendiri. Itulah tugasnya. */
    lolos: false,
    keyakinan: "perlu-ditonton",
    pesan:
      "Saya tidak bisa menonton video. Semua yang di atas dinilai dari judul dan deskripsi, bukan dari isi rekaman. Satu manusia harus menontonnya utuh dan mencatat namanya sebelum tayang.",
    bukti: [`"${v.judul}"`],
  };
}

/**
 * Menjalankan kelima penilai. Urutannya tetap dan hasilnya bisa diuji.
 */
export function nilaiMedia(v: VideoCandidate): VerdictMedia {
  const temuan = [
    agenKonteks(v),
    agenKeselamatan(v),
    agenIzin(v),
    agenBahasa(v),
    agenKurasi(v),
  ];

  const gagalOtomatis = temuan.filter((t) => t.keyakinan === "pasti" && !t.lolos);
  const lulus = gagalOtomatis.length === 0;

  return {
    lulus,
    temuan,
    /*
     * Bahkan ketika semua agen otomatis lolos, statusnya BUKAN "disetujui".
     * Ia "perlu-ditonton". Tidak ada jalur yang melewati manusia.
     */
    statusAkhir: lulus ? "perlu-ditonton" : "ditolak",
    ringkasan: lulus
      ? "Lolos empat penilai otomatis. Masih menunggu satu orang menontonnya utuh — status ini tidak bisa berubah menjadi \"tayang\" tanpa itu."
      : `Ditolak oleh ${gagalOtomatis.length} penilai: ${gagalOtomatis.map((g) => g.nama).join(", ")}.`,
  };
}

export const AGEN_CATATAN = [
  {
    t: "Lima penilai, bukan satu",
    d: "Konteks, keselamatan, izin, bahasa, dan kurasi. Satu penilai bisa keliru; lima dengan tugas berbeda lebih sulit keliru bersamaan.",
  },
  {
    t: "Agen kurasi tidak pernah meloloskan",
    d: "Ia ada untuk memastikan tidak ada jalur yang melewati manusia. Selama video belum ditonton utuh, statusnya tetap menunggu.",
  },
  {
    t: "Mereka tidak menonton",
    d: "Penilai membaca judul, deskripsi, durasi, dan tautan. Mereka bisa menandai, tidak bisa memutuskan. Itu dinyatakan di setiap keputusan.",
  },
  {
    t: "Bisa diperiksa ulang",
    d: "Aturannya tertulis dan hasilnya deterministik: kiriman yang sama selalu memberi keputusan yang sama, sehingga siapa pun bisa memeriksanya.",
  },
] as const;
