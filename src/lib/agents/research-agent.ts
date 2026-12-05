/**
 * NUSAFLORA OS — the Research Agent (agent #11).
 *
 * ── WHAT THIS IS ───────────────────────────────────────────────────────────
 * An AUTONOMOUS PROPOSER, not an autonomous publisher.
 *
 * When online, this agent queries a literature endpoint (Crossref by default,
 * which is free and requires no key), searches for material relevant to a
 * corpus gap, extracts candidate citations with real DOIs, and writes a
 * PROPOSAL to a queue. A human curator approves or rejects it.
 *
 * ── WHY IT CANNOT PUBLISH ──────────────────────────────────────────────────
 * The whole product rests on the claim "every recipe is traceable and every
 * claim is graded". If an autonomous process could insert a recipe into the
 * pharmacopoeia, that claim would be false the moment the process made a
 * mistake — and literature search makes mistakes constantly (wrong species,
 * predatory journals, fabricated abstracts in the wild, retracted papers).
 *
 * So the boundary is structural:
 *    agent may  → read public metadata, rank it, propose it, explain why
 *    agent may not → write a recipe, change a claim, alter an evidence tier
 *
 * A proposal never appears in the kitab until a human runs the review action.
 * That is not a limitation to be engineered away; it is the feature that
 * makes the corpus citable.
 *
 * ── OFFLINE BEHAVIOUR ──────────────────────────────────────────────────────
 * If the network is unavailable (it often is in this sandbox), the agent
 * returns a deterministic plan describing exactly what it WOULD search for,
 * with the query strings spelled out. No fabricated results. Ever.
 */

import { AGENT_ROSTER } from "@/lib/agents/orchestrator";
import { FLORA } from "@/lib/codex/flora";
import {
  CITATION_BY_ID,
  CITATIONS,
  MANUSCRIPTS,
} from "@/lib/codex/manuscripts";
import { RECIPES } from "@/lib/codex/recipes";

export type ResearchStatus = "proposal" | "approved" | "rejected";

export interface ResearchCandidate {
  readonly id: string;
  readonly doi: string | null;
  readonly title: string;
  readonly authors: readonly string[];
  readonly year: number | null;
  readonly container: string | null;
  readonly url: string | null;
  /** Proposed evidence tier, with the reasoning shown to the curator. */
  readonly proposedTier: 2 | 3 | 4;
  readonly tierReason: string;
  readonly relevanceScore: number;
  readonly relevanceReason: string;
  readonly retracted?: boolean;
}

export interface ResearchProposal {
  readonly id: string;
  readonly createdAt: string;
  /** What gap in the corpus triggered this run. */
  readonly gapKind:
    "species_without_peer_review" | "recipe_without_quote" | "manuscript_thin";
  readonly gapSubject: string;
  readonly query: string;
  readonly status: ResearchStatus;
  readonly source: "crossref" | "offline_plan";
  readonly candidates: readonly ResearchCandidate[];
  readonly curatorNote: string;
  readonly appliedChanges: readonly string[];
}

export interface ResearchRunResult {
  readonly ranAt: string;
  readonly online: boolean;
  readonly proposals: readonly ResearchProposal[];
  readonly checkedQueries: number;
  readonly note: string;
}

/** A gap the agent should be able to detect entirely on its own. */
export interface CorpusGap {
  readonly kind: ResearchProposal["gapKind"];
  readonly subject: string;
  readonly label: string;
  readonly query: string;
  readonly why: string;
}

/**
 * Detect gaps deterministically. This is the agent's "curiosity": it looks at
 * what the corpus lacks rather than at what it already has.
 */
export function detectGaps(limit = 12): readonly CorpusGap[] {
  const gaps: CorpusGap[] = [];

  // 1. Species with only Tier 3+ support and no peer-reviewed citation.
  for (const f of FLORA) {
    const kinds = f.citationIds.map((c) => CITATION_BY_ID[c]?.kind);
    const hasPeer = kinds.some(
      (k) =>
        k === "peer_reviewed" ||
        k === "systematic_review" ||
        k === "institutional",
    );
    if (!hasPeer && !f.toxic) {
      gaps.push({
        kind: "species_without_peer_review",
        subject: f.id,
        label: `${f.commonName} (${f.scientificName})`,
        query: `${f.scientificName} ethnobotany pharmacology`,
        why: "Spesies ini belum punya sitasi sejawat atau institusional; klaimnya bertumpu pada tradisi.",
      });
    }
  }

  // 2. Manuscripts with documented recipe counts far above what we curate.
  const counts = new Map<string, number>();
  for (const r of RECIPES)
    counts.set(r.manuscriptId, (counts.get(r.manuscriptId) ?? 0) + 1);
  for (const m of MANUSCRIPTS) {
    if (!m.recipeCount) continue;
    const held = counts.get(m.id) ?? 0;
    if (held < m.recipeCount / 4) {
      gaps.push({
        kind: "manuscript_thin",
        subject: m.id,
        label: `${m.title} — ${held}/${m.recipeCount} resep terkurasi`,
        query: `${m.title} jamu resep etnobotani`,
        why: "Naskah ini menyebut jauh lebih banyak resep daripada yang sudah kami buka satu per satu.",
      });
    }
  }

  gaps.sort(
    (a, b) => a.kind.localeCompare(b.kind) || a.label.localeCompare(b.label),
  );
  return gaps.slice(0, limit);
}

