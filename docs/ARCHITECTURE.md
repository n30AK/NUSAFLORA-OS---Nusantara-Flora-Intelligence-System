# NUSAFLORA OS — Architecture

_Monorepo layout, runtime layers, and the safety invariants the code enforces._

## 0. Navigation is data, not markup

`src/lib/nav.ts` is the only place a destination is declared. It holds five
groups (Rujukan & Ilmu, Lahan & Petani, Bukti & Kemitraan, Jaga & Tanya,
Akun & Tampilan), the five-item mobile bottom bar, and the `activeIn()`
matcher. `AppShell`, `SidebarMenu`, `/saya`, and the phone frame in `/pamer`
all read it — none of them keeps a second copy.

Two rules make the menu trustworthy, and both are enforced by
`src/lib/nav.test.ts`:

1. **No literal corpus numbers in the menu.** Items declare a `countKey`;
   `src/lib/nav-counts.ts` fills it from the corpus arrays on the server.
   The sidebar badge therefore cannot lag behind the data (it did: it read
   "19 spesies · 101 resep" long after the corpus reached 25 and 108).
2. **No unreachable pages, no dead links.** The test compares `NAV_GROUPS`
   against the filesystem in both directions: every menu href must render a
   `page.tsx`, and every user-facing route must be reachable from the menu.

Layout: at `lg` and above the groups live in a sticky left sidebar; below it,
the same component opens as a full-height drawer behind the header button.
Icons come from `src/components/brand/Icon.tsx` — one hand-drawn 24×24
line family, not emoji, so weight and colour are consistent and
`currentColor` tracks the active item.

## 1. Runtime topology

```
┌──────────────────────────────────────────────────────────────────────┐
│ Browser (React 19, Next.js App Router, Tailwind v4, self-hosted font)│
│  • AppShell — header, sidebar, bottom nav, skip link                 │
│  • PreferencesProvider — "Mode Mbah", contrast, motion (localStorage) │
│  • Client pages: /scan, /interaksi, /pusaka, /profil                 │
└───────────────┬──────────────────────────────────────────────────────┘
                │ fetch (JSON envelope { ok, data | error, meta })
┌───────────────▼──────────────────────────────────────────────────────┐
│ Next.js route handlers (Node runtime)                                │
│  /api/scan           → scan-engine → 10 agents (group-level claim)    │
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

## 3. The 10-agent pipeline

`runAgents(species, drugs)` is a **pure function** returning ten
`ScanAgentResult`s. It is the safety spine of the scan feature:

1. **Kualitas Foto** — is there a usable leaf in the frame at all?
2. **Kecocokan Visual** — do the measured features fit the chosen plant?
3. **BotaniVision** — taxonomy, leaf signature, IUCN status.
4. **Farmakologi** — verifies the claim is backed by FHI/BPOM citations.
5. **Toksikologi** — `block` for poisonous species, always with first aid.
6. **Regulasi BPOM** — checks claim legality (`Peraturan BPOM 32/2022`).
7. **Formulasi** — preparation advice, or refuses when the plant is toxic.
8. **Budidaya** — growing conditions and harvest notes.
9. **Bahasa Budaya** — local/Javanese names, senior-mode accessibility.
10. **Provenans** — which manuscript and citation backs the monograph.

Agents return `ok | warn | block`. The UI renders `block` in danger colours and
never allows a toxic species through to product suggestions.

The first two exist because the previous seven all inspected a species that
had *already* been assumed to be correct. Nothing checked whether the photo was
readable or whether the measured leaf actually resembled the plant. Those two
questions are now asked before pharmacology is allowed to speak.

## 3a. Photo intake: it claims a family, not a species

This is the single most important honesty decision in the scan feature, and it
came out of testing on real photographs rather than synthetic ones.

Ten photographs of known plants (turmeric, *Datura*, ginger, banana, pandan)
were measured at 480 px and run through the matcher. The results were
unambiguous: **a species-level guess from one photograph is not reliable here.**
A turmeric clump scored Cendana (sandalwood) highest; a *Datura* leaf scored
Padi/Pisang; ginger and banana came out genuinely tied, because both leaves are
parallel-veined and lanceolate.

So the app stopped claiming species. The pipeline is now:

1. `observeLeaf(pixels)` measures 19 features in the browser (shape, margin,
   venation via a structure tensor aligned to the leaf axis, hue, bloom hue,
   clarity, `shapeCertain`, `bladeSolidity`, …). The image never leaves the device.
2. `rankFamilies(obs, hint)` scores 15 plant family groups on venation, margin,
   hue, shape (only when `shapeCertain` — one blade, not a clump) and a
   purple-bloom safety bonus. Ties are left as ties; they are not broken to
   manufacture a winner.
3. The UI shows those families with what distinguishes them and what they are
   most often confused with. **The person holding the plant picks one.** One tap.
4. `runAgents` then runs the full ten-agent examination on the chosen species.

The corpus is 25 species. Six were added after the first release — lidah buaya,
kapulaga, mengkudu, mahkota dewa, kayu putih, and lada — each with a monograph,
an agronomy record with sourced figures, a leaf signature, and at least one
recipe. Those recipes are filed under `kebiasaan-rakyat` ("folk practice"), a
source that explicitly **has no manuscript**: attributing a living oral remedy
to Centhini to make the count look better would break the one claim the app can
actually be audited on.

`confidence` therefore describes *how well the family was matched* — capped at
86 %, and floored at 66 % when the user typed a name that lives inside that
family. It is never presented as species certainty, because it is not.

### What needs a connection, and what does not

Nothing in the app fetches botanical knowledge from the internet. There is no
vision API, no model call, and no lookup service. The whole corpus — 19 taxa,
their signatures, the 15 family profiles, and every trap they carry — is
compiled into the bundle. `grep` finds no `fetch`, no `https://` and no
Supabase client anywhere in `scan-engine.ts`, `scan-knowledge.ts`, `vision.ts`
or `client/image.ts`.

