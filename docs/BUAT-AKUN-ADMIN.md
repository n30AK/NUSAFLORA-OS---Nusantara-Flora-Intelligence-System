# Membuat akun pengelola dashboard (produksi)

Panduan ini khusus untuk **satu langkah yang tidak dapat dikerjakan agen**:
membuat akun pengelola pertama di basis data produksi. Alasannya sederhana —
akun pertama harus dibuat dengan kunci `service_role`, dan kunci itu tidak
pernah masuk ke repo, ke chat, atau ke berkas mana pun.

Perkiraan waktu: **5 menit**. Yang dibutuhkan: peramban, terminal, dan
pengelola kata sandi.

---

## Sebelum mulai — keadaan saat ini

| Perihal                           | Status               |
| --------------------------------- | -------------------- |
| Basis data `emewanoimhpualuegduw` | siap                 |
| Migrasi 006, 007, 008             | terpasang            |
| `nf_purge_ops`                    | tertutup dari `anon` |
| Tabel `ops_admins`                | **kosong** — 0 baris |

Diperiksa 2026-12-01: `ops_admins` masih 0 baris, `ops_sessions` 0 baris. Tidak
ada akun yang tertinggal dari pengujian.

Tabel kosong berarti **belum ada yang dapat masuk** ke `/ops`. Itu bukan
kerusakan; itu memang titik awalnya.

---

## Langkah 1 — Ambil kunci rahasia (**Secret keys**)

1. Buka <https://supabase.com/dashboard> dan pilih proyek **emewanoimhpualuegduw**.
2. Menu kiri: **Project Settings** → **API Keys**.
3. Halaman ini punya **dua bagian**. Yang dibutuhkan ada di bagian kedua:
   **Secret keys** — _bukan_ **Publishable key**.
4. Di baris **`default`** pada **Secret keys**, klik ikon mata, lalu **Copy**.
   Nilainya diawali **`sb_secret_…`**.

> **Jangan tertukar.** Bagian **Publishable key** (`sb_publishable_…`) berisi
> dua kunci: `default` dan `nusaflora_web_publishable`. Keduanya memang tertanam
> di peramban — aman untuk dibaca, **tidak dapat menulis** ke `ops_admins`.
> Yang Anda perlukan adalah **Secret keys** → `default`.

> **Yang mana: `sb_secret_` atau `service_role`?** Keduanya sah, dan skrip
> menerima keduanya. Bedanya:
>
> |          | `sb_secret_…` (baru)       | `service_role` (legacy)         |
> | -------- | -------------------------- | ------------------------------- |
> | Letaknya | **API Keys** → Secret keys | tautan **View legacy API keys** |
> | Umur     | berlaku mulai sekarang     | **pensiun awal 2027**           |
> | Bentuk   | string biasa               | JWT (panjang, bertitik)         |
>
> Pilih **`sb_secret_…`** supaya tidak perlu mengulang tahun depan.

> **Catatan untuk kunci legacy.** Kunci `service_role` berisi peringatan
> _"This key has the ability to bypass Row Level Security"_ — itu memang benar
> dan memang itu gunanya di sini. Jangan pernah menyalinnya ke kode peramban.

### Kenapa ada dua kunci `publishable`?

Keduanya aman untuk peramban; keduanya hanya memberi hak baca sesuai RLS:

- **`default`** — dibuat otomatis oleh Supabase.
- **`nusaflora_web_publishable`** — dibuat untuk aplikasi ini. Nilainya
  (`sb_publishable_sf2yewihT9pTPbAMdPYBZQ_EALPTvk_`) adalah **bawaan di kode**
  (`src/lib/codex/supabase.ts`), jadi aplikasi tetap membaca korpus tanpa
  konfigurasi apa pun.

Yang dipakai aplikasi adalah yang **`nusaflora_web_publishable`**. Yang
`default` tidak dipakai di mana pun dan boleh dibiarkan atau dihapus. Keduanya
**tidak** dipakai untuk membuat akun admin.

> **Kenapa tidak saya simpan di sini?** Kunci rahasia itu setara kata sandi
> master basis data. Apa pun yang masuk chat, repo, atau berkas `.env` harus
> basis data. Apa pun yang masuk chat, repo, atau berkas `.env` harus
> dianggap bocor. Ia hanya boleh hidup di terminal dan di _secret_ hosting.

---

## Langkah 2 — Siapkan terminal

