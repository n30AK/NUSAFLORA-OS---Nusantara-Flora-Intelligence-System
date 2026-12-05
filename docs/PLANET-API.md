# Apakah Planet API berguna untuk NUSAFLORA OS?

Diperiksa 2026-12-01. Pendeknya: **untuk akhir-akhir ini tidak**, dan memasukkannya
sekarang justru akan merusak hal yang sudah berjalan baik di aplikasi ini.

Dokumen ini menuliskan alasannya, apa yang bisa dipakai **nanti** bila
keadaannya berubah, dan apa yang **justru bisa dikerjakan sekarang** tanpa
Planet sama sekali.

---

## 1. Yang sebenarnya didapat dari paket gratis

Paket gratis Planet adalah **Exploration / Platform**, dan isinya berbeda dari
yang biasanya dibayangkan orang saat mendengar "Planet API":

| Bisa                                          | Tidak bisa                              |
| --------------------------------------------- | --------------------------------------- |
| Membuka **data terbuka**: Sentinel-2, Landsat | Mengunduh citra **PlanetScope** (3 m)   |
| Memakai alat olah di Planet Insights Platform | Memesan data di area Anda sendiri (AOI) |
| Data contoh Sandbox di ratusan lokasi         | Batch Analysis API                      |
| —                                             | Citra lebih baru dari 30 hari           |

Penelusuran ke dokumentasi Planet menyebutkannya tegas: _"The Exploration
(Platform) plan provides processing tools and access to open datasets (e.g.,
Sentinel‑2, Landsat), but it does not include download access to Planet's
high‑resolution commercial imagery (PlanetScope, SkySat)"_. Untuk mengunduh
PlanetScope perlu paket imagery berbayar (Area Under Management), mulai dari
ribuan dolar.

Artinya: **nama "Planet" tidak membawa resolusi 3 m.** Yang tersedia hanyalah
Sentinel-2 (10 m) dan Landsat (30 m) — dan keduanya **dapat diakses tanpa
Planet sama sekali**, langsung dari ESA dan USGS, gratis, tanpa kunci API,
tanpa syarat.

---

## 2. Apa yang dibutuhkan peta satelit, dan apa yang dimiliki aplikasi ini

Untuk memakai citra satelit secara bermakna, dibutuhkan **titik atau poligon**:
"spesies ini tumbuh di sini", "lahan ini ditanami ini".

Aplikasi ini **tidak memiliki satu pun koordinat**. Diperiksa menyeluruh:

```
grep -rn "bbox|GeoJSON|polygon" src/lib src/app   → tidak ada hasil
```

Yang dimiliki adalah **nama wilayah**: `distribution` berisi `"Jawa"`,
`"Sumatera"`, `"Seluruh Indonesia"`, dan `OCCURRENCE` berisi pulau — bukan
provinsi, bukan kabupaten, bukan titik.

Dan ketiadaan itu **disengaja**. `src/lib/codex/distribution.ts` menulis
alasannya sendiri:

> _"No public dataset measures that for wild or mixed-garden medicinal plants.
> BPS measures harvested area and production for ~15 commercial biofarmaka
> commodities only. Publishing a 'population of medicinal plants per regency'
> figure would therefore be fabrication."_

Korpus ini memilih **tidak mengarang** ketimbang menampilkan peta yang terlihat
meyakinkan. Menambahkan lapisan citra di atas "Jawa" akan mengubah pilihan itu
menjadi kebalikannya: peta satelit yang presisi sampai 10 meter, ditempelkan
pada klaim yang presisinya hanya "pulau". Pembaca akan menyimpulkan ketelitian
yang tidak dimiliki datanya — dan itu bentuk kebohongan yang paling sulit
dilihat, karena tampilannya meyakinkan.

---

## 3. Inkonsistensi yang ditemukan (ini yang layak dikerjakan)

Saat memeriksa, ada satu hal yang **memang** perlu dibereskan, dan tidak
butuh Planet sama sekali.

`distribution.ts` memuat dua dataset yang **tidak memakai satuan wilayah yang
sama**:

| Dataset                  | Satuan   | Contoh                            |
| ------------------------ | -------- | --------------------------------- |
| `OCCURRENCE`             | pulau    | `"Jawa"`, `"Sumatera"`            |
| `PRODUCTION_BY_PROVINCE` | provinsi | `"Jawa Timur"`, `"DI Yogyakarta"` |

