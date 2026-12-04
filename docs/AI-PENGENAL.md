# AI pengenal tanaman (Pl@ntNet)

## Apa yang berubah

Sebelumnya pemindai hanya **mengukur piksel** (bentuk daun, tepi,
pertulangan, rona) lalu menyempitkan **golongan famili**. Jenisnya dipilih
pengguna. Tidak ada model pembelajaran mesin, dan tidak ada foto yang
meninggalkan ponsel.

Sekarang ada jalur kedua yang benar-benar mengenali **spesies**:

|                          | Pemindai ciri daun | AI pengenal                            |
| ------------------------ | ------------------ | -------------------------------------- |
| Foto meninggalkan ponsel | **Tidak**          | **Ya** — dikirim ke Pl@ntNet (Prancis) |
| Hasil                    | Golongan famili    | Nama spesies + skor keyakinan          |
| Butuh sambungan          | Tidak (luring)     | Ya                                     |
| Butuh kunci API          | Tidak              | Ya                                     |
| Kuota                    | Tak terbatas       | 500/hari (paket gratis)                |

Keduanya tetap ada. Pemindai luring adalah jalur utama; AI adalah
peningkatan opsional yang **menyatakan sendiri** bahwa ia mengirim foto.

## Penyedia: Pl@ntNet

Dipilih karena, untuk aplikasi edukasi seperti ini:

- **87.000+ spesies** (korpus kita 25), dengan nama umum 50+ bahasa;
- **gratis 500 identifikasi/hari**, tanpa kartu kredit;
- **foto tidak disimpan** — hanya hidup di memori selama identifikasi;
- pemakaian komersial diizinkan dalam kuota gratis;
- hasilnya menyertakan famili dan skor, yang dapat dipetakan ke korpus.

Catatan lisensi: pemakaian gratis meminta atribusi "Powered by Pl@ntNet".
Atribusi itu sudah ditampilkan di layar hasil dan di jawaban API.

## Memasang kunci

Kunci **tidak boleh** masuk ke kode, ke Git, atau ke peramban. Kunci hanya
hidup sebagai rahasia di server (Cloudflare Worker).

### Sekali saja, di mesin Anda

```bash
npx wrangler login
npx wrangler secret put PLANTNET_API_KEY --name nusaflora-os
# tempelkan kunci saat diminta; terminal tidak menampilkannya
```

### Atau lewat GitHub Actions

Tambahkan tiga rahasia di **Settings → Secrets and variables → Actions**:

| Nama                    | Isi                                           |
| ----------------------- | --------------------------------------------- |
| `CLOUDFLARE_API_TOKEN`  | Token API dengan izin _Workers Scripts: Edit_ |
| `CLOUDFLARE_ACCOUNT_ID` | Id akun Cloudflare (di dasbor, kanan bawah)   |
| `PLANTNET_API_KEY`      | Kunci dari my.plantnet.org                    |

Workflow `.github/workflows/cloudflare.yml` lalu menerapkan semuanya.

### Memeriksa apakah kunci benar-benar sampai

Deploy yang hijau **tidak** membuktikan tombol AI hidup. Pernah terjadi:
kunci terpasang di Worker yang salah (nama tidak sama), deploy sukses, dan
AI tetap menjawab 503.

Workflow kini menanyakan daftar nama rahasia Worker lewat API Cloudflare —
tidak butuh alamat publik, jadi tetap bekerja sebelum alamat Worker
terbaca:

```
[notice] PLANTNET_API_KEY terpasang di Worker nusaflora-os---nusantara-flora-intelligence-system.
```

Bila kunci tidak ada di daftar, langkah **gagal** dengan `::error::`.

### Memeriksa tanpa menghabiskan kuota

```bash
curl https://<worker-anda>.workers.dev/api/scan/ai
```

```json
{ "ok": true, "data": { "siap": true, "penyedia": "Pl@ntNet" } }
```

`GET` tidak pernah memanggil Pl@ntNet dan tidak mengembalikan kunci.

## Bila integrasi Git Cloudflare gagal

Integrasi Git Cloudflare (yang membangun otomatis setiap push ke `main`)
menjalankan `wrangler deploy` **mentah**. Dua hal harus benar, dan keduanya
pernah salah:

### 1. `build.command` wajib ada

`main` menunjuk `.open-next/worker.js`, yang TIDAK ada di repositori — itu
hasil build dan masuk `.gitignore`. Tanpa perintah build, `wrangler deploy`
gagal karena berkasnya tidak ada. Galatnya hanya muncul di dasbor
Cloudflare ("Build failed"), bukan di GitHub Actions — sehingga mudah
dikira masalah lain.

Sudah ditambahkan di `wrangler.toml`:

```toml
build = { command = "npx opennextjs-cloudflare build", cwd = "." }
```

`cwd = "."` dikunci karena di lingkungan build Cloudflare, `cwd` bawaan
bisa berupa subfolder — dan `.open-next` akan mendarat di tempat yang salah.

Dibuktikan lokal dari keadaan bersih (`rm -rf .open-next`):

```
npx wrangler deploy --dry-run
[custom build] Worker saved in `.open-next/worker.js`
Total Upload: 8871.60 KiB / gzip: 1750.98 KiB
```

### 2. Nama Worker harus sama persis

```toml
name = "nusaflora-os---nusantara-flora-intelligence-system"
```

Nama ini diambil dari Worker yang dibuat Cloudflare saat pertama kali
menghubungkan repo. Bila `wrangler.toml` memakai nama lain:

- `wrangler deploy` membuat Worker **kedua** yang tidak pernah dibuka
  siapa pun, dan
- `wrangler secret put --name <salah>` menaruh kunci PlantNet di Worker
  itu — sehingga tombol AI tetap menjawab 503 meski rahasia "sudah diisi".

Cara memeriksa: buka dasbor Cloudflare → Workers & Pages. Nama di daftar
harus sama dengan `name` di `wrangler.toml`.

### 3. `NEXT_PUBLIC_SITE_URL`

Sudah diisi `panaungan22` — subdomain akun yang nilainya dibaca langsung
dari `GET /accounts/{id}/workers/subdomain`, bukan ditebak. Bila akun
Cloudflare berganti, ganti di sini juga. Nilai ini dipakai untuk
`frame-ancestors` di CSP; bila salah, aplikasi tetap berjalan tetapi satu
origin tidak dikenali.

## Menerapkan ke Cloudflare

```bash
npm ci
npm run cf:build     # next build + opennextjs-cloudflare build
npm run cf:preview   # coba di lokal (Workers runtime, bukan Node)
npm run cf:deploy    # terbitkan
```

`cf:preview` penting: ia menjalankan **runtime Workers sungguhan**, bukan
`next start`. Endpoint yang berjalan di Node belum tentu berjalan di
Workers, jadi uji di sini sebelum menerapkan.

## Membuat APK yang memuat AI

APK lama membungkus **situs GitHub Pages** — salinan baca-saja tanpa `/scan`.
Karena itu kamera dan AI mustahil ada di dalamnya: halamannya memang tidak
pernah dikirim ke sana. Bukan bug yang bisa ditambal, melainkan alamat yang
salah sejak awal.

`twa-manifest.json` sekarang menunjuk Worker:

```json
{
  "host": "nusaflora-os---nusantara-flora-intelligence-system.panaungan22.workers.dev",
  "startUrl": "/scan",
  "appVersion": "1.0.1",
  "appVersionCode": 2
}
```

Jalankan workflow **APK**. Aplikasi terbuka langsung di layar pindai, dengan
kamera dan tombol AI.

### Versi: `appVersion`, bukan `appVersionName`

Bubblewrap membaca nama versi dari field **`appVersion`**
(`this.appVersion = manifest.appVersion`). `appVersionName` tidak ada di
skemanya — ia hanya nama parameter `updateVersions()`, bukan kunci JSON.
Menulis `appVersionName` menghasilkan build **hijau** yang APK-nya tetap
menamai diri dengan versi lama. Itu pernah terjadi di run 47268685625:
`versionCode` 2 tetapi `versionName` 1.0.0.

Sekarang ada dua penjaga:

- `src/lib/client/twa-manifest.test.ts` menolak manifest yang memakai
  `appVersionName`, yang scope-nya beda host, atau yang menyisakan alamat
  GitHub Pages.
- Workflow membaca APK hasil dengan `aapt2 dump badging` dan **gagal** bila
  `versionName` di dalamnya tidak sama dengan manifest. Build hijau tanpa
  membaca hasil bukan bukti.

### Sidik sertifikat: otomatis

TWA hanya membuka layar penuh bila `host` menyajikan
`/.well-known/assetlinks.json` yang memuat sidik SHA-256 sertifikat APK.
Situs Pages menyajikan berkas itu dengan daftar sidik **kosong**, jadi APK
lama tidak pernah terverifikasi — ia tampil sebagai Chrome dengan bilah
alamat.

Sekarang sidiknya didaftarkan sendiri oleh workflow:

1. Sidik diekstrak dari APK yang baru ditandatangani
   (`keytool -printcert -jarfile`, cadangan `apksigner verify --print-certs`).
2. Disimpan sebagai rahasia Worker `ANDROID_SHA256_CERT_FINGERPRINTS`.
3. Berkas yang benar-benar disajikan diambil dengan `curl` dan dicocokkan
   dengan sidik hari itu — **gagal** bila tidak ada di dalamnya.

Tidak ada deploy ulang di langkah itu, dan memang tidak perlu: rute
`/.well-known/assetlinks.json` bersifat `force-dynamic`, jadi ia membaca
rahasia **saat request**, bukan saat build.

Ini perlu karena setiap build CI membuat kunci debug baru, sehingga sidiknya
berubah. Mendaftarkannya manual berarti tautan putus pada build berikutnya.

> Bila `assetlinks.json` tidak cocok, Android tetap memasang APK tetapi
> membukanya **di dalam Chrome dengan bilah alamat**, bukan layar penuh.

## Batas yang harus disampaikan apa adanya

- Hasil AI adalah **saran**, bukan kepastian. Pl@ntNet dapat keliru, terutama
  untuk foto buram atau spesies yang mirip.
- **Jangan mengonsumsi tumbuhan berdasarkan tebakan foto.** Untuk tanaman
  obat, salah jenis berarti salah dosis. Korpus ini menandai racun dan
  interaksi; gunakan itu setelah jenisnya dipastikan.
- Kandidat di luar 25 spesies korpus **tetap ditampilkan** nama ilmiahnya,
  tetapi tanpa dosis/sitasi — karena datanya memang belum ada.
- Kuota 500/hari adalah kuota **akun**, bukan per pengguna. Bila aplikasi ini
  dibagikan luas, kuotanya habis dan tombol AI menjawab 429. Pemindai luring
  tetap bekerja.