```bash
git clone https://github.com/n30AK/NUSAFLORA-OS---Nusantara-Flora-Intelligence-System.git
cd NUSAFLORA-OS---Nusantara-Flora-Intelligence-System
```

Skripnya ada di `main` sejak PR dashboard digabung. **Bila belum** — baru benar
bila `ls scripts/buat-admin-produksi.mjs` menjawab _No such file_ — pindah ke
cabangnya:

```bash
git fetch origin arena/fe0ca348-nusaflora-os-nusantara-flora-i
git checkout FETCH_HEAD -- scripts/        # hanya skripnya; tidak pindah cabang
```

Perintah itu mengambil dua skrip dari cabang tersebut tanpa meninggalkan
`main`, jadi langkah berikutnya tetap melihat basis data yang sama.

Skripnya hanya memakai `node:child_process`, `node:crypto`, dan `fetch` —
**tidak perlu `npm install`**. Butuh Node.js 18 atau lebih baru:

```bash
node --version    # harus v18.x atau lebih
```

---

## Langkah 3 — Siapkan kata sandi

Pilih kata sandi **minimal 12 karakter** dan simpan di pengelola kata sandi
_sebelum_ menjalankan perintah. Kata sandi tidak dicatat di mana pun — bila
hilang, akunnya harus dibuat ulang.

Yang tidak dapat dipakai: kurang dari 12 karakter. Tidak ada aturan lain
tentang simbol; panjang lebih penting daripada kerumitan.

> **Bila terminal Anda tidak punya prompt interaktif** (dijalankan dari skrip,
> CI, atau sesi tanpa TTY), skrip akan berhenti dengan pesan yang jelas, bukan
> menggantung. Untuk keadaan itu, isi sandi lewat variabel lingkungan:
>
> ```bash
> NF_ADMIN_PASSWORD='kata-sandi-anda' \
> node scripts/buat-admin-produksi.mjs --email … --nama … --peran pemilik
> ```
>
> Perhatikan: sandi lewat variabel bisa tercatat di riwayat shell. Hapus
> riwayatnya (Langkah 7) bila memakai cara ini.

---

## Langkah 4 — Jalankan

Ganti tiga nilai bergaris bawah. Jalankan sebagai **satu baris**:

```bash
# Variabelnya bernama SUPABASE_SERVICE_ROLE_KEY meskipun nilainya sb_secret_…
# — namanya dipertahankan supaya kunci legacy dan kunci baru sama-sama jalan.
SUPABASE_SERVICE_ROLE_KEY='sb_secret_…' \
node scripts/buat-admin-produksi.mjs \
  --email email-anda@contoh.id \
  --nama "Nama Anda" \
  --peran pemilik
```

Skrip akan meminta kata sandi:

```
NUSAFLORA OS — akun pengelola produksi

  Memeriksa sambungan ke basis data… terhubung.
Kata sandi admin (tidak akan tampil): █
```

Ketik kata sandi, tekan Enter. **Tidak ada yang tampil** saat mengetik — itu
disengaja, bukan terminal yang macet.

Peran yang tersedia:

| Peran      | Boleh                                    |
| ---------- | ---------------------------------------- |
| `pemilik`  | semua, termasuk mengelola pengelola lain |
| `operator` | korpus, menu, tindakan, temuan           |
| `pembaca`  | melihat saja                             |

---

## Langkah 5 — Baca keluarannya

Yang harus terlihat bila berhasil:

```
  ✓ Terbaca dari basis data: email-anda@contoh.id · Nama Anda · pemilik

  Selesai. Akun ini sudah aktif di produksi.

  Masuk di : /ops/masuk
```

Baris `✓ Terbaca dari basis data` adalah bukti yang sesungguhnya: skrip
**membaca ulang** akun itu dari Supabase. Bila baris itu tidak muncul, akun
tidak tersimpan di produksi — apa pun yang tertulis sebelumnya.

### Bila gagal

