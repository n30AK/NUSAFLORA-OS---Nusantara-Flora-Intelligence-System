# NUSAFLORA OS — Nusantara Flora Intelligence System

**Kitab Obat Nusantara yang tumbuh dari naskah, bukan dari iklan.**

A working, tested reference implementation of NUSAFLORA OS — a *living
pharmacopoeia* of Nusantara flora. Every monograph traces back to a manuscript
and a ranked citation; every traditional recipe keeps its traditional label;
every certificate can be re-verified with SHA-256.

Live knowledge base: **Supabase** (`emewanoimhpualuegduw`, 30 pre-existing tables
plus a 9-table codex layer, RLS read-only for the web).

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
| `npm run build` | Production build (400+ pre-rendered pages) |
| `npm start` | Serve the production build |
| `npm test` | 600 vitest unit/integration tests |
| `npm run tokens:check` | 9 design-token pipeline tests + drift check |
| `npm run lint` | ESLint 9 (flat config), zero warnings tolerated |
| `npm run typecheck` | `tsc --noEmit`, strict + `noUncheckedIndexedAccess` |
| `npm run verify` | **Everything**: tokens → types → lint → tests → build |

First run installs ~424 packages; `npm run verify` completes in well under a
minute on a laptop.

---

## The kitab (pharmacopoeia)

Six surfaces, one corpus. Nothing is duplicated and nothing disagrees with
anything else.

| Route | What it is |
|---|---|
| `/kitab` | Pharmacopoeia index — 19 monographs across all 7 kingdoms, filterable |
| `/kitab/[id]` | Full monograph: morphology, dose, contraindications, manuscript trail, 10-agent audit |
| `/naskah` | Library of 10 manuscripts with honest notes on disputed dates and counts |
| `/naskah/[id]` | Manuscript reader: context, custodian, accessible quotes, recipes |
| `/resep` · `/resep/[id]` | Recipes with explicit evidence status — never upgraded |
| `/lahan` | 8 indigenous non-destructive farming practices (Subak is UNESCO-inscribed) |
| `/sertifikasi` · `/sertifikat/[id]` | Digital Provenance Certificate, IRCC-aligned, SHA-256 verifiable |
| `/mitra` | 17 real funding programmes — no affiliation claimed, Rp 0 commission |
| `/saya` | Navigation hub + methodology disclosure |

### Corpus

- **25 species** — Acanthaceae to Zingiberaceae, including 4 toxic (Kecubung,
  Jarak pagar, Pule, Tembakau) and 2 protected (Anggrek bulan, Cendana VU).
- **10 manuscripts** — Serat Centhini, Serat Kawruh, Serat Primbon Jampi Jawi,
  Lontar Usada Taru Pramana, Usada Bali corpus, Kitab Tibb, Lontara Pabbura,
  Garba Sucining Ngarsa, Rumphius, van Reede.
- **26 citations** across 4 evidence tiers, from Farmakope Herbal Indonesia
  Ed. II (Tier 1) to Rumphius 1741 (Tier 3) to Sukenti 2002 (Tier 4).
- **8 recipes** — each carrying its original manuscript reference and mantra
  where the source has one.

### The rule that shapes everything

> A manuscript quote may be shown as **heritage**. It may carry a **clinical**
> label only when a Tier 1–2 citation exists.

The ninth of ten agents (`literature-lore-guard`) enforces this and can BLOCK a
record. When it blocks, the whole consensus becomes `BLOCKED`.

## Digital provenance certificates

`DPC-1.0` binds a subject to its evidence with SHA-256 over a canonical payload.

- Carries **all nine IRCC fields** required by Nagoya Protocol Art. 17(4).
- States `bukan otoritas nasional` in the issuing-authority field — and that
  string is inside the hash, so it cannot be quietly removed.
- `matConfirmed` and `picConfirmed` are `false` until they are actually true.
- Adds a WIPO GRATK disclosure statement (country of origin + associated TK).
- Verifiable without trusting us: `curl '/api/certificates/sp-sambiloto?verify=1'`
  then recompute `sha256(canonicalise(payload))`.

Full spec: **[docs/certification-standard.md](docs/certification-standard.md)**.

## Multi-agent layer

Ten deterministic specialist agents audit each subject: Botani, Fitokimia,
Farmakologi, Toksikologi, Regulasi, Etnobotani, Kurator Naskah, Budidaya,
**Penjaga Literatur-vs-Legenda**, Provenans.

Deterministic on purpose — a generative model must never be the last word on a
medical claim, and a rule-based verdict can be audited line by line.
`POST /api/agents` with `{ subjectId, drugs: [] }`; `GET /api/agents` for the roster.

## What actually works


### 🔬 Herba-Scan — a family, then ten agents

Photograph a leaf and ten deterministic agents run: **Kualitas Foto →
Kecocokan Visual → BotaniVision → Farmakologi → Toksikologi → Regulasi BPOM →
Formulasi → Budidaya → Bahasa Budaya → Provenans**.

- **It claims a plant family, not a species — deliberately.** Ten real
  photographs showed why: a turmeric clump ranked sandalwood first, a *Datura*
  leaf ranked rice/banana first, and ginger vs banana came out a true tie
  because both are parallel-veined. So the app measures the leaf in the browser
  (19 features, no upload), shows the family groups that fit with the trap each
  one hides, and **you pick the plant**. One tap. That is honest, and it works.
