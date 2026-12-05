# Membuat akun pengelola dashboard — dari nol

Panduan ini dimulai dari komputer yang belum punya apa pun. Sesudah selesai,
Anda bisa masuk ke dashboard `/ops` yang membaca dan menulis ke basis data
produksi.

Perkiraan waktu: **20 menit**, sebagian besar menunggu `npm install`.

Kenapa ada panduan terpisah untuk satu langkah ini: akun pengelola pertama
harus dibuat dengan kunci `service_role`, dan kunci itu tidak pernah masuk ke
repo, ke chat, atau ke berkas mana pun. Hanya Anda yang boleh memegangnya.

---

## Gambaran besar

Empat benda terlibat. Sebaiknya pahami perannya sebelum mengetik apa pun,
karena sebagian besar kebingungan pada langkah ini berasal dari tertukarnya
keempatnya.

| Benda               | Perannya                                                 |
| ------------------- | -------------------------------------------------------- |
| **Supabase**        | Tempat akun dan data dashboard disimpan                  |
| **Skrip**           | Membuat akun di Supabase; dijalankan sekali dari terminal |
| **Server Next.js**  | Aplikasinya sendiri; harus diberi kunci agar membaca DB   |
| **Browser**         | Hanya untuk masuk setelah akunnya ada                     |

Satu hal yang paling sering salah: **skrip dan server adalah dua hal berbeda**,
dan keduanya butuh kunci yang sama. Skrip memakainya sekali untuk membuat akun.
Server memakainya terus-menerus untuk membaca akun itu. Bila server tidak
mendapat kunci, ia diam-diam memakai berkas lokal — dan akun yang baru Anda buat
di Supabase tidak akan bisa masuk. Dashboard sekarang menampilkan peringatan
besar bila itu terjadi (Langkah 6).

---

## Langkah 1 — Pasang Node.js

Butuh **Node.js 20.9 atau lebih baru**. Periksa dulu:

```bash
node --version
```

Bila muncul `v20.9.0` atau lebih tinggi, lewati langkah ini. Bila belum, ambil
dari <https://nodejs.org> (pilih LTS), atau:

```bash
# macOS dengan Homebrew
brew install node

# Ubuntu/Debian
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
```

> Versi lama akan gagal dengan pesan soal `engines`. Itu bukan bug — Next.js 16
> memang membutuhkannya.

---

## Langkah 2 — Ambil kodenya

```bash
git clone https://github.com/n30AK/NUSAFLORA-OS---Nusantara-Flora-Intelligence-System.git
cd NUSAFLORA-OS---Nusantara-Flora-Intelligence-System
```

Pastikan skripnya ada:

```bash
ls scripts/buat-admin-produksi.mjs
```

Bila menjawab _No such file_ — berarti dashboard belum digabung ke `main` —
ambil skripnya dari cabang pengembangan tanpa berpindah cabang:

```bash
git fetch origin arena/fe0ca348-nusaflora-os-nusantara-flora-i
git checkout FETCH_HEAD -- scripts/
```

---

## Langkah 3 — Pasang dependensi

Ini langkah yang dilewatkan banyak orang, lalu bingung kenapa `next` tidak
dikenal.

```bash
npm install
```

Sekitar 1–3 menit. Skrip pembuat akun sendiri **tidak** membutuhkan ini — ia
hanya memakai modul bawaan Node — tetapi server aplikasinya butuh.

---

## Langkah 4 — Ambil kunci rahasia dari Supabase

1. Buka <https://supabase.com/dashboard> dan pilih proyek
   **`emewanoimhpualuegduw`**.
2. Menu kiri: **Project Settings** → **API Keys**.
3. Halaman itu punya **dua bagian**. Yang Anda butuhkan ada di bagian kedua:
   **Secret keys** — _bukan_ **Publishable key**.
4. Pada baris **`default`** di **Secret keys**, klik ikon mata lalu **Copy**.
   Nilainya berawalan **`sb_secret_…`**.

> **Jangan tertukar.** **Publishable key** (`sb_publishable_…`) tertanam di
> peramban dan aman dibaca siapa pun — tetapi ia **tidak dapat menulis** ke
> `ops_admins`. Memakai kunci itu akan berakhir dengan `HTTP 401/403`.

> **`sb_secret_…` atau `service_role`?** Keduanya diterima. Pilih
> `sb_secret_…` karena kunci `service_role` yang lama **pensiun awal 2027**.
> Kunci lama ada di tautan **View legacy API keys**.

Simpan kunci itu **hanya** di terminal. Jangan ke berkas `.env`, jangan ke
WhatsApp, jangan ke chat — apa pun yang masuk ke sana harus dianggap bocor.

---

## Langkah 5 — Buat akunnya

