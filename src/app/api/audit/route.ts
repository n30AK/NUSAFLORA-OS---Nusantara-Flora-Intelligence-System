import { ok, handle } from "@/lib/api/respond";
import { auditSummary, readAudit, verifyAuditLog } from "@/lib/services/audit-service";

export const dynamic = "force-dynamic";

/** GET /api/audit — PDP processing records + integrity report. */
export async function GET() {
  return handle(async () => {
    const log = readAudit();
    const report = verifyAuditLog(log);
    return ok({
      summary: auditSummary(),
      integrity: report,
      entries: log.slice(-50),
    });
  });
}