interface CrossrefWork {
  DOI?: string;
  title?: string[];
  author?: { family?: string; given?: string }[];
  issued?: { "date-parts"?: number[][] };
  "container-title"?: string[];
  type?: string;
  URL?: string;
}

interface CrossrefResponse {
  message?: { items?: CrossrefWork[] };
}

/** Heuristic tier assignment — shown to the curator, never applied silently. */
function proposeTier(work: CrossrefWork): { tier: 2 | 3 | 4; reason: string } {
  const type = work.type ?? "";
  const title = (work.title ?? []).join(" ").toLowerCase();

  if (type === "journal-article") {
    if (/systematic review|meta-analysis|randomized|randomised/.test(title)) {
      return {
        tier: 2,
        reason: "Artikel jurnal dengan desain tinjauan sistematis/UJR.",
      };
    }
    return {
      tier: 3,
      reason: "Artikel jurnal; perlu penilaian kualitas oleh kurator.",
    };
  }
  if (type === "book" || type === "book-chapter" || type === "monograph") {
    return {
      tier: 3,
      reason: "Buku atau bab buku; biasanya sintesis sekunder.",
    };
  }
  if (type === "posted-content") {
    return {
      tier: 4,
      reason:
        "Preprint — belum ditelaah sejawat. Jangan dipakai untuk klaim klinis.",
    };
  }
  if (/thesis|dissertation/.test(type)) {
    return {
      tier: 4,
      reason: "Tesis/disertasi; berguna untuk etnobotani lokal.",
    };
  }
  return {
    tier: 4,
    reason: `Jenis terbitan "${type || "tidak diketahui"}" belum dapat dinilai otomatis.`,
  };
}

function scoreRelevance(
  work: CrossrefWork,
  query: string,
): { score: number; reason: string } {
  const title = (work.title ?? []).join(" ").toLowerCase();
  const q = query.toLowerCase();
  const tokens = q.split(/\s+/).filter((t) => t.length > 3);
  const hits = tokens.filter((t) => title.includes(t));
  const score =
    tokens.length === 0 ? 0 : Math.round((hits.length / tokens.length) * 100);
  return {
    score,
    reason:
      hits.length === 0
        ? "Tidak ada kata kunci yang cocok di judul — kemungkinan tidak relevan."
        : `Cocok pada: ${hits.join(", ")}.`,
  };
}

const CROSSREF = "https://api.crossref.org/works";

async function queryCrossref(
  query: string,
  rows = 5,
): Promise<ResearchCandidate[]> {
  const url = `${CROSSREF}?query.bibliographic=${encodeURIComponent(query)}&rows=${rows}&select=DOI,title,author,issued,container-title,type,URL`;
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "NUSAFLORA-OS/1.0 (research-proposal-agent; mailto:kurator@nusaflora.example)",
    },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`Crossref HTTP ${res.status}`);
  const json = (await res.json()) as CrossrefResponse;
  const items = json.message?.items ?? [];

  return items.map((w, i): ResearchCandidate => {
    const { tier, reason } = proposeTier(w);
    const rel = scoreRelevance(w, query);
    return {
      id: `cand-${(w.DOI ?? `x${i}`).replace(/[^a-zA-Z0-9]/g, "-").slice(0, 48)}`,
      doi: w.DOI ?? null,
      title: (w.title ?? ["(judul tidak tersedia)"]).join(" "),
      authors: (w.author ?? [])
        .map((a) => [a.given, a.family].filter(Boolean).join(" "))
        .filter(Boolean)
        .slice(0, 4),
      year: w.issued?.["date-parts"]?.[0]?.[0] ?? null,
      container: (w["container-title"] ?? [])[0] ?? null,
      url: w.URL ?? (w.DOI ? `https://doi.org/${w.DOI}` : null),
      proposedTier: tier,
      tierReason: reason,
      relevanceScore: rel.score,
      relevanceReason: rel.reason,
    };
  });
}

