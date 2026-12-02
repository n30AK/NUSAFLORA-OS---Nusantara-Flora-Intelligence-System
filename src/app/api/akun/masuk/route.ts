import type { NextRequest } from "next/server";
import { fail, handle, rateLimit, ok } from "@/lib/api/respond";
import { loginSchema } from "@/lib/api/schemas";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  authenticate,
  createSession,
} from "@/lib/services/account-service";

export const dynamic = "force-dynamic";

function ip(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "lokal";
}

/**
 * POST /api/akun/masuk — tukar surel + sandi dengan cookie sesi.
 *
 * Pesan gagal sengaja sama untuk "surel tidak terdaftar" dan "sandi salah".
 * Membedakan keduanya berarti memberi tahu penyerang surel mana yang terdaftar.
 */
export async function POST(req: NextRequest) {
  return handle(async () => {
    if (!rateLimit(`masuk:${ip(req)}`, { limit: 10, windowMs: 10 * 60_000 })) {
      return fail("RATE_LIMITED", "Terlalu banyak percobaan masuk. Tunggu beberapa menit.");
    }

    const body = await req.json().catch(() => null);
    if (body === null) return fail("BAD_REQUEST", "Body JSON tidak dapat dibaca.");

    const { email, password } = loginSchema.parse(body);
    const account = await authenticate(email, password);

    if (!account) {
      return fail("BAD_REQUEST", "Surel atau kata sandi tidak cocok.");
    }

    const { token, expiresAt } = await createSession(account.id);
    const res = ok({ akun: account, sesiBerakhir: expiresAt });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });
    return res;
  });
}
