import { readAudit, verifyAuditLog } from "@/lib/services/audit-service";
import { fail } from "@/lib/api/respond";

export const dynamic = "force-dynamic";

/**
 * GET /api/audit/export — regulator-facing evidence pack (JSON download).
 * This is the endpoint a BPOM/PDP auditor would pull: full append-only ledger
 * plus a machine-verifiable integrity report.
 */
export async function GET() {
  try {
    const log = readAudit();
    const report = verifyAuditLog(log);
    if (!report.valid) {
      return fail("INTERNAL", "Ledger integrity check failed — export blocked.");
    }
    const payload = {
      schema: "nusaflora.audit.v1",
      generatedAt: new Date().toISOString(),
      legalBasis: ["UU 27/2022 PDP art. 30-31", "UU 17/2023 Kesehatan"],
      integrity: report,
      entries: log,
    };
    return new Response(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="nusaflora-audit-${new Date()
          .toISOString()
          .slice(0, 10)}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return fail("INTERNAL", "Export gagal.");
  }
}
