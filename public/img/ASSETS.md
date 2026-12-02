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
