import type { NextRequest } from "next/server";
import { ok, fail, handle, rateLimit } from "@/lib/api/respond";
import { scanSchema } from "@/lib/api/schemas";
import { performScanDetailed } from "@/lib/services/scan-engine";
import { recordAudit } from "@/lib/services/audit-service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * POST /api/scan — Herba-Scan.
 *
 * Tiga bentuk permintaan:
 *
 *  1. `{ speciesId }` — pengguna sudah memilih tumbuhan. Pemeriksaan penuh.
 *  2. `{ observation }` — ciri yang diukur di perangkat pengguna (bentuk,
 *     tepi, pertulangan, warna). **Ini jalur utama**: foto tidak pernah
 *     meninggalkan ponsel, jadi tidak ada gambar yang perlu dipercayakan,
 *     disimpan, atau dihapus. Server hanya menerima angka.
 *  3. `{ imageBase64 }` — foto dikirim ke server untuk dibaca. Disediakan
 *     untuk peramban yang tidak dapat membaca piksel sendiri; gambar dibaca
 *     di memori dan langsung dilepas.
 *
 * `hint` (nama yang diketik pengguna) boleh menyertai bentuk mana pun dan
 * menaikkan kandidat jauh lebih tajam daripada warna.
 */
export async function POST(req: NextRequest) {
  return handle(async () => {
    const contentType = req.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      return fail("UNSUPPORTED_MEDIA_TYPE", "Gunakan Content-Type: application/json.");
    }

    // Pemeriksaan lebih berat daripada sekadar membaca halaman: batasi.
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "lokal";
    if (!rateLimit(`scan:${ip}`, { limit: 40, windowMs: 60_000 })) {
      return fail("RATE_LIMITED", "Terlalu banyak pemindaian. Tunggu satu menit lalu coba lagi.");
    }

    const body = await req.json().catch(() => null);
    if (body === null) return fail("BAD_REQUEST", "Body JSON tidak dapat dibaca.");

    const parsed = scanSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        "Data pemindaian tidak lengkap.",
        parsed.error.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`),
      );
    }

    const { speciesId, drugs, hint, observation } = parsed.data;

    let outcome;
    try {
      outcome = performScanDetailed({
        speciesId,
        drugs,
        hint,
        observation,
      });
    } catch (err) {
      // Pesan dari mesin sudah ditulis untuk pengguna akhir, bukan untuk log.
      const message = err instanceof Error ? err.message : "Pemindaian gagal.";
      return fail("SCAN_UNREADABLE", message);
    }

    const { result, observation: seen, candidates, families, needsConfirmation } = outcome;

    recordAudit({
      actor: "api:scan",
      action: "scan.performed",
      subject: result.species.id,
      meta: {
        mode: result.mode,
        confidence: result.confidence,
        candidates: candidates.length,
        drugsChecked: drugs?.length ?? 0,
        imageStored: false,
      },
    });

    return ok(
      {
        ...result,
        observation: seen ?? null,
        families,
        candidates: candidates.slice(0, 6),
        needsConfirmation,
      },
      { status: 201 },
    );
  });
}
