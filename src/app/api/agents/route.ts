import { fail, handle, ok } from "@/lib/api/respond";
import { AGENT_ROSTER, agentStats, auditFlora, auditRecipe } from "@/lib/agents/orchestrator";
import { FLORA_BY_ID } from "@/lib/codex";

/**
 * POST /api/agents
 * body: { subjectId: string; kind?: "flora" | "recipe"; drugs?: string[] }
 *
 * Runs the ten-agent consensus over a codex subject. Deterministic: the same
 * input always yields the same verdict, which is what makes it auditable.
 * Nothing here is sent to a third-party model.
 */
export async function POST(request: Request) {
  return handle(async () => {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return fail("BAD_REQUEST", "Body harus berupa JSON.");
    }

    const input = (body ?? {}) as { subjectId?: unknown; kind?: unknown; drugs?: unknown };
    if (typeof input.subjectId !== "string" || input.subjectId.length === 0) {
      return fail("VALIDATION_ERROR", "subjectId wajib diisi.", ["subjectId: required"]);
    }

    const kind =
      input.kind === "recipe"
        ? "recipe"
        : input.kind === "flora"
          ? "flora"
          : FLORA_BY_ID[input.subjectId]
            ? "flora"
            : "recipe";

    const drugs = Array.isArray(input.drugs)
      ? input.drugs.filter((d): d is string => typeof d === "string").slice(0, 20)
      : [];

    try {
      const result = kind === "flora" ? auditFlora(input.subjectId, drugs) : auditRecipe(input.subjectId);
      return ok({ kind, drugs, result, roster: AGENT_ROSTER });
    } catch {
      return fail("NOT_FOUND", `Subjek "${input.subjectId}" tidak ada di korpus.`);
    }
  });
}

/** GET /api/agents — roster + corpus stats, useful for the UI's methodology page. */
export async function GET() {
  return handle(async () =>
    ok(
      { roster: AGENT_ROSTER, stats: agentStats(), deterministic: true },
      { headers: { "Cache-Control": "public, s-maxage=3600" } },
    ),
  );
}
