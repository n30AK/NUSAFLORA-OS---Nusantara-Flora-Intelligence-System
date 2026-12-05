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

Tabel kosong berarti **belum ada yang dapat masuk** ke `/ops`. Itu bukan
kerusakan; itu memang titik awalnya.

---

## Langkah 1 — Ambil kunci `service_role`

1. Buka <https://supabase.com/dashboard> dan pilih proyek **emewanoimhpualuegduw**.
2. Menu kiri: **Project Settings** (ikon gerigi di bawah) → **API**.
3. Gulir ke bagian **Project API keys**.
4. Temukan baris berlabel **`service_role`** — ada kolom `secret`, bukan
   `publishable`. Klik ikon mata, lalu **Copy**.

> **Jangan tertukar.** Kunci `publishable`/`anon` (`sb_publishable_…`) tertanam
> di peramban dan tidak dapat menulis ke `ops_admins`. Yang dibutuhkan adalah
> `service_role` — kunci yang melewati RLS.

> **Kenapa tidak saya simpan di sini?** Kunci itu setara kata sandi master
> basis data. Apa pun yang masuk chat, repo, atau berkas `.env` harus
> dianggap bocor. Ia hanya boleh hidup di terminal dan di _secret_ hosting.

---

## Langkah 2 — Siapkan terminal

```bash
git clone https://github.com/n30AK/NUSAFLORA-OS---Nusantara-Flora-Intelligence-System.git
cd NUSAFLORA-OS---Nusantara-Flora-Intelligence-System
git checkout arena/fe0ca348-nusaflora-os-nusantara-flora-i
```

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

---

## Langkah 4 — Jalankan

Ganti tiga nilai bergaris bawah. Jalankan sebagai **satu baris**:

```bash
SUPABASE_SERVICE_ROLE_KEY='tempel-kunci-service-role-di-sini' \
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

| Pesan                                   | Artinya                               | Tindakan                                                             |
| --------------------------------------- | ------------------------------------- | -------------------------------------------------------------------- |
| `SUPABASE_SERVICE_ROLE_KEY belum diisi` | Kunci tidak terbaca                   | Pastikan ditulis sebelum perintah, di baris yang sama                |
| `basis data menjawab HTTP 401/403`      | Kunci salah atau bukan `service_role` | Ulangi Langkah 1; jangan pakai kunci `publishable`                   |
| `basis data menjawab HTTP 404`          | Migrasi 006 belum terpasang           | Terapkan `supabase/migrations/006_ops_dashboard.sql`                 |
| `tidak dapat menghubungi …`             | Jaringan/URL                          | Periksa koneksi; `SUPABASE_URL` boleh ditimpa bila proyeknya lain    |
| `kata sandi admin minimal 12 karakter`  | Terlalu pendek                        | Ulangi Langkah 4                                                     |
| `surel sudah terdaftar`                 | Akun itu sudah ada                    | Pakai `node scripts/ops-admin.mjs daftar` untuk melihat              |
| `skrip menyebut '[berkas]'`             | Kunci tidak terpakai                  | Akun tersimpan lokal, **bukan** produksi — ulangi dengan kunci benar |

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
