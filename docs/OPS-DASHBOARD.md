# Dashboard pemantauan (NUSAFLORA OPS)

Dashboard untuk menjawab tiga pertanyaan yang sebelumnya tidak punya jawaban jujur:
**berapa orang memakai aplikasi**, **apakah sistemnya sehat**, dan **apa yang perlu
dikerjakan sekarang**.

---

## Dua aplikasi, satu basis data

**Aplikasi Nusaflora** dan **dashboard admin** adalah dua aplikasi berbeda yang
berbagi satu basis data Supabase.

|             | Aplikasi Nusaflora        | Dashboard admin                          |
| ----------- | ------------------------- | ---------------------------------------- |
| Untuk siapa | Pembaca umum              | Pengelola                                |
| Akun        | **tidak ada**             | `ops_admins`                             |
| Alamat      | `/`                       | `/ops`                                   |
| Isi         | Korpus, pemindaian, lahan | Pemakaian, menu, pengelola, agen, temuan |

Pintu masuk warga **sudah dihapus** dari aplikasi: tidak ada tombol Masuk di
header, tidak ada menu "Masuk / Buat Akun". Pengelola masuk lewat `/ops/masuk`.

Rute `/masuk` dan `/api/akun/*` masih ada di kode selama masa pemindahan —
menghapusnya sekaligus akan membuat kontributor yang masih memegang nomor tiket
kehilangan riwayat kirimannya. Tidak ada lagi yang menautkannya dari aplikasi.

---

## Satu hal yang harus dipahami lebih dulu

Aplikasi berjalan di **Cloudflare Workers**. Di sana tidak ada disk yang bertahan:
berkas `.data/*.json` yang dulu dipakai menyimpan statistik **hilang pada setiap
penerapan**, dan dua replika tidak berbagi berkas apa pun.

Artinya sebelum dashboard ini, angka "berapa pengguna" bukan angka yang lebih kecil
dari kenyataan — ia angka yang **dimulai ulang dari nol** setiap kali kode baru terbit.
Dashboard ini memperbaikinya dengan menyimpan angka ke basis data.

| Lingkungan         | Sumber angka | Yang ditampilkan dashboard        |
| ------------------ | ------------ | --------------------------------- |
| Produksi (Worker)  | Supabase     | "supabase" — mencakup semua mesin |
| Pengembangan lokal | berkas JSON  | "berkas" — hanya mesin ini        |

Dashboard **selalu menyebut** sumbernya. Angka dari berkas lokal tidak pernah tampil
seolah-olah angka seluruh pengguna.

---

## Dua pintu masuk — dan mengapa perlu disebut

Dashboard punya pintunya sendiri: **`/ops/masuk`**, dengan akun, sesi, dan cookie
(`nf_ops`) yang terpisah dari akun warga (`nf_sesi`). Akun warga **tidak** dapat masuk
ke dashboard, dan sebaliknya.

Hal ini pernah membingungkan pemilik aplikasi sendiri: kredensial admin diketik di
halaman masuk warga (`/masuk`), berhasil, lalu mendarat di `/saya` — aplikasi biasa.
Wajar disimpulkan dashboardnya rusak.

Tiga perbaikan:

1. **Formulir masuk warga mengenali akun admin.** Setelah masuk warga berhasil,
   formulir mencoba pintu dashboard dengan kredensial yang sama. Bila berlaku, orang
   langsung diantar ke `/ops`, bukan ke `/saya`.
2. **Halaman `/saya` menyebut dashboard**, sehingga pintunya terlihat.
3. **Halaman masuk dashboard menyebut** bahwa ia khusus akun pengelola.

Sesi tetap terpisah — yang diubah hanya agar orang tidak tersesat, bukan agar
keamanannya melemah.

---

## Halaman kosong sebelum JavaScript: satu berkas, seluruh aplikasi

Saat menyelidiki keluhan di atas, ditemukan masalah yang lebih besar dan berlaku untuk
**seluruh aplikasi**, bukan hanya dashboard.

`src/app/loading.tsx` di akar memasang Suspense di atas semua halaman. Akibatnya setiap
permintaan hanya menerima kerangka navigasi + skeleton, sementara isi halaman — termasuk
formulir — baru dikirim menyusul. Pada sambungan lambat itu berarti halaman kosong
selama beberapa detik; bila JavaScript gagal dimuat, halaman itu tidak pernah terisi.

