import type { NextRequest } from "next/server";
import { handle, ok, fail } from "@/lib/api/respond";
import { butuh } from "@/lib/ops/sesi";
import { catatDurasi, ringkasanDurasi } from "@/lib/ops/cms";
import { rateLimit } from "@/lib/api/respond";

/** Alamat pemanggil, untuk pembatasan laju saja — tidak pernah disimpan. */
function ip(req: NextRequest) {
  return (
    req.headers.get("cf-connecting-ip") ??
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "lokal"
  );
}

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** GET /api/ops/durasi?hari=30 — sebaran durasi kunjungan (agregat). */
export async function GET(req: NextRequest) {
  return handle(async () => {
    const sesi = await butuh("lihat");
    if (!sesi) return fail("UNAUTHORIZED", "Masuk terlebih dahulu.");

    const hari = Number(req.nextUrl.searchParams.get("hari") ?? 30);
    return ok(
      await ringkasanDurasi(
        Number.isFinite(hari) ? Math.min(Math.max(hari, 1), 365) : 30,
      ),
    );
  });
}

/**
 * POST /api/ops/durasi — catat SATU durasi kunjungan.
 *
 * Dipanggil aplikasi saat halaman ditinggalkan atau disembunyikan. Terbuka
 * tanpa sesi, sama seperti `/api/statistik`: pengunjung yang tidak punya akun
 * tetap harus terhitung.
 *
 * Yang dikirim hanya satu angka detik. Tidak ada sidik, tidak ada halaman,
 * tidak ada apa pun yang dapat menghubungkan durasi ini ke orang tertentu —
 * dan karena itu tidak ada yang perlu dilindungi di sisi basis data selain
 * membatasi laju kirimannya.
 */
export async function POST(req: NextRequest) {
  return handle(async () => {
    /*
     * 240 kiriman per menit per alamat: satu orang yang membuka-tutup tab
     * puluhan kali tetap terhitung, tetapi skrip yang mengirim ribuan
     * permintaan tidak dapat menggeser rata-rata harian.
     */
    if (!rateLimit(`dwell:${ip(req)}`, { limit: 240, windowMs: 60_000 })) {
      return ok({ dicatat: false, alasan: "terlalu sering" });
    }

    const b = (await req.json().catch(() => ({}))) as { detik?: unknown };
    const detik = typeof b.detik === "number" ? b.detik : 0;
    if (!Number.isFinite(detik) || detik <= 0) {
      return fail(
        "VALIDATION_ERROR",
        "Durasi harus berupa angka detik yang lebih besar dari nol.",
      );
    }

    const disimpan = await catatDurasi(detik);
    return ok({ dicatat: disimpan });
  });
}
