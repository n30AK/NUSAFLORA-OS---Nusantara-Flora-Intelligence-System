import { ok, fail, handle } from "@/lib/api/respond";
import { getBatch, listBatches, shortHash } from "@/lib/services/trace-service";

export const dynamic = "force-dynamic";

/**
 * GET /api/trace/:batchId — Farm-to-Bottle hash chain.
 * `batchId = list` returns the demo batch index.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ batchId: string }> },
) {
  return handle(async () => {
    const { batchId } = await params;

    if (batchId === "list") {
      return ok({
        batches: listBatches().map((b) => ({
          batchId: b.batchId,
          productName: b.productName,
          nie: b.nie,
          integrity: b.integrity,
          steps: b.steps.length,
        })),
      });
    }

    const batch = getBatch(batchId);
    if (!batch) {
      return fail("NOT_FOUND", `Batch "${batchId}" tidak ditemukan.`);
    }

    return ok({
      ...batch,
      steps: batch.steps.map((s) => ({
        ...s,
        hashShort: shortHash(s.hash),
        prevHashShort: shortHash(s.prevHash),
      })),
    });
  });
}
