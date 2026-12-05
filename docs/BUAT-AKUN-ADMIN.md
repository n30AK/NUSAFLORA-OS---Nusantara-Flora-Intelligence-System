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

| Benda              | Perannya                                                  |
| ------------------ | --------------------------------------------------------- |
| **Supabase**       | Tempat akun dan data dashboard disimpan                   |
| **Skrip**          | Membuat akun di Supabase; dijalankan sekali dari terminal |
| **Server Next.js** | Aplikasinya sendiri; harus diberi kunci agar membaca DB   |
| **Browser**        | Hanya untuk masuk setelah akunnya ada                     |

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

### Bila `git pull` gagal: "unmerged files"

Itu berarti folder Anda sudah punya `.git` dari klon lama, dan ada konflik di
tengah penggabungan. Gejalanya:

```
error: Pulling is not possible because you have unmerged files.
fatal: Exiting because of an unresolved conflict.
```

Jangan menyelesaikan konfliknya satu per satu — tidak ada yang perlu
diselamatkan di sana, karena semua kode aslinya ada di server. Batalkan, lalu
ambil versi server apa adanya:

```bat
git merge --abort
git fetch origin arena/fe0ca348-nusaflora-os-nusantara-flora-i
git checkout -f -B kerja FETCH_HEAD
git branch --set-upstream-to=origin/arena/fe0ca348-nusaflora-os-nusantara-flora-i kerja
```

Penjelasan singkat, supaya perintah ini tidak dipakai buta:

| Perintah                              | Artinya                                                                  |
| ------------------------------------- | ------------------------------------------------------------------------ |
| `git merge --abort`                   | batalkan penggabungan yang macet                                         |
| `git checkout -f -B kerja FETCH_HEAD` | buat cabang `kerja` persis seperti server; `-f` membuang suntingan lokal |
| `git branch --set-upstream-to=…`      | supaya `git pull` berikutnya tahu tujuannya                              |

> **`-f` membuang suntingan lokal di folder itu.** `.env.local` **tidak**
> termasuk — berkas itu diabaikan git, jadi tetap ada. Kalau Anda pernah
> menyunting berkas kode secara manual di sana, salin dulu ke luar folder.

Bila masih ragu, jalan yang paling bersih adalah klon baru di folder lain —
folder lama dibiarkan apa adanya:

```bat
cd C:\Users\n30ak
git clone -b arena/fe0ca348-nusaflora-os-nusantara-flora-i ^
  https://github.com/n30AK/NUSAFLORA-OS---Nusantara-Flora-Intelligence-System.git nusaflora-baru
```

(`^` adalah pemutus baris di Windows CMD; boleh ditulis satu baris penuh.)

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

Satu perintah. **Sama persis di Windows CMD, PowerShell, macOS, dan Linux:**

```bash
node scripts/buat-admin.mjs
```

Tidak ada variabel lingkungan di depan perintah — dan itu disengaja. Sintaks
`KUNCI=nilai perintah` adalah bash; di Windows CMD ia gagal dengan
`'SUPABASE_SERVICE_ROLE_KEY' is not recognized`, dan di PowerShell berbeda
lagi. Cara itu juga menaruh kunci rahasia di riwayat perintah, yang di CMD
dibaca lewat `doskey /history`.

Skrip ini menanyakan semuanya **di dalam program**, jadi tidak ada sintaks
shell sama sekali dan tidak ada yang masuk riwayat:

```
NUSAFLORA OS — akun pengelola dashboard
──────────────────────────────────────────────────────────────

  Skrip ini membuat SATU akun di basis data produksi.
  Anda akan ditanya empat hal. Kunci dan kata sandi tidak akan
  tampil di layar, dan tidak ada yang masuk riwayat perintah.

  Kunci rahasia Supabase (Secret keys → default, sb_secret_…):
  tempel lalu tekan Enter. Tidak akan tampil.

  kunci: █
```

Tempel kunci dari Langkah 4 (klik kanan di jendela terminal untuk menempel di
CMD), tekan Enter. Ia tidak akan tampil saat ditempel. Lalu:

```
  Memeriksa kunci dan sambungan… terhubung (kunci rahasia baru).

  Surel admin: email-anda@contoh.id
  Nama tampilan: Nama Anda
  Peran: pemilik (semua) · operator (korpus, menu, tindakan)
         pembaca (lihat saja)
  Peran [pemilik]:

  Kata sandi minimal 12 karakter. Tidak akan tampil, tidak dicatat.
  Kata sandi: █
  Ulangi kata sandi: █
```

Kata sandi **minimal 12 karakter** dan diminta dua kali — salah ketik di sini
tidak dapat diperbaiki belakangan, karena kata sandi tidak disimpan di mana
pun.

<details>
<summary>Kalau lebih suka memakai variabel lingkungan (macOS / Linux)</summary>

Cara lama tetap ada dan tetap bekerja, untuk yang memang nyaman dengan bash:

```bash
SUPABASE_SERVICE_ROLE_KEY='sb_secret_…' \
node scripts/buat-admin-produksi.mjs \
  --email email-anda@contoh.id \
  --nama "Nama Anda" \
  --peran pemilik
```

Di Windows, padanannya:

```bat
:: Command Prompt
set SUPABASE_SERVICE_ROLE_KEY=sb_secret_…
node scripts/buat-admin-produksi.mjs --email email-anda@contoh.id --nama "Nama Anda" --peran pemilik
```

```powershell
# PowerShell
$env:SUPABASE_SERVICE_ROLE_KEY="sb_secret_…"
node scripts/buat-admin-produksi.mjs --email email-anda@contoh.id --nama "Nama Anda" --peran pemilik
```

Perhatikan: `set` berlaku sampai jendela terminal ditutup. Jangan lupa
Langkah 9.

</details>

> **Kalau skrip berhenti dengan "butuh terminal interaktif"**, Anda menjalankannya
> dari skrip atau CI, bukan dari terminal. Buka Command Prompt / PowerShell
> langsung, lalu jalankan lagi.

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

## Langkah 6b — Periksa isi `.env.local`

Satu kesalahan yang tidak menimbulkan galat apa pun: **menyalin perintah
contoh apa adanya**, sehingga yang tersimpan adalah literal
`sb_secret_KUNCI_BARU` — placeholder, bukan kunci.

Server tidak akan mengeluh. Ia hanya akan berjalan dalam mode berkas, dan
akun Anda tidak bisa masuk. Gejalanya muncul jauh dari sebabnya.

```bat
type .env.local
```

Yang benar: satu baris, `SUPABASE_SERVICE_ROLE_KEY=` diikuti kunci asli yang
berawalan `sb_secret_` dan **panjang** (puluhan karakter). Yang salah:

| Terlihat               | Masalah                            |
| ---------------------- | ---------------------------------- |
| `sb_secret_KUNCI_BARU` | placeholder belum diganti          |
| `sb_secret_…`          | elipsis dari dokumen ikut tersalin |
| `sb_publishable_…`     | kunci yang salah bagian            |
| lebih dari satu baris  | ada sisa baris lain                |

Perbaiki dengan menulis ulang berkasnya (tanpa tanda kutip, tanpa spasi di
sekitar `=`):

```bat
echo SUPABASE_SERVICE_ROLE_KEY=KUNCI_ASLI_DI_SINI> .env.local
```

## Langkah 7 — Jalankan servernya **dengan kunci yang sama**

Inilah bagian yang paling sering terlewat, dan akibatnya membingungkan: akun
sudah ada di Supabase, tetapi server tidak diberi tahu agar membaca dari sana.
**Tanpa kunci, server memakai berkas lokal** — login gagal meskipun akunnya
benar, atau lebih buruk, akun lokal malah lolos masuk.

Cara termudah: buat berkas **`.env.local`** di akar proyek, berisi **satu
baris**, lalu jalankan seperti biasa.

**Windows — Command Prompt:**

```bat
echo SUPABASE_SERVICE_ROLE_KEY=sb_secret_…> .env.local
```

**Windows — PowerShell** (kurung kurawal wajib di versi lama):

```powershell
"SUPABASE_SERVICE_ROLE_KEY=sb_secret_…" | Out-File -Encoding utf8 .env.local
```

**macOS / Linux:**

```bash
echo 'SUPABASE_SERVICE_ROLE_KEY=sb_secret_…' > .env.local
```

Atau buka `.env.local` di editor dan tulis satu baris itu — tanpa tanda kutip,
tanpa spasi di sekitar `=`.

Lalu:

```bash
npm run build
npm start
```

Buka <http://localhost:3000/ops/masuk>.

> **`.env.local` sudah masuk `.gitignore`.** Kunci tidak akan ikut ter-commit.
> Jangan menamainya `.env` biasa, dan jangan pernah menaruhnya di berkas yang
> dibaca peramban (apa pun yang berawalan `NEXT_PUBLIC_`).

> **Kunci harus ada SEBELUM server mulai.** Dashboard menentukan mode
> penyimpanannya sekali saat proses hidup. Menambahkan kunci ke proses yang
> sudah berjalan tidak berpengaruh — hentikan (Ctrl+C) lalu jalankan ulang.

> **Di produksi (Cloudflare Workers)** kunci dipasang sebagai _secret_, bukan
> variabel biasa:
>
> ```bash
> npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
> ```

## Langkah 7b — Ganti sandi sementara (bila akun dibuat agen)

Bila akun ini dibuat **oleh agen** lewat konektor Supabase, sandinya bersifat
**sementara**: agen yang membuatnya tahu sandinya. Akun itu belum benar-benar
milik Anda sampai Anda memilih sandi sendiri.