Akibatnya, delapan pasangan provinsi–komoditas yang diklaim BPS tidak dapat
dicocokkan dengan klaim sebaran mana pun:

```
Jawa Timur      Kunyit
Jawa Timur      Jahe
Jawa Timur      Sambiloto
Jawa Tengah     Temulawak
Jawa Tengah     Kencur
Jawa Barat      Jahe
Jawa Barat      Kapulaga
DI Yogyakarta   Temulawak
```

Sementara `OCCURRENCE` hanya tahu "Jawa". Jadi pertanyaan wajar dari pembaca —
_"kalau kunyit diproduksi di Jawa Timur, apakah korpus menyatakan kunyit tumbuh
di Jawa?"_ — **tidak dapat dijawab sistem**, padahal jawabannya ada di dua
tempat berbeda di berkas yang sama.

Yang bisa dilakukan tanpa Planet, tanpa data baru, tanpa mengarang apa pun:

1. **Pemetaan pulau → provinsi** sebagai data eksplisit (Jawa = Banten, DKI,
   Jawa Barat, Jawa Tengah, DI Yogyakarta, Jawa Timur). Ini fakta geografis,
   bukan klaim biologis.
2. **Agen audit baru** yang memeriksa: setiap provinsi di
   `PRODUCTION_BY_PROVINCE` harus berada di pulau yang tercatat di
   `OCCURRENCE` untuk komoditas yang sama. Ketidakcocokan → temuan.
3. **Uji penjaga** yang memastikan penambahan wilayah baru tidak memakai
   satuan campuran lagi.

Nilai pekerjaan ini: ia menangkap ketidakkonsistenan **yang sekarang sudah ada**
dan mencegah yang baru, tanpa satu byte citra satelit.

---

## 4. Bila nanti PlanetScope memang dibutuhkan

Syaratnya jelas dan tidak bisa dilompati:

- Paket berbayar (Area Under Management), bukan yang gratis.
- **Koordinat nyata** untuk tiap klaim sebaran — ini berarti kerja lapangan
  atau data herbarium dengan lintang/bujur, bukan pekerjaan perangkat lunak.
- Izin penggunaan: citra PlanetScope berlisensi komersial; menampilkannya
  publik butuh paket yang mengizinkannya.

Selama tiga syarat itu belum ada, menambahkan klien Planet hanya menghasilkan
kode yang tidak pernah memanggil apa pun — persis pola `ops_agent_runs` dan
`rehash_needed` yang sudah dua kali ditemukan di repo ini: kolom/skema yang
menjanjikan sesuatu yang tidak pernah dijalankan kode.

Karena itu **tidak** dibuat sekarang.

---

## 5. Yang justru lebih berharga daripada Planet

Aplikasi ini punya 25 spesies, 11 naskah, 108 resep, 48 sitasi. Yang paling
membatasi kegunaannya bukan ketiadaan citra satelit, melainkan:

- **Ketiadaan koordinat** — tanpa itu, tidak ada analisis spasial apa pun yang
  sah, satelit atau bukan.
- **8 pasangan BPS yang tidak dapat dicocokkan** (bagian 3).
- **Ketiadaan akun admin** — sudah dibuat, tetapi belum pernah dipakai masuk
  dari mesin yang bisa menjangkau Supabase.

Urutan yang masuk akal: bereskan yang ketiga dulu (satu kali, 10 menit),
lalu yang kedua (pekerjaan kode, tidak butuh data baru), lalu yang pertama
(kerja lapangan, bukan kerja perangkat lunak).

---

## Ringkasan satu paragraf

Planet API gratis tidak memberi citra PlanetScope — hanya alat olah dan data
terbuka yang bisa diambil gratis dari ESA/USGS tanpa Planet. Aplikasi ini tidak
punya satu pun koordinat, dan itu pilihan yang benar karena datanya hanya
setingkat pulau. Menambahkan peta satelit di atasnya akan menciptakan kesan
presisi yang tidak dimiliki datanya. Yang layak dikerjakan justru menemukan
inkonsistensi satuan wilayah di `distribution.ts` — dan itu bisa dimulai tanpa
Planet sama sekali.