Perbaikannya: `loading.tsx` akar dihapus, dan skeleton dipindahkan ke halaman yang memang
memuat data berat (`/kitab`, `/spesies`, `/resep`). Sesudah itu:

| Halaman      | Isi terkirim di HTML                  |
| ------------ | ------------------------------------- |
| `/ops/masuk` | **ya** (formulir lengkap)             |
| `/masuk`     | **ya**                                |
| `/kitab`     | skeleton (memuat data korpus lengkap) |

Dikunci oleh `src/lib/ops/pintu-masuk.test.ts`.

---

## Membuat akun admin pertama

Tidak ada halaman "daftar admin", dan itu disengaja: dashboard yang menawarkan
pendaftaran admin adalah dashboard yang dapat diambil alih siapa pun yang
menemukannya lebih dulu.

```bash
SUPABASE_SERVICE_ROLE_KEY=<kunci server> \
node scripts/ops-admin.mjs tambah \
  --email nama@surel.id \
  --nama "Nama Anda" \
  --peran pemilik
```

Kata sandi diminta lewat prompt tersembunyi (minimal 12 karakter). Ia disimpan sebagai
hash scrypt dan **tidak pernah dicetak ulang**.

Perintah lain:

```bash
node scripts/ops-admin.mjs daftar
node scripts/ops-admin.mjs nonaktifkan --email nama@surel.id
```

### Tiga peran

| Peran      | Melihat | Menjalankan tindakan | Menutup temuan | Mengelola admin |
| ---------- | ------- | -------------------- | -------------- | --------------- |
| `pembaca`  | ya      | —                    | —              | —               |
| `operator` | ya      | ya                   | ya             | —               |
| `pemilik`  | ya      | ya                   | ya             | ya              |

`pembaca` ada untuk orang yang perlu tahu keadaan sistem (pendamping, penguji) tanpa
dapat mengubah apa pun.

---

## Sepuluh agen pemantau

> **Jangan tertukar.** Ada dua kumpulan agen di sistem ini:
> `AGEN` di `src/lib/ops/agents.ts` — **10 agen pemantau** yang menjalankan
> perawatan dashboard (kesehatan, pemakaian, pengenal AI, keamanan, korpus,
> kinerja, rilis, pengumpulan, analisa, validasi); dan `AGENT_ROSTER` di
> `src/lib/agents/orchestrator.ts` — **11 agen audit** yang memeriksa isi
> monograf (botani, fitokimia, farmakologi, dan seterusnya). Angka keduanya
> berbeda dan keduanya benar. Jumlahnya tidak pernah ditulis tangan di layar:
> dashboard menghitung dari `laporan.length`, dan prosa di aplikasi memakai
> `AGENT_ROSTER.length`.

Setiap agen adalah **fungsi murni**: menerima potret keadaan, mengembalikan temuan.
Tidak ada model bahasa, dan itu bukan kekurangan — temuan tentang keamanan dan
kesehatan data harus dapat diaudit. Masalah yang sama selalu menghasilkan temuan yang
sama, sehingga operator dapat melihat _apakah ada yang berubah_.

| Agen        | Pertanyaan                                        | Batasnya                                              |
| ----------- | ------------------------------------------------- | ----------------------------------------------------- |
| Kesehatan   | Apakah aplikasi menjawab, dan datanya utuh?       | Hanya aplikasi sendiri; status hosting tidak terlihat |
| Pemakaian   | Apakah ada yang memakai, dan angkanya masuk akal? | Tidak mengetahui siapa, tidak mengukur retensi        |
| Pengenal AI | Apakah AI bekerja, seberapa cepat, kuota tersisa? | Tidak menguji PlantNet tanpa menghabiskan kuota       |
| Keamanan    | Ada percobaan masuk tanpa izin, ada kebocoran?    | Hanya yang tercatat aplikasi                          |
| Korpus      | Monograf masih konsisten dengan naskah & sitasi?  | Kebenaran ilmiah tiap sitasi tidak diperiksa ulang    |
| Kinerja     | Ada endpoint melambat atau gagal?                 | Metrik CPU/memori penyedia tidak tersedia             |
| Rilis       | Versi berjalan = versi diharapkan?                | Isi perubahan tidak diperiksa                         |