Anda tidak perlu mengingat ini — dashboard akan **memaksa** jalan ke halaman
ganti sandi sebelum menampilkan apa pun, karena baris itu ditandai
`rehash_needed = true` di basis data.

Sesudah masuk, `/ops/sandi` akan meminta:

| Kolom               | Isi                                       |
| ------------------- | ----------------------------------------- |
| Kata sandi sekarang | sandi sementara yang diberikan agen       |
| Kata sandi baru     | minimal 12 karakter, pilihan Anda sendiri |
| Ulangi              | sama persis                               |

Setelah berhasil: penanda sementara hilang, semua sesi Anda di perangkat lain
dicabut, dan sesi di peramban ini tetap berjalan. Sandi sementara berhenti
berlaku seketika.

Bila Anda membuat akun sendiri lewat `node scripts/buat-admin.mjs`, langkah ini
tidak muncul — sandi yang Anda ketik sudah sandi pilihan Anda.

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

## Langkah 9 — Bereskan jejak kunci

Bila Anda memakai **Langkah 5 versi utama** (`node scripts/buat-admin.mjs`),
tidak ada yang perlu dibersihkan: kunci diketik di dalam program, bukan di
baris perintah, jadi tidak pernah masuk riwayat.

Bila Anda memakai **versi variabel lingkungan**, kunci itu tercatat:

**Windows — Command Prompt.** Riwayat `set` ada di memori jendela itu saja,
tidak ditulis ke berkas. **Tutup jendela terminalnya**, dan selesai.

**Windows — PowerShell:**

```powershell
Remove-Item (Get-PSReadlineOption).HistorySavePath
Remove-Variable SUPABASE_SERVICE_ROLE_KEY
```

**macOS / Linux:**

```bash
history -c
unset SUPABASE_SERVICE_ROLE_KEY
```

**Jangan lupa `.env.local`.** Bila Anda membuatnya di Langkah 7, berkas itu
memang harus tetap ada agar server bisa jalan — tetapi ia berisi kunci rahasia.
Pastikan:

```bash
git check-ignore -v .env.local     # harus menjawab: .gitignore:…
git status --short                 # .env.local TIDAK boleh muncul di sini
```

Bila `git status` menampilkan `.env.local`, **jangan commit apa pun** sebelum
itu selesai — kunci yang masuk riwayat git harus dianggap bocor.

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

Untuk yang sudah paham dan hanya perlu mengingat urutannya. Semua perintah di
bawah bekerja **sama di Windows, macOS, dan Linux**:

```
node --version              ≥ 20.9
git clone …  lalu  cd …
npm install

node scripts/buat-admin.mjs       ← tempel kunci, isi surel/nama/sandi
                                    tunggu "✓ Terbaca dari basis data"

buat .env.local dengan satu baris:
  SUPABASE_SERVICE_ROLE_KEY=sb_secret_…

npm run build
npm start
  → buka /ops/masuk, pastikan Ringkasan menulis "sumber data: supabase"
```

Ingin melihat akun yang sudah ada?

```
node scripts/buat-admin.mjs --daftar
```

(Perintah itu butuh kunci di lingkungan — sintaksnya berbeda per sistem, dan
skrip akan menampilkan ketiganya bila kuncinya belum ada.)

## Bila kunci rahasia sudah bocor

Ini terjadi lebih sering daripada yang diakui orang: kunci ditempel ke chat,
ke tiket bantuan, ke rekaman layar, atau ke commit yang terlanjur di-push.
Kuncinya **harus dicabut**, bukan sekadar dihapus dari pesannya — apa pun yang
pernah terkirim harus dianggap sudah dibaca orang lain.

Urutannya penting:

1. **Cabut kuncinya dulu**, sebelum apa pun yang lain. Supabase →
   **Project Settings** → **API Keys** → **Secret keys** → baris `default` →
   **Revoke** (atau ikon hapus). Detik berikutnya kunci itu tidak berlaku.
2. **Buat kunci baru** di tempat yang sama, lalu **perbarui** `.env.local` dan
   apa pun yang memakainya (mis. `wrangler secret put`). Jalankan ulang
   servernya.
3. **Periksa jejaknya**, karena kunci itu bisa melewati semua RLS. Di Supabase
   **SQL Editor**:

```sql
-- Siapa saja yang punya akses sekarang?
select email, role, disabled, created_at from ops_admins order by created_at;

-- Ada akun yang tidak Anda kenali? Nonaktifkan, lalu hapus sesinya.
-- Sesi aktif dihitung dari token; menghapus barisnya memutus semuanya.
select count(*) from ops_sessions;
```

4. Bila ada akun yang tidak Anda buat, nonaktifkan (kolom `disabled = true`),
   hapus barisnya di `ops_sessions`, lalu ganti kata sandi akun Anda sendiri.

Mencabut kunci tidak menghapus akun apa pun dan tidak mengubah data. Ia hanya
membuat kunci yang bocor itu mati.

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
