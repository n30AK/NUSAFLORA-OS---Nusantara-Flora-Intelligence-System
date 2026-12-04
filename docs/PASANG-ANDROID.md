# Memasang NUSAFLORA di Android

Dokumen ini untuk siapa pun yang ingin membuka NUSAFLORA seperti aplikasi di
ponsel — ikon di layar utama, tanpa bilah alamat, dan tetap terbaca saat
jaringan mati.

## Apa yang sebenarnya dipasang

NUSAFLORA dipasang sebagai **PWA** (_Progressive Web App_), bukan sebagai
berkas APK.

|                     | PWA                                                | APK                 |
| ------------------- | -------------------------------------------------- | ------------------- |
| Yang diunduh        | Tidak ada berkas — peramban memasangnya dari situs | Berkas `.apk`       |
| Pembaruan           | Otomatis saat dibuka                               | Unduh ulang manual  |
| Ikon di layar utama | Ya                                                 | Ya                  |
| Tanpa bilah alamat  | Ya                                                 | Ya                  |
| Terbaca luring      | Ya, halaman yang sudah dibuka                      | Ya seluruh aplikasi |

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

## APK: sudah tersedia

APK uji sudah ada dan dapat diunduh dari halaman rilis. Rinciannya di
bagian **Status APK: SUDAH ADA** di bawah — termasuk cara memasang dan
sejarah panjang kenapa sebelumnya selalu gagal.

## Memeriksa bahwa pemasangan berhasil

Buka aplikasi yang sudah terpasang, lalu:

- tidak ada bilah alamat di atas;
- ikon muncul di layar utama dengan lambang daun;
- matikan data seluler dan Wi-Fi, lalu buka **Kitab** — daftarnya tetap tampil.

---

# Memasang dari situs publik (GitHub Pages)

Sejak situs `docs/` dilengkapi manifest dan service worker, tautan publik
**dapat dipasang langsung** tanpa memasang apa pun dari toko aplikasi.

## Untuk relasi yang menerima tautan

Kirim satu alamat:

    https://n30ak.github.io/NUSAFLORA-OS---Nusantara-Flora-Intelligence-System/

Lalu:

1. Buka di **Chrome** Android.
2. Ketuk menu **⋮** → **Instal aplikasi** (atau **Tambahkan ke layar utama**).
3. Ikon NUSAFLORA muncul di layar utama. Setelah dibuka sekali, seluruh
   halaman yang pernah dikunjungi terbaca tanpa jaringan.

Di iPhone jalannya berbeda: Safari → **Bagikan** → **Tambahkan ke Layar
Utama**. Tetap berfungsi; hanya tidak bisa luring penuh seperti di Android.

## Kenapa menu Beranda · Kitab · Pindai · Lahan · Saya tidak terlihat

Menu bawah itu milik **aplikasi lengkap** (`npm run dev` / `npm start`), bukan
milik salinan statis di GitHub Pages. Bilahnya memang hanya tampil di layar
sempit — `lg:hidden` di `src/components/shell/AppShell.tsx` — jadi di ponsel
ia muncul, tetapi **hanya ketika yang dibuka adalah aplikasinya**, bukan
tautan Pages.

Tautan Pages sengaja berupa salinan baca-saja: seluruh korpus bacaan ada di
sana, tetapi pemindaian kamera, kontribusi, dan akun berjalan di aplikasi.

Di situs publik, navigasi kini ada di **tombol garis tiga** di kanan atas
header — kedelapan tujuan (Beranda, Spesies, Naskah, Resep, Lahan, Kebijakan,
Cek interaksi, Kredit foto) terbuka dari sana. Tombolnya bekerja tanpa
JavaScript karena memakai `details`/`summary` bawaan peramban.

## Kamera di dalam pratinjau

Bila aplikasi dibuka **di dalam bingkai** (pratinjau sandbox), kamera
langsung di halaman **tidak dapat** dipakai. Ini batasan yang tidak bisa
dipaksakan dari kode aplikasi: izin kamera di dalam `<iframe>` dimiliki
dokumen induk lewat `allow="camera"`, di luar kendali halaman kita.

Yang aplikasi lakukan — dan ini yang penting — adalah **tidak menghalangi**
jalur yang berhasil:

1. ia memeriksa izin lebih dulu, lalu mengubah tombol utama menjadi
   **«Ambil foto»**;
2. mengetuknya langsung membuka **aplikasi kamera Android**, tanpa galat
   di antaranya;