Setiap agen menyebut **apa yang tidak dapat ia periksa**, dan dashboard menampilkannya.
Angka nol berarti "tidak ada"; "tidak diketahui" ditulis sebagai tidak diketahui.

### Temuan tidak hilang sendiri

Temuan disimpan dengan identitas stabil (`agen|kode|subjek`), sehingga menjalankan
pemeriksaan seratus kali tetap menghasilkan satu baris dengan `seen_count` bertambah.

Temuan **tidak** ditandai selesai otomatis ketika agen berhenti melaporkannya. Alasannya:
agen yang rusak berhenti melaporkan apa pun, dan dashboard yang bersih-bersih sendiri
akan tampak paling sehat justru saat ia paling tidak dapat dipercaya. Hanya manusia
yang menutup temuan — dibedakan antara **sudah ditangani** dan **sengaja diabaikan**.

---

## Tindakan: otomatis untuk yang aman

Daftar ini **tertutup**, dan hanya tiga:

| Tindakan            | Apa yang dilakukan                           | Kenapa aman                                       |
| ------------------- | -------------------------------------------- | ------------------------------------------------- |
| `purge-kedaluwarsa` | Hapus data kedaluwarsa (lihat tabel retensi) | Semua yang dihapus memang sudah lewat masa simpan |
| `segarkan-mirror`   | Buang cache baca korpus                      | Tidak ada yang dihapus permanen                   |
| `catat-insiden`     | Tulis satu baris peristiwa                   | Hanya menambah catatan                            |

**Yang TIDAK dapat dijalankan mesin:** mengubah kode, menerapkan versi, menghapus data
pengguna/temuan/riwayat, mengubah kredensial atau konfigurasi, menonaktifkan akun.
Semua itu tetap dapat diusulkan sebagai temuan dengan langkah perbaikan, dan
dikerjakan manusia.

Prinsipnya: **mesin boleh merawat; ia tidak boleh memutuskan sendiri untuk menghapus.**

### Retensi data operasional

`nf_purge_ops()` (migrasi 008) menghapus menurut batas berikut. Angka-angka ini
sengaja tertulis di sini dan di kepala berkas migrasinya, supaya "berapa lama
data disimpan" dapat dijawab tanpa membaca kode.

| Data                           | Disimpan            | Alasan                                         |
| ------------------------------ | ------------------- | ---------------------------------------------- |
| Sidik pengunjung harian        | 35 hari             | Hanya untuk menghitung pengunjung berbeda/hari |
| Sesi admin                     | 7 hari setelah mati | Cukup untuk melacak token yang dicabut         |
| Durasi agregat harian          | 1 tahun             | Pola tahunan; lebih tua tidak menjawab apa pun |
| Peristiwa operasional          | 1 tahun             | Memuat surel aktor — tidak untuk selamanya     |
| Jejak tindakan (`ops_actions`) | 1 tahun             | Audit lama jarang dipakai                      |

**Izin fungsi.** `nf_purge_ops` hanya dapat dipanggil `service_role`. Fungsi
pencatat (`nf_record_visit`, `nf_record_ai_run`, `nf_record_dwell`) dan pembaca
ringkasan (`nf_usage_summary`, `nf_dwell_summary`) tetap terbuka untuk `anon`,
karena peramban memakainya. Sebelum 008, `nf_purge_ops` ikut terbuka untuk
`anon` — artinya siapa pun yang memegang kunci publik dapat memicu penghapusan.

---

## Keamanan

- **Akun terpisah** dari akun warga: tabel, sesi, dan cookie sendiri. Satu celah di
  salah satunya tidak membuka yang lain.
- **Sesi 12 jam.** Cukup untuk satu hari kerja, cukup pendek sehingga token yang bocor
  tidak berguna lama.
- **Cookie `httpOnly`, `sameSite=lax`, `secure` di produksi.** JavaScript di halaman
  tidak dapat membacanya.
- **Token disimpan sebagai hash.** Salinan basis data yang bocor tidak cukup untuk
  mengambil alih sesi siapa pun.
