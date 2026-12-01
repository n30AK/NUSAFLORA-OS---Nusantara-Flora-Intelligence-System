# NUSAFLORA OS — HTTP API v1

All endpoints return a consistent envelope:

```json
{
  "ok": true,
  "data": { },
  "meta": { "requestId": "…", "tookMs": 0, "version": "v1" }
}
```

Errors are never raw stack traces:

```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Data scan tidak valid.",
    "details": ["speciesId: Format speciesId tidak valid"]
  },
  "meta": { "requestId": "…", "tookMs": 0, "version": "v1" }
}
```

| code | HTTP | meaning |
|---|---|---|
| `BAD_REQUEST` | 400 | unreadable/malformed body |
| `VALIDATION_ERROR` | 422 | schema violation (listed in `details`) |
| `NOT_FOUND` | 404 | resource does not exist |
| `UNSUPPORTED_MEDIA_TYPE` | 415 | not JSON / not JPEG-PNG-WebP |
| `PAYLOAD_TOO_LARGE` | 413 | image > 6 MB |
| `RATE_LIMITED` | 429 | in-memory limiter tripped |
| `INTERNAL` | 500 | unexpected; details are logged server-side only |

---

## `GET /api/health`

Liveness/readiness. Includes catalogue + ledger checks.

```json
{
  "status": "ok",
  "checks": {
    "catalogue": { "status": "pass", "published": 8 },
    "auditLedger": { "status": "pass", "entries": 5 },
    "latencyMs": 0.19
  }
}
```

## `GET /api/species?q=&kingdom=&limit=`

Search published catalogue only.

- `q` — case/diacritic-insensitive; matches common, scientific, local and
  Javanese names, family, genus, claim text, kingdom.
- `kingdom` — one of `medika|venenum|pangan|tani|horti|silva|gulma`.
- `limit` — 1..50 (values above 50 are clamped).

Response highlights: `count`, `total`, `byKingdom`, `items[]`.

## `POST /api/scan`

Run Herba-Scan. Send **exactly one** of `imageBase64` or `speciesId`.

```jsonc
// vision mode (camera)
{ "imageBase64": "<jpg|png|webp, ≤6 MB, base64>", "mimeType": "image/jpeg", "drugs": ["Warfarin"] }

// assisted mode (shortlist)
{ "speciesId": "sp-sambiloto", "drugs": ["Warfarin"] }
```

Returns `201` with a full `ScanResult`: `species`, `confidence`, `agents[7]`,
`interactionTriage`, `privacy`, `disclaimer`, `scanId`.

Guards:

- base64 validated; magic bytes sniffed (JPEG `FF D8 FF`, PNG `89 50 4E 47`,
  `RIFF…WEBP`);
- > 6 MB → `PAYLOAD_TOO_LARGE`;
- image never persisted; audit records metadata only.

## `POST /api/interactions`

```jsonc
// single species
{ "speciesId": "sp-kunyit", "drugs": ["Warfarin"] }
// or catalogue-wide triage
{ "drugs": ["Warfarin"] }
```

Returns `{ scope: "species", verdict }` or
`{ scope: "catalogue", redCount, results[] }`.

`verdict.level` ∈ `MERAH | KUNING | HIJAU | TIDAK_DIKETAHUI`.
**Unknown drugs deliberately return `TIDAK_DIKETAHUI`, not `HIJAU`.**

Rate-limited to 20 requests/minute per forwarded IP.

## `GET /api/pusaka`

Public TKDL register. Sacred records are filtered out unless
`?includeSacred=true` (server-side only; the anon API never exposes them).

## `POST /api/pusaka`

Submit a TKDL record. Validates:

- FPIC document present (hashed, never stored raw);
- MAT sums to exactly 100%;
- community share ≥ 30%;
- GPS within valid ranges.

Returns `201` with `id`, `registry: "submitted"`, `evidenceHash` and the
3-link `proofChain`.

## `GET /api/trace/:batchId`

Farm-to-Bottle chain. `batchId` is case-insensitive. `batchId=list` returns the
index. Unknown batch → `404`.

Response includes per-step `hash`, `prevHash`, `hashShort`, and
`integrity: { valid, brokenAt? }`.

## `GET /api/trace/:batchId/qr`

PNG QR (512×512, error-correction M, brand colours). Refuses to issue a QR if
the batch chain fails verification (`500`), so a broken chain cannot be
advertised as genuine.

## `GET /api/audit`

PDP processing record: `summary`, `integrity` report, last 50 `entries`.

## `GET /api/audit/export`

Download the full ledger as `nusaflora.audit.v1` JSON with a
`Content-Disposition` attachment header. Export is **blocked** if the ledger
fails integrity verification.

---

## Clients

TypeScript helper in `src/lib/client/api.ts`:

```ts
import { apiPost, ApiError } from "@/lib/client/api";

try {
  const result = await apiPost<ScanResult>("/api/scan", { speciesId: "sp-kelor" });
} catch (err) {
  if (err instanceof ApiError) console.warn(err.code, err.message, err.details);
}
```