3. foto yang dipotret kembali ke halaman dan langsung dibaca.

Pilihan lain: **Pilih galeri**.

Jadi bila Anda melihat pesan bahwa kamera langsung tidak tersedia, itu
bukan kerusakan dan bukan penolakan Anda — gunakan tombol «Ambil foto» di
bawahnya. Di aplikasi yang dibuka **langsung** (bukan di dalam bingkai),
kamera langsung berfungsi normal dan pratinjau video muncul di halaman.

## Soal APK

Ada dua jalur, dan keduanya sah. Pilih sesuai kebutuhan.

|                             | Dipasang dari situs (PWA) | APK                               |
| --------------------------- | ------------------------- | --------------------------------- |
| Yang dibagikan              | Satu tautan               | Berkas `.apk`                     |
| Ukuran                      | 0 byte                    | ± 1 MB                            |
| Muncul di Play Store        | Tidak                     | Tidak (kecuali diunggah)          |
| Pembaruan                   | Otomatis                  | Perlu pasang ulang                |
| Peringatan keamanan Android | Tidak ada                 | Ada ("dari sumber tidak dikenal") |
| Kesan saat presentasi       | "Buka tautannya saja"     | "Ini aplikasinya"                 |

**Rekomendasi:** bagikan tautan untuk pemakaian sehari-hari, dan simpan APK
untuk momen ketika kesan "ini aplikasi" penting — misalnya saat bertemu relasi
yang akan menilai keseriusan proyek.

## Status APK: SUDAH ADA

APK uji tersedia di halaman rilis:

    https://github.com/n30AK/NUSAFLORA-OS---Nusantara-Flora-Intelligence-System/releases

Berkasnya `nusaflora.apk` (~1,3 MB). Paket `id.nusaflora.os`, versi 1.0.0.

### Cara memasang

1. Unduh `nusaflora.apk`.
2. Buka berkasnya. Android menanyakan **"Instal dari sumber ini"** —
   izinkan untuk aplikasi berkas atau Chrome yang Anda pakai.
3. Ketuk **Instal**, lalu **Buka**.

Ditandatangani **kunci uji**, bukan kunci rilis. Cukup untuk dipasang dan
dicoba; untuk dibagikan permanen, isi rahasia `ANDROID_KEYSTORE_BASE64`,
`ANDROID_KEYSTORE_PASSWORD`, dan `ANDROID_KEY_ALIAS` di repositori.

### Kenapa dulu selalu gagal

Enambelas percobaan gagal sebelum satu APK dihasilkan. Penyebabnya
berlapis, dan tiap lapisan menutupi lapisan di bawahnya:

| Gejala                                          | Sebab sebenarnya                                                                                                                                                 |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Build menggantung sampai job habis              | Bubblewrap menunggu isian `versionName` di TTY. Pipe, `yes`, dan `script -qec` tidak cukup — inquirer butuh TTY sungguhan                                        |
| `The provided androidSdk isn't correct`         | `@bubblewrap/core` mencari folder `tools/` di akar SDK; image runner tidak punya                                                                                 |
| `java.io.FileNotFoundException: --ks-key-alias` | Rahasia kata sandi yang KOSONG tetap dioper, sehingga Bubblewrap mengira sudah ada dan memakai alias kosong                                                      |
| `ERROR stderr maxBuffer length exceeded`        | **`@bubblewrap/core` memanggil `./gradlew assembleRelease` lewat `execFile`, yang buffer-nya 1 MB.** Gradle mencetak lebih dari itu, jadi prosesnya dibunuh Node |

Yang terakhir itu akar yang paling lama tersembunyi: Bubblewrap memang
sempat mencetak "Generated Android APK", tetapi prosesnya dibunuh sesudah
itu sehingga tidak ada berkas yang tersisa. Solusinya bukan memperbaiki
lingkungan, melainkan **memanggil Gradle langsung** (keluaran ke berkas,
bukan buffer), lalu `zipalign` + `apksigner`. Itu yang kini dilakukan
`.github/workflows/apk.yml`.

### Kamera di dalam APK

Di dalam APK, halaman dibuka **langsung** (bukan di dalam bingkai
pratinjau), jadi kamera langsung berfungsi normal dan pratinjau video
muncul di halaman. Batasan kamera-dalam-bingkai hanya berlaku untuk
pratinjau sandbox, tidak untuk APK ini.

## Cara membangun APK

