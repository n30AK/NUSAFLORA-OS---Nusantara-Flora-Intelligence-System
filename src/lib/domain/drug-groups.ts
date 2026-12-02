/**
 * NUSAFLORA OS — golongan obat resep yang paling sering ditanyakan bersama jamu.
 *
 * ── MENGAPA SATU BERKAS, BUKAN DUA DAFTAR ─────────────────────────────────
 * Sebelumnya halaman Cek Interaksi punya enam obat dan halaman Herba-Scan
 * punya empat obat — dan keduanya berbeda isi. Dua daftar yang menjawab
 * pertanyaan yang sama ("obat apa yang Anda minum?") cepat atau lambat akan
 * menyimpang, dan yang paling dirugikan adalah pengguna yang menemukan obatnya
 * di satu halaman tetapi tidak di halaman lain.
 *
 * ── MENGAPA DIKELOMPOKKAN ─────────────────────────────────────────────────
 * Orang mengenali obatnya lewat penyakitnya ("obat darah tinggi saya"), bukan
 * lewat nama generik yang belum tentu ia hafal. Enam obat juga terlalu sedikit:
 * pengguna pengencer darah atau obat jantung hampir selalu tidak menemukan
 * obatnya, lalu berhenti memeriksa — padahal justru merekalah yang paling perlu
 * peringatan.
 *
 * Daftar ini BUKAN daftar lengkap obat dunia. Ia pintu masuk yang lebih sering
 * kena; kolom "Obat lain" di tiap halaman tetap menerima nama apa pun.
 *
 * ── YANG TIDAK ADA DI SINI, DAN DISENGAJA ────────────────────────────────
 * Tidak ada dosis, tidak ada saran penggantian, dan tidak ada urutan
 * "aman/berbahaya". Daftar ini hanya nama golongan; penilaian interaksi
 * dilakukan mesin pemeriksa terhadap korpus, bukan terhadap daftar ini.
 */

export interface DrugGroup {
  readonly grup: string;
  readonly obat: readonly string[];
}

export const DRUG_GROUPS: readonly DrugGroup[] = [
  {
    grup: "Pengencer darah",
    obat: ["Warfarin (Coumadin)", "Clopidogrel", "Aspirin dosis rendah", "Rivaroxaban", "Apixaban"],
  },
  {
    grup: "Jantung & darah tinggi",
    obat: ["Amlodipin", "Captopril", "Bisoprolol", "Simvastatin", "Atorvastatin", "Furosemid"],
  },
  {
    grup: "Diabetes",
    obat: ["Metformin", "Glibenklamid", "Insulin", "Sitagliptin"],
  },
  {
    grup: "Nyeri & demam",
    obat: ["Paracetamol", "Ibuprofen", "Asam mefenamat", "Diklofenak", "Tramadol"],
  },
  {
    grup: "Lambung & pencernaan",
    obat: ["Omeprazol", "Antasida", "Loperamid", "Domperidon"],
  },
  {
    grup: "Infeksi & pernapasan",
    obat: ["Amoksisilin", "Azitromisin", "Kotrimoksazol", "Salbutamol (inhaler)"],
  },
  {
    grup: "Saraf, tidur & suasana hati",
    obat: ["Diazepam", "Alprazolam", "Amitriptilin", "Sertralin", "Fenitoin"],
  },
  {
    grup: "Tiroid & hormon",
    obat: ["Levotiroksin", "Metiltiouracil", "Prednison"],
  },
];

/** Daftar datar untuk pemeriksaan "sudah dipilih atau belum". */
export const DRUG_PRESETS: readonly string[] = DRUG_GROUPS.flatMap((g) => g.obat);
