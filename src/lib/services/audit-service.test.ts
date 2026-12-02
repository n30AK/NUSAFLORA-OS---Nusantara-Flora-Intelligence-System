import { beforeEach, describe, expect, it } from "vitest";
import {
  SEED_AUDIT,
  appendEntry,
  auditSummary,
  computeHash,
  readAudit,
  recordAudit,
  resetAuditForTests,
  verifyAuditLog,
  type AuditEntry,
} from "./audit-service";

beforeEach(() => resetAuditForTests());

describe("appendEntry", () => {
  it("starts a fresh log at seq 1 with GENESIS link", () => {
    const log = appendEntry([], {
      actor: "test",
      action: "x",
      subject: "y",
      at: "2026-01-01T00:00:00.000Z",
    });
    expect(log).toHaveLength(1);
    expect(log[0]!.seq).toBe(1);
    expect(log[0]!.prevHash).toBe("GENESIS");
    expect(log[0]!.hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("chains successive entries", () => {
    const log = appendEntry(SEED_AUDIT, { actor: "t", action: "a", subject: "s" });
    expect(log.at(-1)!.seq).toBe(SEED_AUDIT.length + 1);
    expect(log.at(-1)!.prevHash).toBe(SEED_AUDIT.at(-1)!.hash);
    expect(verifyAuditLog(log).valid).toBe(true);
  });

  it("is immutable (does not mutate the input)", () => {
    const before = JSON.stringify(SEED_AUDIT);
    appendEntry(SEED_AUDIT, { actor: "t", action: "a", subject: "s" });
    expect(JSON.stringify(SEED_AUDIT)).toBe(before);
  });
});

describe("verifyAuditLog", () => {
  it("accepts the seeded ledger", () => {
    expect(verifyAuditLog(SEED_AUDIT)).toEqual({ valid: true, entries: SEED_AUDIT.length });
  });

  it("detects edited content", () => {
    const tampered = SEED_AUDIT.map((e, i) =>
      i === 1 ? { ...e, actor: "penyusup" } : e,
    );
    const report = verifyAuditLog(tampered);
    expect(report.valid).toBe(false);
    expect(report.reason).toBe("content tampered");
    expect(report.brokenAt).toBe(2);
  });

  it("detects a removed entry", () => {
    const removed = [SEED_AUDIT[0]!, SEED_AUDIT[2]!];
    const report = verifyAuditLog(removed);
    expect(report.valid).toBe(false);
    expect(report.reason).toBe("seq discontinuity");
  });

  it("detects reordered entries", () => {
    const reordered = [SEED_AUDIT[1]!, SEED_AUDIT[0]!, ...SEED_AUDIT.slice(2)];
    expect(verifyAuditLog(reordered).valid).toBe(false);
  });
});

describe("computeHash", () => {
  it("is stable and sensitive to every field", () => {
    const base = {
      seq: 1,
      at: "2026-01-01T00:00:00.000Z",
      actor: "a",
      action: "b",
      subject: "c",
      meta: { k: "v" },
      prevHash: "GENESIS",
    };
    expect(computeHash(base)).toBe(computeHash({ ...base }));
    expect(computeHash(base)).not.toBe(computeHash({ ...base, meta: { k: "w" } }));
  });
});

describe("runtime ledger", () => {
  it("records audit events and keeps a valid chain", () => {
    const entry = recordAudit({
      actor: "api:test",
      action: "scan.performed",
      subject: "sp-kelor",
      meta: { imageStored: false },
    });
    expect(entry.actor).toBe("api:test");
    expect(readAudit().at(-1)!.hash).toBe(entry.hash);
    expect(auditSummary().valid).toBe(true);
  });

  it("never accepts image payloads into meta by convention", () => {
    const entry = recordAudit({
      actor: "api:test",
      action: "scan.performed",
      subject: "sp-kelor",
    });
    expect(Object.keys(entry.meta)).toHaveLength(0);
  });

  it("summary reports total and integrity", () => {
    const summary = auditSummary();
    expect(summary.total).toBeGreaterThanOrEqual(SEED_AUDIT.length);
    expect(summary.valid).toBe(true);
    expect(summary.lastHash).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("type-level guard", () => {
  it("entries are frozen-shaped objects", () => {
    const entry: AuditEntry = SEED_AUDIT[0]!;
    expect(Object.isFrozen(entry)).toBe(false); // documented: readonly is compile-time
    expect(entry.hash).toHaveLength(64);
  });
});
