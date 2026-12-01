import type { NextRequest } from "next/server";
import { ok, fail, handle, parseLimit } from "@/lib/api/respond";
import { searchSchema } from "@/lib/api/schemas";
import { countByKingdom, listPublished, searchSpecies } from "@/lib/services/species-service";

export const dynamic = "force-dynamic";

/** GET /api/species?q=kunyit&kingdom=medika&limit=20 */
export async function GET(req: NextRequest) {
  return handle(async () => {
    const params = req.nextUrl.searchParams;
    const parsed = searchSchema.safeParse({
      q: params.get("q") ?? undefined,
      kingdom: params.get("kingdom") ?? undefined,
      limit: parseLimit(params.get("limit")),
    });
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        "Parameter pencarian tidak valid.",
        parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
      );
    }
    const { q, kingdom, limit } = parsed.data;
    const query = q ?? "";
    const items = query
      ? searchSpecies(query, { kingdom, limit })
      : kingdom
        ? searchSpecies("", { kingdom, limit })
        : listPublished().slice(0, limit ?? 20);

    return ok({
      query,
      count: items.length,
      total: listPublished().length,
      byKingdom: countByKingdom(),
      items: items.map((s) => ({
        id: s.id,
        commonName: s.commonName,
        scientificName: s.scientificName,
        family: s.family,
        kingdoms: s.kingdoms,
        toxic: s.toxicity.isToxic,
        claimAllowed: s.claimAllowed,
        imageAlt: s.imageAlt,
      })),
    });
  });
}
