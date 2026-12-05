import { handle, ok } from "@/lib/api/respond";
import { keluar } from "@/lib/ops/sesi";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * POST /api/ops/keluar — akhiri sesi admin.
 *
 * Memakai POST, bukan GET: keluar lewat tautan yang dapat dipanggil dari
 * gambar atau pratinjau tautan akan mengeluarkan admin tanpa ia bermaksud.
 */
export async function POST() {
  return handle(async () => {
    await keluar();
    return ok({ pesan: "Sesi diakhiri." });
  });
}
