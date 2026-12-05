# Tesis NUSAFLORA OS

**Kitab obat sebagai infrastruktur pengetahuan, bukan aplikasi.**

Versi 2.0 · 1 Desember 2026

---

## Abstrak

Nusantara menyimpan salah satu korpus pengetahuan obat tumbuhan terbesar di dunia, tetapi korpus itu terpecah antara naskah yang tidak terbaca, praktik lisan yang tidak terdokumentasi, dan basis data komersial yang mengekstraksi tanpa memberi kembali. Akibatnya muncul dua kegagalan sekaligus: pengetahuan hilang karena tidak pernah dicatat, dan pengetahuan yang tercatat dieksploitasi tanpa pembagian manfaat.

NUSAFLORA OS mengajukan tesis bahwa **kitab obat harus dibangun ulang sebagai infrastruktur publik** — bukan sebagai katalog produk. Infrastruktur semacam itu memiliki tiga sifat yang tidak dimiliki katalog: ia menolak menaikkan status bukti, ia dapat ditelusuri hingga sumber primer, dan ia memberi jalan bagi komunitas untuk menolak.

---

## 1. Masalah

### 1.1 Korpus yang terfragmentasi

Sepuluh naskah utama yang kami kurasi mewakili lima tradisi filologis berbeda:

| Tradisi        | Naskah                                                                              | Bahasa / aksara             |
| -------------- | ----------------------------------------------------------------------------------- | --------------------------- |
| Jawa           | Serat Centhini, Serat Kawruh, Serat Primbon Jampi Jawi, Garba Sucining Ngarsa       | Jawa / aksara Jawa          |
| Bali           | Lontar Usada Taru Pramana, Usada Ila, Usada Carekan Tingkeb, Usada Tua, Usada Dalem | Bali Kuno / aksara Bali     |
| Melayu         | Kitab Tibb                                                                          | Melayu / Jawi               |
| Bugis–Makassar | Lontara Pabbura                                                                     | Bugis Kuno / aksara Lontara |
| Kolonial-Eropa | Herbarium Amboinense (Rumphius), Hortus Indicus Malabaricus (van Reede)             | Latin                       |

Tidak ada satu pun aplikasi konsumen Indonesia yang menautkan monograf tumbuhan ke naskah spesifik beserta kaca atau tembangnya. Ketika tautan itu hilang, klaim kehilangan akar: "kunyit untuk nyeri haid" menjadi kalimat tanpa penulis, tanpa abad, tanpa tempat.

### 1.2 Asimetri bukti

Literatur biomedis tentang flora Nusantara tidak merata. Sambiloto memiliki monografi Farmakope Herbal Indonesia dan penilaian EMA. Sementara itu ratusan tumbuhan lain hanya punya catatan etnobotani dan tradisi lisan. Aplikasi komersial cenderung memperlakukan keduanya sama — atau lebih buruk, memberi label "terbukti" pada keduanya.

Ini masalah epistemologis, bukan masalah pemasaran.

### 1.3 Ekstraksi tanpa persetujuan

Nagoya Protocol mewajibkan persetujuan berbasis informasi (PIC) dan pembagian manfaat (MAT) untuk pemanfaatan sumber daya genetik dan pengetahuan tradisional. Indonesia meratifikasinya lewat UU 11/2013. WIPO GRATK (diadopsi 24 Mei 2024, Indonesia menandatangani dan menjadi pilot country) menambahkan kewajiban pengungkapan asal-usul dalam permohonan paten.

Kewajiban ini hanya bermakna bila ada catatan yang dapat dirujuk. Tanpa catatan, komunitas tidak punya apa pun untuk dinegosiasikan.

---

## 2. Tesis

> **Kitab obat yang baik adalah kitab yang menyatakan apa yang tidak diketahuinya.**

Tiga konsekuensi operasional:

### 2.1 Tangga bukti yang eksplisit

Setiap klaim membawa tingkat bukti:

| Tier | Isi                                            | Contoh dalam korpus                                  |
| ---- | ---------------------------------------------- | ---------------------------------------------------- |
| 1    | Regulasi, monografi resmi, tinjauan sistematis | FHI Ed. II, BPOM 32/2022, Cochrane, WHO TM 2025–2034 |
| 2    | Kajian sejawat / lembaga bereputasi            | EMA Andrographis 2014, NTP 2013                      |
| 3    | Buku, katalog, kompilasi institusional         | Rumphius 1741, van Reede 1693                        |
| 4    | Etnobotani, tesis, naskah primer               | Sukenti 2002, Utami 2019                             |
| 5    | Tradisi lisan / belum terverifikasi            | —                                                    |

