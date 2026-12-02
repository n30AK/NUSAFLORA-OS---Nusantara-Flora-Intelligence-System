import QRCode from "qrcode";
import { fail } from "@/lib/api/respond";
import { getBatch } from "@/lib/services/trace-service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * GET /api/trace/:batchId/qr — printable provenance QR (PNG).
 *
 * Payload points at the human-readable trace page, so a customer scanning a
 * bottle lands on the live, hash-verified chain.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ batchId: string }> },
) {
  const { batchId } = await params;
  const batch = getBatch(batchId);
  if (!batch) return fail("NOT_FOUND", `Batch "${batchId}" tidak ditemukan.`);

  if (!batch.integrity.valid) {
    return fail("INTERNAL", "Integritas batch gagal — QR tidak diterbitkan.");
  }

  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const target = `${origin}/toko/${batch.batchId}`;
  const png = await QRCode.toBuffer(target, {
    type: "png",
    width: 512,
    margin: 2,
    errorCorrectionLevel: "M",
    color: { dark: "#0B3D2E", light: "#F7F8F5" },
  });

  return new Response(new Uint8Array(png), {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=3600, immutable",
      "Content-Disposition": `inline; filename="qr-${batch.batchId}.png"`,
    },
  });
}
