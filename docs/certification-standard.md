# Standar Sertifikasi Digital NUSAFORA — DPC‑1.0

**Digital Provenance Certificate · Spesifikasi Teknis**

Versi 1.0 · 1 Desember 2026

---

## 0. Ringkasan satu paragraf

Sertifikat Provenans Digital NUSAFLORA (DPC) mengikat satu subjek — spesies flora atau
resep naskah — ke dasar buktinya, dengan hash SHA‑256 yang dapat dihitung ulang oleh
siapa pun. Sertifikat membawa **sembilan field minimum IRCC Nagoya Protocol Art. 17(4)**
dan pernyataan asal‑usul untuk **WIPO GRATK (2024)**. Sertifikat ini **bukan** izin resmi
negara dan **bukan** IRCC; ia adalah rekaman terstruktur yang darinya otoritas nasional
yang berwenang dapat menerbitkan IRCC resmi.

---

## 1. Dasar hukum dan standar acuan

| Instrumen | Ketentuan yang dipakai |
| --- | --- |
| Nagoya Protocol (CBD, 2010) | Art. 6(3)(e) syarat akses; Art. 17(2)–(4) IRCC; Art. 14 ABS Clearing‑House |
| UU 11/2013 | Pengesahan Nagoya Protocol oleh Indonesia |
| WIPO GRATK (24 Mei 2024) | Pengungkapan negara asal sumber daya genetik & pengetahuan tradisional terkait |
| UU 5/2017 | Pemajuan Kebudayaan — pelindungan pengetahuan tradisional |
| UU 27/2022 | Pelindungan Data Pribadi — minimisasi & hak penghapusan |
| UU 17/2023 | Klaim kesehatan harus berbasis bukti |
| Peraturan BPOM 32/2022 | Batas klaim produk obat tradisional |
| Farmakope Herbal Indonesia Ed. II | Monografi simplisia acuan |

Indonesia **menandatangani** GRATK pada Juli 2024 dan disebut WIPO sebagai *pilot country*
untuk pelatihan penerapan. NUSAFLORA tidak mengklaim telah menerapkan GRATK secara
resmi; ia menyiapkan struktur data yang dibutuhkan bila penerapan itu tiba.

---

## 2. Sembilan field IRCC

Ini adalah inti sertifikat. Nama field mengikuti `NagoyaIrccFields` di
`src/lib/codex/certification.ts`.

| # | Field IRCC | Field DPC | Isi |
| --- | --- | --- | --- |
| a | Issuing authority | `ircc.issuingAuthority` | `"NUSAFLORA OS … (aligned; bukan otoritas nasional)"` |
| b | Date of issuance | `ircc.dateOfIssuance` | ISO 8601 UTC |
| c | Provider | `ircc.provider` | Negara RI + wilayah sebaran (`flora`) atau kustodian (`recipe`) |
| d | Unique identifier | `ircc.uniqueIdentifier` | = `certificateNo` |
| e | PIC holder | `ircc.picHolder` | Kurator data; komunitas terpisah untuk TK adat |
| f | Subject matter | `ircc.subjectMatter` | Nama ilmiah, famili, bagian yang digunakan |
| g | MAT confirmed | `ircc.matConfirmed` | `false` sampai perjanjian pembagian manfaat ada |
| h | PIC confirmed | `ircc.picConfirmed` | `false` sampai FPIC komunitas lengkap |
| i | Use type | `ircc.useType` | `commercial` \| `non_commercial` \| `both` |

**Catatan field (a).** String selalu memuat frasa `bukan otoritas nasional`. Ini bukan
kerendahan hati retoris — ini pernyataan faktual yang dapat diuji, dan sengaja ikut
di-hash sehingga tidak dapat dihapus tanpa merusak sertifikat.

**Catatan field (g) dan (h).** Bernilai `false` secara default. Mengubahnya menjadi
`true` mengubah hash, sehingga setiap perubahan status hukum meninggalkan jejak yang
terdeteksi. Ini desain, bukan kebetulan.

---

## 3. Struktur dokumen

```jsonc
{
  "version": "DPC-1.0",
  "id": "cert-sp-sambiloto",
  "certificateNo": "DPC-2026-SAMBILOTO-50225",
  "subject": { "kind": "flora", "id": "sp-sambiloto", "label": "…", "region": "Jawa", "provider": "Indonesia" },
  "issuer": "NUSAFLORA OS · Nusantara Flora Intelligence System",
  "issuedAt": "2026-12-01T00:00:00.000Z",
  "validUntil": null,
  "ircc": { /* sembilan field di atas */ },
  "standards": ["Nagoya Protocol Art. 17(4) — IRCC field alignment", "…"],
  "evidence": [{ "citationId": "fhi-2", "title": "…", "year": 2017, "evidenceTier": 1, "kind": "book" }],
  "evidenceSummary": { "total": 3, "tiers": { "1": 1, "2": 1, "3": 1 }, "highestTier": 1, "peerReviewed": 1, "regulations": 0 },
  "gratkDisclosure": "Negara asal: Indonesia. Sumber daya genetik: …",
  "warnings": ["…"],
  "status": "active",
  "disclaimer": "Sertifikat ini adalah bukti provenans digital …"
}
```

