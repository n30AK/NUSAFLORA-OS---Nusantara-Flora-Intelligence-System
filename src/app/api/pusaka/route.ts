import type { NextRequest } from "next/server";
import { ok, fail, handle } from "@/lib/api/respond";
import { fpicSchema } from "@/lib/api/schemas";
import {
  ABS_POLICY,
  addRecord,
  createRecord,
  listRecords,
  verifyProofChain,
} from "@/lib/services/pusaka-service";
import { recordAudit } from "@/lib/services/audit-service";

export const dynamic = "force-dynamic";

/** GET /api/pusaka — public register (sacred records are redacted). */
export async function GET(req: NextRequest) {
  return handle(async () => {
    const includeSacred = req.nextUrl.searchParams.get("includeSacred") === "true";
    const records = listRecords()
      .filter((r) => includeSacred || r.sensitivity !== "sacred")
      .map((r) => ({
        id: r.id,
        title: r.title,
        community: r.community,
        region: r.region,
        gps: r.gps,
        fpic: r.fpic,
        mat: r.mat,
        registry: r.registry,
        sensitivity: r.sensitivity,
        evidenceHash: r.evidenceHash,
        chainValid: verifyProofChain(r),
        submittedAt: r.submittedAt,
        verifiedBy: r.verifiedBy,
      }));

    return ok({ count: records.length, policy: ABS_POLICY, records });
  });
}

/** POST /api/pusaka — submit a TKDL record with FPIC + MAT. */
export async function POST(req: NextRequest) {
  return handle(async () => {
    const body = await req.json().catch(() => null);
    if (body === null) return fail("BAD_REQUEST", "Body JSON tidak dapat dibaca.");

    const parsed = fpicSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        "Data FPIC tidak lengkap.",
        parsed.error.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`),
      );
    }

    try {
      const record = createRecord(parsed.data);
      addRecord(record);
      recordAudit({
        actor: "api:pusaka",
        action: "fpic.submitted",
        subject: record.id,
        meta: {
          sensitivity: record.sensitivity,
          sharePct: record.mat.communityPercent,
          gps: `${record.gps.lat.toFixed(4)},${record.gps.lng.toFixed(4)}`,
        },
      });

      return ok(
        {
          id: record.id,
          registry: record.registry,
          fpic: record.fpic,
          mat: record.mat,
          evidenceHash: record.evidenceHash,
          proofChain: record.proofChain,
          chainValid: verifyProofChain(record),
        },
        { status: 201 },
      );
    } catch (err) {
      if (err instanceof Error && err.message.startsWith("Validasi")) {
        return fail("VALIDATION_ERROR", err.message);
      }
      throw err;
    }
  });
}
