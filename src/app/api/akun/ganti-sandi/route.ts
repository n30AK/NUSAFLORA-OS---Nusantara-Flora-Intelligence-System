import type { NextRequest } from "next/server";
import { fail, handle, ok, rateLimit } from "@/lib/api/respond";
import { consumeResetToken } from "@/lib/services/account-service";

export const dynamic = "force-dynamic";

function ip(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "lokal";
}

/**
 * POST /api/akun/ganti-sandi — pakai token pemulihan untuk memasang sandi baru.
 *
 * Pesan untuk "token salah" dan "token kedaluwarsa" dibedakan — di sini boleh,
 * karena token pemulihan bukan rahasia yang bisa ditebak orang lain tanpa
 * sudah memilikinya. Berbeda dengan pesan masuk, yang harus seragam.
 */
export async function POST(req: NextRequest) {
  return handle(async () => {
    if (!rateLimit(`ganti:${ip(req)}`, { limit: 10, windowMs: 10 * 60_000 })) {
      return fail(
        "RATE_LIMITED",
        "Terlalu banyak percobaan. Tunggu beberapa menit.",
      );
    }

    const body = await req.json().catch(() => null);
    if (body === null)
      return fail("BAD_REQUEST", "Body JSON tidak dapat dibaca.");

    const token = typeof body.token === "string" ? body.token : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!token) return fail("BAD_REQUEST", "Token pemulihan kosong.");

    const result = await consumeResetToken({ token, password });
    if (!result.ok) {
      if (result.reason === "sandi-lemah") {
        return fail(
          "BAD_REQUEST",
          result.message ?? "Kata sandi terlalu lemah.",
        );
      }
      return fail(
        "BAD_REQUEST",
        result.reason === "token-kedaluwarsa"
          ? "Token sudah kedaluwarsa. Minta token baru kepada kurator."
          : "Token tidak dikenal. Periksa kembali, atau minta token baru.",
      );
    }

    // Tidak membuat sesi di sini: pengguna diminta masuk sendiri dengan sandi
    // baru. Itu membuktikan sandi yang baru memang bisa dipakai.
    return ok({
      pesan:
        "Kata sandi diganti. Semua sesi lama diputus. Silakan masuk dengan kata sandi baru.",
    });
  });
}