### 3.1 Nomor sertifikat

```
DPC-{tahun}-{SLUG}-{5 digit}
```

- `SLUG` = id spesies tanpa awalan `sp-`, huruf besar; atau `RCP` untuk resep.
- 5 digit terakhir = `parseInt(sha256(id).slice(0,6), 16) % 100000`, sehingga **stabil**
  untuk subjek yang sama tanpa bergantung pada waktu terbit.
- Nomor tidak pernah didaur ulang.

---

## 4. Kanonikalisasi dan hash

Hash harus stabil lintas bahasa pemrograman dan versi runtime. Karena itu
kanonikalisasi dilakukan eksplisit, bukan mengandalkan `JSON.stringify` bawaan.

### 4.1 Algoritma

```
canonicalise(v):
  if v is null or primitive: return JSON.stringify(v)
  if v is array:              return "[" + v.map(canonicalise).join(",") + "]"
  if v is object:
      entries = own enumerable keys of v, excluding undefined values
      sort entries by key using localeCompare
      return "{" + entries.map(([k,val]) => JSON.stringify(k) + ":" + canonicalise(val)).join(",") + "}"
```

Aturan:
1. Kunci objek diurutkan naik secara leksikografis.
2. Field bernilai `undefined` **dibuang** (bukan ditulis `null`).
3. Tanpa spasi pemisah.
4. Urutan elemen array **dipertahankan** — urutan adalah data.
5. String di-escape dengan `JSON.stringify` standar.

### 4.2 Cakupan hash

`contentHash = SHA-256( canonicalise(certificatePayload) )`

`certificatePayload` memuat: `version`, `id`, `certificateNo`, `subject`, `issuer`,
`issuedAt`, `validUntil`, `ircc`, `standards`, `evidence`, `evidenceSummary`,
`gratkDisclosure`, `warnings`, `status`.

**Dikecualikan dari hash:** `contentHash` itu sendiri (menghindari sirkularitas) dan
`verifyPath` (derivatif dari `id`).

### 4.3 Verifikasi independen

```bash
curl -s 'https://<host>/api/certificates/sp-sambiloto?verify=1' | jq '.data.verification'
```

Atau hitung manual:

1. Ambil `data.payload` dari endpoint.
2. Kanonikalisasi menurut §4.1.
3. `sha256sum` atas string kanonik (UTF‑8, tanpa newline di akhir).
4. Bandingkan dengan `data.hash`.

Bila berbeda satu bit pun, isi sertifikat telah diubah setelah penerbitan.

### 4.4 Mengapa bukan blockchain

Rantai hash lokal dan SHA‑256 yang dipublikasikan cukup untuk membuktikan integritas
kepada pihak ketiga yang memegang salinan sertifikat. Blockchain menambah biaya,
konsumsi energi, dan klaim pemasaran yang tidak menambah jaminan apa pun bila tidak
ada pembaca independen yang memverifikasi. Kami memilih standar yang bisa diaudit
dengan `sha256sum` di komputer mana pun.

---

## 5. Klasifikasi peringatan

Peringatan diterbitkan otomatis dan **ikut di-hash**.

| Kode | Pemicu | Teks |
| --- | --- | --- |
| `TOXIC` | `flora.toxic === true` | "Spesies ditandai beracun. Sertifikat provenans tidak memberi izin konsumsi." |
| `PROTECTED` | `flora.protectedId === true` | "Spesies dilindungi di Indonesia; pemanfaatan komersial memerlukan izin tersendiri." |
| `WEAK_EVIDENCE` | tier terkuat > 2 | "Belum ada bukti tingkat 1–2 untuk klaim medis spesifik; klaim dibatasi pada tingkat tradisional." |
| `UNVERIFIED` | `flora.verified === false` | "Catatan belum diverifikasi kurator." |
| `TRADITIONAL_RECIPE` | resep `clinicalStatus === "traditional_only"` | "Status bukti: tradisional saja…" |
| `TOXIC_INGREDIENT` | bahan resep bertanda racun | "Bahan X ditandai beracun — resep tidak boleh dipraktikkan untuk konsumsi." |

Sertifikat **tetap diterbitkan** meski ada peringatan. Yang dilarang adalah
menyembunyikan peringatan itu. Penolakan penerbitan terjadi hanya bila subjek tidak ada
di korpus (HTTP 404).

---

## 6. Siklus hidup

```
draft ──► active ──► superseded
              └───► revoked
```