- **Pesan galat masuk tidak membedakan** "surel tidak dikenal" dari "sandi salah" —
  membedakannya memberi tahu penyerang alamat mana yang punya akun.
- **Pembatasan laju 10 percobaan per 5 menit** per alamat.
- **Gerbang di `src/proxy.ts`:** permintaan tanpa cookie dijawab `307` sebelum routing,
  bukan `200` berisi markup dashboard.
- **`noindex` di seluruh `/ops`.**

### Kenapa gerbangnya di `proxy.ts`, bukan di layout

Saat dashboard ini pertama diuji, `/ops` tanpa sesi menjawab **HTTP 200** berisi markup
dashboard. Penyebabnya khas Next 16: `redirect()` di server component dikirim sebagai
payload streaming (`NEXT_REDIRECT;...;307;`) di dalam respons 200. Peramban berpindah,
tetapi `curl` melihat 200.

Bagi peramban itu bekerja; bagi siapa pun yang mengaudit, "200 OK untuk halaman admin
tanpa sesi" adalah jawaban yang salah. `proxy.ts` menjawab sebelum routing, sehingga
status HTTP-nya benar-benar 307. Ini dikunci oleh `src/lib/ops/proxy.test.ts`.

---

## Privasi telemetri

Yang **dihitung**: kunjungan, pengunjung berbeda per hari, panggilan AI (berhasil/gagal,
latensi, sisa kuota).

Yang **tidak disimpan**: alamat IP, agen peramban, halaman yang dibuka, lintasan klik,
foto, identitas siapa pun.

Sidik pengunjung adalah `sha256(pepper_harian + tanggal + IP + agen)`, dipotong, dan
hanya berlaku untuk satu hari. Orang yang sama pada hari berbeda terhitung dua kali.
Tanpa pepper, hash tetap dibuat tetapi dapat ditebak — dan itu disebut, bukan
disembunyikan.

Sidik kedaluwarsa otomatis setelah 35 hari oleh `nf_purge_ops()`.

---

## Menerapkan

### Status di basis data produksi (`emewanoimhpualuegduw`)

| Perihal                                   | Status                                               |
| ----------------------------------------- | ---------------------------------------------------- |
| Migrasi 006 (9 tabel + 4 RPC)             | terpasang                                            |
| Migrasi 007 (menu, korpus, durasi)        | terpasang                                            |
| Migrasi 008 (`nf_purge_ops` benar + izin) | terpasang; diverifikasi di katalog                   |
| `nf_purge_ops` dari `anon`                | **tertutup** — hanya `service_role`                  |
| `nf_dwell_summary` label                  | seragam dengan jalur berkas (`10–60 detik`, dst.)    |
| `flora_taxa`                              | berisi; editor korpus menimpa per-id, bukan mengisi  |
| `ops_admins`                              | **belum ada akun** — langkah 3 di bawah              |
| Jalur Supabase ujung-ke-ujung             | **belum pernah dijalankan** — lihat catatan di bawah |

### Apa yang belum terbukti

Jujur tentang batasnya: seluruh uji otomatis dan uji hidup berjalan pada **mode
berkas**. Yang sudah terbukti untuk jalur Supabase hanyalah bentuk data —
tabel ada, kolom cocok, izin benar, RPC berjalan — diperiksa lewat katalog dan
`execute_query`, bukan lewat aplikasi.

Artinya tiga hal ini **belum pernah** menempuh jaringan sungguhan sampai
seseorang menjalankannya dari mesin yang dapat menjangkau Supabase:

1. Masuk dashboard dengan akun `ops_admins` (langkah 3 di bawah).
2. Menyimpan suntingan korpus ke `flora_taxa`.
3. Mencatat durasi lewat `nf_record_dwell` dan membacanya kembali.

Yang **sudah** dipastikan bila jaringan gagal: login menolak dengan 401
(`Surel atau kata sandi salah.`), bukan meloloskan. Diuji dengan server yang
menunjuk Supabase tanpa jalan keluar — hasilnya 401 sementara baris pemilik
sementara itu memang ada di tabel. Gagal-tertutup, bukan gagal-terbuka.

Cara membuktikan ketiganya: ikuti `docs/BUAT-AKUN-ADMIN.md`, lalu buka
`/ops/korpus`, sunting satu nama, simpan, dan periksa halamannya.

