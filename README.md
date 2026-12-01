# NUSAFLORA OS — Nusantara Flora Intelligence System

**Satu Kamera Untuk 30.000 Tanaman Indonesia. Dari Kebun Nusantara, Untuk Kesehatan Dunia.**

NUSAFLORA OS adalah super-app + enterprise + dashboard pemerintah untuk flora
Nusantara:
identifikasi tanaman, klaim kesehatan **bersitasi**, peringatan interaksi obat,
rantai pasok petani–pabrik CPOTB, dan pelindungan pengetahuan komunitas
(anti-biopiracy).

---

## Yang sudah berjalan (live, bukan mockup)

| Lapisan | Status | Bukti |
|---|---|---|
| **Database** Supabase `emewanoimhpualuegduw` | ✅ aktif | 39 tabel, RLS aktif di semua tabel katalog |
| **Codex** (flora + sitasi + naskah + resep) | ✅ 19 flora, 26 sitasi, 10 naskah, 8 resep, 8 praktik | `codex_stats()` |
| **Codex API** (RPC baca) | ✅ `codex_search`, `codex_detail`, `codex_interaction`, `codex_kingdom_index` | lihat `docs/codex-api.md` |
| **Edge function `ai-scan`** | ✅ 7 agen, mode demo jujur bila visi belum aktif | `/functions/v1/ai-scan` |
| **Web demo** | ✅ membaca data live | buka `prototype/index.html` |
| **Aplikasi Flutter** | ✅ terhubung ke Codex API | `flutter_app/` |
| **Model visi gambar** | ⏳ belum dipasang | butuh `VISION_API_KEY` (opsional) |
| **ERP CPOTB & Gov Dashboard UI** | ⏳ skema siap, UI belum | tabel `erp_*` + `digital_certificates` |

Cek cepat tanpa aplikasi:

```bash
BASE=https://emewanoimhpualuegduw.supabase.co
KEY=sb_publishable_sf2yewihT9pTPbAMdPYBZQ_EALPTvk_

curl "$BASE/rest/v1/rpc/codex_stats" -H "apikey: $KEY"
curl "$BASE/rest/v1/rpc/codex_interaction?p_flora_id=sp-sambiloto&p_drug=Warfarin" -H "apikey: $KEY"
curl "$BASE/functions/v1/ai-scan?selftest=Sambiloto&drug=Warfarin" -H "apikey: $KEY"
```

---

## 3 Pilar

1. **SuperApp 7 Kingdom + Herba-Scan AI** — Medika, Venenum, Pangan, Tani,
   Horti, Silva, Gulma. Satu `species_id` untuk semuanya.
2. **Enterprise ERP Herbal CPOTB** — batch petani → QC LIMS → work order →
   QR botol → marketplace. QC gagal = batch diblokir otomatis.
3. **Gov Dashboard BRIN/Kemenkes/Kementan** — statistik Codex, tier bukti,
   flora dilindungi, sertifikat FPIC.

## 2 Modul Kedaulatan

- **NUSA-PUSAKA** — TKDL Indonesia: FPIC terdokumentasi, sertifikat
  ber-hash SHA-256, jejak Nagoya, bagi hasil 40% untuk komunitas.
- **NUSA-TANIA** — e-Charak/NMPB: petani, GIS lahan, harga pasar, kontrak
  pabrik, pembayaran otomatis setelah QC.

---

## Prinsip produk (tidak bisa dinegosiasikan)

1. **Tidak ada klaim tanpa sitasi.** Klaim hanya boleh berasal dari
   `flora_taxa.claim_allowed` yang punya baris di `flora_citations`.
2. **Tanaman toksik selalu MERAH.** Tidak pernah diberi klaim manfaat.
3. **Klaim penyakit diblokir** oleh Agen Regulasi (batas klaim OHT BPOM).
4. **AI mengaku bila tidak tahu.** Tanpa model visi, `ai-scan` menjawab
   `mode: "demo"` + confidence 0.3–0.45 + "konfirmasi manual wajib".
5. **Edukasi, bukan diagnosis.** Setiap layar menampilkan disclaimer.

---

## Struktur repo

```
design-tokens/tokens.json      Token warna/tipe/spacing
docs/
  codex-api.md                 Referensi API (RPC + edge function)
  user-flows.md                4 alur utama (rakyat, petani, pabrik, PUSAKA)
flutter_app/                   Aplikasi Flutter (Codex API client)
  lib/models/codex.dart
  lib/services/codex_service.dart
  lib/services/ai_service.dart
  lib/screens/                 home, search, flora detail, scan, result
prototype/index.html           Demo web live (tanpa build step)
supabase/
  migrations/                  001 schema, 003 Codex, 004 API, 005 fix
  functions/ai-scan/index.ts    7 agen
tools/export_codex.mjs         Snapshot data Codex (backup)
```

## Menjalankan

**Web demo** (butuh HTTP server, jangan `file://`):

```bash
python3 -m http.server 8080     # lalu buka http://localhost:8080/prototype/
```

**Flutter:**

```bash
cd flutter_app
flutter pub get
flutter run
# opsional:
# flutter run --dart-define=SUPABASE_URL=... --dart-define=SUPABASE_ANON_KEY=...
```

**Database dari nol:** lihat [`supabase/README.md`](supabase/README.md).

---

## Kepatuhan

| Regulasi | Cara dipenuhi |
|---|---|
| UU 17/2023 (Kesehatan) | disclaimer edukasi, rujukan 119, batas klaim OHT |
| UU PDP 27/2022 | minimisasi data, `agent_runs` tanpa identitas, PII petani tidak terbaca publik |
| UU Halal 33/2014 | kolom `halal_cert` pada produk & rantai pasok |
| CPOTB BPOM | QC LIMS, batch lockdown, NIE, work order |
| UU Nagoya 11/2013 | sertifikat FPIC + `nagoya_*` + hash konten |
| WHO Traditional Medicine Strategy | tier bukti 1–5, rujukan institusional |

---

## Langkah berikutnya (urutan prioritas)

1. **Pasang model visi** (`VISION_API_URL` + `VISION_API_KEY`) lalu kurasi 200
   foto per spesies prioritas — ini yang mengubah mode demo menjadi nyata.
2. **Perluas dataset sitasi** untuk 5 tanaman terlaris (jahe, kunyit, temulawak,
   sambiloto, kelor) sampai minimal 2 sitasi tier 1–2 per klaim.
3. **Modul edukasi interaksi obat** untuk apoteker (kumpulan kasus + kuis).
4. **UI ERP CPOTB** (batch → QC → QR) dan **Gov Dashboard** dari `codex_stats`.
5. **Uji lapangan NUSA-PUSAKA** dengan FPIC tertulis + notaris.

---

*Informasi di aplikasi ini bersifat edukasi, bukan pengganti diagnosis dokter.
Konsultasikan ke tenaga kesehatan.*