/**
 * Run the agent. With `online: false` (or on network failure) it produces
 * proposals backed by an explicit offline plan — never invented citations.
 */
export async function runResearchAgent(
  opts: {
    online?: boolean;
    maxGaps?: number;
    perGap?: number;
  } = {},
): Promise<ResearchRunResult> {
  const { online = true, maxGaps = 3, perGap = 4 } = opts;
  const gaps = detectGaps(maxGaps);
  const ranAt = new Date().toISOString();
  const proposals: ResearchProposal[] = [];
  let checked = 0;
  let anyOnline = false;

  for (const gap of gaps) {
    if (online) {
      try {
        const candidates = await queryCrossref(gap.query, perGap);
        checked += 1;
        anyOnline = true;
        proposals.push({
          id: `prop-${gap.kind}-${gap.subject}-${Date.now().toString(36).slice(-4)}`,
          createdAt: ranAt,
          gapKind: gap.kind,
          gapSubject: gap.subject,
          query: gap.query,
          status: "proposal",
          source: "crossref",
          candidates,
          curatorNote: gap.why,
          appliedChanges: [],
        });
        continue;
      } catch {
        // fall through to the offline plan
      }
    }

    proposals.push({
      id: `prop-${gap.kind}-${gap.subject}-plan`,
      createdAt: ranAt,
      gapKind: gap.kind,
      gapSubject: gap.subject,
      query: gap.query,
      status: "proposal",
      source: "offline_plan",
      candidates: [],
      curatorNote: gap.why,
      appliedChanges: [],
    });
  }

  return {
    ranAt,
    online: anyOnline,
    proposals,
    checkedQueries: checked,
    note: anyOnline
      ? "Kandidat berasal dari metadata publik Crossref. Tidak satu pun masuk korpus sampai kurator menyetujui."
      : "Tidak ada koneksi ke sumber pustaka. Agen hanya menyusun rencana pencarian; tidak ada sitasi yang dibuat-buat.",
  };
}

/**
 * The approval gate. This function is the ONLY path by which a proposal can
 * influence the corpus, and it requires an explicit human decision. It records
 * what would change rather than changing anything itself — the actual edit is
 * a reviewed migration.
 */
export function reviewProposal(
  proposal: ResearchProposal,
  decision: "approved" | "rejected",
  curator: string,
  reason: string,
): ResearchProposal & {
  reviewedBy: string;
  reviewedAt: string;
  decisionReason: string;
} {
  if (!curator.trim()) throw new Error("Kurator wajib diisi.");
  if (!reason.trim()) throw new Error("Alasan keputusan wajib diisi.");

  const applied: string[] = [];
  if (decision === "approved") {
    applied.push(
      `Tambah ${proposal.candidates.length} sitasi ke tabel citations dengan tier yang disetujui kurator.`,
      `Tautkan ke subjek ${proposal.gapSubject} lewat tabel penghubung.`,
      `Jalankan ulang audit ${AGENT_ROSTER.length} agen untuk subjek tersebut.`,
    );
  }

  return {
    ...proposal,
    status: decision,
    appliedChanges: applied,
    reviewedBy: curator,
    reviewedAt: new Date().toISOString(),
    decisionReason: reason,
  };
}

/** Corpus completeness, used to show the size of the remaining work honestly. */
export function corpusCompleteness() {
  const counts = new Map<string, number>();
  for (const r of RECIPES)
    counts.set(r.manuscriptId, (counts.get(r.manuscriptId) ?? 0) + 1);

  const manuscripts = MANUSCRIPTS.map((m) => {
    const curated = counts.get(m.id) ?? 0;
    const documented = m.recipeCount ?? 0;
    return {
      id: m.id,
      title: m.title,
      curated,
      documented,
      pct:
        documented > 0
          ? Math.min(100, Math.round((curated / documented) * 100))
          : null,
    };
  });

  const totalDocumented = manuscripts.reduce((s, m) => s + m.documented, 0);
  const totalCurated = manuscripts.reduce((s, m) => s + m.curated, 0);

  return {
    manuscripts,
    totalDocumented,
    totalCurated,
    pct:
      totalDocumented > 0
        ? Math.round((totalCurated / totalDocumented) * 100)
        : null,
    citations: CITATIONS.length,
  };
}

export function researchAgentRosterEntry() {
  return {
    id: "research" as const,
    name: "Riset Otonom",
    role: "Mendeteksi celah korpus dan mengusulkan sitasi baru — tidak pernah menerbitkannya sendiri",
  };
}
