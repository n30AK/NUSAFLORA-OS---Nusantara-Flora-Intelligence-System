import { fail, handle, ok } from "@/lib/api/respond";
import {
  corpusCompleteness,
  detectGaps,
  reviewProposal,
  runResearchAgent,
} from "@/lib/agents/research-agent";

/**
 * GET  /api/research?gaps=1   → detected corpus gaps (deterministic, offline)
 * GET  /api/research          → completeness report
 * POST /api/research          → run the agent; returns PROPOSALS, never writes
 * POST /api/research?review=1 → record a curator decision on a proposal
 *
 * The agent never mutates the corpus. `review=1` records a decision and
 * describes what a migration would change; the migration itself is a reviewed
 * code change, not an API effect.
 */

export async function GET(request: Request) {
  return handle(async () => {
    const url = new URL(request.url);
    if (url.searchParams.get("gaps") === "1") {
      const limit = Math.min(Number(url.searchParams.get("limit") ?? 30) || 30, 100);
      const gaps = detectGaps(limit);
      return ok(
        {
          gaps,
          note: "Celah dideteksi dari korpus lokal tanpa jaringan. Tidak ada sitasi yang dikarang.",
        },
        { headers: { "Cache-Control": "public, s-maxage=300" } },
      );
    }
    return ok(
      { completeness: corpusCompleteness() },
      { headers: { "Cache-Control": "public, s-maxage=300" } },
    );
  });
}

export async function POST(request: Request) {
  return handle(async () => {
    const url = new URL(request.url);

    let body: unknown = {};
    try {
      body = await request.json();
    } catch {
      // empty body is fine — defaults apply
    }
    const input = (body ?? {}) as Record<string, unknown>;

    // ── Curator decision path ──────────────────────────────────────────
    if (url.searchParams.get("review") === "1") {
      const curator = typeof input.curator === "string" ? input.curator : "";
      const reason = typeof input.reason === "string" ? input.reason : "";
      const decision = input.decision === "approved" ? "approved" : input.decision === "rejected" ? "rejected" : null;

      if (!decision) {
        return fail("VALIDATION_ERROR", "decision harus 'approved' atau 'rejected'.", [
          "decision: required",
        ]);
      }
      if (!curator.trim() || !reason.trim()) {
        return fail("VALIDATION_ERROR", "Nama kurator dan alasan wajib diisi.", [
          "curator: required",
          "reason: required",
        ]);
      }

      const proposal = {
        id: typeof input.proposalId === "string" ? input.proposalId : "prop-unknown",
        createdAt: new Date().toISOString(),
        gapKind: "manuscript_thin" as const,
        gapSubject: typeof input.gapSubject === "string" ? input.gapSubject : "unknown",
        query: typeof input.query === "string" ? input.query : "",
        status: "proposal" as const,
        source: "offline_plan" as const,
        candidates: [],
        curatorNote: "",
        appliedChanges: [] as string[],
      };

      const reviewed = reviewProposal(proposal, decision, curator, reason);
      return ok({
        reviewed,
        note:
          "Keputusan dicatat. Perubahan korpus yang sebenarnya dilakukan lewat migrasi yang ditinjau, bukan oleh endpoint ini.",
      });
    }

    // ── Agent run ──────────────────────────────────────────────────────
    const online = input.online !== false;
    const maxGaps = Math.min(Number(input.maxGaps ?? 3) || 3, 10);
    const result = await runResearchAgent({ online, maxGaps });

    return ok({
      ...result,
      boundary:
        "Proposal tidak mengubah korpus. Persetujuan kurator diperlukan sebelum migrasi apa pun ditulis.",
    });
  });
}