Siapkan dulu kata sandi **minimal 12 karakter** di pengelola kata sandi. Tidak
ada aturan simbol; panjang lebih penting daripada kerumitan. Kata sandi tidak
disimpan di mana pun — bila hilang, akunnya harus dibuat ulang.

Jalankan sebagai **satu baris** (garis miring terbalik `\` hanya pemutus baris):

```bash
SUPABASE_SERVICE_ROLE_KEY='sb_secret_…' \
node scripts/buat-admin-produksi.mjs \
  --email email-anda@contoh.id \
  --nama "Nama Anda" \
  --peran pemilik
```

Skrip akan meminta kata sandi:

```
NUSAFLORA OS — akun pengelola produksi

  Memeriksa sambungan ke basis data… terhubung (kunci rahasia baru).
Kata sandi admin (tidak akan tampil): █
```

Ketik kata sandi, tekan Enter. **Tidak ada yang tampil** saat mengetik. Itu
disengaja, bukan terminal yang macet.

Peran yang tersedia:

| Peran      | Boleh                                    |
| ---------- | ---------------------------------------- |
| `pemilik`  | semua, termasuk mengelola pengelola lain |
| `operator` | korpus, menu, tindakan, temuan           |
| `pembaca`  | melihat saja                             |

> **Terminal tanpa prompt?** Bila dijalankan dari skrip, CI, atau sesi tanpa
> TTY, skrip berhenti dengan pesan jelas, bukan menggantung. Untuk keadaan itu,
> isi sandi lewat variabel — tetapi ingat, variabel bisa tercatat di riwayat
> shell:
>
> ```bash
> NF_ADMIN_PASSWORD='kata-sandi-anda' \
> SUPABASE_SERVICE_ROLE_KEY='sb_secret_…' \
> node scripts/buat-admin-produksi.mjs --email … --nama … --peran pemilik
> ```

---

## Langkah 6 — Baca keluarannya

Yang harus terlihat bila berhasil:

```
  ✓ Terbaca dari basis data: email-anda@contoh.id · Nama Anda · pemilik

  Selesai. Akun ini sudah aktif di produksi.

  Masuk di : /ops/masuk
```

Baris `✓ Terbaca dari basis data` adalah bukti sesungguhnya: skrip **membaca
ulang** akun itu dari Supabase. Bila baris itu tidak muncul, akun tidak
tersimpan di produksi — apa pun yang tertulis sebelumnya.

### Bila gagal

| Pesan                                   | Artinya                                                            | Tindakan                                                             |
| --------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------- |
| `SUPABASE_SERVICE_ROLE_KEY belum diisi` | Kunci tidak terbaca                                                | Tulis sebelum perintah, di baris yang sama                           |
| `basis data menjawab HTTP 401/403`      | Kunci salah, sudah dihapus, atau yang tersalin kunci `publishable` | Ulangi Langkah 4; pastikan bagian **Secret keys**                    |
| `basis data menjawab HTTP 404`          | Migrasi 006 belum terpasang                                        | Terapkan `supabase/migrations/006_ops_dashboard.sql`                 |
| `tidak dapat menghubungi …`             | Jaringan atau URL                                                  | Periksa koneksi; `SUPABASE_URL` boleh ditimpa bila proyeknya lain    |
| `kata sandi admin minimal 12 karakter`  | Terlalu pendek                                                     | Ulangi Langkah 5                                                     |
| `surel sudah terdaftar`                 | Akun itu sudah ada                                                 | Lihat dengan `node scripts/ops-admin.mjs daftar`                     |
| `skrip menyebut '[berkas]'`             | Kunci tidak terpakai                                               | Akun tersimpan lokal, **bukan** produksi — ulangi dengan kunci benar |

---

## Langkah 7 — Jalankan servernya **dengan kunci yang sama**

Inilah bagian yang paling sering terlewat. Akun sudah ada di Supabase, tetapi
server harus diberi tahu agar membaca dari sana. **Tanpa kunci, server memakai
berkas lokal** — dan login akan gagal meskipun akunnya benar.

Untuk mencoba di komputer sendiri:

```bash
SUPABASE_SERVICE_ROLE_KEY='sb_secret_…' npm run build
SUPABASE_SERVICE_ROLE_KEY='sb_secret_…' npm start
```

Sekarang buka <http://localhost:3000/ops/masuk>.

> **Kunci harus ada SEBELUM server mulai.** Dashboard menentukan mode
> penyimpanannya sekali saat proses hidup. Menambahkan kunci ke lingkungan
> proses yang sudah berjalan tidak berpengaruh — hentikan dan jalankan ulang.

> **Di produksi (Cloudflare Workers)** kunci dipasang sebagai _secret_, bukan
> variabel biasa:
>
> ```bash
> npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
> ```

---

## Langkah 8 — Masuk dan buktikan

1. Buka `/ops/masuk`.
2. Masuk dengan surel dan kata sandi dari Langkah 5.
3. Yang harus terlihat: **sembilan** butir menu — Ringkasan, Pemakaian,
   Korpus, Menu, Pengelola, Agen, Temuan, Tindakan, Peristiwa.

Di halaman **Ringkasan**, perhatikan tulisan **sumber data** di bawah waktu
pengambilan:

- **`supabase`** (hijau) — benar, Anda tersambung ke basis data produksi.
- **`berkas`** (kuning) — server tidak mendapat kunci. Kembali ke Langkah 7.
  Halaman masuk pun akan menampilkan peringatan sebelum Anda mencoba masuk.

Cek cepat lewat terminal, menggantikan langkah 1–2:

```bash
curl -s -X POST http://localhost:3000/api/ops/masuk \
  -H 'Content-Type: application/json' \
  -d '{"email":"email-anda@contoh.id","password":"kata-sandi-anda"}'
```

Balasan `{"ok":true,...}` berarti akun berlaku. Perhatikan: field JSON-nya
bernama **`password`**, bukan `sandi`.

> **Pembatasan laju:** 10 percobaan per 5 menit per alamat IP. Setelah gagal
> beberapa kali, tunggu — bukan berarti kata sandinya salah.

---

## Langkah 9 — Hapus kunci dari terminal

Kunci yang diketik di depan perintah **tercatat di riwayat shell**.

```bash
# bash / zsh
history -c
```

Atau tutup jendela terminal itu. Lebih baik lagi, mulai dari awal dengan cara
yang tidak meninggalkan jejak sejak awal:

```bash
read -rs SUPABASE_SERVICE_ROLE_KEY && export SUPABASE_SERVICE_ROLE_KEY
# (tempel kunci, tekan Enter — tidak tampil di layar)
```

---

## Langkah 10 — Akun berikutnya tidak perlu kunci lagi

Setelah satu akun `pemilik` ada, buat akun lain lewat halaman
**`/ops/pengelola`** — dari dashboard, tanpa terminal, tanpa kunci.

Skrip tetap berguna untuk keadaan darurat:

```bash
# daftar akun (perlu kunci service_role)
SUPABASE_SERVICE_ROLE_KEY='…' node scripts/ops-admin.mjs daftar

# menonaktifkan akun — sesi yang sedang berjalan tetap perlu dicabut
SUPABASE_SERVICE_ROLE_KEY='…' node scripts/ops-admin.mjs nonaktifkan \
  --email mantan@contoh.id
```

---

## Ringkasan dalam satu blok

Untuk yang sudah paham dan hanya perlu mengingat urutannya:

```bash
node --version                                  # ≥ 20.9
git clone … && cd …
npm install

SUPABASE_SERVICE_ROLE_KEY='sb_secret_…' \
node scripts/buat-admin-produksi.mjs \
  --email anda@contoh.id --nama "Nama Anda" --peran pemilik
#   → tunggu "✓ Terbaca dari basis data"

SUPABASE_SERVICE_ROLE_KEY='sb_secret_…' npm run build
SUPABASE_SERVICE_ROLE_KEY='sb_secret_…' npm start
#   → buka /ops/masuk, cek "sumber data: supabase"

history -c
```

---

## Yang perlu diketahui tentang keamanan

Diperiksa langsung di basis data produksi:

- `ops_admins` mengaktifkan RLS **tanpa policy** → `anon` membaca 0 baris dan
  tidak dapat menulis. Diuji dengan `set local role anon`: INSERT ditolak
  `42501`, UPDATE mengenai 0 baris.
- `flora_taxa` hanya punya policy `SELECT`; tulis tetap ditolak RLS.
- `nf_purge_ops` hanya dapat dipanggil `service_role`.
- Kata sandi disimpan sebagai **scrypt** (`N=16384, r=8, p=1`), bukan teks
  biasa. Sesi berlaku **12 jam** dan disimpan sebagai hash token.

Artinya: bila kunci `publishable` bocor, penyerang **tidak** dapat membaca hash
kata sandi, tidak dapat menulis, dan tidak dapat menghapus. Yang tetap harus
dijaga adalah kunci `service_role` — ia melewati semua lapisan di atas.

Satu lagi: dashboard **tidak punya halaman pendaftaran**. Itu disengaja. Akun
pengelola hanya lahir ketika seseorang yang memegang kunci memutuskan demikian.
Dashboard yang menawarkan pendaftaran admin adalah dashboard yang dapat diambil
alih siapa pun yang menemukannya lebih dulu.
