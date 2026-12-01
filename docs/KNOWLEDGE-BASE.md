# NUSAFLORA OS — Knowledge base & curation policy

How a plant gets into the app, what may be claimed about it, and who signs off.

## 1. Curation lifecycle

```
draft ──▶ in_review ──▶ verified ──▶ published
              │                          │
              └────▶ rejected            └──▶ (withdrawn on new evidence)
```

Only `published` records are returned by `species-service.listPublished()` and
the `/api/species` endpoint. SQL enforces the same rule via RLS (`002` migration).

## 2. What every record must contain

| Field | Rule |
|---|---|
| `scientificName` | binomial, verified against POWO/GBIF |
| `family`, `genus` | required |
| `localNames`, `jawaName` | at least one local name (recognition matters for users) |
| `claimAllowed` | must be a **permitted claim**, never a cure claim |
| `partUsed`, `preparation`, `doseNote` | no dosing advice without an FHI/BPOM anchor |
| `contraindications` | required, may be an explicit "none recorded" |
| `interactions[]` | each rule carries `level` + `citations` |
| `toxicity` | if `isToxic` then `level = MERAH` and `firstAid` non-empty |
| `citations[]` | at least one; SQL rejects published rows without it |
| `version` | semver; bump on any substantive change |

## 3. Claim language rules

**Permitted** (membantu / memelihara / meredakan, with an anchor):

> "Membantu memelihara daya tahan tubuh dan meredakan demam (klaim terbatas FHI/BPOM)."

**Prohibited** — the Detektor Hoax agent regex-blocks these:

- menyembuhkan / mengobati / menyembuhkan total
- pasti sembuh / obat pasti
- "cure", "guaranteed"

Rationale: UU 17/2023 and Peraturan BPOM 32/2022 prohibit cure claims for
traditional medicines; the app must not model language the regulator forbids.

## 4. Interaction grading

| Level | Meaning | UI behaviour |
|---|---|---|
| `MERAH` | clinically significant / dangerous | blocks purchase CTA, shows emergency guidance |
| `KUNING` | monitor, consult a pharmacist | amber banner, consult CTA |
| `HIJAU` | no known interaction at culinary dose | green, still shows the disclaimer |
| `TIDAK_DIKETAHUI` | **absence of data** | neutral, explicitly says "not proof of safety" |

`TIDAK_DIKETAHUI` is a first-class outcome. Treating missing data as "safe"
is the single most common failure mode in herbal-interaction apps, so the code
returns it deliberately (`interaction-service.test.ts` asserts this).

## 5. Sources used in v1.0.0

- Farmakope Herbal Indonesia Edisi II (Kemenkes RI, 2017)
- Peraturan BPOM 32/2022 (klaim) and 10/2023 (CPOTB)
- EMA HMPC assessment reports (Andrographis paniculata, 2014)
- WHO Traditional Medicine Strategy 2025–2034
- SIKER Kemenkes (poisoning first aid)
- NTP toxicology data for selected herbal medicines (2013)

Citation keys live in `src/lib/domain/kingdoms.ts` (`CITATIONS`). Adding a
source means adding a key there first, then referencing it.

## 6. Sacred and community knowledge

Records flagged `sacred` or `customary`:

- are excluded from the anonymous API by default;
- require FPIC and MAT before submission (`pusaka-service`);
- store only an FPIC hash, never the document;
- expose only coarse community/region data publicly.

## 7. Review checklist (copy into PRs)

- [ ] Claim has an FHI/BPOM/EMA anchor
- [ ] No cure language
- [ ] Interactions graded with citations
- [ ] Toxic plants: first aid + emergency numbers present
- [ ] Version bumped
- [ ] `npm run verify` green
