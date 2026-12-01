# Kebijakan Aset & Lisensi

Dokumen ini mencatat aturan yang dipakai saat memutuskan apakah sebuah aset
visual boleh masuk ke repositori ini, beserta keputusan-keputusan yang sudah
diambil. Tujuannya bukan birokrasi: proyek ini menjual klaim soal kedaulatan
dan kejujuran data, dan aset visual adalah tempat paling mudah untuk diam-diam
melanggar prinsip itu.

## Aturan dasar

| Boleh dibundel di repo | Tidak boleh dibundel |
|---|---|
| Dibuat sendiri di dalam repo (CSS, SVG tulis tangan) | Aset pihak ketiga yang lisensinya melarang redistribusi |
| Font/data di domain publik atau berlisensi bebas | Berkas sumber (PSD, AI, EPS) yang dilisensikan untuk pemakaian pribadi |
| Ikon yang dibuat sendiri | Aset berlisensi "free" yang mensyaratkan atribusi di setiap turunan |
| Gambar berlisensi CC0 / CC BY (dengan atribusi tercatat) | Tangkapan layar karya orang lain |

**Prinsip kerja:** kalau sebuah aset hanya boleh *dipakai* tetapi tidak boleh
*diredistribusikan*, aset itu tidak boleh masuk ke Git. Repositori ini dibuka
sebagai *source-available*; apa pun yang di-commit akan ikut didistribusikan.

## Keputusan 1 — Mockup kit Instagram dari Behance (ditolak)

**Rujukan:** `behance.net/gallery/224020793` — *Free Instagram Mockup Kit –
iPhone 16 PSD Templates* oleh d6 store / Vladyslav Dumchykov.

### Kenapa ditolak

**1. Galerinya sendiri bukan berkas yang bisa diunduh.**
Halaman Behance itu adalah portofolio, bukan unduhan. Distribusinya dialihkan
ke Patreon dan Freepik. Bahkan di kolom komentar halaman itu ada dua pengguna
yang secara eksplisit menulis *"Not free"* dan *"Why do you name it as free
project, when its not free?"*. Jadi premis "ini template gratis" sudah tidak
akurat sebelum sampai ke soal hukum.

**2. Lisensi platform melarang hal yang justru kita butuhkan.**
Freepik kini beroperasi sebagai Magnific AI, S.L.U. Ketentuan Penggunaan
(November 2026), §8.1, memberi lisensi untuk mengunduh, memakai, dan
memodifikasi — tetapi dengan batasan yang mematikan untuk kasus ini:

- §8.1(4) — **tidak boleh** menjual, mengalihkan, atau mensublisensikan
  konten atau turunannya. Berkas sumber tidak boleh disebarkan ulang.
- §8.1(3) — **tidak boleh** dimasukkan ke dalam basis data, arsip, atau
  produk stok untuk didistribusikan.
- §8.1(7) — **tidak boleh** dipakai untuk keperluan machine learning / AI.

Poin pertama dan kedua sudah cukup: repositori ini source-available, jadi
meng-commit PSD berarti mendistribusikan berkas sumber — persis yang dilarang.

> Catatan kejujuran: sumber sekunder saling bertentangan soal apakah tier
> gratis Freepik itu "personal use only" atau "komersial boleh dengan
> atribusi". Karena bertentangan, yang dipakai di sini hanya **sumber primer**
> (Ketentuan Penggunaan Magnific), dan kesimpulannya tidak bergantung pada
> perdebatan itu — larangan redistribusi berlaku di semua tier.

**3. Bahkan tanpa soal lisensi, ia adalah artefak yang salah.**
Mockup PSD adalah alat *presentasi statis*: Anda menaruh tangkapan layar di
dalam bingkai ponsel, mengekspor JPEG, lalu mengunggahnya ke Instagram. Itu
tidak bisa menjadi komponen Next.js. Ia tidak punya interaksi, tidak punya
perilaku responsif, dan tidak punya semantik aksesibilitas. Menaruhnya di
dalam aplikasi tidak akan membuat aplikasinya lebih baik — hanya lebih berat.

### Yang diambil sebagai gantinya

Ketertarikan pada bentuk itu sah dan berguna: gaya *phone-framed, screen by
screen* memang cocok untuk aplikasi ini, karena argumen utamanya adalah
"benar-benar adaptif di ponsel". Maka bingkai perangkatnya **digambar sendiri
dengan CSS** di `/pamer`, memakai token warna NUSAFLORA sendiri, dan berisi
representasi layar aplikasi yang sesungguhnya — tanpa satu pun aset
berlisensi.

## Keputusan 2 — Bingkai perangkat CSS (diterima)

`src/components/showcase/DeviceFrame.tsx` menggambar bingkai ponsel dengan
border-radius, notch, dan isi layar. Tidak ada gambar bitmap, tidak ada PSD.
Lisensi: sama dengan kode repositori ini (MIT untuk kode).

Ada satu hal yang **harus** dinyatakan di halaman yang memakainya: isi layar
di dalam bingkai itu adalah **representasi**, bukan tangkapan layar. Angka dan
nama yang ditampilkan diambil dari data korpus yang sebenarnya, tetapi
tata letaknya disederhanakan untuk presentasi. Menyebutnya "screenshot" akan
menjadi klaim palsu kecil yang tidak perlu.
