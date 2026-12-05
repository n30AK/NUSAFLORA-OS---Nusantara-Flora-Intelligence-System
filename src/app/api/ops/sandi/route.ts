import { NextRequest } from "next/server";
import { handle, ok, fail } from "@/lib/api/respond";
import { adminSekarang } from "@/lib/ops/sesi";
import { gantiSandi, sandiSementara } from "@/lib/ops/ganti-sandi";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * GET /api/ops/sandi — apakah sandi akun ini masih sementara.
 *
 * Dipakai halaman untuk memutuskan apakah memaksa penggantian. Sengaja bukan
 * bagian dari data sesi: penanda ini harus berubah segera setelah sandi
 * diganti, sedangkan cookie tidak diperbarui sampai permintaan berikutnya.
 */
export async function GET() {
  return handle(async () => {
    const sesi = await adminSekarang();
    if (!sesi) return fail("UNAUTHORIZED", "Masuk terlebih dahulu.");
    return ok({ sementara: await sandiSementara(sesi.admin.email) });
  });
}

/**
 * POST /api/ops/sandi — ganti kata sandi sendiri.
 *
 * Memakai POST, bukan PATCH pada `/pengelola`: mengubah sandi orang lain dan
 * mengubah sandi sendiri adalah dua wewenang yang berbeda. Menyatukannya di
 * satu rute membuat satu kesalahan pemeriksaan izin berdampak jauh lebih
 * besar daripada seharusnya.
 */
export async function POST(req: NextRequest) {
  return handle(async () => {
    const sesi = await adminSekarang();
    if (!sesi) return fail("UNAUTHORIZED", "Masuk terlebih dahulu.");

    let badan: { lama?: unknown; baru?: unknown };
    try {
      badan = await req.json();
    } catch {
      return fail("BAD_REQUEST", "Badan permintaan harus berupa JSON.");
    }

    const lama = typeof badan.lama === "string" ? badan.lama : "";
    const baru = typeof badan.baru === "string" ? badan.baru : "";
    if (!lama || !baru) {
      return fail(
        "VALIDATION_ERROR",
        "Isi kata sandi lama dan kata sandi baru.",
      );
    }

    const hasil = await gantiSandi(sesi.admin, lama, baru);
    if (!hasil.ok) {
      return fail(
        hasil.salahSandiLama ? "UNAUTHORIZED" : "VALIDATION_ERROR",
        hasil.pesan,
      );
    }
    return ok({ pesan: hasil.pesan });
  });
}
