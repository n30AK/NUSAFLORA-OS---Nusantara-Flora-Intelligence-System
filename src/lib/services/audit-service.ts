import { createHash } from "node:crypto";

/**
 * Append-only audit ledger (UU PDP art. 30-31: records of processing).
 *
 * Each audit entry commits to the previous entry hash, so deletions or edits
 * are detectable with `verifyAuditLog`. The ledger is intentionally modelled
 * as a local JSON file for the demo; the interface (`appendAudit`, `readAudit`)
 * is what a Postgres/Supabase implementation must satisfy in production.
 *
 * Privacy rule: log *events and identifiers*, never payload contents.
 */

export interface AuditEntry {
  readonly seq: number;
  readonly at: string;
  readonly actor: string;
  readonly action: string;
  readonly subject: string;
  readonly meta: Readonly<Record<string, string | number | boolean>>;
  readonly prevHash: string;
  readonly hash: string;
}

const GENESIS = "GENESIS";

export function computeHash(entry: Omit<AuditEntry, "hash">): string {
  return createHash("sha256")
    .update(
      JSON.stringify({
        seq: entry.seq,
        at: entry.at,
        actor: entry.actor,
        action: entry.action,
        subject: entry.subject,
        meta: entry.meta,
        prevHash: entry.prevHash,
      }),
    )
    .digest("hex");
}

export function appendEntry(
  log: readonly AuditEntry[],
  input: { actor: string; action: string; subject: string; meta?: AuditEntry["meta"]; at?: string },
): AuditEntry[] {
  const last = log[log.length - 1];
  const seq = last ? last.seq + 1 : 1;
  const prevHash = last ? last.hash : GENESIS;
  const at = input.at ?? new Date().toISOString();
  const body = {
    seq,
    at,
    actor: input.actor,
    action: input.action,
    subject: input.subject,
    meta: input.meta ?? {},
    prevHash,
  };
  const entry: AuditEntry = { ...body, hash: computeHash(body) };
  return [...log, entry];
}

export interface VerifyReport {
  readonly valid: boolean;
  readonly entries: number;
  readonly brokenAt?: number;
  readonly reason?: string;
}

export function verifyAuditLog(log: readonly AuditEntry[]): VerifyReport {
  let prev = GENESIS;
  let expectedSeq = 1;
  for (const entry of log) {
    if (entry.seq !== expectedSeq) {
      return { valid: false, entries: log.length, brokenAt: entry.seq, reason: "seq discontinuity" };
    }
    if (entry.prevHash !== prev) {
      return { valid: false, entries: log.length, brokenAt: entry.seq, reason: "prevHash mismatch" };
    }
    const { hash, ...body } = entry;
    if (computeHash(body) !== hash) {
      return { valid: false, entries: log.length, brokenAt: entry.seq, reason: "content tampered" };
    }
    prev = hash;
    expectedSeq += 1;
  }
  return { valid: true, entries: log.length };
}

/** Seed ledger proving normal operation (deterministic timestamps). */
type SeedInput = {
  actor: string;
  action: string;
  subject: string;
  meta: Record<string, string | number | boolean>;
  at: string;
};

const SEED_INPUTS: readonly SeedInput[] = [
  {
    actor: "system",
    action: "catalogue.publish",
    subject: "sp-sambiloto",
    meta: { version: "1.0.0", reviewer: "BRIN" },
    at: "2026-11-20T01:15:00.000Z",
  },
  {
    actor: "curator:rina",
    action: "catalogue.publish",
    subject: "sp-kunyit",
    meta: { version: "1.0.0", reviewer: "FHI" },
    at: "2026-11-20T02:00:00.000Z",
  },
  {
    actor: "system",
    action: "scan.performed",
    subject: "anonymous",
    meta: { retentionSeconds: 0, storedImage: false },
    at: "2026-11-21T05:41:00.000Z",
  },
  {
    actor: "curator:agung",
    action: "fpic.submitted",
    subject: "PUSAKA-2025-0003",
    meta: { sensitivity: "sacred", sharePct: 60 },
    at: "2026-11-22T09:30:00.000Z",
  },
];

export const SEED_AUDIT: readonly AuditEntry[] = SEED_INPUTS.reduce<AuditEntry[]>(
  (acc, item) => appendEntry(acc, item),
  [],
);

let runtimeLog: AuditEntry[] = [...SEED_AUDIT];

export function readAudit(): readonly AuditEntry[] {
  return runtimeLog;
}

export function recordAudit(input: {
  actor: string;
  action: string;
  subject: string;
  meta?: AuditEntry["meta"];
}): AuditEntry {
  runtimeLog = appendEntry(runtimeLog, input);
  return runtimeLog[runtimeLog.length - 1]!;
}

export function resetAuditForTests(): void {
  runtimeLog = [...SEED_AUDIT];
}

export function auditSummary(): { total: number; lastHash: string; valid: boolean } {
  const report = verifyAuditLog(runtimeLog);
  return {
    total: runtimeLog.length,
    lastHash: runtimeLog[runtimeLog.length - 1]?.hash ?? GENESIS,
    valid: report.valid,
  };
}
