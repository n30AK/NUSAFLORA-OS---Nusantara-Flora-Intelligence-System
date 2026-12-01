# NUSAFLORA OS — Nusantara Flora Intelligence System

**Satu Kamera Untuk 30.000 Tanaman Indonesia. Dari Kebun Nusantara, Untuk Kesehatan Dunia.**

A working, tested reference implementation of the NUSAFLORA OS concept: a
mobile-first SuperApp for Indonesian flora with a safety-first knowledge base,
a 7-agent scan pipeline, farm-to-bottle traceability, and an anti-biopiracy
traditional-knowledge register.

> ⚠️ **Medical disclaimer.** This software provides curated *educational*
> information. It is not a medical device and does not diagnose. In a poisoning
> emergency call **119** or go to the nearest emergency department.

---

## Quick start

```bash
npm install          # Node ≥ 20.9
npm run dev          # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on `0.0.0.0:3000` |
| `npm run build` | Production build (30 routes, static where possible) |
| `npm start` | Serve the production build |
| `npm test` | 102 vitest unit/integration tests |
| `npm run tokens:check` | 9 design-token pipeline tests + drift check |
| `npm run lint` | ESLint 9 (flat config), zero warnings tolerated |
| `npm run typecheck` | `tsc --noEmit`, strict + `noUncheckedIndexedAccess` |
| `npm run verify` | **Everything**: tokens → types → lint → tests → build |

First run installs ~424 packages; `npm run verify` completes in well under a
minute on a laptop.

---

## What actually works

### 🔬 Herba-Scan AI — 7-agent safety pipeline

Upload a leaf photo (or pick from the curated shortlist) and seven deterministic
agents run: **BotaniVision → Farmakologi → Toksikologi → Regulasi BPOM →
Formulasi → Bahasa Budaya → Detektor Hoax**.

- The vision matcher is a **deterministic image fingerprint**, not a trained
  model, and it caps its confidence at **62%**. The UI says so explicitly and
  offers assisted selection. Faking 98% confidence on a medical feature would
  be harmful, so we don't.
- Agents can *block*. A poisonous species (`Kecubung`, `Jarak pagar`) is blocked
  at Toxicology and Formulation and can never reach a "buy this" CTA.
- Photos are decoded in memory and **never persisted**. The result carries a
  privacy receipt listing exactly what was and wasn't stored.

### 💊 Interaction triage (Tombol Panik)

`MERAH` / `KUNING` / `HIJAU` / **`TIDAK_DIKETAHUI`**.

That last one matters: when we have no data, the code returns *"unknown"* —
never *"safe"*. Absence of evidence is not evidence of safety, and the test
suite asserts it.

Covered in v1.0.0: warfarin/anticoagulant, antihypertensives, antidiabetics,
paracetamol, aspirin, clopidogrel, plus free-text drug entry.

### 🧬 Farm-to-Bottle traceability

Seven hash-chained steps (farmer → land/GPS → harvest → lab QC → CPOTB →
NIE/Halal → shelf). Every step commits to the previous hash, so editing history
breaks every later link — `verifyChain()` detects it, and the QR endpoint
**refuses to issue a QR for a broken chain**.

### 🏛️ NUSA-PUSAKA — TKDL anti-biopiracy

FPIC + MAT workflow implementing UU 11/2013 (Nagoya Protocol):

- FPIC document is **hashed, never stored**;
- MAT must sum to 100% with **≥ 30% guaranteed to the community** (enforced in
  TypeScript *and* in a SQL check constraint);
- sacred records are filtered from the anonymous API;
- 3-link proof chain (consent → MAT → registry anchor), independently verifiable.

### 📊 Government dashboard (BRIN / Kemenkes / Kementan)

Catalogue composition, compliance matrix across UU 17/2023, 27/2022, 33/2014,
11/2013 and CPOTB, verification queue, and a downloadable audit evidence pack
(UU PDP art. 30–31).

### ♿ Mode Mbah & accessibility

A first-class senior persona, not a font-size toggle tacked on:

- `data-senior` scales base type to 118% with relaxed line-height;
- high-contrast palette targeting WCAG AAA;
- skip link, semantic landmarks, `aria-*` on every control, risk conveyed by
  text **and** colour;
- `prefers-reduced-motion` honoured, with a manual override.

---

## Screens

| Route | Purpose |
|---|---|
| `/` | Home — greeting, catalogue stats, prices, safety nudge |
| `/kingdom` · `/kingdom/[id]` | 7 kingdoms + curated species per kingdom |
| `/spesies/[id]` | Full species profile: claims, dose, contraindications, interactions, citations |
| `/scan` | Herba-Scan (camera upload + assisted mode + 7-agent progress) |
| `/interaksi` | Interaction checker (single species or whole catalogue) |
| `/toko` · `/toko/[batchId]` | Traceability + public batch verification (QR target) |
| `/pusaka` | TKDL register + FPIC submission form |
| `/tania` | Commodity prices, 14-day sparklines, contract offers |
| `/pemerintah` | Government dashboard |
| `/profil` | Accessibility preferences + PDP data rights |

---

## HTTP API

Full reference: [`docs/API.md`](docs/API.md). Every response uses the envelope
`{ ok, data | error, meta }`; errors never leak stack traces.

```
GET  /api/health
GET  /api/species?q=&kingdom=&limit=
POST /api/scan            { imageBase64 | speciesId, drugs[] }
POST /api/interactions    { speciesId?, drugs[] }
GET  /api/pusaka
POST /api/pusaka          { FPIC + MAT … }
GET  /api/trace/:batchId
GET  /api/trace/:batchId/qr
GET  /api/audit
GET  /api/audit/export
```

Try it:

```bash
curl -s localhost:3000/api/health | jq
curl -s -X POST localhost:3000/api/scan \
  -H 'Content-Type: application/json' \
  -d '{"speciesId":"sp-sambiloto","drugs":["Warfarin"]}' | jq '.data.interactionTriage'
