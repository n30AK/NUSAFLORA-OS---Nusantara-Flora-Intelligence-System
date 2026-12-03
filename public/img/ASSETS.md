# Gambar di `public/img/`

Semua berkas di folder ini dibuat khusus untuk NUSAFLORA OS dengan model
pembuat gambar, dan tidak memuat karya pihak ketiga. Tidak ada foto stok,
tidak ada tangkapan layar, dan tidak ada citra naskah asli yang disalin.

| Berkas | Dipakai di | Isi |
|---|---|---|
| `hero-kitab.jpg` | Beranda, hero | Naskah lontar terbuka, kunyit, lengkuas, kayu manis di meja kayu |
| `metode-spesimen.jpg` | Beranda, bagian metode | Tangan memeriksa spesimen herbarium dengan loupe |
| `band-korpus.jpg` | Beranda, pita ajakan | Rak apotek herbal: jar kaca berisi rempah kering |

## Aturan yang berlaku

`docs/ASSETS-LISENSI.md` melarang membundel aset yang hanya boleh dipakai
tetapi tidak boleh didistribusikan ulang. Repositori ini *source-available*,
jadi setiap berkas yang di-commit ikut didistribusikan.

Karena itu gambar hasil pembuatan sendiri dipilih, bukan foto dari mesin
pencari gambar. Foto naskah atau tanaman yang ditemukan di web hampir selalu
memiliki pemegang hak yang tidak dapat dipastikan — dan memakainya berarti
melanggar prinsip yang justru dijual aplikasi ini.

## Bila gambar diganti

1. Simpan dengan nama yang sama, atau perbarui rujukannya di
   `src/app/page.tsx`.
2. Perbarui tabel di atas: berkas, tempat dipakai, dan isinya.
3. Jangan menambahkan gambar yang lisensinya tidak jelas. Kalau ragu,
   jangan dimasukkan.

# Gambar di `public/img/hero/`

Ilustrasi latar untuk kepala halaman modul, dibuat oleh
`scripts/gen-heroes.mjs` (SVG tulis tangan, nol aset pihak ketiga). Semuanya
memakai bahasa bentuk yang sama: siluet botani di kanan, berkas cahaya tosca,
ruang kosong di kiri untuk teks.

| Berkas | Dipakai di |
|---|---|
| `kitab.svg` | Kitab, spesies, kingdom, jelajah, cari |
| `naskah.svg` | Naskah Nusantara + semua halaman detail naskah |
| `resep.svg` | Resep & ramuan, Farm-to-Bottle |
| `lahan.svg` | Lahan, budidaya, NUSA-TANIA |
| `konservasi.svg` | Risiko konservasi, triage gejala |
| `interaksi.svg` | Cek interaksi jamu–obat |
| `riset.svg` | Penelusuran sumber, telusur |
| `data.svg` | Data terbuka, dashboard pemerintah, sebaran |
| `default.svg` | Modul lain yang kepalanya memakai `ModuleHeader` |

## Batas yang berlaku

Ilustrasi ini menyampaikan **suasana modul**, bukan identitas tumbuhan. Ia
tidak pernah dipakai pada halaman identifikasi, dosis, atau keselamatan — untuk
itu berlaku aturan yang lebih ketat di `docs/ASSETS-LISENSI.md`.

## Kenapa belum ada foto asli spesies

Permintaan "foto sambiloto asli, bukan kartun" belum dapat dipenuhi dari
lingkungan pengembangan ini, dan alasannya bukan kemalasan:

1. `upload.wikimedia.org` dan `commons.wikimedia.org` **tidak terjangkau** dari
   sandbox ini (diperiksa: kode 000 / exit 35). Nol foto berlisensi bebas dapat
   diunduh.
2. Mesin pencari gambar yang tersedia hanya mengembalikan **foto stok
   berbayar** (Dreamstime, Shutterstock) dan foto produk. Semuanya berhak
   cipta; `docs/ASSETS-LISENSI.md` melarang membundelnya, dan melanggar aturan
   itu di aplikasi yang menjual kejujuran data akan menjadi ironi yang mahal.
3. Tabel `species_images` di Supabase proyek ini **ada tetapi kosong**
   (0 baris) — jadi tidak ada foto yang bisa diambil dari sana.

Yang bisa dilakukan tanpa melanggar aturan: membaca angka itu sebagai
pekerjaan yang belum selesai, bukan yang sudah selesai, dan mengatakannya.

# Gambar di `public/img/flora/`

25 ilustrasi untuk 25 spesies korpus, dibuat oleh `scripts/gen-flora.mjs`.

## Berkas ini BUKAN foto

Namanya diawali `ilustrasi-` dengan sengaja — bukan `foto-`. Bentuk daun, tepi,
dan pertulangan dibaca dari data morfologi korpus, lalu digambar ulang dengan
lapisan bayangan, sorotan, kedalaman bidang, dan butir cahaya. Hasilnya
terbaca seperti foto makro, tetapi ia **rekonstruksi**, bukan rekaman.

`src/lib/codex/media.ts` menetapkan aturan yang mengikat seluruh aplikasi:

> kreasi AI boleh dipajang sebagai ILUSTRASI, wajib berlabel, dan DILARANG
> dipakai pada halaman identifikasi, dosis, atau keselamatan.

Karena itu `IlustrasiFlora` **selalu** menempelkan lencana "Ilustrasi
sintetis" dan tidak menyediakan prop untuk mematikannya. `alt`-nya berbunyi
"Bukan foto spesimen". Uji di `IlustrasiFlora.test.ts` mengunci ketiganya.

## Mengapa belum ada foto sungguhan

Sama seperti yang tertulis di atas: `upload.wikimedia.org` dan
`commons.wikimedia.org` tidak terjangkau dari lingkungan pengembangan, mesin
pencari hanya mengembalikan foto stok berbayar, dan `species_images` di
Supabase masih kosong. Tidak ada satu pun foto berlisensi bebas yang dapat
diunduh dari sini.

Kalau foto asli tersedia kelak, ia masuk sebagai berkas **berbeda**
(`foto-sp-kelor.jpg`) dengan atribusi tercatat, dan komponennya memakai foto
itu lebih dulu — ilustrasi tetap tinggal sebagai cadangan saat foto tidak ada.
