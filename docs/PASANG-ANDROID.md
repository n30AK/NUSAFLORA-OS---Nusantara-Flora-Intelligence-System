# Memasang NUSAFLORA di Android

Dokumen ini untuk siapa pun yang ingin membuka NUSAFLORA seperti aplikasi di
ponsel — ikon di layar utama, tanpa bilah alamat, dan tetap terbaca saat
jaringan mati.

## Apa yang sebenarnya dipasang

NUSAFLORA dipasang sebagai **PWA** (*Progressive Web App*), bukan sebagai
berkas APK.

| | PWA | APK |
|---|---|---|
| Yang diunduh | Tidak ada berkas — peramban memasangnya dari situs | Berkas `.apk` |
| Pembaruan | Otomatis saat dibuka | Unduh ulang manual |
| Ikon di layar utama | Ya | Ya |
| Tanpa bilah alamat | Ya | Ya |
| Terbaca luring | Ya, halaman yang sudah dibuka | Ya seluruh aplikasi |

Perbedaannya halus di pemakaian sehari-hari, tetapi nyata: PWA **selalu
terbaru**, sedangkan APK perlu diperbarui sendiri oleh pemakainya.

## Cara memasang (Chrome di Android)

1. Buka alamat aplikasi di **Chrome**. Alamat yang dipakai di sini adalah
   alamat pratinjau sandbox; alamat produksi Anda sendiri nanti juga bisa.
2. Tunggu sampai halaman masuk tampil.
3. Ketuk tombol **⬇ Pasang aplikasi** di panel kiri. Bila tombol itu belum
   muncul, ketuk menu **⋮** di kanan atas → **Instal aplikasi** / **Tambahkan
   ke layar utama**.
4. Setujui. Ikon NUSAFLORA muncul di layar utama.

Setelah dipasang, aplikasi membuka `/masuk` lebih dulu — sesuai permintaan —
dengan tombol **Baca tanpa akun** bila Anda hanya ingin membaca.

## Yang tersedia saat luring

Service worker menyimpan kerangka aplikasi saat pertama dibuka:

- beranda, daftar kitab, naskah, dan resep — disiapkan langsung;
- halaman lain yang **pernah Anda buka** saat daring — tersimpan sendiri;
- halaman yang belum pernah dibuka → muncul halaman "belum tersimpan" yang
  menyebut apa saja yang masih bisa dibaca.

Halaman akun (`/masuk`, `/saya`) **tidak pernah** disimpan. Alasannya: pada
perangkat yang dipakai bergantian, menyajikan halaman akun orang sebelumnya
dari cache adalah kebocoran privasi.

Hasil pindai dan cek interaksi juga tidak disimpan — jawaban lama yang
ditampilkan sebagai jawaban baru lebih berbahaya daripada pesan "tidak ada
koneksi".

## Kenapa belum ada APK

Membuat APK butuh Flutter atau Android SDK beserta JDK, dan keduanya tidak
tersedia di lingkungan tempat aplikasi ini dikembangkan. Klaim "APK siap" tanpa
berkas yang benar-benar terkompilasi hanya akan membuang waktu Anda.

Kalau APK tetap dibutuhkan, ada dua jalur yang benar-benar bisa ditempuh:

1. **Wrapper WebView** — proyek Flutter di `flutter_app/` sudah ada dan sudah
   memakai token desain yang sama. Ia dapat dibungkus menjadi APK di komputer
   yang punya Android SDK:
   ```bash
   flutter build apk --release
   ```
   Keluaran: `flutter_app/build/app/outputs/flutter-apk/app-release.apk`
2. **Bubblewrap (TWA)** — membungkus PWA ini menjadi APK tanpa menulis ulang
   antarmuka. Syaratnya situs sudah berjalan di HTTPS dengan domain sendiri.

Keduanya perlu dijalankan di mesin yang punya Android SDK; langkah itu tidak
dapat dilakukan dari sini.

## Memeriksa bahwa pemasangan berhasil

Buka aplikasi yang sudah terpasang, lalu:

- tidak ada bilah alamat di atas;
- ikon muncul di layar utama dengan lambang daun;
- matikan data seluler dan Wi-Fi, lalu buka **Kitab** — daftarnya tetap tampil.
