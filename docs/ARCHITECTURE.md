# NUSAFLORA OS — Architecture

_Monorepo layout, runtime layers, and the safety invariants the code enforces._

## 1. Runtime topology

```
┌──────────────────────────────────────────────────────────────────────┐
│ Browser (React 19, Next.js App Router, Tailwind v4, self-hosted font)│
│  • AppShell — bottom nav, header, skip link                          │
│  • PreferencesProvider — "Mode Mbah", contrast, motion (localStorage) │
│  • Client pages: /scan, /interaksi, /pusaka, /profil                 │
└───────────────┬──────────────────────────────────────────────────────┘
                │ fetch (JSON envelope { ok, data | error, meta })
┌───────────────▼──────────────────────────────────────────────────────┐
│ Next.js route handlers (Node runtime)                                │
│  /api/scan           → scan-engine → 7 agents                        │
│  /api/interactions   → interaction-service (MERAH/KUNING/HIJAU)      │
│  /api/species        → species-service (published only)              │
│  /api/pusaka         → pusaka-service (FPIC + MAT + hash anchor)      │
│  /api/trace/:id      → trace-service (hash chain)                    │
│  /api/trace/:id/qr   → qrcode → PNG                                  │
│  /api/audit[/export] → audit-service (append-only ledger)            │
│  /api/health         → liveness/readiness                            │
└───────────────┬──────────────────────────────────────────────────────┘
                │ pure TypeScript services (no I/O inside pure functions)
┌───────────────▼──────────────────────────────────────────────────────┐
│ Knowledge & domain layer  (src/lib)                                  │
│  domain/types.ts        — the single source of truth for shapes       │
│  domain/species.ts      — curated seed catalogue v1.0.0               │
│  domain/kingdoms.ts     — 7 kingdoms + citation registry              │
│  services/*.ts          — pure, deterministic, unit-tested            │
└──────────────────────────────────────────────────────────────────────┘
                │
        ┌───────▼────────┐        ┌──────────────────────────┐
        │ design-tokens  │        │ supabase/migrations      │
        │ tokens.json    │        │ 001 schema + 002 RLS     │
        │  → tokens.css  │        │  (production target)     │
        │  → tokens.ts   │        └──────────────────────────┘
        │  → tokens.g.dart│
        └────────────────┘
```

### Why an in-memory knowledge layer?

The read path is a **curated base**, not a live AI inference call:

- deterministic → reproducible results, testable, no silent hallucination;
- offline-capable → works in fields with poor connectivity (the product's core
  user is a farmer or a jamu seller, not a datacentre);
- auditable → every claim maps to a citation key.

Postgres/Supabase is the intended **system of record**; `supabase/migrations`
mirrors the TypeScript model one-for-one so the service layer can swap its
backing store without changing the API contracts.

## 2. Safety invariants (enforced in code and in SQL)

| Invariant | Where enforced | Test |
|---|---|---|
| A poisonous plant is always `MERAH` | `interaction-service.evaluateSpecies` | `interaction-service.test.ts` |
| No published record without citations | `species-service.listPublished` + SQL `published_requires_citations` | `species-service.test.ts` |
| No cure claims ("menyembuhkan") | `scan-engine.runAgents` hoax agent + catalogue test | `scan-engine.test.ts` |
| Unknown drug ⇒ `TIDAK_DIKETAHUI`, never `HIJAU` | `evaluateSpecies` | `interaction-service.test.ts` |
| Photos are never persisted | `decodeBase64Image` → memory only; privacy receipt in result | `scan-engine.test.ts` |
| Community benefit share ≥ 30% | `validateRecordInput` + SQL `mat_community_min` | `pusaka-service.test.ts` |
| Raw FPIC doc never stored, only SHA-256 | `createRecord` | `pusaka-service.test.ts` |
| Trace chain tamper-evident | `verifyChain` | `trace-service.test.ts` |
| Audit log tamper-evident | `verifyAuditLog` | `audit-service.test.ts` |
| Sacred records never exposed | API filter + SQL RLS policy | route behaviour |

## 3. The 7-agent pipeline

`runAgents(species, drugs)` is a **pure function** returning seven
`ScanAgentResult`s. It is the safety spine of the scan feature:

1. **BotaniVision** — taxonomy, leaf signature, IUCN status.
2. **Farmakologi** — verifies the claim is backed by FHI/BPOM citations.
3. **Toksikologi** — `block` for poisonous species, always with first aid.
4. **Regulasi BPOM** — checks claim legality (`Peraturan BPOM 32/2022`).
5. **Formulasi** — preparation advice, or refuses when the plant is toxic.
6. **Bahasa Budaya** — local/Javanese names, senior-mode accessibility.
7. **Detektor Hoax** — regex-blocks cure claims and surfaces the drug context.

Agents return `ok | warn | block`. The UI renders `block` in danger colours and
never allows a toxic species through to product suggestions.

## 4. Honest limitations (deliberate)

- **Vision matching is not a trained model.** `rankCandidates` uses a
  deterministic image fingerprint and caps confidence at 62%. The UI labels
  this explicitly as "belum terverifikasi" and offers assisted selection. This
  is a design decision: silently faking 98% confidence on a medical feature
  would be harmful.
- **"Blockchain" is a local hash chain.** We verify and expose the chain
  (`/api/trace/:id`), but never claim an on-chain transaction that does not
  exist. Upgrading to a real ledger means replacing `trace-service.hashStep`
  with an anchor write — the interface is already shaped for it.
- **In-memory stores** (`pusaka-service`, `audit-service`) reset on process
  restart. Production uses the SQL schema in `supabase/migrations`.
- **Prices** in NUSA-TANIA are seeded demo data in Bapanas format.

## 5. Accessibility & inclusion

- Skip link, semantic landmarks, `aria-*` on every interactive control.
- **Mode Mbah** (`data-senior`) scales base type by 118% and increases
  line-height for older users — a first-class persona, not an afterthought.
- High-contrast palette (`data-contrast="high"`) targeting WCAG AAA.
- `prefers-reduced-motion` honoured globally; manual override in preferences.
- All images carry descriptive Indonesian alt text; risk is conveyed by text
  **and** colour, never colour alone.

## 6. Extension points

| Need | Touch point |
|---|---|
| Train a real vision model | Replace `rankCandidates`; keep `performScan` contract |
| Live commodity prices | `tania-service.getPriceSeries` |
| Postgres persistence | `species-service` / `pusaka-service` store adapters |
| On-chain anchoring | `trace-service.hashStep` → ledger anchor |
| New kingdom content | `domain/species.ts` + migration seed |
