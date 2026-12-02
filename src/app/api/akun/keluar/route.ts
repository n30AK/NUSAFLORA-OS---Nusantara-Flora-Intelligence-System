import type { NextRequest } from "next/server";
import { ok, handle } from "@/lib/api/respond";
import { SESSION_COOKIE, destroySession } from "@/lib/services/account-service";

export const dynamic = "force-dynamic";

/** POST /api/akun/keluar — hapus sesi di server DAN cookie di peramban. */
export async function POST(req: NextRequest) {
  return handle(async () => {
    const token = req.cookies.get(SESSION_COOKIE)?.value ?? "";
    // Menghapus cookie saja tidak cukup: token yang sudah beredar akan tetap
    // sah sampai kedaluwarsa. Karena itu sesinya dihapus di penyimpanan.
    await destroySession(token);
    const res = ok({ keluar: true });
    res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
    return res;
  });
}
