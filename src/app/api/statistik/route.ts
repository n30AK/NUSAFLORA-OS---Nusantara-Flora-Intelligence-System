import type { NextRequest } from "next/server";
import { handle, ok, fail, rateLimit } from "@/lib/api/respond";
import {
  SESSION_COOKIE,
  listAccounts,
  sessionAccount,
} from "@/lib/services/account-service";
import {
  catatKunjungan,
  ringkasanPemakaian,
} from "@/lib/services/usage-service";

export const dynamic = "force-dynamic";

function ip(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "lokal";
}

/** POST /api/statistik — catat satu pembukaan aplikasi. */
export async function POST(req: NextRequest) {
  return handle(async () => {
    // Pembatasan sederhana: satu pembaca yang memuat 40 halaman beruntun
    // tetap terhitung 40 kunjungan, tetapi pembaca yang mengirim ratusan
    // permintaan per menit tidak boleh menggembungkan angka.
    if (!rateLimit(`stat:${ip(req)}`, { limit: 60, windowMs: 60_000 })) {
      return ok({ dihitung: false, alasan: "terlalu sering" });
    }
    await catatKunjungan({
      ip: ip(req),
      ua: req.headers.get("user-agent") ?? "",
    });
    return ok({ dihitung: true });
  });
}

/**
 * GET /api/statistik — ringkasan untuk halaman /statistik.
 *
 * Terbuka untuk umum, dan itu disengaja: angka pemakaian sebuah layanan publik
 * tidak seharusnya hanya diketahui pengelolanya. Yang dilindungi bukan
 * angkanya, melainkan identitas di baliknya — dan identitas itu memang tidak
 * pernah disimpan.
 */
export async function GET(req: NextRequest) {
  return handle(async () => {
    if (!rateLimit(`stat-baca:${ip(req)}`, { limit: 30, windowMs: 60_000 })) {
      return fail(
        "RATE_LIMITED",
        "Terlalu banyak permintaan. Tunggu sebentar.",
      );
    }
    const [pakai, akun] = await Promise.all([
      ringkasanPemakaian(),
      listAccounts(),
    ]);
    const token = req.cookies.get(SESSION_COOKIE)?.value ?? "";
    const who = token ? await sessionAccount(token) : null;

    return ok({
      pemakaian: pakai,
      akun: {
        // Rincian per akun hanya untuk kurator; jumlahnya untuk siapa pun.
        terdaftar: akun.length,
        kurator: akun.filter((a) => a.role === "kurator").length,
        daftar:
          who?.role === "kurator"
            ? akun.map((a) => ({
                name: a.name,
                createdAt: a.createdAt,
                role: a.role,
              }))
            : null,
      },
      catatan:
        "Sidik pembaca diubah setiap hari dan tidak dapat dikembalikan menjadi alamat IP. Angka pembaca unik karena itu menghitung orang yang sama lebih dari sekali bila ia datang di hari berbeda.",
    });
  });
}
