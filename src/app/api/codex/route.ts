import { fail, handle, ok, parseLimit } from "@/lib/api/respond";
import {
  CITATIONS,
  FARMING_PRACTICES,
  FLORA,
  MANUSCRIPTS,
  RECIPES,
  getCodexSummary,
  searchCodex,
} from "@/lib/codex";

/**
 * GET /api/codex
 *   ?q=        full-text search across flora, manuscripts, recipes, practices
 *   ?resource= flora|manuscripts|recipes|practices|citations
 *   ?limit=    page size (max 50)
 *
 * Public, read-only, and cacheable. This is the machine-readable edition of the
 * kitab — the same corpus the app renders, so researchers can cite it.
 */
export async function GET(request: Request) {
  return handle(async () => {
    const url = new URL(request.url);
    const q = url.searchParams.get("q")?.trim() ?? "";
    const resource = url.searchParams.get("resource");
    const limit = parseLimit(url.searchParams.get("limit"), 50, 50);
    const summary = await getCodexSummary();

    if (q) {
      const found = searchCodex(q);
      return ok(
        {
          query: q,
          flora: found.flora.slice(0, limit),
          manuscripts: found.manuscripts.slice(0, limit),
          recipes: found.recipes.slice(0, limit),
          practices: found.practices.slice(0, limit),
          counts: {
            flora: found.flora.length,
            manuscripts: found.manuscripts.length,
            recipes: found.recipes.length,
            practices: found.practices.length,
          },
          source: summary.source,
        },
        { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" } },
      );
    }

    const tables = {
      flora: FLORA,
      manuscripts: MANUSCRIPTS,
      recipes: RECIPES,
      practices: FARMING_PRACTICES,
      citations: CITATIONS,
    } as const;

    if (resource) {
      if (!(resource in tables)) {
        return fail(
          "BAD_REQUEST",
          `Resource "${resource}" tidak dikenal.`,
          Object.keys(tables).map((k) => `resource=${k}`),
        );
      }
      const rows = tables[resource as keyof typeof tables].slice(0, limit);
      return ok(
        { resource, total: tables[resource as keyof typeof tables].length, rows, source: summary.source },
        { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } },
      );
    }

    return ok(
      { summary, resources: Object.keys(tables), hints: ["?q=sambiloto", "?resource=manuscripts"] },
      { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" } },
    );
  });
}
