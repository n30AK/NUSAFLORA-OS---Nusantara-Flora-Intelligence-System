# NUSAFLORA OS — Sistem Desain

**Prinsip: berwibawa, tenang, dan jujur di permukaan.**

Versi 2.0 · 1 Desember 2026

---

## 1. Nada visual

Aplikasi ini memuat klaim medis, warisan budaya, dan risiko keracunan. Tampilan yang
ramai akan membuat pembaca salah menimbang. Karena itu arah visualnya adalah
**kitab rujukan institusional**, bukan katalog e-commerce atau feed media sosial.

Empat kata kunci yang mengikat setiap keputusan:

| Kata kunci | Artinya dalam praktik |
| --- | --- |
| **Wibawa** | Ruang kosong cukup; tipografi tegas; tanpa gradien ramai |
| **Tenang** | Warna bumi; satu aksen emas; animasi minimal |
| **Jelas** | Setiap label menyebut status; tidak ada warna tanpa teks |
| **Jujur** | Label bahaya tidak disembunyikan; keterbatasan ditulis terbuka |

Yang secara eksplisit **dihindari**: kartu bertumpuk berlebihan, emoji sebagai ikon
utama pada permukaan serius, bayangan berlapis, teks gradien, animasi masuk-menyamping
yang mengalihkan perhatian dari isi.

---

## 2. Warna

Sumber tunggal: `design-tokens/tokens.json` → `src/app/tokens.css` → alias Tailwind
di `globals.css`. Tidak ada nilai warna heksadesimal yang ditulis langsung di komponen
permukaan serius.

### 2.1 Palet inti

| Token | Nilai | Peran |
| --- | --- | --- |
| `--nf-color-primary-deep` | `#0B3D2E` | Hijau tua — kepala halaman, teks judul, sertifikat |
| `--nf-color-primary-leaf` | `#1B7A4D` | Hijau daun — aksi utama, tautan, status lolos |
| `--nf-color-accent-gold` | `#C9A86A` | Emas — aksen kitab, penanda tingkat bukti |
| `--nf-color-bg-cream` | `#F7F8F5` | Krem — latar halaman |
| `--nf-color-ink` | `#12211B` | Tinta — teks utama |
| `--nf-color-muted` | `#5C6B63` | Teks sekunder, keterangan |
| `--nf-color-line` | `#DCE3DD` | Garis dan batas |

### 2.2 Warna semantik risiko

Palet ini **tidak boleh dipakai dekoratif**. Setiap kemunculan harus disertai teks.

| Token | Nilai | Hanya untuk |
| --- | --- | --- |
| `--nf-color-danger-red` | `#B3261E` | Beracun, interaksi MERAH, kontraindikasi absolut |
| `--nf-color-danger-soft` | `#FDECEA` | Latar peringatan bahaya |
| `--nf-color-warning-amber` | `#A15C00` | Perlu perhatian, status tradisional, akses terbatas |
| `--nf-color-warning-soft` | `#FDF3E3` | Latar catatan |
| `--nf-color-success-green` | `#1E7B4F` | Lolos audit, tier 1, status digital |
| `--nf-color-success-soft` | `#E9F5EE` | Latar status baik |
| `--nf-color-info-blue` | `#1D4F8C` | Tier 2, pra-klinis |
| `--nf-color-info-soft` | `#EAF1FA` | Latar informasi |

### 2.3 Aturan kontras

- Teks utama di atas krem: rasio ≥ 12:1 (AAA).
- Teks sekunder `--nf-color-muted` di atas putih: ≥ 5,4:1 (AA+).
- Teks putih di atas `deep`: ≥ 11,7:1.
- Teks putih di atas `leaf`: ≥ 4,9:1 (AA).
- **Emas tidak pernah dipakai sebagai warna teks di atas putih** — hanya di atas `deep`.
- Mode kontras tinggi menimpa ke `#FFFFFF` latar dan `#000000` teks.

---

## 3. Tipografi

Satu keluarga: **Plus Jakarta Sans Variable** (dimuat lokal via `@fontsource-variable`,
tanpa permintaan ke Google Fonts — penting untuk privasi dan ketersediaan luring).

Teks naskah dan kutipan memakai serif sistem sebagai pasangan, untuk membedakan
**suara abad ke-19** dari **suara sistem**:

```
font-serif pada <blockquote> mantra
```

| Peran | Ukuran | Berat | Catatan |
| --- | --- | --- | --- |
| Display | `2.1–2.6rem` | 800 | Satu per halaman, maksimal 3 baris |
| Judul bagian | `1.25–1.5rem` | 800 | — |
| Judul kartu | `0.94rem` | 800 | — |
| Isi | `0.95rem` / `1.65` | 400–600 | Lebar maksimal 68 karakter |
| Keterangan | `0.75rem` | 500–600 | `--nf-color-muted` |
| Label mikro | `0.625rem` | 800 | Huruf kapital, `letter-spacing: 0.2em` |
| Angka data | `font-mono`, `tabular-nums` | 700–800 | Hash, nomor sertifikat, hitungan |

Aturan: **tidak ada ukuran teks di bawah `0.625rem`**, dan label mikro tidak pernah
memuat informasi yang tidak diulang di tempat lain.

---

## 4. Bentuk dan ruang

- Radius kartu `16px` (`--nf-radius-card`), tombol `12px`, pil `999px`.
- Skala jarak kelipatan 4px; jarak antarbagian halaman `1.75rem`–`2rem`.
- Batas isi `max-w-6xl` (72rem) — lebih lebar dari aplikasi mobile biasa karena tabel
  monograf dan sertifikat memerlukan lebar.
- Bayangan hanya dua tingkat: `card` (halus) dan `float` (tombol tengah navigasi).
  Tidak ada bayangan berlapis.
