import type { NextRequest } from "next/server";
import { ok, fail, handle } from "@/lib/api/respond";
import { findSubmission } from "@/lib/services/submission-service";

export const dynamic = "force-dynamic";

/**
 * GET /api/kontribusi/:tiket — kontributor memeriksa kirimannya sendiri.
 *
 * Tanpa akun, tiket adalah satu-satunya bukti bahwa kiriman diterima. Nomor
 * tiket dibuat berurutan (`NF-K-2026-0007`), jadi dapat ditebak — karena itu
 * jawaban di sini sengaja hanya menyebut STATUS dan waktu terima, tidak
 * pernah isi kiriman, alamat surel, maupun sidik asal. Menebak nomor tiket
 * hanya memberi tahu bahwa ada kiriman dengan nomor itu.
 */
export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ tiket: string }> },
) {
  return handle(async () => {
    const { tiket } = await ctx.params;
    const found = await findSubmission(tiket.trim().toUpperCase());

    if (!found) {
      return fail("NOT_FOUND", "Nomor tiket tidak ditemukan. Periksa kembali penulisannya.");
    }

    return ok({
      tiket: found.ticket,
      diterima: found.receivedAt,
      tahap: found.state,
      gerbang: found.gates,
    });
  });
}
