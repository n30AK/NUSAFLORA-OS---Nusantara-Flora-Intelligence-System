# Codex API — Referensi

Semua akses aplikasi ke NUSAFLORA OS melewati **Postgres RPC** dan satu
**edge function**. Klien tidak pernah menulis logika medis, dan tidak pernah
memakai `service_role`.

- Base URL: `https://emewanoimhpualuegduw.supabase.co`
- Header wajib: `apikey: sb_publishable_sf2yewihT9pTPbAMdPYBZQ_EALPTvk_`
- Karakter kunci: publik, dilindungi RLS, boleh dibagikan.

---

## 1. `codex_stats()`

Ringkasan angka untuk dashboard.

```bash
curl "$BASE/rest/v1/rpc/codex_stats" -H "apikey: $KEY"
```

```json
{
  "flora": 19, "flora_verified": 19, "flora_toxic": 4, "flora_protected": 0,
  "flora_endemic": 1, "manuscripts": 10, "manuscripts_digitized": 6,
  "citations": 26, "recipes": 8, "recipes_verified": 5, "practices": 8,
  "pusaka_public": 2, "pusaka_protected": 1, "kingdoms": 7,
  "certificates_issued": 0, "peer_reviews": 0,
  "evidence_tiers": { "1": 9, "2": 8, "3": 6, "4": 3 }
}
```

## 2. `codex_search(q, kingdom, toxic_only, max_rows)`

Pencarian nama lokal / ilmiah / famili, filter kingdom, filter toksik.

| Parameter | Tipe | Default | Keterangan |
|---|---|---|---|
| `q` | text | null | kata kunci; null = semua |
| `kingdom` | text | null | `medika`, `venenum`, `pangan`, `tani`, `horti`, `silva`, `gulma` |
| `toxic_only` | boolean | false | hanya flora toksik |
| `max_rows` | int | 20 | maksimum 100 |

```bash
curl "$BASE/rest/v1/rpc/codex_search?q=cur&max_rows=3" -H "apikey: $KEY"
```

Mengembalikan array:

```json
[{
  "id": "sp-kunyit",
  "scientific_name": "Curcuma longa",
  "common_name": "Kunyit",
  "local_names": ["Kunyit", "Kunir", "Koneng"],
  "family": "Zingiberaceae",
  "kingdoms": ["medika", "pangan", "tani"],
  "toxic": false,
  "verified": true,
  "conservation": "LC",
  "endemic": false,
  "protected_id": false,
  "claim_allowed": "Membantu memelihara fungsi hati dan meredakan nyeri ringan sendi.",
  "interaction_summary": "Kurkumin memperkuat antikoagulan; …",
  "parts_used": ["Rimpang"]
}]
```

## 3. `codex_detail(p_id)`

Profil lengkap + sitasi bertingkat + sertifikat FPIC + jumlah telaah sejawat.

```bash
curl "$BASE/rest/v1/rpc/codex_detail?p_id=sp-sambiloto" -H "apikey: $KEY"
```

```json
{
  "flora":   { "id": "sp-sambiloto", "claim_allowed": "…", "contraindications": ["…"], "…": "…" },
  "citations": [
    { "id": "fhi-2", "title": "Farmakope Herbal Indonesia Edisi II",
      "author": "Kementerian Kesehatan RI", "year": 2017, "evidence_tier": 1,
      "claim": "Monografi simplisia dan dosis" },
    { "id": "ema-andrographis-2014", "title": "Assessment report on Andrographis paniculata Nees",
      "evidence_tier": 2, "claim": "Evaluasi klinis EMA" }
  ],
  "certificates": [],
  "peer_review_count": 0,
  "disclaimer": "Informasi edukasi, bukan pengganti diagnosis dokter. …"
}
```

Tingkat bukti:

| Tier | Makna |
|---|---|
| 1 | regulasi / uji klinis primer |
| 2 | review sistematis / institusi |
| 3 | studi preklinik |
| 4 | etnobotani lapangan |
| 5 | naskah / tradisi lisan |

## 4. `codex_interaction(p_flora_id, p_drug)`

Mesin aturan interaksi — **satu-satunya** tempat logika MERAH/KUNING/HIJAU.

```bash
curl "$BASE/rest/v1/rpc/codex_interaction?p_flora_id=sp-sambiloto&p_drug=Warfarin" -H "apikey: $KEY"
```

