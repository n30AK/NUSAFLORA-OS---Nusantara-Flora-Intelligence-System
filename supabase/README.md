# NUSAFLORA OS — Supabase Layer

Folder ini adalah **sumber kebenaran** untuk database & AI backend NUSAFLORA OS.

- Project produksi: `emewanoimhpualuegduw` (region `ap-south-1`)
- Semua baca publik dilindungi **Row Level Security**
- Aplikasi hanya memakai **publishable key** (`sb_publishable_…`), tidak pernah `service_role`

```
supabase/
├── migrations/
│   ├── 001_nusaflora_schema.sql        Core: species, 7 kingdom, ERP, TANIA, PUSAKA, RLS
│   ├── 003_codex_knowledge_layer.sql   Codex: flora_taxa, citations, manuskrip, sertifikat, agent_runs
│   ├── 004_codex_api.sql               RPC baca: codex_search, codex_detail, codex_interaction, codex_kingdom_index
│   └── 005_codex_interaction_array_fix.sql  Perbaikan operator array pada 004
└── functions/
    └── ai-scan/
        └── index.ts                    7 agen: BotaniVision → Detektor Hoax
```

> Nomor `002` sengaja dilewati: skema RLS baca publik sudah digabung ke `001`.

## 1. Urutan menjalankan dari nol

```bash
supabase link --project-ref emewanoimhpualuegduw
supabase db push          # menerapkan 001 → 005
supabase functions deploy ai-scan --no-verify-jwt
```

Atau lewat dashboard: **SQL Editor** → jalankan file migrasi berurutan.

## 2. Kunci & rahasia

| Kunci | Dipakai di | Aman di klien? |
|---|---|---|
| `sb_publishable_sf2ye…` | Flutter & web | ✅ ya (RLS) |
| `service_role` | hanya edge function (env otomatis) | ❌ jangan pernah |
| `VISION_API_KEY` (opsional) | edge function secret | ❌ server saja |

```bash
# Opsional: aktifkan identifikasi gambar sungguhan
supabase secrets set VISION_API_URL=https://api.openai.com/v1/chat/completions \
  VISION_API_KEY=sk-... VISION_MODEL=gpt-4o-mini
```

Tanpa `VISION_API_KEY`, `ai-scan` tetap berjalan dalam **mode demo** dan
mengatakannya secara terbuka (`mode: "demo"`, confidence 0.3–0.45).
Tidak ada tebakan gambar yang dipalsukan menjadi "98% akurat".

## 3. Uji cepat

```bash
BASE=https://emewanoimhpualuegduw.supabase.co
KEY=sb_publishable_sf2yewihT9pTPbAMdPYBZQ_EALPTvk_

# ringkasan Codex
curl "$BASE/rest/v1/rpc/codex_stats" -H "apikey: $KEY"

# cari flora
curl "$BASE/rest/v1/rpc/codex_search?q=kunyit" -H "apikey: $KEY"

# cek interaksi
curl "$BASE/rest/v1/rpc/codex_interaction?p_flora_id=sp-sambiloto&p_drug=Warfarin" -H "apikey: $KEY"

# health check edge function
curl "$BASE/functions/v1/ai-scan" -H "apikey: $KEY"

# uji pipeline 7 agen tanpa menulis audit log
curl "$BASE/functions/v1/ai-scan?selftest=Sambiloto&drug=Warfarin" -H "apikey: $KEY"
```

## 4. Aturan yang tidak boleh dilanggar

1. **Tidak ada klaim tanpa sitasi.** Klaim hidup di `flora_taxa.claim_allowed`
   dan harus punya baris di `flora_citations`.
2. **Tanaman toksik = MERAH.** Tidak pernah diberi klaim manfaat.
3. **Klaim penyakit diblokir.** Agen Regulasi menolak kata seperti
   "menyembuhkan", "mengobati", "antikanker" (batas klaim OHT BPOM).
4. **PII tidak dibaca publik.** `tania_farmer`, `tania_land_parcel`, dan
   `pusaka_knowledge` ber-access_level non-publik tidak punya policy baca anon.
5. **Semua jawaban AI diaudit.** Setiap pemanggilan `ai-scan` menulis satu baris
   `agent_runs` (tanpa identitas pengguna).

## 5. Backup data

```bash
SUPABASE_URL=https://emewanoimhpualuegduw.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=... \
node tools/export_codex.mjs > snapshots/codex-$(date +%F).json
```