```

---

## Architecture

[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) has the full picture. Short
version:

```
src/app            App Router pages + route handlers (Node runtime)
src/components     AppShell, preferences, shared UI
src/lib/domain     Types + curated catalogue (single source of truth)
src/lib/services   Pure, deterministic, unit-tested services
src/theme          Generated typed token map
design-tokens      tokens.json (W3C DTCG) → CSS + TS + Dart
supabase/          Postgres schema + RLS + seed (production target)
flutter_app/       Reference Flutter client (tokens generated from JSON)
```

**Design principle:** the read path is a *curated, citable base* — not a live
LLM call. That makes results reproducible, offline-capable and auditable, which
is exactly what a health-adjacent product for rural users needs.

---

## Testing & quality

```
vitest        102 tests   services, safety invariants, data quality
node:test       9 tests   design-token compiler + artefact drift
eslint          0 warnings
tsc --noEmit    strict, noUncheckedIndexedAccess
next build      30 routes, SSG for catalogue and batch pages
```

The suite encodes the safety invariants rather than just coverage:

- a poisonous plant is always `MERAH`;
- no published record exists without a citation;
- no cure-claim verbs appear in any published claim;
- unknown drugs return `TIDAK_DIKETAHUI`, never `HIJAU`;
- FPIC raw documents never appear in a record;
- tampering with a trace step or audit entry is detected at the right index.

---

## Design tokens

`design-tokens/tokens.json` is the single source of truth (W3C DTCG format).
`npm run tokens:build` compiles it to:

- `src/app/tokens.css` — CSS custom properties
- `src/theme/tokens.ts` — typed, resolvable token map
- `flutter_app/lib/theme/tokens.g.dart` — Dart constants

`npm run tokens:check` fails CI if any artefact drifts from the JSON.

---

## Data & compliance

| Instrument | Enforced by |
|---|---|
| UU 17/2023 Kesehatan | published-only exposure, claim allowlist, citations required |
| UU 27/2022 PDP | no image storage, privacy receipt, append-only audit ledger |
| UU 33/2014 Halal | halal ID mandatory per batch (SQL check) |
| UU 11/2013 Nagoya | FPIC + MAT ≥ 30% community share |
| Peraturan BPOM 32/2022 | claim language rules, hoax agent |
| Peraturan BPOM 10/2023 (CPOTB) | 7-step manufacturing chain |
| WHO TM Strategy 2025–2034 | curation policy + source selection |

Curation policy: [`docs/KNOWLEDGE-BASE.md`](docs/KNOWLEDGE-BASE.md).
User flows: [`docs/user-flows.md`](docs/user-flows.md).

---

## Honest limitations

We would rather ship a small true thing than a big pretend one.

1. **Vision is not a trained model** (deterministic fingerprint, 62% cap).
2. **The "blockchain" is a local hash chain** — verifiable, but not on-chain.
   We never claim otherwise in the UI.
3. **Runtime stores are in memory** and reset on restart. `supabase/migrations`
   is the production-ready schema, not yet wired into the read path.
4. **Prices are seeded demo data** in Bapanas format.
5. **The Flutter client is a reference sketch** and needs a Flutter SDK to run;
   the web app is the deliverable that has been built and verified here.

---

## Repository map

```
├── src/                  Next.js app (pages, API, services, tests)
├── design-tokens/        tokens.json
├── docs/                 ARCHITECTURE · API · KNOWLEDGE-BASE · user-flows
├── supabase/
│   ├── migrations/       001 schema · 002 RLS
│   └── seed.sql
├── flutter_app/          Reference client + generated tokens
├── prototype/index.html  Original single-file HTML demo (kept for history)
└── scripts/              Design-token compiler + tests
```

---

## License

Source-available, sovereignty-first — see [`LICENSE`](LICENSE). Traditional
knowledge remains bound by FPIC/MAT obligations regardless of code licensing.

_Patuh: UU 17/2023 · UU 27/2022 · UU 33/2014 · UU 11/2013 · CPOTB BPOM · WHO 2025–2034_
