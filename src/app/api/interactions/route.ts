import type { NextRequest } from "next/server";
import { ok, fail, handle, rateLimit } from "@/lib/api/respond";
import { interactionSchema } from "@/lib/api/schemas";
import { evaluateByName, triageAll } from "@/lib/services/interaction-service";

export const dynamic = "force-dynamic";

/**
 * POST /api/interactions — "Tombol Panik" interaction check.
 *
 * With `speciesId`: evaluate that herb against the drug list.
 * Without: triage the whole published catalogue (top matches only).
 */
export async function POST(req: NextRequest) {
  return handle(async () => {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
    if (!rateLimit(`interactions:${ip}`, { limit: 20, windowMs: 60_000 })) {
      return fail("RATE_LIMITED", "Terlalu banyak permintaan. Coba lagi dalam satu menit.");
    }

    const body = await req.json().catch(() => null);
    if (body === null) return fail("BAD_REQUEST", "Body JSON tidak dapat dibaca.");

    const parsed = interactionSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        "Data interaksi tidak valid.",
        parsed.error.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`),
      );
    }

    const { speciesId, drugs } = parsed.data;

    if (speciesId) {
      const verdict = evaluateByName(speciesId, drugs);
      return ok({ scope: "species", speciesId, verdict });
    }

    const verdicts = triageAll(drugs, 12);
    return ok({
      scope: "catalogue",
      drugsChecked: drugs.length,
      redCount: verdicts.filter((v) => v.level === "MERAH").length,
      results: verdicts,
    });
  });
}