| Pesan                                   | Artinya                                                            | Tindakan                                                             |
| --------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------- |
| `SUPABASE_SERVICE_ROLE_KEY belum diisi` | Kunci tidak terbaca                                                | Pastikan ditulis sebelum perintah, di baris yang sama                |
| `basis data menjawab HTTP 401/403`      | Kunci salah, sudah dihapus, atau yang tersalin kunci `publishable` | Ulangi Langkah 1; pastikan bagian **Secret keys**                    |
| `basis data menjawab HTTP 404`          | Migrasi 006 belum terpasang                                        | Terapkan `supabase/migrations/006_ops_dashboard.sql`                 |
| `tidak dapat menghubungi …`             | Jaringan/URL                                                       | Periksa koneksi; `SUPABASE_URL` boleh ditimpa bila proyeknya lain    |
| `kata sandi admin minimal 12 karakter`  | Terlalu pendek                                                     | Ulangi Langkah 4                                                     |
| `surel sudah terdaftar`                 | Akun itu sudah ada                                                 | Pakai `node scripts/ops-admin.mjs daftar` untuk melihat              |
| `skrip menyebut '[berkas]'`             | Kunci tidak terpakai                                               | Akun tersimpan lokal, **bukan** produksi — ulangi dengan kunci benar |

---

## Langkah 6 — Masuk dan buktikan

1. Buka dashboard yang terpasang, lalu `/ops/masuk`.
2. Masuk dengan surel dan kata sandi tadi.
3. Yang harus terlihat: **sembilan** butir menu — Ringkasan, Pemakaian,
   Korpus, Menu, Pengelola, Agen, Temuan, Tindakan, Peristiwa.

Cek cepat lewat terminal (menggantikan langkah 1–2):

```bash
curl -s -X POST https://domain-anda/api/ops/masuk \
  -H 'Content-Type: application/json' \
  -d '{"email":"email-anda@contoh.id","password":"kata-sandi-anda"}'
```

Balasan `{"ok":true,...}` berarti akun berlaku di produksi. Perhatikan: field
JSON-nya bernama **`password`**, bukan `sandi`.

> **Pembatasan laju:** 10 percobaan per 5 menit per alamat IP. Setelah gagal
> beberapa kali, tunggu — bukan berarti kata sandinya salah.

---

## Langkah 7 — Hapus kunci dari terminal

Kunci yang diketik di depan perintah **tercatat di riwayat shell**.
Sesudah berhasil:

```bash
# bash / zsh
history -d $(history 1 | awk '{print $1}') 2>/dev/null; history -c
```

Atau langsung: tutup jendela terminal itu. Lebih baik lagi, mulai dari awal
dengan cara yang tidak meninggalkan jejak:

```bash
read -rs SUPABASE_SERVICE_ROLE_KEY && export SUPABASE_SERVICE_ROLE_KEY
# (tempel kunci, tekan Enter — tidak tampil di layar)
```

Cara ini juga menghindari kunci masuk ke riwayat sejak awal.

Untuk produksi di Cloudflare Workers, kunci yang sama dipasang sebagai
_secret_, bukan variabel biasa:

```bash
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
```

---

## Langkah 8 — Akun berikutnya

Setelah satu akun `pemilik` ada, akun lain **tidak perlu** kunci
`service_role` di terminal Anda: buat lewat halaman **`/ops/pengelola`**.
Skrip `ops-admin.mjs` tetap berguna untuk keadaan darurat:

```bash
# daftar akun (perlu kunci service_role)
SUPABASE_SERVICE_ROLE_KEY='…' node scripts/ops-admin.mjs daftar

# menonaktifkan akun — sesi yang sedang berjalan tetap perlu dicabut
SUPABASE_SERVICE_ROLE_KEY='…' node scripts/ops-admin.mjs nonaktifkan \
  --email mantan@contoh.id
```

---

## Yang perlu diketahui tentang keamanan

Diperiksa langsung di basis data produksi pada 2026-12-05:

- `ops_admins` mengaktifkan RLS **tanpa policy** → `anon` membaca 0 baris dan
  tidak dapat menulis. Diuji dengan `set local role anon`: INSERT ditolak
  `42501`, UPDATE mengenai 0 baris.
- `flora_taxa` hanya punya policy `SELECT`; tulis tetap ditolak RLS.
- `nf_purge_ops` hanya dapat dipanggil `service_role`.
- Kata sandi disimpan sebagai **scrypt** (`N=16384, r=8, p=1`), bukan teks
  biasa. Sesi berlaku **12 jam** dan disimpan sebagai hash token.

Artinya: bila kunci `publishable` bocor, penyerang **tidak** dapat membaca
hash kata sandi, tidak dapat menulis, dan tidak dapat menghapus. Yang tetap
harus dijaga adalah kunci `service_role` — ia melewati semua lapisan di atas.
