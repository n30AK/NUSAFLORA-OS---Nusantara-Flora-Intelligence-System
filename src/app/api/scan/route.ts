import type { NextRequest } from "next/server";
import { ok, fail, handle } from "@/lib/api/respond";
import { decodeBase64Image, scanSchema } from "@/lib/api/schemas";
import { performScan } from "@/lib/services/scan-engine";
import { recordAudit } from "@/lib/services/audit-service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * POST /api/scan — Herba-Scan.
 *
 * Accepts exactly one of `imageBase64` (vision mode) or `speciesId` (assisted
 * mode, used by the shortlist UI). The image is decoded in memory, hashed for
 * deterministic matching, and *never persisted* (UU PDP data minimisation).
 */
export async function POST(req: NextRequest) {
  return handle(async () => {
    const contentType = req.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      return fail("UNSUPPORTED_MEDIA_TYPE", "Gunakan Content-Type: application/json.");
    }

    const body = await req.json().catch(() => null);
    if (body === null) return fail("BAD_REQUEST", "Body JSON tidak dapat dibaca.");

    const parsed = scanSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        "Data scan tidak valid.",
        parsed.error.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`),
      );
    }

    const { imageBase64, speciesId, drugs } = parsed.data;
    let imageBytes: Uint8Array | undefined;

    if (imageBase64) {
      try {
        imageBytes = decodeBase64Image(imageBase64);
      } catch (err) {
        const name = err instanceof Error ? err.name : "";
        if (name === "PayloadTooLarge") {
          return fail("PAYLOAD_TOO_LARGE", "Ukuran gambar melebihi batas 6 MB.");
        }
        if (name === "UnsupportedMediaType") {
          return fail("UNSUPPORTED_MEDIA_TYPE", "Hanya JPEG, PNG, atau WebP yang diterima.");
        }
        return fail("BAD_REQUEST", "Payload gambar tidak valid.");
      }
    }

    const result = performScan({
      imageBytes,
      speciesId,
      drugs,
      mode: speciesId ? "assisted" : "vision",
    });

    // Audit stores metadata only — never the image or user identity.
    recordAudit({
      actor: "api:scan",
      action: "scan.performed",
      subject: result.species.id,
      meta: {
        mode: result.mode,
        confidence: result.confidence,
        drugsChecked: drugs?.length ?? 0,
        imageStored: false,
      },
    });

    return ok(result, { status: 201 });
  });
}
