import type { NextRequest } from "next/server";
import { handle, ok, fail, rateLimit } from "@/lib/api/respond";
import { masuk } from "@/lib/ops/sesi";
import { periksaKredensial, normaliseEmail } from "@/lib/ops/auth";
import { catatPeristiwa } from "@/lib/ops/repo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function ip(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "lokal";
}

/**
 * POST /api/ops/masuk — masuk ke dashboard admin.
 *
 * Pembatasan laju dipasang LEBIH KETAT daripada rute warga: 10 percobaan per
 * 5 menit per alamat. Tanpa ini, kata sandi 12 karakter pun dapat ditebak
 * dengan percobaan beruntun dari satu mesin.
 */
export async function POST(req: NextRequest) {
  return handle(async () => {
    if (
      !rateLimit(`ops-masuk:${ip(req)}`, { limit: 10, windowMs: 5 * 60_000 })
    ) {
      await catatPeristiwa({
        kind: "login-dibatasi",
        severity: "peringatan",
        actor: "anonim",
        message: "Percobaan masuk dashboard melebihi batas laju.",
      });
      return fail(
        "RATE_LIMITED",
        "Terlalu banyak percobaan masuk. Tunggu lima menit.",
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return fail("BAD_REQUEST", "Badan permintaan harus berupa JSON.");
    }

    const input = (body ?? {}) as { email?: unknown; password?: unknown };
    const email =
      typeof input.email === "string" ? normaliseEmail(input.email) : "";
    const sandi = typeof input.password === "string" ? input.password : "";

    // Validasi bentuk sebelum menyentuh basis data: untuk masukan yang jelas
    // salah, tidak ada gunanya menghitung scrypt atau membuka koneksi.
    const masalah = periksaKredensial({ email, password: sandi });
    const hanyaBentuk = masalah.filter((m) => m.field === "email");
    if (hanyaBentuk.length > 0) {
      return fail(
        "VALIDATION_ERROR",
        "Alamat surel belum benar.",
        hanyaBentuk.map((m) => m.message),
      );
    }

    const hasil = await masuk(email, sandi);
    if (!hasil.ok) {
      return fail("UNAUTHORIZED", hasil.reason ?? "Gagal masuk.");
    }

    return ok({
      admin: hasil.admin
        ? {
            name: hasil.admin.name,
            role: hasil.admin.role,
            email: hasil.admin.email,
          }
        : null,
      pesan: "Masuk berhasil.",
    });
  });
}