- **active** — sertifikat berlaku; hash dapat diverifikasi.
- **superseded** — subjek diperbarui (misalnya taksonomi berubah). Sertifikat lama tetap
  dapat diverifikasi; `status` berubah, hash berubah, penerbit menerbitkan versi baru.
- **revoked** — bukti terbukti salah. Sertifikat tetap tersedia untuk diaudit tetapi
  ditandai tidak berlaku.

Sertifikat yang sudah terbit **tidak pernah dihapus diam-diam**. Penghapusan hanya
dilakukan atas permintaan pemegang data pribadi (UU 27/2022), dan itu dicatat di
`agent_runs`.

---

## 7. Tata kelola penerbitan

| Peran | Tanggung jawab |
| --- | --- |
| Kurator flora | Menjaga taksonomi, sitasi, bagian yang digunakan |
| Kurator naskah | Menjaga kutipan, kustodian, rentang tarikh |
| Toksikolog | Meninjau tanda `TOXIC` dan kontraindikasi |
| Penjaga literatur-legenda | Mencegah klaim klinis tanpa Tier 1–2 |
| Penerbit sertifikat | Menjalankan `issueFloraCertificate` / `issueRecipeCertificate` |

Penerbitan berjalan **tanpa campur tangan manusia** saat ini karena seluruh input sudah
terkurasi. Ini bukan otomasi klaim medis; ini otomasi penomoran dan hashing atas data
yang sudah ditinjau.

---

## 8. Batasan yang dinyatakan terbuka

1. **Bukan IRCC.** Hanya otoritas nasional yang berwenang dapat menerbitkan IRCC sah
   melalui ABS Clearing‑House.
2. **Bukan izin pemanfaatan.** Sertifikat tidak memberi hak memanen, memperdagangkan,
   atau mematenkan apa pun.
3. **Bukan bukti khasiat.** Sertifikat mencatat kualitas bukti, bukan kebenaran klaim.
4. **Tidak menggantikan FPIC.** Field `picConfirmed` tetap `false` sampai komunitas
   memberi persetujuan.
5. **Tidak mencatat di blockchain.** Verifikasi memakai hash lokal.
6. **Belum diakui lembaga mana pun.** Tidak ada MoU, akreditasi, atau pengakuan resmi
   yang diklaim.

---

## 9. Peta jalan

| Tahap | Isi |
| --- | --- |
| **DPC‑1.0** (sekarang) | Hash SHA‑256, field IRCC, verifikasi via API, 27 sertifikat terbit |
| DPC‑1.1 | Tanda tangan Ed25519 atas hash; kunci publik diterbitkan |
| DPC‑1.2 | Ekspor PDF/A berstandar arsip jangka panjang |
| DPC‑2.0 | Jembatan ke ABS Clearing‑House sehingga otoritas dapat menerbitkan IRCC resmi |
| DPC‑2.1 | Pencabutan FPIC oleh komunitas dengan efek langsung ke status sertifikat |

---

## 10. Contoh lengkap

Subjek: `sp-sambiloto` (Andrographis paniculata)

```
Nomor        DPC-2026-SAMBILOTO-50225
Hash         72737c2bf2562180…        (64 heksadesimal)
Diterbitkan  2026-12-01T00:00:00.000Z
Penerbit     NUSAFLORA OS (aligned; bukan otoritas nasional)
Penyedia     Negara Republik Indonesia — sebaran: Jawa, Sumatera, …
Bukti        3 sitasi · tier terkuat 1 · 1 peer-reviewed
Peringatan   (tidak ada)
Verifikasi   sha256(canonicalise(payload)) === hash  ✓
```

Periksa langsung: `/sertifikat/cert-sp-sambiloto` atau `/api/certificates/sp-sambiloto?verify=1`.

---

## Lampiran A — Kutipan kode rujukan

Implementasi lengkap: `src/lib/codex/certification.ts`.
Uji cakupan: `src/lib/codex/certification.test.ts` (18 uji, termasuk deteksi manipulasi
pada field IRCC dan pada label subjek).

```ts
export function verifyCertificate(cert): { valid, expected, actual } {
  const { contentHash, verifyPath: _vp, ...rest } = cert;
  const expected = hashPayload(certificatePayload(rest));
  return { valid: expected === contentHash, expected, actual: contentHash };
}
```

## Lampiran B — Daftar periksa audit

- [ ] `ircc.issuingAuthority` memuat "bukan otoritas nasional"
- [ ] `ircc.matConfirmed` dan `ircc.picConfirmed` sesuai kenyataan
- [ ] Semua nama standar di `standards` nyata dan dapat diperiksa
- [ ] Setiap sitasi di `evidence` ada di korpus
- [ ] Peringatan `TOXIC`/`PROTECTED` muncul bila berlaku
- [ ] `contentHash` 64 heksadesimal dan lolos verifikasi ulang
- [ ] `disclaimer` utuh
- [ ] Tidak ada klaim akreditasi, blockchain, atau kemitraan