```json
{
  "level": "MERAH",
  "drug": "Warfarin",
  "drug_class": "antikoagulan",
  "flora_id": "sp-sambiloto",
  "flora_name": "Sambiloto",
  "toxic": false,
  "findings": ["Ringkasan interaksi Codex menyebut risiko perdarahan / efek antikoagulan."],
  "sources": [{ "id": "fhi-2", "title": "Farmakope Herbal Indonesia Edisi II", "evidence_tier": 1 }],
  "disclaimer": "Informasi edukasi, bukan pengganti diagnosis dokter. …"
}
```

Kelas obat yang dikenali:

| Kelas | Pola kata kunci | Efek level |
|---|---|---|
| `antikoagulan` | warfarin, aspirin, clopidogrel, pengencer darah | MERAH |
| `antihipertensi` | amlodipin, kaptopril, darah tinggi | KUNING |
| `antidiabetes` | metformin, glibenklamid, insulin | KUNING |
| `hati` | parasetamol, isoniazid | KUNING |
| `psikotropika` | diazepam, alprazolam, sedatif | MERAH |

Aturan tumpang tindih: **toksisitas flora selalu menang** (MERAH), tidak pernah
diturunkan oleh aturan lain.

## 5. `codex_kingdom_index()`

Jumlah flora per kingdom + jumlah toksik & dilindungi.

## 6. Edge function `ai-scan`

```
POST /functions/v1/ai-scan
Content-Type: application/json
apikey: <publishable>
```

```json
{ "image_base64": "…(opsional)", "hint": "Sambiloto", "drug": "Warfarin" }
```

Respons ringkas:

```json
{
  "mode": "demo",
  "confidence": 0.45,
  "needs_manual_confirmation": true,
  "verdict": "MERAH",
  "blocked": false,
  "run_id": "…",
  "species": { "species_id": "sp-sambiloto", "common_name": "Sambiloto", "toxic": false },
  "claim_note": "Membantu memelihara daya tubuh …",
  "agents": [
    { "agent": "BotaniVision", "status": "warn", "note": "MODE DEMO …" },
    { "agent": "Farmakologi", "status": "ok", "note": "Klaim yang diizinkan: …" },
    { "agent": "Toksikologi", "status": "ok", "note": "Kontraindikasi: …" },
    { "agent": "Regulasi BPOM", "status": "ok", "note": "Klaim sesuai batas OHT …" },
    { "agent": "Formulasi", "status": "ok", "note": "Sediaan tercatat: …" },
    { "agent": "Bahasa Budaya", "status": "ok", "note": "Nama lokal: …" },
    { "agent": "Detektor Hoax", "status": "ok", "note": "Tidak ada pola hoax …" }
  ],
  "interaction": { "level": "MERAH", "…": "…" },
  "citations": [ { "id": "fhi-2", "evidence_tier": 1, "…": "…" } ],
  "disclaimer": "…"
}
```

Status agen: `ok` (lolos), `warn` (perlu perhatian), `block` (klaim ditolak).

Mode:

| `mode` | Arti |
|---|---|
| `vision` | model visi aktif & cocok dengan Codex |
| `demo` | visi belum dikonfigurasi / gagal → kandidat Codex, confidence rendah |
| `offline` | klien tidak dapat menjangkau server (dibuat di sisi aplikasi) |

Health check & uji pipeline:

```bash
curl "$BASE/functions/v1/ai-scan" -H "apikey: $KEY"                    # health
curl "$BASE/functions/v1/ai-scan?selftest=Kecubung" -H "apikey: $KEY"  # 7 agen, tanpa audit log
```

## 7. Pola pemakaian di klien

```dart
final rows = await Supabase.instance.client.rpc('codex_search', params: {
  'q': query, 'kingdom': null, 'toxic_only': false, 'max_rows': 30,
});
```

```js
const res = await fetch(`${SB_URL}/rest/v1/rpc/codex_interaction`, {
  method: 'POST',
  headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
  body: JSON.stringify({ p_flora_id: id, p_drug: drug }),
});
```

## 8. Batasan yang diketahui

- `codex_search` memakai `ILIKE` + indeks trigram; cukup untuk ±30 ribu baris,
  belum full-text ranking bahasa Indonesia.
- Mesin interaksi berbasis kata kunci pada `interaction_summary`; bukan
  pengganti basis data interaksi obat (mis. DrugBank). Setiap penambahan
  pasangan obat wajib disertai sitasi tier 1–2.
- `ai-scan` menulis `agent_runs` tanpa identitas; jangan menambahkan PII ke
  kolom `subject` (UU PDP 27/2022).