- Garis `1px` warna `line` sebagai pemisah utama — bukan warna latar berbeda.

---

## 5. Komponen kunci

### 5.1 Kartu monograf

Kartu yang harus menjawab lima hal dalam satu pandangan: **apa**, **nama ilmiah**,
**manfaat utama**, **tingkat bukti**, dan **risiko**.

```
┌─────────────────────────────────────┐
│ Sambiloto              [Tier 1]     │
│ Andrographis paniculata             │
│ Daya tahan tubuh & demam            │
│ [IUCN LC] [Daun · Batang]           │
└─────────────────────────────────────┘
```

Status beracun memakai `bg-danger` dengan **teks putih penuh** — satu-satunya badge
yang boleh berlatar merah padat, karena tidak boleh terlewat.

### 5.2 Pil putusan agen

| Putusan | Warna | Teks Indonesia |
| --- | --- | --- |
| `CLEARED` | hijau lembut | Lolos |
| `CAUTION` | kuning lembut | Perlu perhatian |
| `BLOCKED` | merah lembut | Diblokir |

Selalu disertai titik penanda dan teks — tidak pernah warna saja (WCAG 1.4.1).

### 5.3 Tabel data monograf

`<th scope="row">` berlatar krem, `<td>` putih. Tanpa garis vertikal. Baris tidak
dapat diklik kecuali seluruh baris memang menuju satu tujuan.

### 5.4 Blok kutipan mantra

```html
<blockquote>  border-left 2px emas, font-serif italic
  <footer> label mikro "Kutipan mantra · Jawa, Kasunanan Surakarta"
```

Kutipan **selalu** diberi atribusi geografis dan sumbernya. Tidak pernah tampil
sebagai kalimat sistem.

### 5.5 Sertifikat

Sertifikat adalah satu-satunya permukaan dengan bingkai emas `2px`. Ia dirancang
untuk **dicetak**: latar putih, tanpa navigasi (`no-print`), semua field dalam
`<dl>` agar dapat dibaca mesin.

### 5.6 Navigasi

- Desktop: bilah atas gelap dengan enam pintu utama, huruf kapital kecil berjarak.
- Mobile: bilah bawah lima tab + tombol pindai di tengah (satu-satunya elemen
  `shadow-float` di aplikasi).
- Menu lengkap: laci bertiga bagian, bukan daftar panjang tak berujung.

---

## 6. Gerak

- Transisi maksimum `150ms`, hanya `transform` dan `box-shadow`.
- Kartu terangkat `-1px` saat ditunjuk — satu-satunya gerak dekoratif.
- `prefers-reduced-motion` mematikan semua animasi dan transisi (0,01ms).
- Tidak ada animasi masuk saat halaman dimuat. Isi sudah ada; tidak perlu diumumkan.

---

## 7. Aksesibilitas

Target: **WCAG 2.2 AA**, dengan beberapa bagian AAA.

| Persyaratan | Implementasi |
| --- | --- |
| 1.4.1 Warna bukan satu-satunya sarana | Setiap badge risiko berisi teks |
| 1.4.3 Kontras minimum | Diukur di §2.3; `tokens:check` mencegah regresi |
| 1.4.4 Ubah ukuran teks | Semua ukuran `rem`; mode Mbah menaikkan 118% |
| 1.4.11 Kontras non-teks | Batas kartu ≥ 3:1 terhadap latar |
| 2.4.1 Lewati blok | Tautan "Lompat ke konten utama" |
| 2.4.7 Fokus terlihat | Garis `3px` hijau, offset `2px` |
| 2.5.5 Ukuran target | Minimum `44×44px` pada semua kontrol |
| 3.3.1 Identifikasi galat | Pesan galat menyebut field dan alasan |
| 4.1.3 Status pesan | `role="alert"` pada peringatan toksikologi |

Mode khusus:
- **Mode Mbah** (`html[data-senior="true"]`) — font dasar 118%, tinggi baris 1,7.
- **Kontras tinggi** (`html[data-contrast="high"]`) — latar putih, tinta hitam.
- **Cetak** — navigasi disembunyikan, latar putih, sertifikat utuh.

---

## 8. Bahasa

Bahasa Indonesia sebagai bahasa produk, dengan aturan:

- **Sapaan netral.** Tidak "Anda kami cintai", tidak "kamu". Gunakan "Anda" di
  instruksi, kata kerja langsung di label.
- **Tidak ada hiperbola.** "Terbukti", "ampuh", "ajaib", "100%", "pasti sembuh" —
  semuanya dilarang, dan dilarang juga oleh Peraturan BPOM 32/2022.
- **Sebut ketidakpastian.** "Belum ada uji klinis", "sumber berbeda pendapat",
  "tarikh tidak pasti".
- **Angka ditulis dengan pemisah Indonesia**: 1.166 resep, 19 spesies.
- **Istilah asing dimiringkan dan dijelaskan** sekali di tempat pertama.
- **Nada darurat**: kalimat pendek, imperatif, nomor 119 selalu terlihat.

---

## 9. Daftar periksa sebelum menambah layar

1. Apakah setiap klaim di layar punya sitasi atau label status?
2. Apakah bahaya ditampilkan lebih awal daripada manfaat?
3. Apakah warna dipakai bersama teks, tidak menggantikannya?
4. Apakah layar tetap terbaca pada lebar 320px?
5. Apakah layar tetap bermakna tanpa JavaScript?
6. Apakah sertifikat/hash dapat diverifikasi dari apa yang tampil?
7. Apakah ada kata yang dilarang BPOM?
8. Apakah elemen ini menambah korpus, atau hanya menambah dekorasi?

Bila jawaban nomor 8 adalah "hanya dekorasi", jangan tambahkan.
