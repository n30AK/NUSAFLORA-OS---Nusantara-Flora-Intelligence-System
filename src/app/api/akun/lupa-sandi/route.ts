import type { NextRequest } from "next/server";
import { fail, handle, ok, rateLimit } from "@/lib/api/respond";
import {
  SESSION_COOKIE,
  issueResetToken,
  requestPasswordReset,
  sessionAccount,
} from "@/lib/services/account-service";

export const dynamic = "force-dynamic";

function ip(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "lokal";
}

/**
 * POST /api/akun/lupa-sandi
 *
 * Dua mode, dan bedanya penting:
 *
 *   { email }                 — publik. Jawabannya SELALU sama, terdaftar atau
 *                               tidak, supaya formulir ini tidak bisa dipakai
 *                               memeriksa siapa yang punya akun di sini.
 *   { email, terbitkan: true } — hanya kurator yang sudah masuk. Mengembalikan
 *                               token pemulihan untuk diserahkan lewat kanal
 *                               yang sudah terverifikasi. Tanpa ini, siapa pun
 *                               yang mengetik surel orang lain akan menerima
 *                               kunci akunnya.
 */
export async function POST(req: NextRequest) {
  return handle(async () => {
    if (!rateLimit(`lupa:${ip(req)}`, { limit: 8, windowMs: 10 * 60_000 })) {
      return fail(
        "RATE_LIMITED",
        "Terlalu banyak permintaan. Tunggu beberapa menit.",
      );
    }

    const body = await req.json().catch(() => null);
    if (body === null)
      return fail("BAD_REQUEST", "Body JSON tidak dapat dibaca.");

    const email = typeof body.email === "string" ? body.email.trim() : "";
    if (!email || email.length > 254) {
      return fail("BAD_REQUEST", "Alamat surel belum benar.");
    }

    if (body.terbitkan === true) {
      const token = req.cookies.get(SESSION_COOKIE)?.value ?? "";
      const who = token ? await sessionAccount(token) : null;
      if (!who || who.role !== "kurator") {
        return fail(
          "FORBIDDEN",
          "Hanya kurator yang dapat menerbitkan token pemulihan.",
        );
      }
      const issued = await issueResetToken(email);
      if (!issued) {
        return fail("NOT_FOUND", "Surel itu tidak terdaftar.");
      }
      return ok({
        token: issued.token,
        berlakuSampai: issued.expiresAt,
        peringatan:
          "Serahkan token ini hanya lewat kanal yang sudah Anda yakini milik orangnya. Token hangus setelah dipakai atau setelah 24 jam.",
      });
    }

    // Cabang publik. Hasil `requestPasswordReset` sengaja TIDAK diteruskan ke
    // jawaban: ia hanya dipakai bila nanti surel benar-benar diaktifkan.
    await requestPasswordReset(email);
    return ok({
      pesan:
        "Kalau surel itu terdaftar, permintaan pemulihan sudah dicatat. Aplikasi ini belum mengirim surel, jadi hubungi kurator untuk menerima token.",
    });
  });
}
