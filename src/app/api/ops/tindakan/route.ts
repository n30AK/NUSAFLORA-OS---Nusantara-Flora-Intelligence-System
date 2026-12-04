import type { NextRequest } from "next/server";
import { handle, ok, fail } from "@/lib/api/respond";
import { butuh } from "@/lib/ops/sesi";
import { TINDAKAN_AMAN, type TindakanAman } from "@/lib/ops/agents";
import { jalankanTindakan } from "@/lib/ops/tindakan";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * GET /api/ops/tindakan — tindakan apa yang boleh dijalankan, dan oleh siapa.
 *
 * Daftarnya dikirim dari server, bukan ditulis ulang di klien. Klien yang
 * menyimpan salinan daftar sendiri akan menampilkan tombol untuk tindakan
 * yang sudah dihapus — atau lebih buruk, menyembunyikan tindakan yang baru
 * ditambahkan.
 */
export async function GET() {
  return handle(async () => {
    const sesi = await butuh("lihat");
    if (!sesi) return fail("UNAUTHORIZED", "Masuk terlebih dahulu.");

    return ok({
      tersedia: TINDAKAN_AMAN,
      bolehMenjalankan:
        sesi.admin.role === "pemilik" || sesi.admin.role === "operator",
      // Daftar tertutup ini dan alasannya disebut di UI, bukan di kode saja.
      catatan:
        "Hanya tindakan yang tidak menghapus data permanen dan tidak mengubah kode yang dapat dijalankan mesin.",
    });
  });
}

/**
 * POST /api/ops/tindakan — jalankan satu tindakan aman.
 *
 * body: { jenis: TindakanAman, findingId?: string }
 *
 * Permintaan untuk tindakan di luar daftar TERTUTUP ditolak dengan 422, bukan
 * diabaikan diam-diam: diam-diam mengabaikan permintaan membuat orang
 * mengira tindakan sudah dijalankan.
 */
export async function POST(req: NextRequest) {
  return handle(async () => {
    const sesi = await butuh("tindakan");
    if (!sesi) {
      const ada = await butuh("lihat");
      return ada
        ? fail(
            "FORBIDDEN",
            "Peran Anda hanya dapat melihat; tindakan memerlukan peran operator atau pemilik.",
          )
        : fail("UNAUTHORIZED", "Masuk terlebih dahulu.");
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return fail("BAD_REQUEST", "Badan permintaan harus berupa JSON.");
    }

    const { jenis, findingId } = (body ?? {}) as {
      jenis?: unknown;
      findingId?: unknown;
    };
    if (
      typeof jenis !== "string" ||
      !(TINDAKAN_AMAN as readonly string[]).includes(jenis)
    ) {
      return fail("VALIDATION_ERROR", "Tindakan tidak dikenal.", [
        `yang tersedia: ${TINDAKAN_AMAN.join(", ")}`,
      ]);
    }

    const hasil = await jalankanTindakan(
      jenis as TindakanAman,
      sesi.admin.email,
      {
        findingId: typeof findingId === "string" ? findingId : null,
      },
    );

    return ok({
      ...hasil,
      dijalankanOleh: sesi.admin.email,
      pada: new Date().toISOString(),
    });
  });
}
