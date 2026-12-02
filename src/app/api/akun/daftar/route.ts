import type { NextRequest } from "next/server";
import { ok, fail, handle, rateLimit } from "@/lib/api/respond";
import { registerSchema } from "@/lib/api/schemas";
import { register } from "@/lib/services/account-service";

export const dynamic = "force-dynamic";

function ip(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "lokal";
}

/** POST /api/akun/daftar — buat akun. */
export async function POST(req: NextRequest) {
  return handle(async () => {
    // Pendaftaran membebani CPU (scrypt), jadi batasnya lebih ketat daripada
    // pembacaan biasa: tanpa batas, beberapa permintaan per detik cukup untuk
    // membuat server sibuk menghitung hash.
    if (!rateLimit(`daftar:${ip(req)}`, { limit: 5, windowMs: 10 * 60_000 })) {
      return fail("RATE_LIMITED", "Terlalu banyak percobaan pendaftaran. Coba lagi beberapa menit lagi.");
    }

    const body = await req.json().catch(() => null);
    if (body === null) return fail("BAD_REQUEST", "Body JSON tidak dapat dibaca.");

    const input = registerSchema.parse(body);
    const result = await register(input);

    if (!result.ok) {
      return fail(
        "VALIDATION_ERROR",
        "Pendaftaran belum dapat diproses.",
        result.problems.map((p) => p.message),
      );
    }

    return ok({ akun: result.account }, { status: 201 });
  });
}
