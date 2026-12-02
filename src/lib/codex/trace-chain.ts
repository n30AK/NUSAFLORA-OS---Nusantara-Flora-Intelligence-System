/**
 * Farm-to-Bottle — the seven-stage evidence chain.
 *
 * ── WHAT THIS FILE IS ──────────────────────────────────────────────────────
 * The *shape* of a CPOTB-compliant herbal supply chain, stage by stage: what
 * evidence each stage must produce, who is accountable, and what a regulator
 * would ask for.
 *
 * ── WHAT IT IS NOT ─────────────────────────────────────────────────────────
 * This is NOT a closed loop. It says what a complete batch record must contain;
 * it does not claim any specific producer has satisfied it. Batches in this app
 * are illustrative and are labelled as such on every surface that shows them.
 */

export type TraceStageId =
  | "farmer"
  | "land"
  | "harvest"
  | "qc"
  | "cpotb"
  | "certification"
  | "shelf";

export interface StageRequirement {
  /** What must exist as evidence at this stage. */
  readonly evidence: string;
  /** The document a regulator or buyer would actually ask to see. */
  readonly document: string;
  /** Who is accountable if this stage is wrong. */
  readonly accountable: string;
  /** How the record is falsified or found wanting. */
  readonly failureMode: string;
}

export interface StageDefinition {
  readonly id: TraceStageId;
  readonly order: number;
  readonly label: string;
  readonly shortLabel: string;
  readonly icon: string;
  /** What happens physically at this stage. */
  readonly what: string;
  /** Why the stage exists — the risk it closes. */
  readonly why: string;
  readonly requirements: readonly StageRequirement[];
  /** Legal or standards basis. */
  readonly basis: readonly string[];
  /** Where this app currently stands: real, partial, or absent. */
  readonly status: "tercakup" | "sebagian" | "di luar cakupan";
  readonly statusNote: string;
}

