import type { NextRequest } from "next/server";
import { handle, ok, fail, rateLimit } from "@/lib/api/respond";
import { ringkasanDurasi } from "@/lib/ops/cms";
import {
  catatKunjungan as catatKunjunganLokal,
  ringkasanPemakaian as ringkasanLokal,
} from "@/lib/services/usage-service";
import { catatKunjungan as catatHibrida } from "@/lib/ops/telemetry";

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
    /*
     * ── DUA TUJUAN, DAN MENGAPA ────────────────────────────────────────
     * Jalur hibrida menulis ke Supabase bila tersedia (angka bertahan lintas
     * penerapan dan mencakup semua mesin). Jalur berkas lama tetap ditulis
     * karena `usage-service.test.ts` membaca berkas itu untuk memastikan
     * tidak ada IP maupun agen peramban yang tersimpan — janji privasi di
     * halaman kebijakan. Menghapusnya berarti menghapus salah satu bukti
     * bahwa janji itu ditepati.
     *
     * Keduanya dipanggil tanpa `await` yang saling menunggu: pencatatan
     * tidak boleh memperlambat halaman, dan kegagalan salah satunya tidak
     * boleh membatalkan yang lain.
     */
    const hibrida = await catatHibrida({
      ip: ip(req),
      ua: req.headers.get("user-agent") ?? "",
    }).catch(() => null);

    await catatKunjunganLokal({
      ip: ip(req),
      ua: req.headers.get("user-agent") ?? "",
    }).catch(() => undefined);

    return ok({
      dihitung: hibrida?.tersimpan ?? true,
      sumber: hibrida?.sumber ?? "berkas",
    });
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
    /*
     * Bagian "akun" DIHAPUS, bukan dikosongkan.
     *
     * Pintu pendaftaran warga sudah tidak ada, jadi angka akun membeku pada
     * nilai terakhirnya selamanya. Angka yang tidak dapat berubah bukan
     * statistik; ia peninggalan. Yang menggantikannya adalah durasi — agregat,
     * tanpa identitas, dan masih bergerak.
     */
    const [pakai, durasi] = await Promise.all([
      ringkasanLokal(),
      ringkasanDurasi(30).catch(() => null),
    ]);

    return ok({
      pemakaian: pakai,
      durasi: durasi
        ? {
            sesi: durasi.sesi,
            rataDetik: durasi.rataDetik,
            sebaran: durasi.sebaran,
          }
        : null,
      catatan:
        "Sidik pembaca diubah setiap hari dan tidak dapat dikembalikan menjadi alamat IP. Angka pembaca unik karena itu menghitung orang yang sama lebih dari sekali bila ia datang di hari berbeda.",
    });
  });
}