Aturan penegakannya: **resep tradisional tidak bisa naik ke Tier 1–2 hanya karena populer.** Bila tidak ada sitasi Tier 1–2, klaim klinis diblokir; resep tetap ditampilkan sebagai warisan budaya.

### 2.2 Penjaga literatur-vs-legenda

Ini agen kesembilan dari sepuluh agen yang memeriksa setiap entri. Tugasnya tunggal: memastikan mitos tidak tampil sebagai fakta medis. Agen ini dapat memblokir entri, dan bila memblokir, konsensus seluruh sistem berubah menjadi `BLOCKED`.

Sistem multi-agen di sini **deterministik** — fungsi murni atas korpus terkurasi, bukan model bahasa besar. Alasan: model generatif tidak boleh menjadi kata terakhir untuk klaim medis.

### 2.3 Sertifikat yang bisa diperiksa

Sertifikat provenans digital (DPC) memuat sembilan field minimum IRCC Nagoya Protocol Art. 17(4), pernyataan GRATK, dan hash SHA-256 atas payload kanonik. Siapa pun dapat menghitung ulang hash dan mendeteksi perubahan — tanpa mempercayai server kami.

Sertifikat menyatakan diri sebagai **selaras** dengan IRCC, bukan sebagai IRCC resmi. Field `matConfirmed` dan `picConfirmed` bernilai `false` selama belum ada perjanjian dan FPIC. Itu bukan kelemahan; itu integritas.

---

## 3. Arsitektur pengetahuan

```
Naskah (10)  ──┐
               ├──► Resep terkutip (8) ──► Flora (19) ──► Monograf
Sitasi (26)  ──┘                              │
                                              ├──► Audit 11 agen ──► Konsensus
                                              ├──► Sertifikat DPC
                                              └──► Ekstrak fitokimia

Praktik lahan (8) ──► Literasi petani ──► Keberlanjutan bahan baku
```

Setiap simpul memiliki id stabil. Resep `res-jampi-watuk` menunjuk naskah `serat-centhini`; naskah itu menunjuk kustodian "Kraton Surakarta"; sitasi `sukenti-2002` memberi dasar bahwa kutipan itu memang ada di jilid III kaca 323.

**Aturan kejujuran data:** ketika sumber berbeda pendapat, kami menampilkan rentang. Serat Kawruh disebut memiliki 1.166 hingga 1.734 ramuan oleh sumber berbeda; kami memakai 1.166 dan menandainya sebagai rentang yang diperdebatkan. Tarikhnya disebut 1831, 1833, dan 1858 — ketiganya dicatat.

---

## 4. Mengapa ini berbeda

| Aspek                 | Aplikasi pemindai biasa      | Basis data komersial    | NUSAFLORA                                             |
| --------------------- | ---------------------------- | ----------------------- | ----------------------------------------------------- |
| Sumber klaim          | Tidak disebut                | Berbayar, tertutup      | Naskah + sitasi bertingkat                            |
| Status bukti          | "Terbukti" untuk semua       | Bervariasi, tersembunyi | Tier eksplisit, ditegakkan agen                       |
| Spesies beracun       | Sering dihilangkan           | Bervariasi              | Ditampilkan dengan label merah                        |
| Pengetahuan adat      | Tidak disentuh               | Diekstraksi             | Mode akses, FPIC ditandai                             |
| Verifikasi sertifikat | Tidak ada                    | Tertutup                | SHA-256, hitung ulang sendiri                         |
| AI                    | Kotak hitam                  | Kotak hitam             | 11 agen deterministik, kode terbuka                   |
| Petani                | Pengguna pasif               | Pemasok data            | Literasi lahan + direktori dana                       |
| Keamanan              | Resep ditampilkan lebih dulu | Label peringatan kecil  | Tanda bahaya mendahului resep, blokir kelompok rentan |
| Konservasi            | Tidak ada                    | Tidak ada               | Indeks risiko + analisis resep yang akan hilang       |

Perbedaan yang paling sulit ditiru bukan fiturnya, melainkan **kesediaan untuk tampil kurang lengkap**. Setiap pesaing yang memilih menampilkan 19 spesies alih-alih 30.000 akan tampak lebih kecil — sampai pembaca menyadari bahwa 30.000 itu tidak dapat ditelusuri satu pun.

---

## 5. Batasan yang diakui