### Urutan penerapan

```bash
# 1. Migrasi — hanya yang belum terpasang.
#    006 memakai `citext`; di Supabase wajib disebut `extensions.citext`.
#    008 WAJIB: memperbaiki kolom dan menutup nf_purge_ops dari anon.

# 2. Rahasia server untuk dashboard
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY

# 3. Akun admin pertama — memakai kunci server, bukan kunci publik.
#    Panduan langkah demi langkah: docs/BUAT-AKUN-ADMIN.md
SUPABASE_SERVICE_ROLE_KEY=… node scripts/buat-admin-produksi.mjs \
  --email pengelola@contoh.id --nama "Nama Pengelola" --peran pemilik
#    Sandi diketik lewat prompt tersembunyi (minimal 12 karakter).
#    Skrip memeriksa kuncinya lebih dulu dan memberi tahu bila migrasi 006
#    belum terpasang — bukan gagal dengan pesan Postgres mentah.

# 4. Terapkan
npm run deploy
```

`scripts/ops-admin.mjs` tetap ada untuk mengelola akun berikutnya; skrip
`buat-admin-produksi.mjs` hanya membungkusnya agar kunci server tidak perlu
dimasukkan ke berkas mana pun.

Bila `SUPABASE_SERVICE_ROLE_KEY` belum diisi, dashboard tetap berjalan dalam mode
berkas: semua fungsi tersedia, tetapi angka dan temuan hanya bertahan selama proses
Node hidup. Dashboard menyebut "berkas" sebagai sumbernya — bukan menyamarkannya.

---

## Halaman

| Alamat           | Isi                                                                  |
| ---------------- | -------------------------------------------------------------------- |
| `/ops/masuk`     | Formulir masuk — **satu-satunya pintu** di aplikasi                  |
| `/ops`           | Ringkasan: pengguna, pemakaian 30 hari, temuan teratas, peristiwa    |
| `/ops/pemakaian` | Kunjungan, pengunjung, dan durasi sesi (agregat, tanpa identitas)    |
| `/ops/korpus`    | Sunting monograf: nama, klaim, dosis, konservasi, habitat, penanda   |
| `/ops/menu`      | Susunan navigasi: tampil/sembunyi, urutan, judul, tombol ke mana pun |
| `/ops/pengelola` | Akun dashboard: peran, status, terakhir aktif                        |
| `/ops/agen`      | Sepuluh agen: periksa, lihat temuan, simpan                          |
| `/ops/temuan`    | Temuan tersimpan, sejak kapan, tutup atau abaikan                    |
| `/ops/tindakan`  | Tiga tindakan aman + riwayatnya                                      |
| `/ops/peristiwa` | Catatan kejadian operasional                                         |

API-nya di `/api/ops/*` — semuanya menjawab `401` JSON tanpa sesi, bukan redirect HTML.

### Aplikasi tidak punya akun

Sejak 2026-12-05 rute warga (`/masuk`, `/api/akun/*`) dihapus, dan tombol masuk
hilang dari navigasi. Aplikasi dibaca tanpa mendaftar; yang punya akun hanya
pengelola dashboard, di `ops_admins`, dengan cookie terpisah (`nf_ops`). Riwayat
kontribusi tetap dapat diperiksa lewat nomor tiket `NF-K…`, jadi tidak ada
riwayat yang hilang karena akun warga ditiadakan.

### Korpus yang dapat disunting

Isi monograf tetap di `src/lib/codex/flora.ts` — berkas yang diaudit lewat Git.
Suntingan dashboard disimpan di `flora_taxa` dan **menimpa** entri kode per-id:

- Basis data mati → aplikasi kembali ke korpus kode, tidak pernah kosong.
- Spesies baru **tidak** dapat dibuat dari dashboard; setiap monograf wajib
  punya sitasi di Git lebih dulu.
- `id`, `verified`, dan `version` tidak dapat disunting. Verifikasi hanya naik
  lewat peninjauan sitasi.
- Setelah suntingan, halaman detail yang diprarender dibuang (`segarkanHalamanKorpus`)
  supaya perubahannya terlihat tanpa menunggu penerapan berikutnya.
