import type { NextRequest } from "next/server";
import { ok, fail, handle, rateLimit } from "@/lib/api/respond";
import { contributionSchema } from "@/lib/api/schemas";
import { acceptSubmission, countSubmissions } from "@/lib/services/submission-service";

export const dynamic = "force-dynamic";

/** IP dari proksi; tanpa header itu (pengembangan lokal) pakai penanda tetap. */
function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "lokal";
}

/** GET /api/kontribusi — jumlah kiriman di antrean (tanpa isi). */
export async function GET() {
  return handle(async () => {
    const total = await countSubmissions();
    return ok({ antrean: total });
  });
}

/**
 * POST /api/kontribusi — terima kiriman bila lolos empat gerbang.
 *
 * Gerbang dijalankan DI SINI, bukan hanya di peramban: formulir memanggilnya
 * juga untuk umpan balik langsung, tetapi keputusan akhir tidak pernah
 * diambil oleh klien.
 */
export async function POST(req: NextRequest) {
  return handle(async () => {
    const ip = clientIp(req);
    if (!rateLimit(`kontribusi:${ip}`, { limit: 12, windowMs: 60_000 })) {
      return fail("RATE_LIMITED", "Terlalu banyak kiriman. Tunggu satu menit lalu coba lagi.");
    }

    const body = await req.json().catch(() => null);
    if (body === null) return fail("BAD_REQUEST", "Body JSON tidak dapat dibaca.");

    const draft = contributionSchema.parse(body);
    const result = await acceptSubmission(draft, ip);

    if (result.throttled) {
      return fail(
        "RATE_LIMITED",
        "Batas kiriman harian tercapai. Kiriman Anda sebelumnya sudah masuk antrean; silakan coba lagi besok.",
      );
    }

    if (!result.accepted) {
      return fail(
        "VALIDATION_ERROR",
        "Kiriman belum dapat masuk antrean. Perbaiki butir yang tertahan.",
        result.verdict.gates.flatMap((g) => g.blockers),
      );
    }

    return ok(
      {
        tiket: result.ticket,
        sidik: result.seal,
        tahap: "menunggu",
        gerbang: result.verdict.gates.map((g) => ({
          gerbang: g.gate,
          lulus: g.passed,
          catatan: g.warnings,
        })),
      },
      { status: 201 },
    );
  });
}