APK dibangun di GitHub Actions, bukan di laptop. Menunya:

**Actions → APK → Run workflow**

Hasilnya dapat diunduh dari halaman _run_ itu (bagian _Artifacts_), atau
otomatis terlampir ke **Releases** bila dipicu dengan tag `apk-v1.0.0`.

### Jalan yang paling pasti: `bubblewrap init` di mesin sendiri

Bubblewrap menanyakan beberapa hal lewat `inquirer`, yang membutuhkan TTY —
tidak dapat dijawab dari pipeline. Di laptop/PC Anda, satu kali:

    npm install -g @bubblewrap/cli@1.21.0 @bubblewrap/core@1.21.0
    cp twa-manifest.json ke-folder-kosong/
    cd ke-folder-kosong && bubblewrap init --manifest twa-manifest.json

Jawab pertanyaannya, lalu commit folder hasilnya (berisi proyek Android +
`manifest-checksum.txt`). Setelah itu workflow tidak perlu menjawab apa pun
lagi: keberadaan `manifest-checksum.txt` membuat Bubblewrap langsung
membangun.

### Yang perlu disiapkan sekali

APK yang ditandatangani dengan kunci berbeda **tidak dapat memperbarui**
versi sebelumnya — Android akan menolak dengan pesan "aplikasi tidak
terpasang". Karena itu buat kunci tetap lebih dulu:

    keytool -genkey -v -keystore nusaflora.jks \
      -alias nusaflora -keyalg RSA -keysize 2048 -validity 10000

Simpan `nusaflora.jks` di tempat aman — **bukan** di repositori. Lalu isi
tiga _secret_ di **Settings → Secrets and variables → Actions**:

| Nama                        | Isi                        |
| --------------------------- | -------------------------- |
| `ANDROID_KEYSTORE_BASE64`   | `base64 -w0 nusaflora.jks` |
| `ANDROID_KEYSTORE_PASSWORD` | kata sandi keystore        |
| `ANDROID_KEY_ALIAS`         | `nusaflora`                |

Tanpa ketiganya, workflow tetap berjalan tetapi memakai kunci debug, dan APK
hasilnya **tidak dapat diperbarui** — hanya untuk uji coba.

### Sidik sertifikat: tidak ada lagi langkah manual

Agar APK membuka tanpa bilah alamat Chrome, `host` aplikasi harus menyajikan
`/.well-known/assetlinks.json` yang memuat sidik SHA-256 sertifikat APK.
Dulu itu langkah manual yang mudah terlupa — dan memang terlupa: berkas di
situs Pages berisi daftar sidik **kosong**.

Sekarang workflow **APK** menutup lingkarannya sendiri:

1. Menandatangani APK, lalu membaca sidiknya dari APK itu
   (`keytool -printcert -jarfile`; cadangan `apksigner verify --print-certs`).
2. Menyimpannya sebagai rahasia Worker `ANDROID_SHA256_CERT_FINGERPRINTS`.
3. Mengambil `https://<host>/.well-known/assetlinks.json` dan **gagal**
   bila sidik hari itu tidak ada di dalamnya.

Tidak ada deploy ulang: rutenya `force-dynamic`, dibaca saat request.

Sebabnya: setiap build memakai kunci debug baru, jadi sidiknya berubah.
Mendaftarkannya manual berarti tautan putus pada build berikutnya tanpa ada
yang menyadarinya.

Satu hal yang tetap perlu diketahui: **APK tanpa keystore rilis tidak dapat
memperbarui versi sebelumnya.** Bila rilis sebelumnya dipasang, copot dulu
sebelum memasang yang baru. Mengisi `ANDROID_KEYSTORE_BASE64` menghilangkan
masalah ini sekaligus membuat sidiknya tetap.

## Batas yang harus disampaikan apa adanya

- **APK bukan salinan korpus.** Ia membuka situs. Tanpa jaringan pada
  pemakaian pertama, tidak ada yang bisa dibaca.
- **Tidak ada di Play Store.** Memasangnya memerlukan izin "sumber tidak
  dikenal" — hal biasa untuk aplikasi internal, tetapi harus disebut lebih
  dulu supaya relasi tidak terkejut.
- **Halaman interaktif penuh** (akun, pemindaian foto, kontribusi) berjalan
  di aplikasi Next.js, bukan di APK ini. Yang ada di APK adalah seluruh
  korpus baca-saja **ditambah pemeriksa interaksi** yang berjalan di perangkat.