- Measured features are a **deterministic pixel reader**, not a trained model.
  Confidence describes the family match and is capped at **86%**. When one
  photo cannot decide, the app shows a tie instead of inventing a winner.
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

### 🚨 Symptom triage — safety before remedies
Most herbal apps put the recipe first and the warning label last, in small type. `/triage` inverts that. You pick a complaint and a patient group; the page shows **red flags first** — non-collapsible, each with what it means, what to do, and the guideline it comes from — and only then the matching corpus recipes. Infants are hard-blocked for fever and rash: no recipe is rendered at all. The snakebite node offers no plant cure, only 119, immobilisation, and antivenom.

The engine is ten deterministic nodes in `src/lib/agents/triage.ts`, not a model. Every node carries a universal 119 flag.

### 🌱 Conservation risk engine — what the kitab would lose
`/konservasi` asks a question no other Indonesian herbal app asks: *which of these species will be gone first, and which recipes die with them?* It scores each species from its published IUCN category, legal protection, endemism, CITES listing, and harvest pressure (how many curated recipes depend on it), then shows the recipes that would become history.

Two honesty rules are enforced in code and in tests:
- **The published category is a ceiling.** Pressure points can raise an LC species to `sedang`, never to `kritis` — otherwise the index would misrepresent an IUCN listing. When the ceiling bites, the UI says so in the species' own note.
- **Coverage is disclosed.** Only 11 of 101 recipes link every ingredient to a species id. The impact list therefore states how much of the corpus it can actually see, because an empty list is a blind spot, not a clean bill of health.

### 🕸 Corpus explorer — the kitab as a graph
`/jelajah` treats the corpus as edges, not a flat list: manuscript → recipe → species → citation → manuscript. Start from either a manuscript or a species and the graph resolves live, including which other manuscripts share that species.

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
vitest        610 tests   services, safety invariants, data quality, public pages
node:test       9 tests   design-token compiler + artefact drift
eslint          0 warnings
tsc --noEmit    strict, noUncheckedIndexedAccess
next build      415 pre-rendered pages, SSG for monographs, manuscripts, recipes, certificates
npm run pages:build  static read-only mirror in docs/ for GitHub Pages
```

### The public page (GitHub Pages)

<https://n30ak.github.io/NUSAFLORA-OS---Nusantara-Flora-Intelligence-System/>

Pages serves `main:/docs`, so that folder holds a **read-only mirror** of the
corpus: 25 species, 108 recipes, 11 manuscripts, and the farming practices —
138 pages built by `scripts/build-pages.ts` from the same `src/lib/codex/*`
data the app uses, so numbers cannot drift. Scanning, contributions, accounts
and filtering need a server and are deliberately **absent**, not stubbed; the
`/kebijakan/` page lists exactly what cannot be done there. A static site that
pretends to be the app would be a mock-up, and this repository does not ship
mock-ups.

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
3. **The codex layer is live on Supabase** (`manuscripts`, `citations`,
   `flora_taxa`, `flora_citations`, `manuscript_recipes`, `farming_practices`,
   `digital_certificates`, `agent_runs`, `peer_reviews`) with RLS read-only.
   The app still ships a byte-identical local mirror, so an offline build renders
   the same corpus. Operational stores (cart, scan log, audit ledger) remain
   in-memory and reset on restart.
4. **The certificate is IRCC-*aligned*, not an IRCC.** Only a national authority
   can issue a real one. `matConfirmed`/`picConfirmed` stay `false`.
5. **The funding directory is a directory.** 17 real programmes, zero
   affiliation, zero commission, no guarantee of approval.
6. **Prices are seeded demo data** in Bapanas format.
7. **The Flutter client is a reference sketch** and needs a Flutter SDK to run;
   the web app is the deliverable that has been built and verified here.

---

## Repository map

```
├── src/                  Next.js app (pages, API, services, tests)
├── design-tokens/        tokens.json
├── docs/                 thesis · certification-standard · design-system
│                         ARCHITECTURE · API · KNOWLEDGE-BASE · user-flows
├── supabase/
│   ├── migrations/       001 schema · 002 RLS · 003 codex layer
│   └── seed.sql
├── flutter_app/          Reference client + generated tokens
├── prototype/index.html  Original single-file HTML demo (kept for history)
└── scripts/              Design-token compiler + tests
```

---

## Documentation

| Document | Contents |
|---|---|
| [docs/thesis.md](docs/thesis.md) | The argument: why a codex, not a catalogue |
| [docs/certification-standard.md](docs/certification-standard.md) | DPC-1.0 spec: fields, canonicalisation, hash |
| [docs/design-system.md](docs/design-system.md) | Colour, type, components, a11y, language rules |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Layers, data flow, module map |
| [docs/API.md](docs/API.md) | Endpoint reference with envelopes |
| [docs/KNOWLEDGE-BASE.md](docs/KNOWLEDGE-BASE.md) | Evidence tiers, curation workflow |
| [docs/user-flows.md](docs/user-flows.md) | Journeys: petani, peneliti, apoteker |

---

## License

Source-available, sovereignty-first — see [`LICENSE`](LICENSE). Traditional
knowledge remains bound by FPIC/MAT obligations regardless of code licensing.

_Patuh: UU 17/2023 · UU 27/2022 · UU 33/2014 · UU 11/2013 · CPOTB BPOM · WHO 2025–2034_