1. **Korpus masih kecil.** 19 spesies dari perkiraan puluhan ribu tumbuhan obat Indonesia. Ini adalah cetak biru yang berjalan, bukan ensiklopedia selesai.
2. **Sebagian naskah tidak dapat diakses.** Serat Kawruh dan lontar sakral berada di tangan kustodian yang membatasi akses. Kami mencatat keberadaannya tanpa menyalin isi terlarang.
3. **Tidak ada uji klinis baru.** Kami tidak melakukan penelitian primer. Kami mengkurasi penelitian yang ada.
4. **AI bukan model terlatih.** Sistem agen adalah aturan deterministik, disengaja demi auditabilitas.
5. **Sertifikat bukan izin.** Hanya otoritas nasional yang dapat menerbitkan IRCC sah.
6. **Direktori pendanaan bukan kemitraan.** 17 program nyata, tanpa afiliasi, tanpa jaminan.
7. **Indeks konservasi adalah heuristik, bukan penilaian IUCN.** Ia menyusun prioritas dari kategori publikasi, status hukum, endemisitas, CITES, dan tekanan pemanfaatan. Kategori IUCN resmi tetap berlaku, dan sistem membatasi dirinya agar tidak melaporkan status lebih buruk daripada kategori resminya.
8. **Sebagian besar korpus belum dapat dilacak ke spesies.** Hanya 11 dari 101 resep yang seluruh bahannya bertaut ke id flora; sisanya menyebut bahan sebagai teks bebas. Ini dinyatakan terbuka di setiap analisis dampak, karena daftar kosong bukan bukti aman.
9. **Triage bukan diagnosis.** Ia menampilkan tanda bahaya dari pedoman publik dan menyembunyikan resep untuk kelompok rentan; ia tidak menegakkan diagnosis dan tidak menggantikan pemeriksaan.

---

## 6. Arah pengembangan

**Fase 3a — dua fitur perintis (sudah berjalan).** _Triage gejala mendahulukan keselamatan_: pohon keputusan yang menampilkan tanda bahaya sebelum satu resep pun, memblokir bayi untuk demam dan ruam, dan mencocokkan hanya resep jalur dalam untuk keluhan sistemik. _Indeks risiko konservasi_: memeringkat flora menurut tekanan kepunahan dan pemanfaatan, lalu menunjukkan resep mana yang hilang bersamanya — pertanyaan yang tidak diajukan aplikasi herbal mana pun. Keduanya dibangun dengan prinsip yang sama: lebih baik menyatakan ketidaktahuan daripada menampilkan angka yang tampak pasti.

**Fase 3 — kedalaman.** Menambah 200 spesies dari FHI Ed. II dengan monograf lengkap; mendigitalkan kutipan halaman-per-halaman dari Serat Centhini jilid III.

**Fase 4 — komunitas.** Portal bagi balian, dukun, dan paguyuban jamu untuk mendaftarkan pengetahuan dengan kendali akses penuh; FPIC digital yang dapat dicabut.

**Fase 5 — institusi.** Menjembatani DPC ke SIKS/ABS Clearing-House sehingga otoritas nasional dapat menerbitkan IRCC resmi terhadap catatan yang sama tanpa entri ulang.

**Fase 6 — petani.** Menautkan setiap batch panen ke monograf dan sertifikat provenans, sehingga nilai tambah pengetahuan kembali ke penanam.

---

## 7. Kesimpulan

Nusantara tidak kekurangan pengetahuan obat. Nusantara kekurangan **wadah yang jujur** untuk menyimpannya.

Wadah itu harus cukup rendah hati untuk menulis "belum ada uji klinis", cukup teliti untuk menyebut kaca naskah, cukup terbuka untuk dihitung ulang hashnya, dan cukup adil untuk tidak mengambil tanpa izin.

NUSAFLORA OS adalah percobaan membangun wadah itu — dimulai dari sembilan belas tumbuhan, sepuluh naskah, dan satu aturan yang tidak boleh dilanggar: **jangan pernah membuat bukti yang belum ada.**

---

### Rujukan utama

- Nagoya Protocol on ABS (CBD, 2010), Art. 6(3)(e), 14, 17(2)–(4)
- WIPO Treaty on IP, GR and Associated TK (GRATK), Geneva, 24 Mei 2024
- UU 11/2013 — pengesahan Nagoya Protocol
- UU 5/2017 — Pemajuan Kebudayaan
- UU 17/2023 — Kesehatan
- UU 27/2022 — Pelindungan Data Pribadi
- Peraturan BPOM 32/2022 — Kriteria dan Tata Laksana Klaim Produk Obat Tradisional
- Farmakope Herbal Indonesia Edisi II (Kemenkes RI, 2017)
- WHO Traditional Medicine Strategy 2025–2034
- Sukenti, K. (2002). _Kajian Etnobotani terhadap Serat Centhini_. IPB.
- Utami, M. (2019). _Sistem Informasi Jamu pada Serat Centhini, Buku Jampi dan Kitab Tibb_. IPB.