export const STAGES: readonly StageDefinition[] = [
  {
    id: "farmer",
    order: 1,
    label: "Petani & kelompok tani",
    shortLabel: "Petani",
    icon: "👨‍🌾",
    what: "Bahan baku dipanen oleh petani mitra atau anggota koperasi/KUB, dengan identitas yang dapat ditelusuri sampai nama dan lahan.",
    why: "Risiko terbesar dalam rantai jamu bukan di pabrik, melainkan di hulu: bahan tercampur, spesies tertukar, atau berasal dari panen liar yang tidak sah. Tanpa identitas petani, tidak ada satu pun klaim sesudahnya yang bisa diaudit.",
    requirements: [
      {
        evidence: "Identitas petani, nomor anggota KUB/koperasi, dan luas lahan yang digarap",
        document: "Kartu anggota tani atau surat perjanjian kemitraan",
        accountable: "Petani · KUB/koperasi",
        failureMode: "Bahan tanpa identitas petani tidak dapat ditelusuri balik; klaim apa pun di hilir menjadi tak terbukti.",
      },
      {
        evidence: "Jenis spesies yang ditanam, bukan sekadar nama dagang",
        document: "Catatan tanam atau surat keterangan dari penyuluh",
        accountable: "Petani · penyuluh pertanian",
        failureMode: "Nama dagang 'jahe' mencakup beberapa spesies dengan profil fitokimia berbeda.",
      },
    ],
    basis: [
      "Pedoman CPOTB (Cara Pembuatan Obat Tradisional yang Baik) — bahan awal harus dari pemasok yang dievaluasi",
      "UU 17/2023 tentang Kesehatan — keamanan bahan baku obat",
    ],
    status: "sebagian",
    statusNote:
      "Aplikasi dapat menautkan batch ke id flora dan resep, tetapi belum memiliki pendaftaran petani yang sebenarnya.",
  },
  {
    id: "land",
    order: 2,
    label: "Lahan, koordinat, dan status legal",
    shortLabel: "Lahan & GPS",
    icon: "🗺️",
    what: "Lahan dicatat dengan koordinat, status kepemilikan/hak kelola, dan riwayat penggunaan.",
    why: "Koordinat bukan hiasan. Ia yang membuktikan bahan tidak berasal dari kawasan konservasi, tidak dari panen liar spesies dilindungi, dan tidak dari lahan hasil pembukaan hutan.",
    requirements: [
      {
        evidence: "Koordinat titik tanam atau poligon lahan",
        document: "Peta lahan atau rekaman GPS",
        accountable: "KUB · pendamping lapangan",
        failureMode: "Tanpa koordinat, klaim 'bukan dari kawasan hutan' tidak dapat diuji.",
      },
      {
        evidence: "Status hak atas lahan",
        document: "Sertifikat, SK HPL, atau surat keterangan tanah desa",
        accountable: "Petani · pemerintah desa",
        failureMode: "Bahan dari lahan sengketa atau kawasan lindung menciptakan risiko hukum bagi pembeli.",
      },
      {
        evidence: "Untuk spesies dilindungi: bukti sumber legal (CITES/izin edar)",
        document: "Surat izin atau dokumen CITES",
        accountable: "Pemasok · otoritas",
        failureMode: "Cendana dan anggrek bulan dilindungi; tanpa dokumen asal, perdagangan bibit maupun produknya melanggar hukum.",
      },
    ],
    basis: [
      "Permen LHK tentang tumbuhan dan satwa dilindungi",
      "CITES Appendiks II — untuk Santalum album dan Phalaenopsis amabilis",
    ],
    status: "di luar cakupan",
    statusNote:
      "Aplikasi tidak menyimpan data spasial. Yang tersedia hanya catatan sebaran tingkat pulau, bukan koordinat lahan.",
  },
  {
    id: "harvest",
    order: 3,
    label: "Panen & penanganan pascapanen",
    shortLabel: "Panen",
    icon: "🌾",
    what: "Waktu panen, umur tanaman, cara panen, dan penanganan awal setelah panen.",
    why: "Kadar bahan aktif sangat bergantung pada umur panen dan cara pengeringan. Kunyit dipanen terlalu muda, atau temulawak dikeringkan terlalu panas, menghasilkan simplisia yang secara kimia tidak setara meskipun namanya sama.",
    requirements: [
      {
        evidence: "Tanggal panen dan umur tanaman saat panen",
        document: "Buku catatan panen",
        accountable: "Petani",
        failureMode: "Umur panen menentukan kadar kurkuminoid/xanthorrizol; tanpa catatan, mutu tidak dapat dipertahankan konsisten.",
      },
      {
        evidence: "Cara pascapanen: suhu pengeringan, kadar air akhir",
        document: "Catatan pengeringan / hasil uji kadar air",
        accountable: "KUB · unit pengolahan",
        failureMode: "Kadar air di atas ambang memicu kapang dan aflatoksin — masalah paling umum pada simplisia.",
      },
    ],
    basis: [
      "Farmakope Herbal Indonesia (FHI) Edisi II — persyaratan mutu simplisia",
      "SNI simplisia rimpang",
    ],
    status: "tercakup",
    statusNote:
      "Setiap resep dan monograf mencatat umur panen dan penanganan pascapanen bersitasi; lihat /budidaya.",
  },
  {
    id: "qc",
    order: 4,
    label: "Uji laboratorium",
    shortLabel: "QC lab",
    icon: "🔬",
    what: "Identifikasi spesies, uji kadar bahan aktif, cemaran mikroba, logam berat, dan pestisida.",
    why: "Ini gerbang tempat sebagian besar produk herbal gagal. Uji lab adalah satu-satunya cara membuktikan identitas spesies setelah bahan menjadi serbuk — pada tahap itu mata manusia tidak lagi bisa membedakannya.",
    requirements: [
      {
        evidence: "Identifikasi makroskopis dan mikroskopis simplisia",
        document: "Sertifikat analisis (CoA)",
        accountable: "Laboratorium terakreditasi",
        failureMode: "Serbuk kunyit dicampur pewarna atau tepung tidak dapat dibedakan tanpa uji.",
      },
      {
        evidence: "Kadar logam berat (Pb, Cd, As, Hg) dan cemaran mikroba",
        document: "Hasil uji sesuai persyaratan BPOM",
        accountable: "Laboratorium terakreditasi",
        failureMode: "Rimpang dari lahan tercemar menyerap logam berat; tidak terlihat, tidak terasa, tetapi terakumulasi.",
      },
      {
        evidence: "Kadar aflatoksin untuk bahan yang disimpan lama",
        document: "Hasil uji aflatoksin",
        accountable: "Laboratorium terakreditasi",
        failureMode: "Aflatoksin tidak dapat dihilangkan dengan pencucian atau pemanasan biasa.",
      },
    ],
    basis: [
      "Peraturan BPOM tentang persyaratan keamanan dan mutu obat tradisional",
      "FHI Edisi II — metode penetapan kadar",
    ],
    status: "di luar cakupan",
    statusNote:
      "Aplikasi tidak menjalankan uji laboratorium dan tidak boleh mengklaim hasil uji apa pun. Yang dapat dilakukan adalah menautkan hasil uji pihak ketiga bila ada.",
  },
  {
    id: "cpotb",
    order: 5,
    label: "Produksi CPOTB",
    shortLabel: "CPOTB",
    icon: "🏭",
    what: "Produksi di fasilitas yang memenuhi Cara Pembuatan Obat Tradisional yang Baik: ruang, personel, sanitasi, dokumentasi bets.",
    why: "CPOTB adalah pembeda antara usaha rumahan dan produsen yang boleh memasok apotek. Ia menetapkan bahwa setiap bets dibuat dengan cara yang sama, oleh orang yang terlatih, di ruang yang terkendali.",
    requirements: [
      {
        evidence: "Sertifikat CPOTB yang masih berlaku",
        document: "Sertifikat CPOTB dari BPOM",
        accountable: "Produsen",
        failureMode: "Produk tanpa CPOTB tidak boleh diedarkan sebagai obat tradisional.",
      },
      {
        evidence: "Catatan bets (batch record) yang lengkap dan dapat diaudit",
        document: "Batch record produksi",
        accountable: "Produsen · AP/U (ahli penanggung jawab)",
        failureMode: "Tanpa batch record, penarikan produk (recall) tidak dapat dibatasi pada bets yang bermasalah.",
      },
    ],
    basis: [
      "Peraturan BPOM tentang penerapan CPOTB",
      "UU 17/2023 tentang Kesehatan",
    ],
    status: "di luar cakupan",
    statusNote:
      "Aplikasi tidak mengelola produksi. Ia hanya dapat menampilkan status sertifikat yang diterbitkan pihak lain.",
  },
  {
    id: "certification",
    order: 6,
    label: "Sertifikasi NIE & Halal",
    shortLabel: "NIE & Halal",
    icon: "📜",
    what: "Nomor Izin Edar dari BPOM dan sertifikat halal dari BPJPH.",
    why: "NIE membuktikan produk telah dievaluasi keamanan dan mutunya. Sertifikat halal membuktikan rantai bahan dan prosesnya sesuai syariat. Keduanya diterbitkan otoritas, bukan oleh aplikasi.",
    requirements: [
      {
        evidence: "Nomor Izin Edar (NIE) yang dapat diverifikasi di laman resmi BPOM",
        document: "Sertifikat NIE",
        accountable: "BPOM RI",
        failureMode: "NIE palsu atau kedaluwarsa adalah pelanggaran pidana, bukan sekadar cacat administratif.",
      },
      {
        evidence: "Sertifikat halal dengan nomor registrasi BPJPH",
        document: "Sertifikat halal",
        accountable: "BPJPH",
        failureMode: "Klaim halal tanpa sertifikat melanggar UU 33/2014 tentang Jaminan Produk Halal.",
      },
      {
        evidence: "Untuk klaim provenans: bukti asal-usul dan persetujuan (PIC/MAT)",
        document: "IRCC / dokumen PIC",
        accountable: "Otoritas nasional · komunitas",
        failureMode: "Klaim asal-usul tanpa PIC adalah biopiracy, bukan provenans.",
      },
    ],
    basis: [
      "UU 33/2014 tentang Jaminan Produk Halal",
      "Nagoya Protocol Art. 17(4) — IRCC untuk pengetahuan tradisional",
      "UU 11/2013 — ratifikasi Nagoya Protocol",
    ],
    status: "sebagian",
    statusNote:
      "Aplikasi menerbitkan sertifikat provenans DPC (bukan NIE, bukan halal) yang menyatakan secara eksplisit bahwa ia bukan izin resmi negara.",
  },
  {
    id: "shelf",
    order: 7,
    label: "Distribusi & rak",
    shortLabel: "Rak",
    icon: "🏪",
    what: "Penyimpanan, distribusi, dan penarikan produk bila ditemukan masalah.",
    why: "Rantai baru selesai ketika produk sampai ke tangan konsumen dengan kondisi yang terjaga, dan ketika produsen mampu menariknya kembali bila ada temuan.",
    requirements: [
      {
        evidence: "Kondisi penyimpanan (suhu, kelembapan, terlindung cahaya)",
        document: "Catatan penyimpanan distributor",
        accountable: "Distributor · apotek",
        failureMode: "Minyak atsiri menguap dan simplisia menyerap lembap tanpa pencatatan kondisi gudang.",
      },
      {
        evidence: "Kemampuan penelusuran balik dan penarikan bets",
        document: "Prosedur recall yang teruji",
        accountable: "Produsen · distributor",
        failureMode: "Tanpa penelusuran bets, penarikan harus mencakup seluruh produksi — atau tidak dilakukan sama sekali.",
      },
    ],
    basis: [
      "Peraturan BPOM tentang distribusi obat",
      "Pedoman penarikan produk (recall)",
    ],
    status: "sebagian",
    statusNote:
      "Halaman publik batch dan QR kemasan tersedia; pencatatan kondisi gudang tidak.",
  },
];

export const STAGE_BY_ID: Readonly<Record<TraceStageId, StageDefinition>> = Object.fromEntries(
  STAGES.map((s) => [s.id, s]),
) as Record<TraceStageId, StageDefinition>;

export function stageProgress() {
  const counts = {
    tercakup: STAGES.filter((s) => s.status === "tercakup").length,
    sebagian: STAGES.filter((s) => s.status === "sebagian").length,
    "di luar cakupan": STAGES.filter((s) => s.status === "di luar cakupan").length,
  };
  return { total: STAGES.length, ...counts };
}

export const CHAIN_CAVEAT =
  "Tujuh tahap ini adalah bentuk rantai bukti yang harus dipenuhi sebuah bets agar dapat disebut terverifikasi. " +
  "Aplikasi ini tidak menjalankan laboratorium, tidak memproduksi, dan tidak menerbitkan NIE maupun sertifikat halal. " +
  "Dari tujuh tahap, hanya tiga yang sebagian tersentuh aplikasi; empat lainnya berada di luar cakupannya dan dinyatakan terbuka di sini.";
