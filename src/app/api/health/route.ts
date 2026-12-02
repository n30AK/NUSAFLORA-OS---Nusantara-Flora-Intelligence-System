import { ok } from "@/lib/api/respond";
import { catalogueStats } from "@/lib/services/scan-engine";
import { auditSummary } from "@/lib/services/audit-service";

export const dynamic = "force-dynamic";

/** Liveness/readiness probe used by orchestrators and the UI status chip. */
export async function GET() {
  const started = performance.now();
  const catalogue = catalogueStats();
  const audit = auditSummary();

  return ok({
    status: "ok",
    service: "nusaflora-os",
    version: process.env.npm_package_version ?? "1.0.0",
    uptimeSeconds: Math.round(process.uptime()),
    build: {
      node: process.version,
      env: process.env.NODE_ENV ?? "development",
    },
    checks: {
      catalogue: { status: "pass", published: catalogue.published },
      auditLedger: { status: audit.valid ? "pass" : "fail", entries: audit.total },
      latencyMs: Number((performance.now() - started).toFixed(2)),
    },
  });
}
