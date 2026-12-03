# Bahan presentasi NUSAFLORA

Dokumen ini untuk Anda, bukan untuk relasi. Isinya: apa yang sudah nyata, apa
yang masih janji, dan apa yang sebaiknya Anda minta dari orang yang Anda temui.

---

## Satu kalimat pembuka

> "Ini kitab tumbuhan obat Nusantara yang setiap kalimatnya bisa dilacak ke
> naskah atau jurnal asalnya — dan yang tidak ada di sumbernya, tidak kami
> tulis."

Itu yang membedakan proyek ini dari ratusan situs jamu lain. Bukan jumlah
tanaman, bukan tampilan. **Ketertelusuran.**

---

## Angka yang boleh Anda sebut

Angka ini diambil dari korpus saat dokumen dibuat. Sebutkan apa adanya — angka
yang dibulatkan ke atas akan terbongkar dalam lima menit oleh orang yang tahu
bidangnya.

| Yang nyata | Jumlah |
|---|---|
| Spesies dengan monograf lengkap | **25** |
| Di antaranya berfoto asli berlisensi | **25** (100%) |
| Foto ter-bundel, dapat dibaca luring | **25** |
| Naskah sumber (lontar, serat, kitab) | **11** |
| Resep terkuri dengan naskah asal | **108** |
| Resep yang bahannya tertaut ke spesies | **61** |
| Sitasi yang bisa ditelusuri | **48** |
| Aturan interaksi obat–herbal | **36** |
| Halaman situs publik | **160** |
| Uji otomatis | **700+** |

## Tiga hal yang paling layak ditunjukkan

### 1. Setiap resep menyebut status buktinya

Buka satu resep. Di sana tertulis apakah ia *tradisional — belum ada uji
klinis*, atau punya rujukan sejawat. Aplikasi ini menolak menaikkan status
bukti karena sebuah tanaman populer.

**Kenapa ini penting bagi relasi Anda:** orang yang biasa membaca jurnal akan
langsung mengenali mana yang jujur dan mana yang menjual.

### 2. Pemeriksa interaksi yang berjalan di perangkat

`/interaksi` — ketik "warfarin", dan ia menunjukkan Temulawak **MERAH**
(risiko perdarahan), Kelor **KUNING** (vitamin K mengubah efektivitas warfarin).

Yang membuat ini meyakinkan bagi tenaga kesehatan: **tidak ada data yang
dikirim ke server.** Nama obat yang diminum seseorang diproses di ponselnya
sendiri.

Jangan lewatkan satu hal: bila nama obat tidak dikenali, jawabannya
**"tidak dikenali"**, bukan "aman". Itu perbedaan antara alat yang jujur dan
alat yang berbahaya.

### 3. Sumber yang bisa diperiksa sendiri

Halaman `/kredit-foto` menyebut pemotret, lisensi, dan tautan berkas aslinya.
Halaman naskah menyebut edisi dan tahun. Tidak ada foto tanpa atribusi, tidak
ada klaim tanpa sitasi.

---

## Yang harus Anda sampaikan SEBELUM ditanya

Kalau Anda menyembunyikan ini dan relasi menemukannya sendiri, kredibilitas
Anda habis. Kalau Anda menyebutnya lebih dulu, itu justru bukti kejujuran.

| Keterbatasan | Angka |
|---|---|
| Resep terkuri dari yang dideklarasikan naskah | **42 dari 4.251 (0,99%)** |
| Spesies dalam korpus | **25** — dari ribuan yang dipakai di Nusantara |
| Resep tanpa foto bahan | **47** — bahannya belum ada di korpus |
| Akun, pemindaian foto, kontribusi | **hanya di aplikasi penuh**, belum di situs publik |
| Data yang ditulis pengguna | disimpan sebagai berkas JSON di satu server, belum Postgres |
| APK | membungkus situs; bukan salinan korpus |

Cara menyebutnya:

> "Korpusnya masih kecil — 25 spesies, 108 resep. Yang sudah selesai adalah
> **metodenya**: cara mencatat, mengutip, dan menolak mengarang. Menambah isi
> sesudah metode ini benar jauh lebih mudah daripada memperbaiki ribuan entri
> yang dicatat tanpa aturan."

---

## Yang sebaiknya Anda minta

Jangan presentasi untuk memamerkan. Presentasi untuk **mendapatkan sesuatu
yang spesifik**. Tiga permintaan yang paling masuk akal:

### Untuk akademisi / peneliti
> "Saya butuh 10–20 monograf yang Anda nilai paling sering salah dikutip di
> literatur populer. Saya akan masukkan ke korpus lengkap dengan sitasinya,
> dan nama Anda tercatat sebagai peninjau."

### Untuk tenaga kesehatan / apoteker
> "Aturan interaksi kami baru 36. Bisa Anda tandai mana yang salah atau
> berbahaya bila dipakai pasien? Saya butuh koreksi, bukan pujian."

### Untuk lembaga / pemberi dana
> "Kami punya metode dan bukti kerja, tetapi korpusnya 1% dari yang
> dideklarasikan naskah. Yang kami butuhkan adalah waktu kurator, bukan uang
> iklan."

---

## Cara memulai presentasi (5 menit)

1. **Buka `/interaksi`**, ketik obat yang biasa dipakai relasi Anda (kalau
   dia tenaga kesehatan, sebut warfarin atau amlodipin). Biarkan hasilnya
   muncul sendiri.
2. **Klik satu tanaman** dari hasil itu → monografnya, dengan rentang dosis,
   peringatan, dan sitasi.
3. **Buka `/kredit-foto`** → tunjukkan bahwa setiap foto punya pemotret dan
   lisensi.
4. **Sebut angkanya lebih dulu**: "25 spesies, 108 resep, 0,99% dari naskah
   yang menyebut jumlahnya."
5. **Minta satu hal spesifik** dari daftar di atas.

Jangan membuka dengan beranda. Beranda menjual; pemeriksa interaksi
**membuktikan**.

---

## Yang jangan dilakukan

- **Jangan sebut "AI" sebagai nilai jual.** Yang berharga di sini adalah
  sumbernya, bukan modelnya. Menyebut AI lebih dulu membuat orang menduga
  isinya karangan.
- **Jangan menjanjikan Play Store.** Belum ada.
- **Jangan mengklaim validasi medis.** Ini literasi, bukan alat diagnosis —
  dan aplikasinya sendiri mengatakan itu di setiap halaman.
- **Jangan menampilkan foto tanpa menyebut lisensinya.** Itu justru
  merusak satu-satunya hal yang membuat proyek ini berbeda.

---

## Berkas pendukung

- `docs/PASANG-ANDROID.md` — cara memasang di ponsel dan membangun APK
- `public/img/ASSETS.md` — asal-usul setiap gambar
- `docs/KNOWLEDGE-BASE.md` — aturan tingkat bukti
- `docs/ARCHITECTURE.md` — bagaimana sistem dibangun