| Step | Needs the network? | Where it runs |
|---|---|---|
| Decoding the photo | no | browser (`File` → canvas → pixels) |
| Measuring 19 leaf features | no | browser (`observeLeaf`) |
| Ranking the 15 family groups | no | browser (`readPlantOffline`) |
| Picking the species | no | browser |
| The ten agents (dose, poison, BPOM, provenance) | **yes** | server (`/api/scan`) |

So the answer to "must the phone be online to scan?" is: **the leaf reading
does not, the safety examination does.** The two are separated deliberately.
`readPlantOffline` mirrors `rankFamilies` exactly — a page-load rule applies the
same weights and thresholds — and a test asserts that both returning the same
top family and the same score for the same leaf. If the device loses its
connection *after* a photo was read, the picker still appears, with an honest
banner saying which part is waiting on the server.

The one genuine gap: there is no service worker. The **page itself** must have
been loaded once while online; the browser then keeps it in cache. After that,
losing signal does not lose the leaf reading.

## 4. Honest limitations (deliberate)

- **Vision matching is not a trained model.** `observeLeaf` + `rankFamilies`
  are deterministic pixel measurements with no learned weights. They identify a
  plant *family group* at best; the species is chosen by the user. One photo
  cannot separate turmeric from temulawak, or ginger from banana — so the app
  does not pretend it can. Manufacturing species certainty on a medical
  feature would be harmful, and real photographs proved it wrong anyway.
- **"Blockchain" is a local hash chain.** We verify and expose the chain
  (`/api/trace/:id`), but never claim an on-chain transaction that does not
  exist. Upgrading to a real ledger means replacing `trace-service.hashStep`
  with an anchor write — the interface is already shaped for it.
- **A clump is not a leaf.** `shapeCertain` is false when the subject is not
  one solid blade (clumped blades, a bright background, a neighbouring pandan
  leaf). Shape is then excluded from scoring instead of guessed, and the UI
  says "tidak dinilai".
- **Pest literacy is not a photo library.** Every pest and disease entry carries
  symptoms, a field test you can do yourself, and a control ladder that starts
  with cultural measures. The figures are SVG diagrams of the *symptom*, not
  photographs: openly licensed photographs of turmeric disease symptoms are
  practically unavailable, and a wrong photo next to correct text is worse than
  an honest diagram.
- **Source links are checked for shape, not for content.** A test rejects
  anything that is not HTTPS and anything that points at a bare homepage, and
  the Farmakope citation now carries its real legal number
  (HK.01.07/MENKES/655/2017 — 187/2017 is FROTI, a different document). A
  printed source without a verifiable URL shows no button at all; it says what
  it is instead of pretending to be clickable.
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
